const { loadDb, saveDb, addActivity } = require("./_lib/store");
const { getSessionUser, hashPassword, verifyPassword, sanitizeUser, readBody, sendJson } = require("./_lib/auth");

module.exports = async function handler(req, res) {
  try {
    const db = await loadDb();
    const user = getSessionUser(req, db);
    if (!user) return sendJson(res, 401, { error: "Authentication required." });

    if (req.method === "GET") {
      const notifications = (db.notifications || []).filter((n) => n.userId === user.id);
      const activity = (db.activity || []).filter((a) => a.userId === user.id).slice(0, 15);
      return sendJson(res, 200, {
        user: sanitizeUser(user),
        notifications,
        activity,
      });
    }

    if (req.method === "PATCH") {
      const body = await readBody(req);

      if (body.action === "read-notifications") {
        (db.notifications || []).forEach((n) => {
          if (n.userId === user.id) n.read = true;
        });
        await saveDb(db);
        return sendJson(res, 200, { ok: true });
      }

      if (body.action === "change-password") {
        const currentPassword = String(body.currentPassword || "");
        const newPassword = String(body.newPassword || "");
        if (!verifyPassword(currentPassword, user.salt, user.passwordHash)) {
          return sendJson(res, 400, { error: "Current password is incorrect." });
        }
        if (newPassword.length < 6) {
          return sendJson(res, 400, { error: "New password must be at least 6 characters." });
        }
        const { salt, hash } = hashPassword(newPassword);
        user.salt = salt;
        user.passwordHash = hash;
        addActivity(db, user, "Changed password", "Updated account password");
        await saveDb(db);
        return sendJson(res, 200, { message: "Password updated." });
      }

      if (typeof body.name === "string" && body.name.trim().length >= 2) user.name = body.name.trim();
      if (typeof body.bio === "string") user.bio = body.bio.trim().slice(0, 400);
      if (typeof body.phone === "string") user.phone = body.phone.trim().slice(0, 30);
      if (typeof body.organization === "string") user.organization = body.organization.trim().slice(0, 120);

      addActivity(db, user, "Updated profile", "Saved profile details");
      await saveDb(db);
      return sendJson(res, 200, { user: sanitizeUser(user), message: "Profile updated." });
    }

    return sendJson(res, 405, { error: "Method not allowed" });
  } catch (err) {
    console.error("Profile API error:", err);
    return sendJson(res, 500, { error: "Internal server error." });
  }
};
