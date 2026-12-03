/**
 * Roshani Technologies – Full Role-Based Dashboard (Student, Faculty, Trainer, Guest, Admin)
 */

(function (RT) {
  "use strict";

  const { $, COURSES, SERVICES, escapeHtml } = RT;

  let activeTab = "overview";
  let dashData = {
    myBlogs: [],
    allBlogs: [],
    categories: [],
    notifications: [],
    activity: [],
    adminData: null,
    editingArticle: null,
    adminEditArticle: null,
  };

  let localModulesState;
  try {
    localModulesState = JSON.parse(localStorage.getItem("rp")) || {};
  } catch {
    localModulesState = {};
  }
  localModulesState.enr = localModulesState.enr || {};
  localModulesState.mod = localModulesState.mod || {};
  RT.portalState = localModulesState;

  RT.setDashboardTab = function (tab) {
    activeTab = tab;
  };

  function getTabsForRole(role) {
    const base = [
      ["overview", "Overview", "▦"],
      ["write", "Write Article", "✎"],
      ["myblogs", "My Submissions", "◧"],
      ["catalog", "Services & Courses", "◈"],
      ["notifications", "Notifications", "✉"],
      ["profile", "Profile & Settings", "☺"],
    ];

    if (role === "student" || role === "faculty" || role === "trainer") {
      base.splice(4, 0, ["modules", "Course Modules", "✓"]);
    }

    if (role === "admin") {
      base.push(
        ["moderation", "Blog Moderation", "⚑"],
        ["users", "User Management", "☰"],
        ["manage-content", "Courses & Services", "⚙"],
        ["analytics", "Analytics & Enquiries", "◔"]
      );
    }

    return base;
  }

  async function loadDashboardData() {
    const user = RT.currentUser;
    if (!user) return;

    const tasks = [
      fetch("/api/blogs?mine=1").then((r) => r.json()).catch(() => ({ blogs: [], categories: [] })),
      fetch("/api/profile").then((r) => r.json()).catch(() => ({ notifications: [], activity: [] })),
    ];

    if (user.role === "admin") {
      tasks.push(
        fetch("/api/blogs?all=1").then((r) => r.json()).catch(() => ({ blogs: [] })),
        fetch("/api/admin").then((r) => r.json()).catch(() => null)
      );
    }

    const [mineRes, profRes, allRes, admRes] = await Promise.all(tasks);
    dashData.myBlogs = mineRes.blogs || [];
    dashData.categories = mineRes.categories || [];
    dashData.notifications = profRes.notifications || [];
    dashData.activity = profRes.activity || [];
    if (profRes.user) RT.currentUser = profRes.user;
    if (allRes) dashData.allBlogs = allRes.blogs || [];
    if (admRes) dashData.adminData = admRes;
  }

  function statusBadge(status) {
    const cls = String(status || "Draft").split(" ")[0];
    return `<span class="st-badge ${escapeHtml(cls)}">${escapeHtml(status)}</span>`;
  }

  function renderOverview(user) {
    const unread = dashData.notifications.filter((n) => !n.read).length;
    const drafts = dashData.myBlogs.filter((b) => b.status === "Draft").length;
    const pending = dashData.myBlogs.filter((b) => b.status === "Pending Review").length;
    const published = dashData.myBlogs.filter((b) => b.status === "Published").length;

    const verifyBanner = !user.verified
      ? `<div class="cardp" style="border-color:var(--or)">
          <h3>Verify your email address</h3>
          <p style="color:var(--mu);margin:0 0 10px">Verify your account to confirm authorship on submitted articles.</p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
            <input id="dashVerifyCode" placeholder="Enter 6-character code" style="max-width:220px;margin:0">
            <button class="btn p" type="button" data-dash="verify-code">Verify</button>
            <button class="btn" type="button" data-dash="resend-code">Get New Code</button>
          </div>
          <div id="dashVerifyMsg" style="margin-top:8px;font-size:.85rem;color:var(--or)"></div>
        </div>`
      : "";

    const quickActions = `
      <div class="cardp">
        <h3>Quick actions</h3>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <button class="btn p" type="button" data-tab="write">Write &amp; Submit Article</button>
          <a class="btn" href="#services">Browse Services &amp; Courses</a>
          <a class="btn" href="#blogs">Read Public Blogs</a>
          ${user.role === "admin" ? `<button class="btn" type="button" data-tab="moderation">Review Moderation Queue</button>` : ""}
        </div>
      </div>
    `;

    const activityHtml = dashData.activity.length
      ? dashData.activity
          .slice(0, 6)
          .map((a) => `<div class="dm"><b>${new Date(a.createdAt).toLocaleDateString()}</b><span>${escapeHtml(a.action)} · ${escapeHtml(a.detail)}</span></div>`)
          .join("")
      : `<p style="color:var(--mu)">No recent activity recorded.</p>`;

    return `
      <h3 class="ph">Welcome, ${escapeHtml(user.name)}</h3>
      ${verifyBanner}
      <div class="sg">
        <div class="cardp stc"><b>${drafts}</b><span>Draft articles</span></div>
        <div class="cardp stc"><b>${pending}</b><span>Pending review</span></div>
        <div class="cardp stc"><b>${published}</b><span>Published articles</span></div>
        <div class="cardp stc"><b>${unread}</b><span>Unread notifications</span></div>
      </div>
      ${quickActions}
      <div class="cardp">
        <h3>Recent activity</h3>
        ${activityHtml}
      </div>
    `;
  }

  function renderWriteTab(user) {
    const art = dashData.editingArticle || {};
    const cats = dashData.categories.length
      ? dashData.categories
      : ["Engineering and Technology", "CAD / CAM / CAE", "BIM and Architecture"];

    return `
      <h3 class="ph">${art.id ? "Edit Article" : "Write &amp; Submit an Article"}</h3>
      <div class="cardp">
        <form id="blogSubmitForm" style="display:grid;gap:12px">
          <input type="hidden" name="id" value="${escapeHtml(art.id || "")}">
          <label><strong>Article title*</strong>
            <input name="title" value="${escapeHtml(art.title || "")}" placeholder="Clear, descriptive engineering headline">
          </label>
          <label><strong>Short description / excerpt*</strong>
            <textarea name="excerpt" rows="2" placeholder="One or two sentences summarising the article">${escapeHtml(art.excerpt || "")}</textarea>
          </label>
          <div class="fr">
            <label><strong>Category</strong>
              <select name="category">
                ${cats.map((c) => `<option value="${escapeHtml(c)}" ${art.category === c ? "selected" : ""}>${escapeHtml(c)}</option>`).join("")}
              </select>
            </label>
            <label><strong>Author role</strong>
              <select name="authorRole">
                ${["Student", "Faculty", "Trainer", "Professional", "Guest Author"]
                  .map((r) => `<option ${String(art.authorRole || user.role).toLowerCase() === r.toLowerCase() ? "selected" : ""}>${r}</option>`)
                  .join("")}
              </select>
            </label>
          </div>
          <div class="fr">
            <label><strong>Author name</strong>
              <input name="authorName" value="${escapeHtml(art.authorName || user.name)}">
            </label>
            <label><strong>Tags (comma-separated)</strong>
              <input name="tags" value="${escapeHtml((art.tags || []).join(", "))}" placeholder="AutoCAD, BIM, Automation">
            </label>
          </div>
          <label><strong>Featured image upload (optional)</strong>
            <input type="file" id="blogImageFile" accept="image/png,image/jpeg,image/webp">
            <input type="hidden" name="featuredImage" id="blogImageData" value="${escapeHtml(art.featuredImage || "/assets/images/banner-cad.jpg")}">
          </label>
          <label><strong>Main article content*</strong>
            <textarea name="content" rows="8" placeholder="Write clear, practical engineering insights…">${escapeHtml(art.content || "")}</textarea>
          </label>
          <label><strong>Relevant source links (optional, comma or newline separated)</strong>
            <textarea name="sourceLinks" rows="2" placeholder="https://roshani.net/">${escapeHtml((art.sourceLinks || []).join("\n"))}</textarea>
          </label>
          <label class="cn">
            <input type="checkbox" name="ownershipConfirmed" ${art.id ? "checked" : ""}>
            I confirm that this submission is my original work or used with permission, and does not infringe copyright.
          </label>
          <div id="blogFormMsg" style="font-size:.88rem;color:var(--or)"></div>
          <div style="display:flex;gap:10px;flex-wrap:wrap">
            <button class="btn" type="button" id="saveDraftBtn">Save as Draft</button>
            <button class="btn p" type="submit">Submit for Review →</button>
            ${art.id ? `<button class="btn" type="button" id="cancelEditBtn">Cancel Edit</button>` : ""}
          </div>
        </form>
      </div>
    `;
  }

  function renderMyBlogsTab() {
    if (!dashData.myBlogs.length) {
      return `<h3 class="ph">My Submissions</h3><div class="cardp"><p style="color:var(--mu)">You have not created any drafts or submissions yet.</p><button class="btn p" type="button" data-tab="write">Write your first article</button></div>`;
    }

    return `
      <h3 class="ph">My Submissions (${dashData.myBlogs.length})</h3>
      ${dashData.myBlogs
        .map(
          (b) => `<div class="cardp">
            <div class="row">
              <div>
                <small style="color:var(--or)">${escapeHtml(b.category)}</small>
                <h3 style="margin:4px 0">${escapeHtml(b.title)}</h3>
              </div>
              ${statusBadge(b.status)}
            </div>
            <p style="color:var(--mu);margin:8px 0">${escapeHtml(b.excerpt)}</p>
            ${b.moderationNote ? `<p class="note"><strong>Reviewer feedback:</strong> ${escapeHtml(b.moderationNote)}</p>` : ""}
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
              ${
                ["Draft", "Revision Requested", "Rejected"].includes(b.status)
                  ? `<button class="btn" type="button" data-edit-blog="${escapeHtml(b.id)}">Edit / Resubmit</button>`
                  : ""
              }
              ${
                b.status === "Published"
                  ? `<a class="btn p" href="#blog-${escapeHtml(b.slug)}">View Published →</a>`
                  : ""
              }
              <button class="btn" type="button" data-del-blog="${escapeHtml(b.id)}">Delete</button>
            </div>
          </div>`
        )
        .join("")}
    `;
  }

  function renderCatalogTab() {
    return `
      <h3 class="ph">Services &amp; Courses</h3>
      <div class="cardp">
        <h3>Engineering &amp; Technology Services</h3>
        ${SERVICES.map((s) => `<div class="dm"><b>→</b><span><strong>${escapeHtml(s[0])}</strong> — ${escapeHtml(s[1])}</span></div>`).join("")}
      </div>
      <div class="cardp">
        <h3>Training Courses (${COURSES.length})</h3>
        ${COURSES.map(
          (c) => `<div class="dm row">
            <span><strong>${escapeHtml(c[1])}</strong> <small style="color:var(--mu)">(${escapeHtml(c[2])})</small></span>
            <a class="btn" href="#course-${escapeHtml(c[0])}">View Syllabus</a>
          </div>`
        ).join("")}
      </div>
    `;
  }

  function renderNotificationsTab() {
    const list = dashData.notifications;
    return `
      <div class="row" style="margin-bottom:14px">
        <h3 class="ph" style="margin:0">Notifications</h3>
        ${list.some((n) => !n.read) ? `<button class="btn" type="button" data-dash="mark-read">Mark all read</button>` : ""}
      </div>
      ${
        list.length
          ? list
              .map(
                (n) => `<div class="cardp" style="${n.read ? "opacity:.75" : "border-color:var(--or)"}">
                  <div class="row">
                    <strong>${escapeHtml(n.title)}</strong>
                    <small style="color:var(--mu)">${new Date(n.createdAt).toLocaleString()}</small>
                  </div>
                  <p style="color:var(--mu);margin:6px 0 0">${escapeHtml(n.message)}</p>
                </div>`
              )
              .join("")
          : `<div class="cardp"><p style="color:var(--mu)">No notifications yet.</p></div>`
      }
    `;
  }

  function renderProfileTab(user) {
    return `
      <h3 class="ph">Profile &amp; Account Settings</h3>
      <div class="cardp">
        <h3>Personal Information</h3>
        <form id="profileForm" style="display:grid;gap:12px">
          <div class="fr">
            <label><strong>Full name</strong><input name="name" value="${escapeHtml(user.name)}"></label>
            <label><strong>Email</strong><input value="${escapeHtml(user.email)}" disabled></label>
          </div>
          <div class="fr">
            <label><strong>Phone</strong><input name="phone" value="${escapeHtml(user.phone || "")}" placeholder="+91…"></label>
            <label><strong>Organization / Institute</strong><input name="organization" value="${escapeHtml(user.organization || "")}"></label>
          </div>
          <label><strong>Short bio</strong><textarea name="bio" rows="3">${escapeHtml(user.bio || "")}</textarea></label>
          <div id="profileMsg" style="font-size:.86rem;color:var(--or)"></div>
          <button class="btn p" type="submit" style="justify-self:start">Save Profile</button>
        </form>
      </div>
      <div class="cardp">
        <h3>Change Password</h3>
        <form id="pwForm" style="display:grid;gap:12px">
          <div class="fr">
            <input name="currentPassword" type="password" placeholder="Current password">
            <input name="newPassword" type="password" placeholder="New password (min 6 chars)">
          </div>
          <div id="pwMsg" style="font-size:.86rem;color:var(--or)"></div>
          <button class="btn" type="submit" style="justify-self:start">Update Password</button>
        </form>
      </div>
    `;
  }

  function renderModerationTab() {
    const list = dashData.allBlogs || [];
    const editArt = dashData.adminEditArticle;

    if (editArt) {
      return `
        <h3 class="ph">Review &amp; Edit Submission</h3>
        <div class="cardp">
          <button class="btn" type="button" id="admBackQueue">← Back to Queue</button>
          <form id="admBlogForm" style="display:grid;gap:12px;margin-top:16px">
            <input type="hidden" name="id" value="${escapeHtml(editArt.id)}">
            <div class="blog-meta">
              <strong>Author: ${escapeHtml(editArt.authorName)}</strong>
              <span class="role-pill">${escapeHtml(editArt.authorRole)}</span>
              ${statusBadge(editArt.status)}
            </div>
            <label><strong>Title</strong><input name="title" value="${escapeHtml(editArt.title)}"></label>
            <label><strong>Excerpt</strong><textarea name="excerpt" rows="2">${escapeHtml(editArt.excerpt)}</textarea></label>
            <label><strong>Content</strong><textarea name="content" rows="8">${escapeHtml(editArt.content)}</textarea></label>
            <label><strong>Moderation feedback note to author</strong><input name="moderationNote" value="${escapeHtml(editArt.moderationNote || "")}" placeholder="Optional feedback…"></label>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button class="btn p" type="button" data-adm-status="Published">Approve &amp; Publish</button>
              <button class="btn" type="button" data-adm-status="Approved">Approve Only</button>
              <button class="btn" type="button" data-adm-status="Revision Requested">Request Revision</button>
              <button class="btn" type="button" data-adm-status="Rejected">Reject</button>
              <button class="btn" type="button" data-adm-status="Draft">Unpublish / Draft</button>
            </div>
          </form>
        </div>
      `;
    }

    return `
      <h3 class="ph">Blog Moderation Queue (${list.length})</h3>
      ${
        list.length
          ? list
              .map(
                (b) => `<div class="cardp">
                  <div class="row">
                    <div>
                      <small style="color:var(--or)">${escapeHtml(b.category)} · ${escapeHtml(b.authorName)} (${escapeHtml(b.authorRole)})</small>
                      <h3 style="margin:4px 0">${escapeHtml(b.title)}</h3>
                    </div>
                    ${statusBadge(b.status)}
                  </div>
                  <p style="color:var(--mu);margin:8px 0">${escapeHtml(b.excerpt)}</p>
                  <div style="display:flex;gap:8px;flex-wrap:wrap">
                    <button class="btn p" type="button" data-adm-review="${escapeHtml(b.id)}">Read &amp; Moderate</button>
                    ${b.status !== "Published" ? `<button class="btn" type="button" data-quick-pub="${escapeHtml(b.id)}">Publish Now</button>` : `<button class="btn" type="button" data-quick-unpub="${escapeHtml(b.id)}">Unpublish</button>`}
                    <button class="btn" type="button" data-del-blog="${escapeHtml(b.id)}">Delete</button>
                  </div>
                </div>`
              )
              .join("")
          : `<div class="cardp"><p style="color:var(--mu)">No blog submissions found.</p></div>`
      }
    `;
  }

  function renderUsersTab() {
    const users = (dashData.adminData && dashData.adminData.users) || [];
    return `
      <h3 class="ph">User Management (${users.length})</h3>
      ${users
        .map(
          (u) => `<div class="cardp row">
            <div>
              <strong>${escapeHtml(u.name)}</strong> <small style="color:var(--mu)">(${escapeHtml(u.email)})</small>
              <div class="blog-meta" style="margin-top:4px">
                <span class="role-pill">${escapeHtml(u.role)}</span>
                <span>${u.verified ? "Verified" : "Unverified"}</span>
                <span>·</span>
                <span>${escapeHtml(u.status || "active")}</span>
              </div>
            </div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
              <select data-user-role="${escapeHtml(u.id)}" style="width:auto;min-width:120px;margin:0">
                ${["student", "faculty", "trainer", "guest", "admin"]
                  .map((r) => `<option value="${r}" ${u.role === r ? "selected" : ""}>${r}</option>`)
                  .join("")}
              </select>
              <button class="btn" type="button" data-user-toggle="${escapeHtml(u.id)}" data-cur-status="${escapeHtml(u.status || "active")}">
                ${u.status === "suspended" ? "Activate" : "Suspend"}
              </button>
            </div>
          </div>`
        )
        .join("")}
    `;
  }

  function renderManageContentTab() {
    const cats = dashData.categories.join(", ");
    return `
      <h3 class="ph">Manage Courses, Services &amp; Categories</h3>
      <div class="cardp">
        <h3>Blog Categories (comma-separated)</h3>
        <textarea id="admCatsInput" rows="3">${escapeHtml(cats)}</textarea>
        <button class="btn p" type="button" id="admSaveCats">Save Categories</button>
        <div id="admContentMsg" style="margin-top:8px;font-size:.85rem;color:var(--or)"></div>
      </div>
      <div class="cardp">
        <h3>Services (${SERVICES.length}) &amp; Courses (${COURSES.length})</h3>
        <p style="color:var(--mu);margin:0">All ${SERVICES.length} engineering services and ${COURSES.length} training courses are synced with the public Services page.</p>
      </div>
    `;
  }

  function renderAnalyticsTab() {
    const a = (dashData.adminData && dashData.adminData.analytics) || {};
    const enquiries = (dashData.adminData && dashData.adminData.enquiries) || [];
    return `
      <h3 class="ph">Analytics &amp; Enquiries</h3>
      <div class="sg">
        <div class="cardp stc"><b>${a.totalUsers || 0}</b><span>Registered users</span></div>
        <div class="cardp stc"><b>${a.verifiedUsers || 0}</b><span>Verified accounts</span></div>
        <div class="cardp stc"><b>${a.pendingBlogs || 0}</b><span>Pending blog reviews</span></div>
        <div class="cardp stc"><b>${a.publishedBlogs || 0}</b><span>Published blogs</span></div>
        <div class="cardp stc"><b>${a.totalEnquiries || 0}</b><span>Total enquiries</span></div>
      </div>
      <div class="cardp">
        <h3>Recent Enquiries (${enquiries.length})</h3>
        ${
          enquiries.length
            ? enquiries
                .slice(0, 15)
                .map(
                  (e) => `<div class="dm">
                    <b>${escapeHtml(e.type)}</b>
                    <span>${escapeHtml(e.data.name || e.data.company || "Visitor")} (${escapeHtml(e.data.email || "")}) — ${escapeHtml(e.data.course || e.data.req || e.data.msg || "")}</span>
                  </div>`
                )
                .join("")
            : `<p style="color:var(--mu)">No enquiries received yet.</p>`
        }
      </div>
    `;
  }

  function bindDashboardEvents() {
    const root = $("#ptc");
    if (!root) return;

    root.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.onclick = () => {
        activeTab = btn.dataset.tab;
        dashData.editingArticle = null;
        dashData.adminEditArticle = null;
        renderDashboardView();
      };
    });

    const loBtn = $("#dashLogoutBtn");
    if (loBtn && RT.logoutUser) loBtn.onclick = RT.logoutUser;

    // Email verification inside dashboard
    const verifyBtn = $('[data-dash="verify-code"]');
    if (verifyBtn) {
      verifyBtn.onclick = async () => {
        const code = ($("#dashVerifyCode") && $("#dashVerifyCode").value.trim()) || "";
        const msgEl = $("#dashVerifyMsg");
        const res = await fetch("/api/auth", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "verify-email", code }),
        });
        const out = await res.json();
        if (!res.ok) {
          if (msgEl) msgEl.textContent = out.error || "Invalid code.";
          return;
        }
        RT.currentUser = out.user;
        await RT.renderPortal();
      };
    }

    const resendBtn = $('[data-dash="resend-code"]');
    if (resendBtn) {
      resendBtn.onclick = async () => {
        const msgEl = $("#dashVerifyMsg");
        const res = await fetch("/api/auth", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "resend-verification" }),
        });
        const out = await res.json();
        if (msgEl) msgEl.textContent = out.verificationCode ? `New verification code: ${out.verificationCode}` : out.message;
      };
    }

    // Blog submission & draft saving
    const imgInput = $("#blogImageFile");
    if (imgInput) {
      imgInput.onchange = () => {
        const file = imgInput.files && imgInput.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          const hidden = $("#blogImageData");
          if (hidden) hidden.value = String(reader.result || "");
        };
        reader.readAsDataURL(file);
      };
    }

    const submitBlog = async (status) => {
      const form = $("#blogSubmitForm");
      const msgEl = $("#blogFormMsg");
      if (!form) return;
      const d = Object.fromEntries(new FormData(form));
      const payload = {
        id: d.id || undefined,
        title: d.title,
        excerpt: d.excerpt,
        category: d.category,
        authorRole: d.authorRole,
        authorName: d.authorName,
        tags: d.tags,
        featuredImage: d.featuredImage,
        content: d.content,
        sourceLinks: d.sourceLinks,
        ownershipConfirmed: Boolean(d.ownershipConfirmed),
        status,
      };
      const res = await fetch("/api/blogs", {
        method: d.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const out = await res.json();
      if (!res.ok) {
        if (msgEl) msgEl.textContent = out.error || "Could not save article.";
        return;
      }
      dashData.editingArticle = null;
      activeTab = "myblogs";
      await RT.renderPortal();
      if (RT.refreshBlogs) RT.refreshBlogs();
    };

    const blogForm = $("#blogSubmitForm");
    if (blogForm) {
      blogForm.onsubmit = (e) => {
        e.preventDefault();
        submitBlog("Pending Review");
      };
    }
    const draftBtn = $("#saveDraftBtn");
    if (draftBtn) draftBtn.onclick = () => submitBlog("Draft");
    const cancelEdit = $("#cancelEditBtn");
    if (cancelEdit) {
      cancelEdit.onclick = () => {
        dashData.editingArticle = null;
        renderDashboardView();
      };
    }

    // My blogs actions
    root.querySelectorAll("[data-edit-blog]").forEach((btn) => {
      btn.onclick = () => {
        dashData.editingArticle = dashData.myBlogs.find((b) => b.id === btn.dataset.editBlog) || null;
        activeTab = "write";
        renderDashboardView();
      };
    });

    root.querySelectorAll("[data-del-blog]").forEach((btn) => {
      btn.onclick = async () => {
        await fetch(`/api/blogs?id=${encodeURIComponent(btn.dataset.delBlog)}`, { method: "DELETE" });
        await RT.renderPortal();
        if (RT.refreshBlogs) RT.refreshBlogs();
      };
    });

    // Notifications mark read
    const markRead = $('[data-dash="mark-read"]');
    if (markRead) {
      markRead.onclick = async () => {
        await fetch("/api/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "read-notifications" }),
        });
        await RT.renderPortal();
      };
    }

    // Profile & Password
    const profForm = $("#profileForm");
    if (profForm) {
      profForm.onsubmit = async (e) => {
        e.preventDefault();
        const d = Object.fromEntries(new FormData(profForm));
        const res = await fetch("/api/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(d),
        });
        const out = await res.json();
        const msgEl = $("#profileMsg");
        if (out.user) {
          RT.currentUser = out.user;
          if (RT.updateNavAuthUI) RT.updateNavAuthUI();
        }
        if (msgEl) msgEl.textContent = out.message || out.error || "";
      };
    }

    const pwForm = $("#pwForm");
    if (pwForm) {
      pwForm.onsubmit = async (e) => {
        e.preventDefault();
        const d = Object.fromEntries(new FormData(pwForm));
        const res = await fetch("/api/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "change-password", ...d }),
        });
        const out = await res.json();
        const msgEl = $("#pwMsg");
        if (msgEl) msgEl.textContent = out.message || out.error || "";
        if (res.ok) pwForm.reset();
      };
    }

    // Admin Moderation
    root.querySelectorAll("[data-adm-review]").forEach((btn) => {
      btn.onclick = () => {
        dashData.adminEditArticle = dashData.allBlogs.find((b) => b.id === btn.dataset.admReview) || null;
        renderDashboardView();
      };
    });

    const backQueue = $("#admBackQueue");
    if (backQueue) {
      backQueue.onclick = () => {
        dashData.adminEditArticle = null;
        renderDashboardView();
      };
    }

    root.querySelectorAll("[data-adm-status]").forEach((btn) => {
      btn.onclick = async () => {
        const form = $("#admBlogForm");
        if (!form) return;
        const d = Object.fromEntries(new FormData(form));
        await fetch("/api/blogs", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: d.id,
            title: d.title,
            excerpt: d.excerpt,
            content: d.content,
            moderationNote: d.moderationNote,
            status: btn.dataset.admStatus,
          }),
        });
        dashData.adminEditArticle = null;
        await RT.renderPortal();
        if (RT.refreshBlogs) RT.refreshBlogs();
      };
    });

    root.querySelectorAll("[data-quick-pub],[data-quick-unpub]").forEach((btn) => {
      btn.onclick = async () => {
        const id = btn.dataset.quickPub || btn.dataset.quickUnpub;
        const status = btn.dataset.quickPub ? "Published" : "Draft";
        await fetch("/api/blogs", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, status }),
        });
        await RT.renderPortal();
        if (RT.refreshBlogs) RT.refreshBlogs();
      };
    });

    // Admin Users
    root.querySelectorAll("[data-user-role]").forEach((sel) => {
      sel.onchange = async () => {
        await fetch("/api/admin", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: sel.dataset.userRole, role: sel.value }),
        });
        await RT.renderPortal();
      };
    });

    root.querySelectorAll("[data-user-toggle]").forEach((btn) => {
      btn.onclick = async () => {
        const nextStatus = btn.dataset.curStatus === "suspended" ? "active" : "suspended";
        await fetch("/api/admin", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: btn.dataset.userToggle, status: nextStatus }),
        });
        await RT.renderPortal();
      };
    });

    // Admin Categories
    const saveCats = $("#admSaveCats");
    if (saveCats) {
      saveCats.onclick = async () => {
        const raw = ($("#admCatsInput") && $("#admCatsInput").value) || "";
        const categories = raw.split(",").map((s) => s.trim()).filter(Boolean);
        const res = await fetch("/api/content", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "categories", categories }),
        });
        const out = await res.json();
        const msg = $("#admContentMsg");
        if (msg) msg.textContent = out.message || out.error || "";
        if (RT.refreshBlogs) RT.refreshBlogs();
      };
    }

    // Course modules interactions
    root.querySelectorAll("[data-mod]").forEach((btn) => {
      btn.onclick = () => {
        const { mod: cid, i } = btn.dataset;
        const m = (localModulesState.mod[cid] = localModulesState.mod[cid] || {});
        if (btn.dataset.act === "done") m[i] = !m[i];
        try {
          localStorage.setItem("rp", JSON.stringify(localModulesState));
        } catch {}
        renderDashboardView();
      };
    });
  }

  function renderDashboardView() {
    const container = $("#ptc");
    const user = RT.currentUser;
    if (!container) return;

    if (!user) {
      container.innerHTML = `<div class="cardp"><h3>Authentication required</h3><p style="color:var(--mu)">Please log in to access your dashboard.</p><button class="btn p" type="button" data-auth-open="login">Log In</button></div>`;
      return;
    }

    const tabs = getTabsForRole(user.role);
    if (!tabs.some((t) => t[0] === activeTab)) activeTab = "overview";

    const initials = (user.name || "RT")
      .split(" ")
      .filter(Boolean)
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

    let panelHtml = "";
    if (activeTab === "overview") panelHtml = renderOverview(user);
    else if (activeTab === "write") panelHtml = renderWriteTab(user);
    else if (activeTab === "myblogs") panelHtml = renderMyBlogsTab();
    else if (activeTab === "catalog") panelHtml = renderCatalogTab();
    else if (activeTab === "modules") panelHtml = RT.modulesView ? RT.modulesView(localModulesState, user.role === "student") : "";
    else if (activeTab === "notifications") panelHtml = renderNotificationsTab();
    else if (activeTab === "profile") panelHtml = renderProfileTab(user);
    else if (activeTab === "moderation" && user.role === "admin") panelHtml = renderModerationTab();
    else if (activeTab === "users" && user.role === "admin") panelHtml = renderUsersTab();
    else if (activeTab === "manage-content" && user.role === "admin") panelHtml = renderManageContentTab();
    else if (activeTab === "analytics" && user.role === "admin") panelHtml = renderAnalyticsTab();

    container.innerHTML = `
      <div class="db">
        <aside class="sb">
          <div class="av">${escapeHtml(initials)}</div>
          <b>${escapeHtml(user.name)}</b>
          <small style="text-transform:capitalize">${escapeHtml(user.role)} · ${user.verified ? "Verified" : "Unverified"}</small>
          <div class="sbs" style="margin-top:16px">
            ${tabs
              .map(
                (t) => `<button class="sbt${activeTab === t[0] ? " on" : ""}" type="button" data-tab="${t[0]}"><i>${t[2]}</i>${t[1]}</button>`
              )
              .join("")}
            <button class="sbt" type="button" id="dashLogoutBtn" style="margin-top:8px;color:var(--or)"><i>⎋</i>Log Out</button>
          </div>
        </aside>
        <div class="dp">${panelHtml}</div>
      </div>
    `;

    bindDashboardEvents();
  }

  RT.renderPortal = async function () {
    const container = $("#ptc");
    if (!container) return;
    if (!RT.currentUser) {
      if (RT.openAuthScreen) RT.openAuthScreen("login", "Please log in to view your dashboard.");
      return;
    }
    container.innerHTML = `<div class="cardp"><p style="color:var(--mu);margin:0">Loading dashboard…</p></div>`;
    await loadDashboardData();
    renderDashboardView();
  };

  RT.initPortal = function () {};
})(window.RT);
