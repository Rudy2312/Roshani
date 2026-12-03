const { loadDb, saveDb, addNotification, addActivity } = require("./_lib/store");
const { getSessionUser, sanitizeUser, readBody, sendJson } = require("./_lib/auth");

const VALID_ROLES = new Set(["student", "faculty", "trainer", "guest", "admin"]);

module.exports = async function handler(req, res) {
  try {
    const db = await loadDb();
    const user = getSessionUser(req, db);
    if (!user || user.role !== "admin") {
      return sendJson(res, 403, { error: "Administrator access required." });
    }

    if (req.method === "GET") {
      const blogs = db.blogs || [];
      const users = (db.users || []).map(sanitizeUser);
      const enquiries = db.enquiries || [];
      const activity = (db.activity || []).slice(0, 30);

      const analytics = {
        totalUsers: users.length,
        verifiedUsers: users.filter((u) => u.verified).length,
        publishedBlogs: blogs.filter((b) => b.status === "Published").length,
        pendingBlogs: blogs.filter((b) => b.status === "Pending Review").length,
        totalBlogs: blogs.length,
        totalEnquiries: enquiries.length,
      };

      return sendJson(res, 200, { users, enquiries, activity, analytics });
    }

    if (req.method === "PATCH") {
      const body = await readBody(req);
      const targetId = String(body.userId || "").trim();
      const target = (db.users || []).find((u) => u.id === targetId);
      if (!target) return sendJson(res, 404, { error: "User not found." });

      if (body.role && VALID_ROLES.has(body.role)) {
        if (target.id === user.id && body.role !== "admin") {
          return sendJson(res, 400, { error: "You cannot demote your own administrator account." });
        }
        target.role = body.role;
        addNotification(db, target.id, "Role updated", `An administrator updated your role to ${body.role}.`);
        addActivity(db, user, "Updated user role", `${target.email} -> ${body.role}`);
      }

      if (body.status && (body.status === "active" || body.status === "suspended")) {
        if (target.id === user.id && body.status === "suspended") {
          return sendJson(res, 400, { error: "You cannot suspend your own account." });
        }
        target.status = body.status;
        addActivity(db, user, "Updated user status", `${target.email} -> ${body.status}`);
      }

      await saveDb(db);
      return sendJson(res, 200, { user: sanitizeUser(target), message: "User updated." });
    }

    if (req.method === "DELETE") {
      const url = new URL(req.url || "/", "http://localhost");
      const targetId = url.searchParams.get("userId") || (await readBody(req).catch(() => ({}))).userId;
      if (!targetId) return sendJson(res, 400, { error: "User ID required." });
      if (targetId === user.id) return sendJson(res, 400, { error: "You cannot delete your own account." });

      const idx = (db.users || []).findIndex((u) => u.id === targetId);
      if (idx < 0) return sendJson(res, 404, { error: "User not found." });

      const removed = db.users.splice(idx, 1)[0];
      addActivity(db, user, "Deleted user", removed.email);
      await saveDb(db);
      return sendJson(res, 200, { ok: true, message: "User deleted." });
    }

    return sendJson(res, 405, { error: "Method not allowed" });
  } catch (err) {
    console.error("Admin API error:", err);
    return sendJson(res, 500, { error: "Internal server error." });
  }
};
