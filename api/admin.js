const { loadDb, saveDb, addNotification, addActivity } = require("./_lib/store");
const { getSessionUser, sanitizeUser, readBody, sendJson } = require("./_lib/auth");
const { checkRateLimit, validateOrigin } = require("./_lib/security");

const VALID_ROLES = new Set(["student", "faculty", "trainer", "guest", "admin"]);

module.exports = async function handler(req, res) {
  try {
    const db = await loadDb();
    const user = getSessionUser(req, db);
    if (!user || user.role !== "admin") {
      return sendJson(res, 403, { error: "Administrator access required." }, req);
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

      return sendJson(res, 200, { users, enquiries, activity, analytics }, req);
    }

    const originCheck = validateOrigin(req);
    if (!originCheck.ok) return sendJson(res, 403, { error: originCheck.error }, req);

    const rl = checkRateLimit(req, res, "admin-write", { max: 60, windowMs: 5 * 60 * 1000 });
    if (!rl.allowed) {
      return sendJson(res, 429, { error: `Too many requests. Try again in ${rl.retryAfterSeconds}s.` }, req);
    }

    if (req.method === "PATCH") {
      let body;
      try {
        body = await readBody(req, 64 * 1024);
      } catch (parseErr) {
        return sendJson(res, parseErr.message === "Payload too large" ? 413 : 400, { error: parseErr.message }, req);
      }
      const targetId = String(body.userId || "").trim();
      const target = (db.users || []).find((u) => u.id === targetId);
      if (!target) return sendJson(res, 404, { error: "User not found." }, req);

      let updated = false;
      if (body.role && VALID_ROLES.has(body.role)) {
        if (target.id === user.id && body.role !== "admin") {
          return sendJson(res, 400, { error: "You cannot demote your own administrator account." }, req);
        }
        target.role = body.role;
        target.tokenVersion = (target.tokenVersion || 0) + 1;
        addNotification(db, target.id, "Role updated", `An administrator updated your role to ${body.role}.`);
        addActivity(db, user, "Updated user role", `${target.email} -> ${body.role}`);
        updated = true;
      }

      if (body.status && (body.status === "active" || body.status === "suspended")) {
        if (target.id === user.id && body.status === "suspended") {
          return sendJson(res, 400, { error: "You cannot suspend your own account." }, req);
        }
        target.status = body.status;
        if (body.status === "suspended") {
          target.tokenVersion = (target.tokenVersion || 0) + 1;
        }
        addActivity(db, user, "Updated user status", `${target.email} -> ${body.status}`);
        updated = true;
      }

      if (!updated) {
        return sendJson(res, 400, { error: "Provide a valid role or status update." }, req);
      }

      if (db.lms && Array.isArray(db.lms.users)) {
        const lmsUser = db.lms.users.find(
          (u) => u.id === target.id || String(u.email || "").toLowerCase() === String(target.email || "").toLowerCase()
        );
        if (lmsUser) {
          lmsUser.role =
            target.role === "admin"
              ? "Admin"
              : target.role === "faculty" || target.role === "trainer"
                ? "Faculty"
                : "Student";
          lmsUser.status = target.status === "suspended" ? "Blocked" : target.verified ? "Verified" : "Active";
        }
      }

      await saveDb(db);
      return sendJson(res, 200, { user: sanitizeUser(target), message: "User updated." }, req);
    }

    if (req.method === "DELETE") {
      const url = new URL(req.url || "/", "http://localhost");
      let targetId = url.searchParams.get("userId");
      if (!targetId) {
        try {
          const body = await readBody(req, 16 * 1024);
          targetId = body && body.userId;
        } catch (parseErr) {
          return sendJson(res, parseErr.message === "Payload too large" ? 413 : 400, { error: parseErr.message }, req);
        }
      }
      if (!targetId) return sendJson(res, 400, { error: "User ID required." }, req);
      if (targetId === user.id) return sendJson(res, 400, { error: "You cannot delete your own account." }, req);

      const idx = (db.users || []).findIndex((u) => u.id === targetId);
      if (idx < 0) return sendJson(res, 404, { error: "User not found." }, req);

      const removed = db.users.splice(idx, 1)[0];
      db.deletedUserIds = Array.isArray(db.deletedUserIds) ? db.deletedUserIds : [];
      if (removed.id && !db.deletedUserIds.includes(removed.id)) {
        db.deletedUserIds.unshift(removed.id);
        if (db.deletedUserIds.length > 500) db.deletedUserIds.length = 500;
      }
      if (db.lms && Array.isArray(db.lms.users)) {
        db.lms.users = db.lms.users.filter(
          (u) => u.id !== removed.id && String(u.email || "").toLowerCase() !== String(removed.email || "").toLowerCase()
        );
      }
      addActivity(db, user, "Deleted user", removed.email);
      await saveDb(db);
      return sendJson(res, 200, { ok: true, message: "User deleted." }, req);
    }

    return sendJson(res, 405, { error: "Method not allowed" }, req);
  } catch (err) {
    console.error("Admin API error:", err);
    return sendJson(res, 500, { error: "Internal server error." }, req);
  }
};
