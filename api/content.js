const { loadDb, saveDb, addActivity, ensureCoursesCatalog } = require("./_lib/store");
const { getSessionUser, readBody, sendJson } = require("./_lib/auth");
const { checkRateLimit, validateOrigin, sanitizePlainText, sanitizeUrl } = require("./_lib/security");

const ALLOWED_COURSE_CATEGORIES = new Set(["AEC", "PDM", "Professional"]);

function normalizeCourseCategory(rawCategory) {
  const cat = String(rawCategory || "").trim();
  const low = cat.toLowerCase();
  if (low === "aec" || low.includes("architecture, engineering")) return "AEC";
  if (low === "pdm" || low.includes("product designing and manufacturing")) return "PDM";
  if (low === "professional" || low === "professional courses" || low === "special courses") {
    return "Professional";
  }
  return "";
}

function slugifyCourseName(raw, existingSlugs) {
  const base =
    String(raw || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 70) || `course-${Date.now()}`;
  if (!existingSlugs.has(base)) return base;
  let counter = 2;
  while (existingSlugs.has(`${base}-${counter}`)) counter++;
  return `${base}-${counter}`;
}

function sanitizeTopics(list) {
  if (!Array.isArray(list)) return [];
  return list
    .map((item) => sanitizePlainText(String(item || ""), 40))
    .filter(Boolean)
    .slice(0, 8);
}

function syncCourseToLms(db, courseObj, lmsId) {
  if (!db.lms || typeof db.lms !== "object" || !Array.isArray(db.lms.courses)) return null;
  const targetId = lmsId || `crs-${courseObj.slug}`;
  const idx = db.lms.courses.findIndex(
    (c) =>
      c &&
      (c.id === targetId ||
        (c.slug && c.slug === courseObj.slug) ||
        String(c.title || "").trim().toLowerCase() === courseObj.name.trim().toLowerCase())
  );
  if (idx >= 0) {
    db.lms.courses[idx] = {
      ...db.lms.courses[idx],
      slug: courseObj.slug,
      title: courseObj.name,
      category: courseObj.category,
      subtitle: courseObj.description || "",
      ...(courseObj.batch ? { batch: courseObj.batch } : {}),
      ...(courseObj.instructor ? { instructor: courseObj.instructor } : {}),
      ...(courseObj.coverImage !== undefined ? { coverImage: courseObj.coverImage } : {}),
      ...(Array.isArray(courseObj.topics) ? { topics: courseObj.topics } : {}),
    };
    return db.lms.courses[idx];
  }
  const newLms = {
    id: targetId,
    slug: courseObj.slug,
    title: courseObj.name,
    category: courseObj.category,
    subtitle: courseObj.description || "",
    batch: courseObj.batch || `Batch ${new Date().getFullYear()}`,
    instructor: courseObj.instructor || "Roshani Faculty",
    duration: "",
    ...(courseObj.coverImage ? { coverImage: courseObj.coverImage } : {}),
    ...(Array.isArray(courseObj.topics) && courseObj.topics.length ? { topics: courseObj.topics } : {}),
    learners: 0,
    progress: 0,
    status: "In Progress",
  };
  db.lms.courses.unshift(newLms);
  return newLms;
}

module.exports = async function handler(req, res) {
  try {
    const db = await loadDb();
    ensureCoursesCatalog(db);

    if (req.method === "GET") {
      return sendJson(res, 200, {
        courses: db.courses || [],
        services: db.services || [],
        categories: db.categories || [],
        deletedCourseSlugs: db.deletedCourseSlugs || [],
      }, req);
    }

    const originCheck = validateOrigin(req);
    if (!originCheck.ok) return sendJson(res, 403, { error: originCheck.error }, req);

    const user = getSessionUser(req, db);
    if (!user || user.role !== "admin") {
      return sendJson(res, 403, { error: "Administrator access required." }, req);
    }

    const rl = await checkRateLimit(req, res, "content-write", { max: 40, windowMs: 5 * 60 * 1000 });
    if (rl.unavailable) return sendJson(res, 503, { error: "Request limits are temporarily unavailable. Please try again." }, req);
    if (!rl.allowed) {
      return sendJson(res, 429, { error: `Too many requests. Try again in ${rl.retryAfterSeconds}s.` }, req);
    }

    if (req.method === "POST") {
      let body;
      try {
        body = await readBody(req, 3 * 1024 * 1024);
      } catch (parseErr) {
        return sendJson(res, parseErr.message === "Payload too large" ? 413 : 400, { error: parseErr.message }, req);
      }

      const raw = body.course && typeof body.course === "object" ? body.course : body;
      const name = sanitizePlainText(raw.name || raw.title || "", 140);
      const normalizedCat = normalizeCourseCategory(raw.category);
      if (name.length < 2) {
        return sendJson(res, 400, { error: "Course title must be at least 2 characters." }, req);
      }
      if (!ALLOWED_COURSE_CATEGORIES.has(normalizedCat)) {
        return sendJson(res, 400, { error: "Select a valid category: AEC, PDM, or Professional." }, req);
      }

      db.courses = Array.isArray(db.courses) ? db.courses : [];
      const existingSlugs = new Set(db.courses.map((c) => c && c.slug).filter(Boolean));
      const requestedSlug = raw.slug ? sanitizePlainText(raw.slug, 80).toLowerCase().replace(/[^a-z0-9-]+/g, "-") : "";
      const slug = requestedSlug && !existingSlugs.has(requestedSlug) ? requestedSlug : slugifyCourseName(name, existingSlugs);
      const description = sanitizePlainText(raw.description || raw.subtitle || "", 1000);
      const coverImage = raw.coverImage
        ? sanitizeUrl(raw.coverImage, { allowRelative: true, allowDataImage: true, maxLen: 2 * 1024 * 1024 })
        : "";
      const topics = sanitizeTopics(raw.topics);
      const batch = sanitizePlainText(raw.batch || "", 120);
      const instructor = sanitizePlainText(raw.instructor || "", 100);
      const cleanId = sanitizePlainText(raw.id || "", 100) || `crs-${slug}`;

      const created = {
        slug,
        name,
        category: normalizedCat,
        description,
        topics: topics.length ? topics : [normalizedCat],
        modules: Array.isArray(raw.modules) && raw.modules.length ? sanitizeTopics(raw.modules) : [description || `${name} fundamentals`],
        ...(coverImage ? { coverImage } : {}),
        ...(batch ? { batch } : {}),
        ...(instructor ? { instructor } : {}),
      };

      db.courses.unshift(created);
      if (Array.isArray(db.deletedCourseSlugs)) {
        db.deletedCourseSlugs = db.deletedCourseSlugs.filter(
          (s) => String(s || "").toLowerCase() !== slug.toLowerCase()
        );
      }
      const lmsCourse = syncCourseToLms(db, created, cleanId);
      addActivity(db, user, "Created course", `${name} (${normalizedCat})`);
      await saveDb(db);

      return sendJson(res, 201, {
        course: created,
        lmsCourse,
        courses: db.courses,
        message: "Course created.",
      }, req);
    }

    if (req.method === "PUT") {
      let body;
      try {
        body = await readBody(req, 3 * 1024 * 1024);
      } catch (parseErr) {
        return sendJson(res, parseErr.message === "Payload too large" ? 413 : 400, { error: parseErr.message }, req);
      }

      if (body.type === "course" && body.course && typeof body.course === "object") {
        const targetSlug = sanitizePlainText(body.course.slug || "", 100);
        const targetId = sanitizePlainText(body.course.id || "", 100);
        const idx = (db.courses || []).findIndex(
          (c) =>
            (targetSlug && c.slug === targetSlug) ||
            (targetId && `crs-${c.slug}` === targetId)
        );
        if (idx < 0) {
          return sendJson(res, 404, { error: "Course not found." }, req);
        }
        const allowed = {};
        if (typeof body.course.name === "string") allowed.name = sanitizePlainText(body.course.name, 140);
        if (typeof body.course.description === "string") allowed.description = sanitizePlainText(body.course.description, 1000);
        if (typeof body.course.category === "string") {
          const normCat = normalizeCourseCategory(body.course.category);
          allowed.category = normCat || sanitizePlainText(body.course.category, 60);
        }
        if (body.course.coverImage !== undefined) {
          allowed.coverImage = body.course.coverImage
            ? sanitizeUrl(body.course.coverImage, { allowRelative: true, allowDataImage: true, maxLen: 2 * 1024 * 1024 })
            : "";
        }
        if (Array.isArray(body.course.topics)) {
          allowed.topics = sanitizeTopics(body.course.topics);
        }
        if (typeof body.course.batch === "string") allowed.batch = sanitizePlainText(body.course.batch, 120);
        if (typeof body.course.instructor === "string") allowed.instructor = sanitizePlainText(body.course.instructor, 100);

        db.courses[idx] = { ...db.courses[idx], ...allowed };
        syncCourseToLms(db, db.courses[idx], targetId || `crs-${db.courses[idx].slug}`);
        addActivity(db, user, "Updated course", sanitizePlainText(body.course.name || body.course.slug, 100));
      } else if (body.type === "service" && body.service && typeof body.service === "object") {
        const idx = (db.services || []).findIndex((s) => s.id === body.service.id);
        if (idx < 0) {
          return sendJson(res, 404, { error: "Service not found." }, req);
        }
        const allowed = {};
        if (typeof body.service.title === "string") allowed.title = sanitizePlainText(body.service.title, 140);
        if (typeof body.service.description === "string") allowed.description = sanitizePlainText(body.service.description, 1000);
        if (typeof body.service.tag === "string") allowed.tag = sanitizePlainText(body.service.tag, 60);
        db.services[idx] = { ...db.services[idx], ...allowed };
        addActivity(db, user, "Updated service", sanitizePlainText(body.service.title || body.service.id, 100));
      } else if (body.type === "categories" && Array.isArray(body.categories)) {
        db.categories = body.categories.map((c) => sanitizePlainText(c, 80)).filter(Boolean).slice(0, 50);
        addActivity(db, user, "Updated blog categories", `${db.categories.length} categories`);
      } else {
        return sendJson(res, 400, { error: "Invalid content update payload." }, req);
      }

      await saveDb(db);
      return sendJson(res, 200, {
        courses: db.courses,
        services: db.services,
        categories: db.categories,
        message: "Content updated.",
      }, req);
    }

    if (req.method === "DELETE") {
      const url = new URL(req.url || "/", "http://localhost");
      const slugParam = sanitizePlainText(url.searchParams.get("slug") || "", 120);
      const idParam = sanitizePlainText(url.searchParams.get("id") || "", 120);
      const normalizedIdSlug = idParam.startsWith("crs-") ? idParam.slice(4) : idParam;
      const targetSlug = slugParam || normalizedIdSlug;
      if (!targetSlug) {
        return sendJson(res, 400, { error: "Course slug or ID required." }, req);
      }

      db.courses = Array.isArray(db.courses) ? db.courses : [];
      const prevLen = db.courses.length;
      db.courses = db.courses.filter((c) => c && c.slug !== targetSlug);

      db.deletedCourseSlugs = Array.isArray(db.deletedCourseSlugs) ? db.deletedCourseSlugs : [];
      if (!db.deletedCourseSlugs.includes(targetSlug)) {
        db.deletedCourseSlugs.unshift(targetSlug);
        if (db.deletedCourseSlugs.length > 500) db.deletedCourseSlugs.length = 500;
      }

      if (db.lms && Array.isArray(db.lms.courses)) {
        db.lms.courses = db.lms.courses.filter(
          (c) => c && c.id !== idParam && c.id !== `crs-${targetSlug}` && c.slug !== targetSlug
        );
      }

      if (db.courses.length === prevLen && !idParam) {
        return sendJson(res, 404, { error: "Course not found." }, req);
      }

      addActivity(db, user, "Deleted course", targetSlug);
      await saveDb(db);
      return sendJson(res, 200, { ok: true, courses: db.courses, message: "Course deleted." }, req);
    }

    return sendJson(res, 405, { error: "Method not allowed" }, req);
  } catch (err) {
    console.error("Content API error:", err);
    if (err.status === 503) return sendJson(res, 503, { error: "Service temporarily unavailable. Please try again." }, req);
    return sendJson(res, 500, { error: "Internal server error." }, req);
  }
};
