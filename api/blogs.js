const crypto = require("crypto");
const { loadDb, saveDb, addNotification, addActivity } = require("./_lib/store");
const { getSessionUser, readBody, sendJson } = require("./_lib/auth");
const {
  checkRateLimit,
  validateOrigin,
  sanitizePlainText,
  sanitizeUrl,
} = require("./_lib/security");

const archiveCovers = new Map(
  require("./_lib/roshani-archive.json")
    .filter((post) => post.featuredImage)
    .map((post) => [post.id, post])
);

function withArchiveCover(post) {
  const cover = archiveCovers.get(post.id);
  if (!cover || (post.featuredImage && post.featuredImage !== "/assets/images/banner-cad.jpg" &&
      post.featuredImage.replace(/\.(?:png|jpe?g)$/i, ".webp") !== cover.featuredImage)) return post;
  return { ...post, featuredImage: cover.featuredImage, featuredImageAlt: cover.featuredImageAlt };
}

const VALID_STATUSES = new Set([
  "Draft",
  "Pending Review",
  "Approved",
  "Rejected",
  "Revision Requested",
  "Published",
]);

const ALLOWED_AUTHOR_ROLES = new Map([
  ["student", "Student"],
  ["faculty", "Faculty"],
  ["trainer", "Trainer"],
  ["professional", "Professional"],
  ["guest", "Guest"],
  ["guest author", "Guest Author"],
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
  const safe = sanitizeUrl(img, { allowRelative: true, allowDataImage: true, maxLen: 2 * 1024 * 1024 });
  if (!safe) return "/assets/images/banner-cad.jpg";
  if (safe.startsWith("/assets/") || safe.startsWith("https://") || safe.startsWith("http://") || safe.startsWith("data:image/")) {
    return safe;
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
          return sendJson(res, 403, { error: "Administrator access required." }, req);
        }
      } else if (mine) {
        if (!user) return sendJson(res, 401, { error: "Authentication required." }, req);
        list = list.filter((b) => b.authorId === user.id);
      } else if (slug) {
        const found = list.find((b) => b.slug === slug);
        if (!found) return sendJson(res, 404, { error: "Article not found." }, req);
        const canView =
          found.status === "Published" ||
          (user && (user.role === "admin" || found.authorId === user.id));
        if (!canView) return sendJson(res, 404, { error: "Article not found." }, req);
        return sendJson(res, 200, { article: withArchiveCover(found), categories: db.categories || [] }, req);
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

      // Only the unfiltered public listing is identical for every visitor.
      if (!url.search) res.setHeader("Vercel-CDN-Cache-Control", "public, s-maxage=30");
      return sendJson(res, 200, {
        blogs: list.map(withArchiveCover),
        categories: db.categories || [],
      }, req);
    }

    const originCheck = validateOrigin(req);
    if (!originCheck.ok) {
      return sendJson(res, 403, { error: originCheck.error }, req);
    }

    const rl = await checkRateLimit(req, res, "blogs-write", { max: 40, windowMs: 5 * 60 * 1000 });
    if (rl.unavailable) return sendJson(res, 503, { error: "Request limits are temporarily unavailable. Please try again." }, req);
    if (!rl.allowed) {
      return sendJson(res, 429, { error: `Too many requests. Try again in ${rl.retryAfterSeconds}s.` }, req);
    }

    if (!user) {
      return sendJson(res, 401, { error: "Please log in to manage or submit articles." }, req);
    }

    if (req.method === "POST") {
      let body;
      try {
        body = await readBody(req, 3 * 1024 * 1024);
      } catch (parseErr) {
        return sendJson(res, parseErr.message === "Payload too large" ? 413 : 400, { error: parseErr.message }, req);
      }
      const title = sanitizePlainText(body.title, 200);
      const excerpt = sanitizePlainText(body.excerpt, 500);
      const content = sanitizePlainText(body.content, 50000);
      const category = sanitizePlainText(body.category || "Engineering and Technology", 100) || "Engineering and Technology";
      const tags = (Array.isArray(body.tags)
        ? body.tags.map((t) => sanitizePlainText(t, 40)).filter(Boolean)
        : String(body.tags || "")
            .split(",")
            .map((t) => sanitizePlainText(t, 40))
            .filter(Boolean)
      ).slice(0, 15);
      const authorName = sanitizePlainText(body.authorName || user.name, 100) || user.name;
      const requestedAuthorRole = sanitizePlainText(body.authorRole || user.role, 40).toLowerCase();
      const authorRole =
        user.role === "admin"
          ? sanitizePlainText(body.authorRole || user.role, 40) || "Admin"
          : ALLOWED_AUTHOR_ROLES.get(requestedAuthorRole) ||
            (user.role.charAt(0).toUpperCase() + user.role.slice(1));
      const sourceLinks = (Array.isArray(body.sourceLinks)
        ? body.sourceLinks
        : String(body.sourceLinks || "").split(/[\n,]+/)
      )
        .map((l) => sanitizeUrl(l, { allowRelative: false, allowDataImage: false }))
        .filter(Boolean)
        .slice(0, 10);
      const intent = body.status === "Draft" ? "Draft" : "Pending Review";
      const ownershipConfirmed = Boolean(body.ownershipConfirmed);

      if (title.length < 4) return sendJson(res, 400, { error: "Article title must be at least 4 characters." }, req);
      if (intent === "Pending Review") {
        if (excerpt.length < 15) return sendJson(res, 400, { error: "Please add a short description (at least 15 characters)." }, req);
        if (content.length < 60) return sendJson(res, 400, { error: "Main article content must be at least 60 characters." }, req);
        if (!ownershipConfirmed) {
          return sendJson(res, 400, { error: "Please confirm content ownership and permission before submitting." }, req);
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
      }, req);
    }

    if (req.method === "PATCH") {
      let body;
      try {
        body = await readBody(req, 3 * 1024 * 1024);
      } catch (parseErr) {
        return sendJson(res, parseErr.message === "Payload too large" ? 413 : 400, { error: parseErr.message }, req);
      }
      const id = String(body.id || "").trim();
      const article = db.blogs.find((b) => b.id === id);
      if (!article) return sendJson(res, 404, { error: "Article not found." }, req);

      const isAdmin = user.role === "admin";
      const isAuthor = article.authorId === user.id;
      if (!isAdmin && !isAuthor) {
        return sendJson(res, 403, { error: "You do not have permission to modify this article." }, req);
      }

      // Content edits (allowed for Admin anytime, or Author when Draft / Revision Requested / Rejected)
      if (isAdmin || ["Draft", "Revision Requested", "Rejected"].includes(article.status)) {
        if (typeof body.title === "string" && sanitizePlainText(body.title, 200).length >= 4) {
          article.title = sanitizePlainText(body.title, 200);
        }
        if (typeof body.excerpt === "string") article.excerpt = sanitizePlainText(body.excerpt, 500);
        if (typeof body.content === "string") {
          article.content = sanitizePlainText(body.content, 50000);
          article.readingTime = estimateReadingTime(article.content);
        }
        if (typeof body.category === "string" && sanitizePlainText(body.category, 100)) {
          article.category = sanitizePlainText(body.category, 100);
        }
        if (body.tags !== undefined) {
          article.tags = (Array.isArray(body.tags)
            ? body.tags.map((t) => sanitizePlainText(t, 40)).filter(Boolean)
            : String(body.tags)
                .split(",")
                .map((t) => sanitizePlainText(t, 40))
                .filter(Boolean)
          ).slice(0, 15);
        }
        if (body.featuredImage !== undefined) {
          article.featuredImage = sanitizeImage(body.featuredImage);
          delete article.featuredImageAlt;
        }
        if (body.sourceLinks !== undefined) {
          article.sourceLinks = (Array.isArray(body.sourceLinks)
            ? body.sourceLinks
            : String(body.sourceLinks || "").split(/[\n,]+/)
          )
            .map((l) => sanitizeUrl(l, { allowRelative: false, allowDataImage: false }))
            .filter(Boolean)
            .slice(0, 10);
        }
      }

      // Status transitions
      if (body.status && VALID_STATUSES.has(body.status)) {
        if (isAdmin) {
          article.status = body.status;
          if (typeof body.moderationNote === "string") {
            article.moderationNote = sanitizePlainText(body.moderationNote, 500);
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
          if (article.status === "Published" || article.status === "Approved") {
            return sendJson(res, 403, { error: "Published or approved articles cannot be reverted by the author." }, req);
          }
          if (body.status === "Pending Review" && !body.ownershipConfirmed) {
            return sendJson(res, 400, { error: "Please confirm content ownership before submitting." }, req);
          }
          article.status = body.status;
          addActivity(db, user, `Updated submission (${body.status})`, article.title);
        } else {
          return sendJson(res, 403, { error: "Only administrators can approve, reject or publish articles." }, req);
        }
      }

      article.updatedAt = new Date().toISOString();
      await saveDb(db);
      return sendJson(res, 200, { article, message: "Article updated." }, req);
    }

    if (req.method === "DELETE") {
      let id = params.get("id");
      if (!id) {
        try {
          const body = await readBody(req, 16 * 1024);
          id = body && body.id;
        } catch (parseErr) {
          return sendJson(res, parseErr.message === "Payload too large" ? 413 : 400, { error: parseErr.message }, req);
        }
      }
      const idx = db.blogs.findIndex((b) => b.id === id);
      if (idx < 0) return sendJson(res, 404, { error: "Article not found." }, req);

      const article = db.blogs[idx];
      if (user.role !== "admin" && article.authorId !== user.id) {
        return sendJson(res, 403, { error: "You do not have permission to delete this article." }, req);
      }

      db.blogs.splice(idx, 1);
      addActivity(db, user, "Deleted article", article.title);
      await saveDb(db);
      return sendJson(res, 200, { ok: true, message: "Article deleted." }, req);
    }

    return sendJson(res, 405, { error: "Method not allowed" }, req);
  } catch (err) {
    console.error("Blogs API error:", err);
    if (err.status === 503) return sendJson(res, 503, { error: "Service temporarily unavailable. Please try again." }, req);
    return sendJson(res, 500, { error: "Internal server error." }, req);
  }
};
