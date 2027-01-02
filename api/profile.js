const { loadDb, saveDb, addActivity } = require("./_lib/store");
const {
  getSessionUser,
  hashPassword,
  verifyPassword,
  signToken,
  setSessionCookie,
  sanitizeUser,
  readBody,
  sendJson,
} = require("./_lib/auth");
const { checkRateLimit, validateOrigin, sanitizePlainText } = require("./_lib/security");

module.exports = async function handler(req, res) {
  try {
    const db = await loadDb();
    const user = getSessionUser(req, db);
    if (!user) return sendJson(res, 401, { error: "Authentication required." }, req);

    if (req.method === "GET") {
      const notifications = (db.notifications || []).filter((n) => n.userId === user.id);
      const activity = (db.activity || []).filter((a) => a.userId === user.id).slice(0, 15);
      return sendJson(res, 200, {
        user: sanitizeUser(user),
        notifications,
        activity,
      }, req);
    }

    if (req.method === "PATCH") {
      const originCheck = validateOrigin(req);
      if (!originCheck.ok) return sendJson(res, 403, { error: originCheck.error }, req);

      const rl = await checkRateLimit(req, res, "profile-write", { max: 30, windowMs: 5 * 60 * 1000 });
      if (rl.unavailable) return sendJson(res, 503, { error: "Request limits are temporarily unavailable. Please try again." }, req);
      if (!rl.allowed) {
        return sendJson(res, 429, { error: `Too many requests. Try again in ${rl.retryAfterSeconds}s.` }, req);
      }

      let body;
      try {
        body = await readBody(req, 64 * 1024);
      } catch (parseErr) {
        return sendJson(res, parseErr.message === "Payload too large" ? 413 : 400, { error: parseErr.message }, req);
      }

      if (body.action === "read-notifications") {
        (db.notifications || []).forEach((n) => {
          if (n.userId === user.id) n.read = true;
        });
        await saveDb(db);
        return sendJson(res, 200, { ok: true }, req);
      }

      if (body.action === "change-password") {
        const currentPassword = String(body.currentPassword || "");
        const newPassword = String(body.newPassword || "");
        if (!verifyPassword(currentPassword, user.salt, user.passwordHash)) {
          return sendJson(res, 400, { error: "Current password is incorrect." }, req);
        }
        if (newPassword.length < 6 || newPassword.length > 128) {
          return sendJson(res, 400, { error: "New password must be between 6 and 128 characters." }, req);
        }
        const { salt, hash } = hashPassword(newPassword);
        user.salt = salt;
        user.passwordHash = hash;
        user.tokenVersion = (user.tokenVersion || 0) + 1;
        addActivity(db, user, "Changed password", "Updated account password");
        await saveDb(db);

        // Re-issue session cookie for current caller while invalidating all other sessions
        const newToken = signToken(
          { uid: user.id, role: user.role, type: "session", tv: user.tokenVersion },
          60 * 60 * 24 * 7
        );
        setSessionCookie(res, newToken, false, req);
        return sendJson(res, 200, { message: "Password updated." }, req);
      }

      if (body.name !== undefined) {
        const cleanName = sanitizePlainText(body.name, 100);
        if (cleanName.length < 2) {
          return sendJson(res, 400, { error: "Full name must be at least 2 characters." }, req);
        }
        user.name = cleanName;
      }
      if (typeof body.bio === "string") user.bio = sanitizePlainText(body.bio, 400);
      if (typeof body.phone === "string") user.phone = sanitizePlainText(body.phone, 30);
      if (typeof body.organization === "string") user.organization = sanitizePlainText(body.organization, 120);

      if (db.lms && Array.isArray(db.lms.users)) {
        const lmsUser = db.lms.users.find(
          (u) => u.id === user.id || String(u.email || "").toLowerCase() === String(user.email || "").toLowerCase()
        );
        if (lmsUser) {
          lmsUser.name = user.name;
          lmsUser.phone = user.phone || "";
        }
      }

      addActivity(db, user, "Updated profile", "Saved profile details");
      await saveDb(db);
      return sendJson(res, 200, { user: sanitizeUser(user), message: "Profile updated." }, req);
    }

    return sendJson(res, 405, { error: "Method not allowed" }, req);
  } catch (err) {
    console.error("Profile API error:", err);
    if (err.status === 503) return sendJson(res, 503, { error: "Service temporarily unavailable. Please try again." }, req);
    return sendJson(res, 500, { error: "Internal server error." }, req);
  }
};
