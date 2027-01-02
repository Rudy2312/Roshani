/**
 * Roshani Technologies – Public Blogs Section & Editorial Reader
 */

(function (RT) {
  "use strict";

  const { $, $$, escapeHtml } = RT;

  let cachedBlogs = [];
  let cachedCategories = [];
  let activeCategory = "All";
  let searchQuery = "";
  const BARODA_BLOG_SLUG = "baroda-heritage-innovation-dreams";
  const BARODA_REEL_URL =
    "https://www.instagram.com/reel/DKoR7W_TDe3/?utm_source=ig_web_copy_link&amp;igsh=MWJ2bmp0aDRsYzB5bA==";

  function renderBlogText(value) {
    const text = String(value || "");
    const links = /(?<![\w@./-])(?:https?:\/\/)?(?:www\.)?roshani\.net(?:[/?#][^\s<>"'()\[\]]*)?(?=$|[\s<>"'()\[\],;!?]|\.(?![\w-]))/gi;
    let html = "";
    let offset = 0;
    for (const match of text.matchAll(links)) {
      const label = match[0].replace(/[.,;!?:]+$/, "");
      const href = /^https?:\/\//i.test(label) ? label : `https://${label}`;
      const before = text.slice(offset, match.index);
      offset = match.index + label.length;
      const joinLabel = /\bJOIN NOW[ \t]*\([ \t]*$/i.exec(before);
      const closing = /^[ \t]*\)/.exec(text.slice(offset));
      if (joinLabel && closing) {
        html += escapeHtml(before.slice(0, joinLabel.index));
        html += `<a class="blog-join-link" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">JOIN NOW</a>`;
        offset += closing[0].length;
      } else {
        html += escapeHtml(before);
        html += `<a href="${escapeHtml(href)}">${escapeHtml(label)}</a>`;
      }
    }
    return html + escapeHtml(text.slice(offset));
  }

  function renderArticleContent(article) {
    let content = String(article.content || "");
    if (article.slug !== BARODA_BLOG_SLUG) return renderBlogText(content);

    content = content.replace(/[\p{Extended_Pictographic}\uFE0F\u200D\u20E3]/gu, "");
    const linkToken = "__BARODA_REEL_LINK__";
    content = content.replace(
      /Watch Now:\s*https:\/\/www\.instagram\.com\/reel\/[^\s]+|Watch Now/i,
      linkToken
    );
    const safeContent = renderBlogText(content);
    const reelLink = `<a href="${BARODA_REEL_URL}" target="_blank" rel="noopener noreferrer">Watch Now</a>`;
    return safeContent.includes(linkToken)
      ? safeContent.replace(linkToken, reelLink)
      : `${safeContent}\n\n${reelLink}`;
  }

  function formatDate(iso) {
    if (!iso) return "";
    try {
      return new Date(iso).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    } catch {
      return "";
    }
  }

  async function fetchPublicBlogs() {
    try {
      const res = await fetch("/api/blogs");
      if (!res.ok) throw new Error("Failed to load blogs");
      const data = await res.json();
      cachedBlogs = data.blogs || [];
      cachedCategories = data.categories || [];
      renderBlogsSection();
      renderHomeFeaturedBlogs();
    } catch (err) {
      const root = $("#blogsRoot");
      if (root) {
        root.innerHTML = `<p style="color:var(--mu)">Unable to load articles right now. Please refresh.</p>`;
      }
    }
  }

  const coverWidths = new Map([
    ["/assets/images/baroda-heritage.webp", 1280],
    ["/assets/images/hero-bim.webp", 780],
    ["/assets/images/nata.webp", 1280],
    ["/assets/images/manjalpur-opening-soon.webp", 1280],
    ["/assets/images/welcome_blog.webp", 1280],
  ]);

  function blogCover(post, placement) {
    const src = post.featuredImage || "/assets/images/banner-cad.webp";
    const width = coverWidths.get(src);
    const thumb = width ? src.replace(".webp", "-480.webp") : src;
    const card = placement === "card";
    const article = placement === "article";
    const sizes = article ? "(max-width: 900px) 100vw, 900px" : "(max-width: 820px) 100vw, 600px";
    const responsive = width && !card
      ? ` srcset="${thumb} 480w, ${src} ${width}w" sizes="${sizes}"`
      : "";
    const visible = article || (!card && (location.pathname.replace(/\/$/, "") === "/blogs" || location.hash === "#blogs"));
    return `<img${article ? ' class="hero-img"' : ""} src="${escapeHtml(card ? thumb : src)}"${responsive}
      alt="${escapeHtml(post.featuredImageAlt || post.title)}" decoding="async"
      ${visible ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"'}>`;
  }

  function renderHomeFeaturedBlogs() {
    const homeBox = $("#homeFeaturedBlogs");
    if (!homeBox || !cachedBlogs.length) return;
    const top3 = cachedBlogs.slice(0, 3);
    homeBox.innerHTML = `
      <div class="row" style="margin-bottom:18px">
        <div>
          <div class="eyebrow" style="margin-bottom:6px">Featured Engineering Articles</div>
          <h3 style="font-size:1.6rem">Latest from Roshani Blogs</h3>
        </div>
        <a class="btn" href="/blogs" data-route="/blogs">View All Articles →</a>
      </div>
      <div class="blog-grid">
        ${top3
          .map(
            (b) => `<article class="blog-card">
              ${blogCover(b, "card")}
              <div class="blog-card-body">
                <div class="blog-meta">
                  <span>${escapeHtml(b.category)}</span>
                  <span>·</span>
                  <span>${escapeHtml(b.readingTime || "4 min read")}</span>
                </div>
                <h4 style="margin:0;font-size:1.15rem">${escapeHtml(b.title)}</h4>
                <p style="color:var(--mu);margin:0;font-size:.9rem">${renderBlogText(b.excerpt)}</p>
                <a class="btn" href="/blogs/${escapeHtml(b.slug)}" data-route="/blogs/${escapeHtml(b.slug)}" style="margin-top:auto;align-self:flex-start">Read →</a>
              </div>
            </article>`
          )
          .join("")}
      </div>
    `;
  }

  function getFilteredBlogs() {
    return cachedBlogs.filter((b) => {
      const matchCat = activeCategory === "All" || b.category === activeCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchQ =
        !q ||
        [b.title, b.excerpt, b.category, b.authorName, (b.tags || []).join(" ")]
          .join(" ")
          .toLowerCase()
          .includes(q);
      return matchCat && matchQ;
    });
  }

  function renderBlogsSection() {
    const root = $("#blogsRoot");
    if (!root) return;

    const list = getFilteredBlogs();
    const featured = list[0];
    const rest = list.slice(1);
    const cats = ["All", ...cachedCategories];

    const featuredHtml = featured
      ? `<article class="blog-featured">
          ${blogCover(featured, "featured")}
          <div class="blog-featured-body">
            <div class="blog-meta">
              <span class="role-pill">Featured</span>
              <span>${escapeHtml(featured.category)}</span>
              <span>·</span>
              <span>${escapeHtml(featured.readingTime || "4 min read")}</span>
            </div>
            <h3 style="font-size:clamp(1.45rem,3vw,2.1rem)">${escapeHtml(featured.title)}</h3>
            <p style="color:var(--mu);margin:0">${renderBlogText(featured.excerpt)}</p>
            <div class="blog-meta">
              <strong>${escapeHtml(featured.authorName)}</strong>
              <span class="role-pill">${escapeHtml(featured.authorRole || "Contributor")}</span>
              <span>${formatDate(featured.publishedAt || featured.createdAt)}</span>
            </div>
            <div class="tp">${(featured.tags || []).map((t) => `<span>${escapeHtml(t)}</span>`).join("")}</div>
            <div style="margin-top:6px">
              <a class="btn p" href="/blogs/${escapeHtml(featured.slug)}" data-route="/blogs/${escapeHtml(featured.slug)}">Read Article →</a>
            </div>
          </div>
        </article>`
      : "";

    const gridHtml = rest.length
      ? `<div class="blog-grid">
          ${rest
            .map(
              (b) => `<article class="blog-card">
                ${blogCover(b, "card")}
                <div class="blog-card-body">
                  <div class="blog-meta">
                    <span>${escapeHtml(b.category)}</span>
                    <span>·</span>
                    <span>${escapeHtml(b.readingTime || "3 min read")}</span>
                  </div>
                  <h3 style="font-size:1.25rem">${escapeHtml(b.title)}</h3>
                  <p style="color:var(--mu);margin:0;font-size:.92rem">${renderBlogText(b.excerpt)}</p>
                  <div class="blog-meta" style="margin-top:auto">
                    <strong>${escapeHtml(b.authorName)}</strong>
                    <span class="role-pill">${escapeHtml(b.authorRole || "Author")}</span>
                    <span>${formatDate(b.publishedAt || b.createdAt)}</span>
                  </div>
                  <div class="tp">${(b.tags || []).slice(0, 3).map((t) => `<span>${escapeHtml(t)}</span>`).join("")}</div>
                  <a class="btn" href="/blogs/${escapeHtml(b.slug)}" data-route="/blogs/${escapeHtml(b.slug)}" style="margin-top:6px;align-self:flex-start">Read more →</a>
                </div>
              </article>`
            )
            .join("")}
        </div>`
      : !featured
      ? `<p style="color:var(--mu)">No published articles match your filter.</p>`
      : "";

    root.innerHTML = `
      <div class="blog-head">
        <div>
          <div class="eyebrow">Knowledge &amp; Editorial</div>
          <h2 class="rv in">Engineering Blogs.</h2>
          <p style="color:var(--mu);max-width:56ch;margin:10px 0 0">Articles on CAD, BIM, product design, industrial automation and engineering careers contributed by faculty, trainers, students and industry professionals.</p>
        </div>
      </div>

      <div class="chips" id="blogCats" style="margin:24px 0 14px">
        ${cats
          .map(
            (c) =>
              `<button class="chip${c === activeCategory ? " a" : ""}" type="button" data-bc="${escapeHtml(c)}">${escapeHtml(c)}</button>`
          )
          .join("")}
      </div>

      <div class="tools" style="grid-template-columns:2fr 1fr;margin-bottom:24px">
        <input id="blogSearch" type="search" value="${escapeHtml(searchQuery)}" placeholder="Search articles, topics, authors or tags…" aria-label="Search blogs">
        <div style="display:flex;align-items:center;color:var(--mu)">${list.length} published article(s)</div>
      </div>

      ${featuredHtml}
      ${gridHtml}
    `;

    const catsEl = $("#blogCats");
    if (catsEl) {
      catsEl.onclick = (e) => {
        const btn = e.target.closest("[data-bc]");
        if (!btn) return;
        activeCategory = btn.dataset.bc;
        renderBlogsSection();
      };
    }

    const searchEl = $("#blogSearch");
    if (searchEl) {
      searchEl.oninput = (e) => {
        searchQuery = e.target.value;
        renderBlogsSection();
        const restored = $("#blogSearch");
        if (restored) {
          restored.focus();
          restored.setSelectionRange(restored.value.length, restored.value.length);
        }
      };
    }

  }

  RT.renderBlogDetail = async function (slug) {
    const container = $("#bdc");
    if (!container) return;

    let article = cachedBlogs.find((b) => b.slug === slug);
    if (!article) {
      try {
        const res = await fetch(`/api/blogs?slug=${encodeURIComponent(slug)}`);
        if (res.ok) {
          const data = await res.json();
          article = data.article;
        }
      } catch {
        // Handled below
      }
    }

    if (!article) {
      container.innerHTML = `<a href="/blogs" data-route="/blogs" class="btn">← Back to Blogs</a><p style="margin-top:24px;color:var(--mu)">Article not found or not yet published.</p>`;
      return;
    }

    const related = cachedBlogs
      .filter((b) => b.slug !== article.slug && (b.category === article.category || (b.tags || []).some((t) => (article.tags || []).includes(t))))
      .slice(0, 3);

    const relatedHtml = related.length
      ? `<div style="margin-top:48px;padding-top:28px;border-top:1px solid var(--ln)">
          <h3 style="margin-bottom:18px">Related Articles</h3>
          <div class="blog-grid">
            ${related
              .map(
                (r) => `<article class="blog-card">
                  ${blogCover(r, "card")}
                  <div class="blog-card-body">
                    <small style="color:var(--or)">${escapeHtml(r.category)}</small>
                    <h4 style="margin:0;font-size:1.15rem">${escapeHtml(r.title)}</h4>
                    <a class="btn" href="/blogs/${escapeHtml(r.slug)}" data-route="/blogs/${escapeHtml(r.slug)}" style="margin-top:auto;align-self:flex-start">Read →</a>
                  </div>
                </article>`
              )
              .join("")}
          </div>
        </div>`
      : "";

    container.innerHTML = `
      <article class="blog-article">
        <a href="/blogs" data-route="/blogs" class="btn">← Back to Blogs</a>
        <div class="eyebrow" style="margin-top:32px">${escapeHtml(article.category)}</div>
        <h2 style="background:none;color:var(--tx);-webkit-text-fill-color:initial;font-size:clamp(2rem,4.5vw,3.4rem);margin-bottom:16px">${escapeHtml(article.title)}</h2>
        <div class="blog-meta" style="margin-bottom:18px">
          <strong>${escapeHtml(article.authorName)}</strong>
          <span class="role-pill">${escapeHtml(article.authorRole || "Contributor")}</span>
          <span>·</span>
          <span>${formatDate(article.publishedAt || article.createdAt)}</span>
          <span>·</span>
          <span>${escapeHtml(article.readingTime || "4 min read")}</span>
        </div>
        ${blogCover(article, "article")}
        <p style="font-size:1.18rem;color:var(--mu);margin-bottom:24px">${renderBlogText(article.excerpt)}</p>
        <div class="blog-prose">${renderArticleContent(article)}</div>
        <div class="tp" style="margin-top:24px">${(article.tags || []).map((t) => `<span>${escapeHtml(t)}</span>`).join("")}</div>
        ${relatedHtml}
      </article>
    `;
    document.title = `${article.title} – Roshani Technologies Blog`;
  };

  function setNewsletterStatus(el, text, tone) {
    if (!el) return;
    el.textContent = text || "";
    el.className = "blog-nl-status" + (tone ? " is-" + tone : "");
  }

  function initNewsletterForm() {
    const form = document.getElementById("blogNewsletterForm");
    if (!form || form.dataset.bound === "1") return;
    form.dataset.bound = "1";

    const nameInput = document.getElementById("blogNewsletterName");
    const emailInput = document.getElementById("blogNewsletterEmail");
    const submitBtn = document.getElementById("blogNewsletterSubmit");
    const statusEl = document.getElementById("blogNewsletterStatus");
    const defaultBtnText = submitBtn ? submitBtn.textContent : "Join Newsletter →";

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = String(emailInput ? emailInput.value : "").trim();
      const name = String(nameInput ? nameInput.value : "").trim();

      if (!/^\S+@\S+\.\S+$/.test(email)) {
        setNewsletterStatus(statusEl, "Please enter a valid email address.", "error");
        if (emailInput) emailInput.focus();
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Subscribing...";
      }
      setNewsletterStatus(statusEl, "", "");

      try {
        const res = await fetch("/api/enquiries", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "newsletter",
            data: {
              email,
              name,
              source: "blogs",
              subject: "Roshani Newsletter Subscription",
              service: "Newsletter",
            },
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setNewsletterStatus(statusEl, data.error || "Unable to subscribe right now. Please try again.", "error");
          return;
        }
        if (data.alreadySubscribed) {
          setNewsletterStatus(statusEl, data.message || "You are already subscribed to Roshani updates.", "info");
          return;
        }
        form.reset();
        setNewsletterStatus(
          statusEl,
          data.message || "Subscribed! You will now receive all emails and updates from Roshani Technologies.",
          "success"
        );
      } catch {
        setNewsletterStatus(statusEl, "Network error. Please check your connection and try again.", "error");
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = defaultBtnText;
        }
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initNewsletterForm);
  } else {
    initNewsletterForm();
  }

  RT.initNewsletterForm = initNewsletterForm;
  RT.refreshBlogs = fetchPublicBlogs;
  RT.initBlogs = function () {
    initNewsletterForm();
    return fetchPublicBlogs();
  };
})(window.RT);
