const { loadDb, saveDb, addActivity } = require("./_lib/store");
const { getSessionUser, readBody, sendJson } = require("./_lib/auth");
const { checkRateLimit, validateOrigin, sanitizePlainText } = require("./_lib/security");

module.exports = async function handler(req, res) {
  try {
    const db = await loadDb();

    if (req.method === "GET") {
      return sendJson(res, 200, {
        courses: db.courses || [],
        services: db.services || [],
        categories: db.categories || [],
      }, req);
    }

    const originCheck = validateOrigin(req);
    if (!originCheck.ok) return sendJson(res, 403, { error: originCheck.error }, req);

    const user = getSessionUser(req, db);
    if (!user || user.role !== "admin") {
      return sendJson(res, 403, { error: "Administrator access required." }, req);
    }

    const rl = checkRateLimit(req, res, "content-write", { max: 40, windowMs: 5 * 60 * 1000 });
    if (!rl.allowed) {
      return sendJson(res, 429, { error: `Too many requests. Try again in ${rl.retryAfterSeconds}s.` }, req);
    }

    if (req.method === "PUT") {
      let body;
      try {
        body = await readBody(req, 128 * 1024);
      } catch (parseErr) {
        return sendJson(res, parseErr.message === "Payload too large" ? 413 : 400, { error: parseErr.message }, req);
      }

      if (body.type === "course" && body.course && typeof body.course === "object") {
        const idx = (db.courses || []).findIndex((c) => c.slug === body.course.slug);
        if (idx < 0) {
          return sendJson(res, 404, { error: "Course not found." }, req);
        }
        const allowed = {};
        if (typeof body.course.name === "string") allowed.name = sanitizePlainText(body.course.name, 140);
        if (typeof body.course.description === "string") allowed.description = sanitizePlainText(body.course.description, 1000);
        if (typeof body.course.category === "string") allowed.category = sanitizePlainText(body.course.category, 60);
        db.courses[idx] = { ...db.courses[idx], ...allowed };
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

    return sendJson(res, 405, { error: "Method not allowed" }, req);
  } catch (err) {
    console.error("Content API error:", err);
    return sendJson(res, 500, { error: "Internal server error." }, req);
  }
};
