const crypto = require("crypto");
const { loadDb, saveDb, addNotification, addActivity } = require("./_lib/store");
const { getSessionUser, readBody, sendJson } = require("./_lib/auth");

const VALID_STATUSES = new Set([
  "Draft",
  "Pending Review",
  "Approved",
  "Rejected",
  "Revision Requested",
  "Published",
]);

function slugify(str) {
  return (
    String(str || "article")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 72) || "article"
  );
}

function estimateReadingTime(content) {
  const words = String(content || "").trim().split(/\s+/).filter(Boolean).length;
  const mins = Math.max(1, Math.ceil(words / 180));
  return `${mins} min read`;
}

function sanitizeImage(img) {
  const s = String(img || "").trim();
  if (!s) return "/assets/images/banner-cad.jpg";
  if (s.startsWith("/assets/") || s.startsWith("https://") || s.startsWith("http://")) return s;
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(s) && s.length <= 2 * 1024 * 1024) {
    return s;
  }
  return "/assets/images/banner-cad.jpg";
}

module.exports = async function handler(req, res) {
  try {
    const db = await loadDb();
    const user = getSessionUser(req, db);
    const url = new URL(req.url || "/", "http://localhost");
    const params = url.searchParams;

    if (req.method === "GET") {
      const slug = params.get("slug");
      const category = params.get("category");
      const q = (params.get("q") || "").trim().toLowerCase();
      const mine = params.get("mine") === "1";
      const all = params.get("all") === "1";

      let list = db.blogs || [];

      if (all) {
        if (!user || user.role !== "admin") {
          return sendJson(res, 403, { error: "Administrator access required." });
        }
      } else if (mine) {
        if (!user) return sendJson(res, 401, { error: "Authentication required." });
        list = list.filter((b) => b.authorId === user.id);
      } else if (slug) {
        const found = list.find((b) => b.slug === slug);
        if (!found) return sendJson(res, 404, { error: "Article not found." });
        const canView =
          found.status === "Published" ||
          (user && (user.role === "admin" || found.authorId === user.id));
        if (!canView) return sendJson(res, 404, { error: "Article not found." });
        return sendJson(res, 200, { article: found, categories: db.categories || [] });
      } else {
        // Public view: ONLY Published articles
        list = list.filter((b) => b.status === "Published");
      }

      if (category && category !== "All") {
        list = list.filter((b) => b.category === category);
      }

      if (q) {
        list = list.filter((b) => {
          const hay = [b.title, b.excerpt, b.category, b.authorName, (b.tags || []).join(" ")].join(" ").toLowerCase();
          return hay.includes(q);
        });
      }

      list = list.slice().sort((a, b) => (b.publishedAt || b.updatedAt || b.createdAt).localeCompare(a.publishedAt || a.updatedAt || a.createdAt));

      return sendJson(res, 200, {
        blogs: list,
        categories: db.categories || [],
      });
    }

    if (!user) {
      return sendJson(res, 401, { error: "Please log in to manage or submit articles." });
    }

    if (req.method === "POST") {
      const body = await readBody(req);
      const title = String(body.title || "").trim();
      const excerpt = String(body.excerpt || "").trim();
      const content = String(body.content || "").trim();
      const category = String(body.category || "Engineering and Technology").trim();
      const tags = Array.isArray(body.tags)
        ? body.tags.map((t) => String(t).trim()).filter(Boolean)
        : String(body.tags || "")
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean);
      const authorName = String(body.authorName || user.name).trim() || user.name;
      const authorRole = String(body.authorRole || user.role).trim() || user.role;
      const sourceLinks = Array.isArray(body.sourceLinks)
        ? body.sourceLinks.map((l) => String(l).trim()).filter(Boolean)
        : String(body.sourceLinks || "")
            .split(/[\n,]+/)
            .map((l) => l.trim())
            .filter(Boolean);
      const intent = body.status === "Draft" ? "Draft" : "Pending Review";
      const ownershipConfirmed = Boolean(body.ownershipConfirmed);

      if (title.length < 4) return sendJson(res, 400, { error: "Article title must be at least 4 characters." });
      if (intent === "Pending Review") {
        if (excerpt.length < 15) return sendJson(res, 400, { error: "Please add a short description (at least 15 characters)." });
        if (content.length < 60) return sendJson(res, 400, { error: "Main article content must be at least 60 characters." });
        if (!ownershipConfirmed) {
          return sendJson(res, 400, { error: "Please confirm content ownership and permission before submitting." });
        }
      }

      const now = new Date().toISOString();
      const baseSlug = slugify(title);
      const slug = db.blogs.some((b) => b.slug === baseSlug)
        ? `${baseSlug}-${crypto.randomBytes(2).toString("hex")}`
        : baseSlug;

      const article = {
        id: "blog-" + crypto.randomBytes(6).toString("hex"),
        slug,
        title,
        excerpt: excerpt || content.slice(0, 140),
        content,
        category,
        tags,
        featuredImage: sanitizeImage(body.featuredImage),
        authorId: user.id,
        authorName,
        authorRole: authorRole.charAt(0).toUpperCase() + authorRole.slice(1),
        sourceLinks,
        status: intent,
        moderationNote: "",
        readingTime: estimateReadingTime(content),
        createdAt: now,
        updatedAt: now,
        publishedAt: null,
      };

      db.blogs.unshift(article);

      if (intent === "Pending Review") {
        db.users
          .filter((u) => u.role === "admin")
          .forEach((adm) =>
            addNotification(db, adm.id, "New blog submission", `"${article.title}" submitted by ${article.authorName} is awaiting review.`)
          );
      }

      addActivity(db, user, intent === "Draft" ? "Saved blog draft" : "Submitted blog for review", article.title);
      await saveDb(db);

      return sendJson(res, 201, {
        article,
        message: intent === "Draft" ? "Draft saved." : "Article submitted for editorial review.",
      });
    }

    if (req.method === "PATCH") {
      const body = await readBody(req);
      const id = String(body.id || "").trim();
      const article = db.blogs.find((b) => b.id === id);
      if (!article) return sendJson(res, 404, { error: "Article not found." });

      const isAdmin = user.role === "admin";
      const isAuthor = article.authorId === user.id;
      if (!isAdmin && !isAuthor) {
        return sendJson(res, 403, { error: "You do not have permission to modify this article." });
      }

      // Content edits (allowed for Admin anytime, or Author when Draft / Revision Requested / Rejected)
      if (isAdmin || ["Draft", "Revision Requested", "Rejected"].includes(article.status)) {
        if (typeof body.title === "string" && body.title.trim().length >= 4) article.title = body.title.trim();
        if (typeof body.excerpt === "string") article.excerpt = body.excerpt.trim();
        if (typeof body.content === "string") {
          article.content = body.content.trim();
          article.readingTime = estimateReadingTime(article.content);
        }
        if (typeof body.category === "string" && body.category.trim()) article.category = body.category.trim();
        if (body.tags !== undefined) {
          article.tags = Array.isArray(body.tags)
            ? body.tags.map((t) => String(t).trim()).filter(Boolean)
            : String(body.tags)
                .split(",")
                .map((t) => t.trim())
                .filter(Boolean);
        }
        if (body.featuredImage !== undefined) article.featuredImage = sanitizeImage(body.featuredImage);
      }

      // Status transitions
      if (body.status && VALID_STATUSES.has(body.status)) {
        if (isAdmin) {
          article.status = body.status;
          if (typeof body.moderationNote === "string") {
            article.moderationNote = body.moderationNote.trim();
          }
          if (body.status === "Published" && !article.publishedAt) {
            article.publishedAt = new Date().toISOString();
          }
          addNotification(
            db,
            article.authorId,
            `Article ${body.status}`,
            `Your article "${article.title}" is now marked "${body.status}".${article.moderationNote ? " Note: " + article.moderationNote : ""}`
          );
          addActivity(db, user, `Blog marked ${body.status}`, article.title);
        } else if (isAuthor && (body.status === "Draft" || body.status === "Pending Review")) {
          if (body.status === "Pending Review" && !body.ownershipConfirmed) {
            return sendJson(res, 400, { error: "Please confirm content ownership before submitting." });
          }
          article.status = body.status;
          addActivity(db, user, `Updated submission (${body.status})`, article.title);
        } else {
          return sendJson(res, 403, { error: "Only administrators can approve, reject or publish articles." });
        }
      }

      article.updatedAt = new Date().toISOString();
      await saveDb(db);
      return sendJson(res, 200, { article, message: "Article updated." });
    }

    if (req.method === "DELETE") {
      const id = params.get("id") || (await readBody(req).catch(() => ({}))).id;
      const idx = db.blogs.findIndex((b) => b.id === id);
      if (idx < 0) return sendJson(res, 404, { error: "Article not found." });

      const article = db.blogs[idx];
      if (user.role !== "admin" && article.authorId !== user.id) {
        return sendJson(res, 403, { error: "You do not have permission to delete this article." });
      }

      db.blogs.splice(idx, 1);
      addActivity(db, user, "Deleted article", article.title);
      await saveDb(db);
      return sendJson(res, 200, { ok: true, message: "Article deleted." });
    }

    return sendJson(res, 405, { error: "Method not allowed" });
  } catch (err) {
    console.error("Blogs API error:", err);
    return sendJson(res, 500, { error: "Internal server error." });
  }
};
