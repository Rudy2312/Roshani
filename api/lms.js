"use strict";

const { loadDb, saveDb } = require("./_lib/store");
const { getSessionUser, readBody, sendJson } = require("./_lib/auth");
const {
  checkRateLimit,
  validateOrigin,
  sanitizePlainText,
  sanitizeUrl,
} = require("./_lib/security");

const DEFAULT_PORTAL_CONTROLS = {
  studentPortalEnabled: true,
  facultyPortalEnabled: true,
  allowStudentSeatRequests: true,
  allowStudentUploads: true,
  allowFacultyCourseCreation: true,
  showPublicWebsiteLink: true,
  brandSubtitle: "CAD, BIM & Product Design LMS",
  publicWebsiteUrl: "/",
  supportEmail: "info@roshani.net",
  supportPhone: "+91 94087 88205",
  campusAddress: "Technology Park Roshani, Karelibaug, Vadodara",
};

function createInitialLmsState(db) {
  const courses = (db.courses || []).slice(0, 12).map((c, idx) => ({
    id: `crs-${c.slug || idx + 1}`,
    title: c.name,
    category: c.category || "PDM",
    subtitle: c.description || "",
    batch: `Batch ${new Date().getFullYear()}`,
    instructor: "Roshani Faculty",
    duration: "8 Weeks",
    learners: 0,
    progress: 0,
    status: "In Progress",
  }));

  const users = (db.users || []).map((u) => ({
    id: u.id,
    name: u.name,
    role: u.role === "admin" ? "Admin" : u.role === "faculty" || u.role === "trainer" ? "Faculty" : "Student",
    batch: "2026",
    email: u.email,
    phone: u.phone || "",
    status: u.status === "suspended" ? "Blocked" : u.verified ? "Verified" : "Active",
  }));

  return {
    users,
    courses,
    enrolments: [],
    lectures: [],
    materials: [],
    assignments: [],
    submissions: [],
    quizzes: [],
    certificates: [],
    verifiedCertIds: [],
    payments: [],
    announcements: [],
    cmsSections: [],
    auditEvents: [],
    notifications: [],
    supportTickets: [],
    portalControls: { ...DEFAULT_PORTAL_CONTROLS },
    studentProfile: { name: "", email: "", phone: "", city: "", batch: "" },
    facultyProfile: { name: "", email: "", phone: "", designation: "", specializations: "", officeHours: "", campusLab: "" },
    adminProfile: { name: "", title: "" },
  };
}

function sanitizeFileDataUrl(input) {
  if (typeof input !== "string") return "";
  const s = sanitizePlainText(input, 4 * 1024 * 1024);
  if (!s || !s.startsWith("data:")) return "";
  const lower = s.slice(0, 64).toLowerCase();
  if (lower.startsWith("data:text/html") || lower.startsWith("data:application/xhtml")) {
    return "";
  }
  return s;
}

function sanitizeDeep(val, depth = 0) {
  if (depth > 8 || val === null || val === undefined) return val;
  if (typeof val === "string") return sanitizePlainText(val, 4000);
  if (typeof val === "number" || typeof val === "boolean") return val;
  if (Array.isArray(val)) return val.slice(0, 500).map((item) => sanitizeDeep(item, depth + 1));
  if (typeof val === "object") {
    const out = {};
    for (const k of Object.keys(val)) {
      if (k === "__proto__" || k === "constructor" || k === "prototype") continue;
      if (k === "meetUrl" || k === "publicWebsiteUrl") {
        out[k] = sanitizeUrl(val[k], { allowRelative: true, allowDataImage: false }) || "";
      } else if (k === "fileDataUrl" || k === "attachmentDataUrl") {
        out[k] = sanitizeFileDataUrl(val[k]);
      } else {
        out[k] = sanitizeDeep(val[k], depth + 1);
      }
    }
    return out;
  }
  return undefined;
}

function ensureLms(db) {
  if (!db.lms || typeof db.lms !== "object") {
    db.lms = createInitialLmsState(db);
  }
  // Keep directory users synced with newly signed-up accounts
  const existingEmails = new Set((db.lms.users || []).map((u) => String(u.email || "").toLowerCase()));
  for (const u of db.users || []) {
    const email = String(u.email || "").toLowerCase();
    if (email && !existingEmails.has(email)) {
      db.lms.users.push({
        id: u.id,
        name: u.name,
        role: u.role === "admin" ? "Admin" : u.role === "faculty" || u.role === "trainer" ? "Faculty" : "Student",
        batch: "2026",
        email: u.email,
        phone: u.phone || "",
        status: u.status === "suspended" ? "Blocked" : u.verified ? "Verified" : "Active",
      });
      existingEmails.add(email);
    }
  }
  return db.lms;
}

function filterLmsForRole(lms, user) {
  const role = String(user.role || "student").toLowerCase();
  if (role === "admin") {
    return lms;
  }
  if (role === "faculty" || role === "trainer") {
    return {
      ...lms,
      payments: [],
      adminProfile: { name: "", title: "" },
    };
  }
  // Student / guest: only see own enrolments, submissions, certificates, payments, tickets, and notifications
  const userEmail = String(user.email || "").toLowerCase();
  const userName = String(user.name || "").toLowerCase();
  const profileName = String((lms.studentProfile && lms.studentProfile.name) || "").toLowerCase();
  const isMine = (item, ...nameKeys) => {
    if (!item || typeof item !== "object") return false;
    if (item.ownerId && item.ownerId === user.id) return true;
    const itemEmail = String(item.email || item.studentEmail || "").toLowerCase();
    if (itemEmail && itemEmail === userEmail) return true;
    for (const k of nameKeys) {
      const v = String(item[k] || "").toLowerCase();
      if (v && (v === userName || v === userEmail || (profileName && v === profileName))) return true;
    }
    return false;
  };
  return {
    ...lms,
    enrolments: (lms.enrolments || []).filter((e) => isMine(e, "studentName")),
    submissions: (lms.submissions || []).filter((s) => isMine(s, "student")),
    payments: (lms.payments || []).filter((p) => isMine(p, "studentName")),
    supportTickets: (lms.supportTickets || []).filter(
      (t) => t.role === "student" || isMine(t, "submittedBy")
    ),
    notifications: (lms.notifications || []).filter(
      (n) => n.role === "all" || n.role === "student"
    ),
    auditEvents: [],
    facultyProfile: { name: "", email: "", phone: "", designation: "", specializations: "", officeHours: "", campusLab: "" },
    adminProfile: { name: "", title: "" },
  };
}

const ADMIN_KEYS = [
  "users",
  "courses",
  "enrolments",
  "lectures",
  "materials",
  "assignments",
  "submissions",
  "quizzes",
  "certificates",
  "verifiedCertIds",
  "payments",
  "announcements",
  "cmsSections",
  "auditEvents",
  "notifications",
  "supportTickets",
  "portalControls",
  "adminProfile",
];

const FACULTY_KEYS = [
  "courses",
  "lectures",
  "materials",
  "assignments",
  "submissions",
  "quizzes",
  "announcements",
  "auditEvents",
  "notifications",
  "supportTickets",
  "facultyProfile",
];

const STUDENT_KEYS = [
  "enrolments",
  "submissions",
  "quizzes",
  "payments",
  "notifications",
  "supportTickets",
  "auditEvents",
  "studentProfile",
];

module.exports = async function handler(req, res) {
  try {
    const db = await loadDb();
    const user = getSessionUser(req, db);
    if (!user) {
      return sendJson(res, 401, { error: "Authentication required." }, req);
    }

    const lms = ensureLms(db);

    if (req.method === "GET") {
      const rl = checkRateLimit(req, res, "lms-read", { max: 120, windowMs: 60 * 1000 });
      if (!rl.allowed) {
        return sendJson(res, 429, { error: `Too many requests. Try again in ${rl.retryAfterSeconds}s.` }, req);
      }

      const role = String(user.role || "student").toLowerCase();
      return sendJson(
        res,
        200,
        {
          lms: filterLmsForRole(lms, user),
          enquiries: role === "admin" ? db.enquiries || [] : [],
        },
        req
      );
    }

    const originCheck = validateOrigin(req);
    if (!originCheck.ok) {
      return sendJson(res, 403, { error: originCheck.error }, req);
    }

    const rl = checkRateLimit(req, res, "lms-write", { max: 90, windowMs: 5 * 60 * 1000 });
    if (!rl.allowed) {
      return sendJson(res, 429, { error: `Too many requests. Try again in ${rl.retryAfterSeconds}s.` }, req);
    }

    if (req.method === "PUT") {
      let body;
      try {
        body = await readBody(req, 6 * 1024 * 1024);
      } catch (parseErr) {
        return sendJson(
          res,
          parseErr.message === "Payload too large" ? 413 : 400,
          { error: parseErr.message },
          req
        );
      }

      const incoming = body.lms && typeof body.lms === "object" && !Array.isArray(body.lms) ? body.lms : body;
      const role = String(user.role || "student").toLowerCase();

      const allowedKeys =
        role === "admin" ? ADMIN_KEYS : role === "faculty" || role === "trainer" ? FACULTY_KEYS : STUDENT_KEYS;

      const STUDENT_SCOPED_ARRAYS = new Set(["enrolments", "submissions", "payments"]);

      for (const key of allowedKeys) {
        if (incoming[key] !== undefined) {
          if (key === "courses" && (role === "faculty" || role === "trainer") && lms.portalControls && !lms.portalControls.allowFacultyCourseCreation) {
            continue;
          }
          const sanitizedVal = sanitizeDeep(incoming[key]);
          if ((role === "student" || role === "guest") && STUDENT_SCOPED_ARRAYS.has(key) && Array.isArray(sanitizedVal)) {
            const userEmail = String(user.email || "").toLowerCase();
            const userName = String(user.name || "").toLowerCase();
            const isOwned = (item) => {
              if (!item || typeof item !== "object") return false;
              if (item.ownerId && item.ownerId === user.id) return true;
              const em = String(item.email || item.studentEmail || "").toLowerCase();
              if (em && em === userEmail) return true;
              const nm = String(item.student || item.studentName || "").toLowerCase();
              return Boolean(nm && (nm === userName || nm === userEmail));
            };
            const othersItems = (lms[key] || []).filter((item) => !isOwned(item));
            const taggedMine = sanitizedVal.map((item) =>
              item && typeof item === "object"
                ? { ...item, ownerId: item.ownerId || user.id, studentEmail: item.studentEmail || user.email }
                : item
            );
            lms[key] = [...taggedMine, ...othersItems];
          } else {
            lms[key] = sanitizedVal;
          }
        }
      }

      await saveDb(db);
      return sendJson(res, 200, { ok: true, lms: filterLmsForRole(lms, user) }, req);
    }

    if (req.method === "DELETE") {
      if (user.role !== "admin") {
        return sendJson(res, 403, { error: "Administrator access required." }, req);
      }
      db.lms = createInitialLmsState(db);
      await saveDb(db);
      return sendJson(res, 200, { ok: true, lms: db.lms }, req);
    }

    return sendJson(res, 405, { error: "Method not allowed" }, req);
  } catch (err) {
    console.error("LMS API error:", err);
    return sendJson(res, 500, { error: "Internal server error." }, req);
  }
};
