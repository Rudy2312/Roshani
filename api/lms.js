"use strict";

const { loadDb, saveDb, DEFAULT_COURSES, ensureCoursesCatalog, ensureStudentCodes } = require("./_lib/store");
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

function normalizeCourseCategory(rawCategory) {
  const cat = String(rawCategory || "").trim();
  const low = cat.toLowerCase();
  if (low === "aec" || low.includes("architecture, engineering")) return "AEC";
  if (low === "pdm" || low.includes("product designing and manufacturing")) return "PDM";
  if (low === "professional" || low === "professional courses" || low === "special courses") return "Professional";
  return cat || "PDM";
}

function mapSeedCourseToLms(c, idx) {
  return {
    id: `crs-${c.slug || idx + 1}`,
    slug: c.slug || undefined,
    title: c.name,
    category: normalizeCourseCategory(c.category),
    subtitle: c.description || "",
    batch: c.batch || `Batch ${new Date().getFullYear()}`,
    instructor: c.instructor || "Roshani Faculty",
    duration: c.duration || "",
    ...(c.coverImage ? { coverImage: c.coverImage } : {}),
    ...(Array.isArray(c.topics) && c.topics.length ? { topics: c.topics } : {}),
    learners: 0,
    progress: 0,
    status: "In Progress",
  };
}

function mergeSeedCatalogIntoCourses(existingCourses, sourceCatalog, deletedCourseSlugs) {
  const deletedSet = new Set(
    (Array.isArray(deletedCourseSlugs) ? deletedCourseSlugs : []).map((s) =>
      String(s || "").trim().toLowerCase()
    )
  );
  const catalog = Array.isArray(sourceCatalog) && sourceCatalog.length ? sourceCatalog : DEFAULT_COURSES;
  const fullCatalog = [...catalog];
  const seenSlugs = new Set(catalog.map((c) => c && c.slug && String(c.slug).toLowerCase()).filter(Boolean));
  for (const def of DEFAULT_COURSES || []) {
    if (!def || !def.slug) continue;
    const key = def.slug.toLowerCase();
    if (!seenSlugs.has(key) && !deletedSet.has(key)) {
      fullCatalog.push(def);
      seenSlugs.add(key);
    }
  }

  const list = (Array.isArray(existingCourses) ? [...existingCourses] : []).filter((item) => {
    if (!item || typeof item !== "object") return false;
    const itemSlug =
      (item.slug && String(item.slug).toLowerCase()) ||
      (item.id && String(item.id).startsWith("crs-") ? String(item.id).slice(4).toLowerCase() : "");
    return !itemSlug || !deletedSet.has(itemSlug);
  });
  const byId = new Map();
  const byTitle = new Map();
  list.forEach((item) => {
    if (item.category) item.category = normalizeCourseCategory(item.category);
    if (item.id) byId.set(item.id, item);
    if (item.title) byTitle.set(String(item.title).trim().toLowerCase(), item);
  });

  fullCatalog.forEach((c, idx) => {
    if (c && c.slug && deletedSet.has(String(c.slug).toLowerCase())) return;
    const mapped = mapSeedCourseToLms(c, idx);
    const titleKey = String(mapped.title || "").trim().toLowerCase();
    const existing = byId.get(mapped.id) || (titleKey ? byTitle.get(titleKey) : null);
    if (existing) {
      existing.category = mapped.category;
      if (mapped.slug && !existing.slug) existing.slug = mapped.slug;
      if (mapped.coverImage && !existing.coverImage) existing.coverImage = mapped.coverImage;
      return;
    }
    list.push(mapped);
    byId.set(mapped.id, mapped);
    if (titleKey) byTitle.set(titleKey, mapped);
  });

  return list;
}

function createInitialLmsState(db) {
  const courses = mergeSeedCatalogIntoCourses([], db.courses, db.deletedCourseSlugs);

  const users = (db.users || []).map((u) => ({
    id: u.id,
    studentCode: u.studentCode || "",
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
    _catalogSeededAll: true,
  };
}

function sanitizeFileDataUrl(input) {
  if (typeof input !== "string") return "";
  const s = sanitizePlainText(input, 4 * 1024 * 1024);
  if (!s || !s.startsWith("data:")) return "";
  const commaIdx = s.indexOf(",");
  if (commaIdx === -1) return "";
  const header = s.slice(0, commaIdx).toLowerCase();
  const mime = header.slice(5).split(";")[0].trim();
  if (/(html|svg|xml|javascript|ecmascript|vbscript)/i.test(mime)) {
    return "";
  }
  if (!/^data:([a-z0-9.+-]+\/[a-z0-9.+-]+)?(?:;[a-z0-9=._-]+)*$/.test(header)) {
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
      } else if (k === "coverImage") {
        out[k] = sanitizeUrl(val[k], { allowRelative: true, allowDataImage: true, maxLen: 2 * 1024 * 1024 }) || "";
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
  ensureCoursesCatalog(db);
  if (!db.lms || typeof db.lms !== "object") {
    db.lms = createInitialLmsState(db);
  }
  db.lms.courses = mergeSeedCatalogIntoCourses(db.lms.courses, db.courses, db.deletedCourseSlugs);
  db.lms._catalogSeededAll = true;
  ensureStudentCodes(db);
  // Keep directory users synced with newly signed-up accounts and studentCodes
  const byEmail = new Map((db.users || []).map((u) => [String(u.email || "").toLowerCase(), u]));
  for (const dirUser of db.lms.users || []) {
    const match = byEmail.get(String(dirUser.email || "").toLowerCase());
    if (match && match.studentCode && dirUser.studentCode !== match.studentCode) {
      dirUser.studentCode = match.studentCode;
    }
  }
  const existingEmails = new Set((db.lms.users || []).map((u) => String(u.email || "").toLowerCase()));
  for (const u of db.users || []) {
    const email = String(u.email || "").toLowerCase();
    if (email && !existingEmails.has(email)) {
      db.lms.users.push({
        id: u.id,
        studentCode: u.studentCode || "",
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

function isStudentOwned(item, user, ...nameKeys) {
  if (!item || typeof item !== "object") return false;
  if (item.ownerId) {
    return item.ownerId === user.id;
  }
  const userEmail = String(user.email || "").toLowerCase();
  const itemEmail = String(item.email || item.studentEmail || "").toLowerCase();
  if (itemEmail) {
    return itemEmail === userEmail;
  }
  const userName = String(user.name || "").toLowerCase();
  for (const k of nameKeys) {
    const v = String(item[k] || "").toLowerCase();
    if (v && (v === userName || v === userEmail)) return true;
  }
  return false;
}

function extractLegacyStudentRecipientName(title, meta) {
  const cleanTitle = String(title || "").trim();
  const cleanMeta = String(meta || "").trim();
  if (!cleanTitle || !cleanMeta) return "";
  if (cleanTitle.startsWith("Assignment graded:")) {
    const m = /^(.+?)\s+scored\s+\d+/i.exec(cleanMeta);
    return m ? m[1].trim() : "";
  }
  if (cleanTitle.startsWith("Seat approved:")) {
    const m = /^(.+?)\s+enrolled$/i.exec(cleanMeta);
    return m ? m[1].trim() : "";
  }
  if (cleanTitle.startsWith("Enrolment declined:")) {
    return cleanMeta;
  }
  if (cleanTitle.startsWith("Certificate issued:")) {
    const m = /•\s*(.+)$/.exec(cleanMeta);
    return m ? m[1].trim() : "";
  }
  return "";
}

function isStudentNotificationVisible(n, user) {
  if (!n || (n.role !== "student" && n.role !== "all")) return false;
  const recId = String(n.recipientId || "").trim();
  const recEmail = String(n.recipientEmail || "").trim().toLowerCase();
  const explicitRecName = String(n.recipientName || "").trim().toLowerCase();
  const recName =
    explicitRecName ||
    (!recId && !recEmail
      ? extractLegacyStudentRecipientName(n.title, n.meta).toLowerCase()
      : "");

  if (!recId && !recEmail && !recName) {
    return true;
  }

  const userId = String((user && user.id) || "").trim();
  const userEmail = String((user && user.email) || "").trim().toLowerCase();
  const userName = String((user && user.name) || "").trim().toLowerCase();

  if (recId && userId) return recId === userId;
  if (recEmail && userEmail) return recEmail === userEmail;
  if (recId || recEmail) return false;
  return Boolean(userName && recName === userName);
}

function sanitizeTicketForNonAdmin(ticket) {
  if (!ticket || typeof ticket !== "object") return ticket;
  const { internalNotes, ...rest } = ticket;
  return rest;
}

function mergeScopedSupportTickets(existingList, incomingList, user, userRole) {
  const normalizedRole = userRole === "faculty" || userRole === "trainer" ? "faculty" : "student";
  const existingById = new Map();
  existingList.forEach((item) => {
    if (item && item.id && isStudentOwned(item, user, "submittedBy")) {
      existingById.set(item.id, item);
    }
  });
  const othersTickets = existingList.filter((item) => !isStudentOwned(item, user, "submittedBy"));
  const taggedMine = incomingList
    .filter((item) => item && typeof item === "object")
    .map((item) => {
      const prev = item.id ? existingById.get(item.id) : null;
      const prevMessages = prev && Array.isArray(prev.messages) ? prev.messages : [];
      const nextMessages = Array.isArray(item.messages) ? item.messages : prevMessages;
      const requesterAddedReply =
        prev &&
        (prev.status === "Resolved" || prev.status === "Closed") &&
        nextMessages.length > prevMessages.length;

      const ticket = {
        ...item,
        role: prev ? prev.role : normalizedRole,
        ownerId: user.id,
        studentEmail: user.email,
        status: requesterAddedReply ? "Open" : prev ? prev.status : "Open",
        messages: nextMessages,
        updatedAt: item.updatedAt || (prev && prev.updatedAt) || item.createdAt,
      };
      if (prev && prev.adminNote !== undefined) ticket.adminNote = prev.adminNote;
      else delete ticket.adminNote;
      if (prev && prev.internalNotes !== undefined) ticket.internalNotes = prev.internalNotes;
      else delete ticket.internalNotes;
      return ticket;
    });
  return [...taggedMine, ...othersTickets];
}

function filterLmsForRole(lms, user) {
  const role = String(user.role || "student").toLowerCase();
  if (role === "admin") {
    return lms;
  }
  if (role === "faculty" || role === "trainer") {
    return {
      ...lms,
      supportTickets: (lms.supportTickets || [])
        .filter((t) => t && typeof t === "object" && t.ownerId && t.ownerId === user.id)
        .map(sanitizeTicketForNonAdmin),
      payments: [],
      adminProfile: { name: "", title: "" },
    };
  }
  // Student / guest: only see own directory entry, enrolments, submissions, certificates, payments, tickets, and notifications
  const userEmail = String(user.email || "").toLowerCase();
  const scopedStudentProfile =
    (lms.studentProfiles && lms.studentProfiles[user.id]) || {
      name: user.name || "",
      email: user.email || "",
      phone: user.phone || "",
      city: "",
      batch: "",
    };
  return {
    ...lms,
    users: (lms.users || []).filter(
      (u) => u.id === user.id || String(u.email || "").toLowerCase() === userEmail
    ),
    enrolments: (lms.enrolments || []).filter((e) => isStudentOwned(e, user, "studentName")),
    submissions: (lms.submissions || []).filter((s) => isStudentOwned(s, user, "student")),
    certificates: (lms.certificates || []).filter((c) => isStudentOwned(c, user, "studentName")),
    payments: (lms.payments || []).filter((p) => isStudentOwned(p, user, "studentName")),
    supportTickets: (lms.supportTickets || [])
      .filter((t) => t && typeof t === "object" && t.ownerId && t.ownerId === user.id)
      .map(sanitizeTicketForNonAdmin),
    notifications: (lms.notifications || []).filter((n) =>
      isStudentNotificationVisible(n, user)
    ),
    auditEvents: [],
    studentProfile: scopedStudentProfile,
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
      const rl = await checkRateLimit(req, res, "lms-read", { max: 120, windowMs: 60 * 1000 });
      if (rl.unavailable) return sendJson(res, 503, { error: "Request limits are temporarily unavailable. Please try again." }, req);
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

    const rl = await checkRateLimit(req, res, "lms-write", { max: 90, windowMs: 5 * 60 * 1000 });
    if (rl.unavailable) return sendJson(res, 503, { error: "Request limits are temporarily unavailable. Please try again." }, req);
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

          if (key === "supportTickets") {
            continue;
          }
          if (key === "auditEvents" && role !== "admin" && Array.isArray(sanitizedVal)) {
            const existingIds = new Set((lms.auditEvents || []).map((ev) => ev && ev.id).filter(Boolean));
            const newEvents = sanitizedVal
              .filter((ev) => ev && typeof ev === "object" && ev.id && !existingIds.has(ev.id))
              .map((ev) => ({ ...ev, actor: user.name }));
            lms.auditEvents = [...newEvents, ...(lms.auditEvents || [])].slice(0, 500);
            continue;
          }

          if (role === "student" || role === "guest") {
            if (key === "studentProfile" && sanitizedVal && typeof sanitizedVal === "object" && !Array.isArray(sanitizedVal)) {
              lms.studentProfiles = lms.studentProfiles || {};
              lms.studentProfiles[user.id] = {
                name: String(sanitizedVal.name || user.name || ""),
                email: user.email || "",
                phone: String(sanitizedVal.phone || ""),
                city: String(sanitizedVal.city || ""),
                batch: String(sanitizedVal.batch || ""),
              };
            } else if (STUDENT_SCOPED_ARRAYS.has(key) && Array.isArray(sanitizedVal)) {
              const nameKeys = key === "submissions" ? ["student"] : ["studentName"];
              const existingList = lms[key] || [];
              const existingById = new Map();
              const myExistingGraded = [];
              existingList.forEach((item) => {
                if (item && isStudentOwned(item, user, ...nameKeys)) {
                  if (item.id) existingById.set(item.id, item);
                  if (key === "submissions" && item.score !== null && item.score !== undefined) {
                    myExistingGraded.push(item);
                  }
                }
              });
              const othersItems = existingList.filter((item) => !isStudentOwned(item, user, ...nameKeys));

              const isGradedForSameAssignment = (item) =>
                myExistingGraded.some(
                  (g) =>
                    (item.assignmentId && g.assignmentId && item.assignmentId === g.assignmentId) ||
                    (item.assignment && g.assignment && String(item.assignment).toLowerCase() === String(g.assignment).toLowerCase())
                );

              const seenIds = new Set();
              const taggedMine = [];
              for (const item of sanitizedVal) {
                if (!item || typeof item !== "object") continue;
                const prev = item.id ? existingById.get(item.id) : null;
                if (key === "submissions") {
                  if (prev && prev.score !== null && prev.score !== undefined) {
                    // Graded submissions are immutable for students
                    if (prev.id && !seenIds.has(prev.id)) {
                      seenIds.add(prev.id);
                      taggedMine.push(prev);
                    }
                    continue;
                  }
                  if (isGradedForSameAssignment(item)) {
                    // Do not allow replacing a graded submission for the same assignment
                    continue;
                  }
                }
                const base = {
                  ...item,
                  ownerId: user.id,
                  studentEmail: user.email,
                };
                if (key === "enrolments") {
                  base.status = prev ? prev.status : "Pending";
                } else if (key === "submissions") {
                  base.score = null;
                  delete base.feedback;
                } else if (key === "payments") {
                  base.status = prev ? prev.status : "Pending";
                }
                if (base.id) seenIds.add(base.id);
                taggedMine.push(base);
              }

              if (key === "submissions") {
                for (const graded of myExistingGraded) {
                  if (!graded.id || !seenIds.has(graded.id)) {
                    taggedMine.push(graded);
                  }
                }
              }
              lms[key] = [...taggedMine, ...othersItems];
            } else if (key === "supportTickets" && Array.isArray(sanitizedVal)) {
              lms.supportTickets = mergeScopedSupportTickets(lms.supportTickets || [], sanitizedVal, user, role);
            } else if (key === "quizzes" && Array.isArray(sanitizedVal)) {
              const incomingById = new Map();
              sanitizedVal.forEach((qz) => {
                if (qz && typeof qz === "object" && qz.id) incomingById.set(qz.id, qz);
              });
              lms.quizzes = (lms.quizzes || []).map((existingQz) => {
                const upd = incomingById.get(existingQz.id);
                if (!upd) return existingQz;
                return {
                  ...existingQz,
                  ...(upd.score !== undefined ? { score: upd.score } : {}),
                  ...(upd.status === "Completed" ? { status: "Completed" } : {}),
                };
              });
            } else if (key === "notifications" && Array.isArray(sanitizedVal)) {
              const nonStudent = (lms.notifications || []).filter(
                (n) => n && n.role !== "student" && n.role !== "all"
              );
              const existingStudentIds = new Set(
                (lms.notifications || [])
                  .filter((n) => isStudentNotificationVisible(n, user))
                  .map((n) => n.id)
              );
              const readMap = new Map();
              const pushedForOthers = [];
              sanitizedVal.forEach((n) => {
                if (!n || typeof n !== "object" || !n.id) return;
                if (n.role === "student" || n.role === "all") {
                  if (existingStudentIds.has(n.id)) readMap.set(n.id, Boolean(n.unread));
                } else if ((n.role === "faculty" || n.role === "admin") && !nonStudent.some((x) => x.id === n.id)) {
                  pushedForOthers.push(n);
                }
              });
              const updatedStudent = (lms.notifications || [])
                .filter((n) => n && (n.role === "student" || n.role === "all"))
                .filter((n) => !isStudentNotificationVisible(n, user) || readMap.has(n.id))
                .map((n) => (readMap.has(n.id) ? { ...n, unread: readMap.get(n.id) } : n));
              lms.notifications = [...pushedForOthers, ...updatedStudent, ...nonStudent].slice(0, 300);
            }
          } else if (key === "supportTickets" && role !== "admin" && Array.isArray(sanitizedVal)) {
            lms.supportTickets = mergeScopedSupportTickets(lms.supportTickets || [], sanitizedVal, user, role);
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
      db.deletedCourseSlugs = [];
      ensureCoursesCatalog(db);
      db.lms = createInitialLmsState(db);
      await saveDb(db);
      return sendJson(res, 200, { ok: true, lms: db.lms }, req);
    }

    return sendJson(res, 405, { error: "Method not allowed" }, req);
  } catch (err) {
    console.error("LMS API error:", err);
    if (err.status === 503) return sendJson(res, 503, { error: "Service temporarily unavailable. Please try again." }, req);
    return sendJson(res, 500, { error: "Internal server error." }, req);
  }
};
