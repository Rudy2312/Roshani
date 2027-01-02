const crypto = require("crypto");
const { loadDb, saveDb, addNotification, addActivity } = require("./_lib/store");
const { getSessionUser, hashPassword, sanitizeUser, readBody, sendJson } = require("./_lib/auth");
const { checkRateLimit, validateOrigin, sanitizePlainText } = require("./_lib/security");

const VALID_ROLES = new Set(["student", "faculty", "trainer", "guest", "admin"]);
const CREATABLE_ROLES = new Set(["faculty", "student", "trainer", "guest"]);

function sanitizeStringList(list, maxLen = 120) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const item of list) {
    const clean = sanitizePlainText(String(item || ""), maxLen);
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
    }
    if (out.length >= 100) break;
  }
  return out;
}

function resolveCourseTitles(db, courseIds, fallbackTitles) {
  const courses = db.lms && Array.isArray(db.lms.courses) ? db.lms.courses : [];
  const byId = new Map(courses.filter((c) => c && c.id).map((c) => [c.id, c.title]));
  const titles = [];
  const seen = new Set();
  for (const id of courseIds) {
    const t = byId.get(id);
    if (t && !seen.has(t)) {
      seen.add(t);
      titles.push(t);
    }
  }
  for (const t of fallbackTitles) {
    if (t && !seen.has(t)) {
      seen.add(t);
      titles.push(t);
    }
  }
  return titles;
}

function syncLmsDirectoryUser(db, target, batch, assignment) {
  if (!db.lms || typeof db.lms !== "object" || !Array.isArray(db.lms.users)) return null;
  const mappedRole =
    target.role === "admin"
      ? "Admin"
      : target.role === "faculty" || target.role === "trainer"
        ? "Faculty"
        : "Student";
  const mappedStatus = target.status === "suspended" ? "Blocked" : target.verified ? "Verified" : "Active";
  let lmsUser = db.lms.users.find(
    (u) => u.id === target.id || String(u.email || "").toLowerCase() === String(target.email || "").toLowerCase()
  );
  if (lmsUser) {
    lmsUser.name = target.name;
    lmsUser.email = target.email;
    lmsUser.phone = target.phone || lmsUser.phone || "";
    lmsUser.role = mappedRole;
    lmsUser.status = mappedStatus;
    if (batch) lmsUser.batch = batch;
    if (assignment && Array.isArray(assignment.assignedCourseIds)) {
      lmsUser.assignedCourseIds = assignment.assignedCourseIds;
      lmsUser.assignedCourses = assignment.assignedCourses;
    }
    return lmsUser;
  }
  lmsUser = {
    id: target.id,
    name: target.name,
    role: mappedRole,
    batch: batch || "2026",
    email: target.email,
    phone: target.phone || "",
    status: mappedStatus,
    ...(assignment && Array.isArray(assignment.assignedCourseIds)
      ? {
          assignedCourseIds: assignment.assignedCourseIds,
          assignedCourses: assignment.assignedCourses,
        }
      : mappedRole === "Faculty"
        ? { assignedCourseIds: [], assignedCourses: [] }
        : {}),
  };
  db.lms.users.unshift(lmsUser);
  return lmsUser;
}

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

    const rl = await checkRateLimit(req, res, "admin-write", { max: 60, windowMs: 5 * 60 * 1000 });
    if (rl.unavailable) return sendJson(res, 503, { error: "Request limits are temporarily unavailable. Please try again." }, req);
    if (!rl.allowed) {
      return sendJson(res, 429, { error: `Too many requests. Try again in ${rl.retryAfterSeconds}s.` }, req);
    }

    if (req.method === "POST") {
      let body;
      try {
        body = await readBody(req, 64 * 1024);
      } catch (parseErr) {
        return sendJson(res, parseErr.message === "Payload too large" ? 413 : 400, { error: parseErr.message }, req);
      }

      const roleRaw = String(body.role || "faculty").trim().toLowerCase();
      if (!CREATABLE_ROLES.has(roleRaw)) {
        return sendJson(res, 400, { error: "Invalid role for user creation." }, req);
      }

      const name = sanitizePlainText(body.name, 100);
      const email = sanitizePlainText(body.email, 254).toLowerCase();
      const phone = sanitizePlainText(body.phone, 30);
      const password = String(body.password || "");
      const batch = sanitizePlainText(body.batch || body.specialization || "", 120) || "2026";

      if (name.length < 2) {
        return sendJson(res, 400, { error: "Full name must be at least 2 characters." }, req);
      }
      if (!/^\S+@\S+\.\S+$/.test(email)) {
        return sendJson(res, 400, { error: "Enter a valid email address." }, req);
      }
      const phoneDigits = phone.replace(/\D/g, "");
      if ((roleRaw === "faculty" || phone) && (phoneDigits.length < 7 || phoneDigits.length > 15)) {
        return sendJson(res, 400, { error: "Enter a valid phone number (7-15 digits)." }, req);
      }
      if (password.length < 6 || password.length > 128) {
        return sendJson(res, 400, { error: "Password must be between 6 and 128 characters." }, req);
      }

      db.users = Array.isArray(db.users) ? db.users : [];
      if (db.users.some((u) => String(u.email || "").toLowerCase() === email)) {
        return sendJson(res, 409, { error: "An account with this email already exists." }, req);
      }

      const { salt, hash } = hashPassword(password);
      const idPrefix = roleRaw === "faculty" ? "fac" : "usr";
      const newUser = {
        id: `${idPrefix}-${crypto.randomBytes(6).toString("hex")}`,
        name,
        email,
        role: roleRaw,
        verified: true,
        tokenVersion: 0,
        salt,
        passwordHash: hash,
        bio: "",
        phone,
        organization: "Roshani Technologies Pvt. Ltd.",
        status: "active",
        createdAt: new Date().toISOString(),
      };
      db.users.push(newUser);

      const assignedCourseIds = Array.isArray(body.assignedCourseIds)
        ? sanitizeStringList(body.assignedCourseIds, 120)
        : [];
      const fallbackCourseTitles = Array.isArray(body.assignedCourses)
        ? sanitizeStringList(body.assignedCourses, 160)
        : [];
      const assignedCourses = resolveCourseTitles(db, assignedCourseIds, fallbackCourseTitles);
      const assignmentPayload =
        roleRaw === "faculty" || Array.isArray(body.assignedCourseIds)
          ? { assignedCourseIds, assignedCourses }
          : null;

      const syncedLms = syncLmsDirectoryUser(db, newUser, batch, assignmentPayload);
      const lmsUser = syncedLms || {
        id: newUser.id,
        name: newUser.name,
        role: roleRaw === "faculty" || roleRaw === "trainer" ? "Faculty" : "Student",
        batch,
        email: newUser.email,
        phone: newUser.phone || "Not provided",
        status: "Verified",
        ...(assignmentPayload || {}),
      };

      addNotification(
        db,
        newUser.id,
        "Account created",
        "An administrator created your portal credentials. Sign in with your email and password."
      );
      addActivity(db, user, "Created user credentials", `${newUser.email} (${newUser.role})`);
      await saveDb(db);

      return sendJson(
        res,
        201,
        {
          user: sanitizeUser(newUser),
          lmsUser,
          message: "Account credentials created successfully.",
        },
        req
      );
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

      const oldEmailLower = String(target.email || "").toLowerCase();
      let updated = false;

      if (body.name !== undefined) {
        const cleanName = sanitizePlainText(body.name, 100);
        if (cleanName.length < 2) {
          return sendJson(res, 400, { error: "Full name must be at least 2 characters." }, req);
        }
        target.name = cleanName;
        updated = true;
      }

      if (body.email !== undefined) {
        const cleanEmail = sanitizePlainText(body.email, 254).toLowerCase();
        if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) {
          return sendJson(res, 400, { error: "Enter a valid email address." }, req);
        }
        if ((db.users || []).some((u) => u.id !== target.id && String(u.email || "").toLowerCase() === cleanEmail)) {
          return sendJson(res, 409, { error: "An account with this email already exists." }, req);
        }
        target.email = cleanEmail;
        updated = true;
      }

      if (body.phone !== undefined) {
        const cleanPhone = sanitizePlainText(body.phone, 30);
        const phoneDigits = cleanPhone.replace(/\D/g, "");
        if (cleanPhone && (phoneDigits.length < 7 || phoneDigits.length > 15)) {
          return sendJson(res, 400, { error: "Enter a valid phone number (7-15 digits)." }, req);
        }
        target.phone = cleanPhone;
        updated = true;
      }

      if (body.password !== undefined && String(body.password) !== "") {
        const newPassword = String(body.password);
        if (newPassword.length < 6 || newPassword.length > 128) {
          return sendJson(res, 400, { error: "Password must be between 6 and 128 characters." }, req);
        }
        const { salt, hash } = hashPassword(newPassword);
        target.salt = salt;
        target.passwordHash = hash;
        target.tokenVersion = (target.tokenVersion || 0) + 1;
        addActivity(db, user, "Reset user password", target.email);
        updated = true;
      }

      if (body.role !== undefined) {
        if (!VALID_ROLES.has(body.role)) {
          return sendJson(res, 400, { error: "Invalid role." }, req);
        }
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

      const cleanBatch = body.batch !== undefined ? sanitizePlainText(body.batch, 120) : "";
      if (cleanBatch) {
        updated = true;
      }

      let assignmentUpdate = null;
      if (Array.isArray(body.assignedCourseIds)) {
        const nextIds = sanitizeStringList(body.assignedCourseIds, 120);
        const fallbackTitles = Array.isArray(body.assignedCourses)
          ? sanitizeStringList(body.assignedCourses, 160)
          : [];
        assignmentUpdate = {
          assignedCourseIds: nextIds,
          assignedCourses: resolveCourseTitles(db, nextIds, fallbackTitles),
        };
        updated = true;
      }

      if (!updated) {
        return sendJson(res, 400, { error: "Provide a valid role or status update." }, req);
      }

      if (db.lms && Array.isArray(db.lms.users)) {
        const existingLms = db.lms.users.find(
          (u) => u.id === target.id || String(u.email || "").toLowerCase() === oldEmailLower
        );
        if (existingLms) {
          existingLms.id = target.id;
        }
        syncLmsDirectoryUser(db, target, cleanBatch || undefined, assignmentUpdate);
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
    if (err.status === 503) return sendJson(res, 503, { error: "Service temporarily unavailable. Please try again." }, req);
    return sendJson(res, 500, { error: "Internal server error." }, req);
  }
};
