const { loadDb, saveDb, addActivity } = require("./_lib/store");
const { getSessionUser, readBody, sendJson } = require("./_lib/auth");

module.exports = async function handler(req, res) {
  try {
    const db = await loadDb();

    if (req.method === "GET") {
      return sendJson(res, 200, {
        courses: db.courses || [],
        services: db.services || [],
        categories: db.categories || [],
      });
    }

    const user = getSessionUser(req, db);
    if (!user || user.role !== "admin") {
      return sendJson(res, 403, { error: "Administrator access required." });
    }

    if (req.method === "PUT") {
      const body = await readBody(req);

      if (body.type === "course" && body.course) {
        const idx = (db.courses || []).findIndex((c) => c.slug === body.course.slug);
        if (idx >= 0) db.courses[idx] = { ...db.courses[idx], ...body.course };
        addActivity(db, user, "Updated course", body.course.name || body.course.slug);
      } else if (body.type === "service" && body.service) {
        const idx = (db.services || []).findIndex((s) => s.id === body.service.id);
        if (idx >= 0) db.services[idx] = { ...db.services[idx], ...body.service };
        addActivity(db, user, "Updated service", body.service.title || body.service.id);
      } else if (body.type === "categories" && Array.isArray(body.categories)) {
        db.categories = body.categories.map((c) => String(c).trim()).filter(Boolean);
        addActivity(db, user, "Updated blog categories", `${db.categories.length} categories`);
      } else {
        return sendJson(res, 400, { error: "Invalid content update payload." });
      }

      await saveDb(db);
      return sendJson(res, 200, {
        courses: db.courses,
        services: db.services,
        categories: db.categories,
        message: "Content updated.",
      });
    }

    return sendJson(res, 405, { error: "Method not allowed" });
  } catch (err) {
    console.error("Content API error:", err);
    return sendJson(res, 500, { error: "Internal server error." });
  }
};
