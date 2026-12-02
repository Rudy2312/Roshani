/**
 * Roshani Technologies – Learning Portal Dashboard (Browser-Local Demo)
 */

(function (RT) {
  "use strict";

  const { $, COURSES, escapeHtml, getSavedEnquiries } = RT;

  let state;
  try {
    state = JSON.parse(localStorage.getItem("rp"));
  } catch {
    state = null;
  }

  state = state || { role: "s", name: "", email: "", enr: {}, posts: [], sub: {} };
  state.sch = state.sch || [];
  state.att = state.att || [];
  state.tab = state.tab || "o";
  state.enr = state.enr || {};
  state.posts = state.posts || [];
  state.sub = state.sub || {};

  function savePortalState() {
    try {
      localStorage.setItem("rp", JSON.stringify(state));
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }

  function courseOptions(includeAll) {
    return (
      (includeAll ? '<option value="all">All courses</option>' : "") +
      COURSES.map((c) => `<option value="${c[0]}">${c[1]}</option>`).join("")
    );
  }

  function courseName(id) {
    if (id === "all") return "All courses";
    const found = COURSES.find((c) => c[0] === id);
    return found ? found[1] : "Course";
  }

  function courseProgress(id) {
    const course = COURSES.find((c) => c[0] === id);
    if (!course || !course[5].length) return 0;
    return Math.round(((state.enr[id] || []).length / course[5].length) * 100);
  }

  const kpiCard = (num, label) => `<div class="cardp stc"><b>${num}</b><span>${label}</span></div>`;
  const emptyMsg = (text) => `<p style="color:var(--mu)">${text}</p>`;

  const TABS = [
    ["o", "Overview", "▦"],
    ["c", "Courses", "◧"],
    ["s", "Schedule", "◷"],
    ["a", "Assignments", "✎"],
    ["n", "Notices", "✉"],
    ["t", "Attendance", "✓"],
    ["e", "Enquiries", "☰"],
    ["p", "Profile", "☺"],
  ];

  function renderPostsTab(kind, isStudent, title) {
    const postForm = isStudent
      ? ""
      : `<div class="cardp">
          <h3>Post ${kind.toLowerCase()}</h3>
          <select id="pc3">${courseOptions(true)}</select>
          <input id="pt3" placeholder="Title">
          <textarea id="px3" rows="3" placeholder="Details${kind === "Assignment" ? " and due date" : ""}"></textarea>
          <button class="btn p" data-do="post" data-k="${kind}">Publish</button>
        </div>`;

    const items = state.posts
      .filter((p) => p.k === kind && (!isStudent || p.c === "all" || state.enr[p.c]))
      .map(
        (p) =>
          `<div class="cardp">
            <small style="color:var(--te)">${escapeHtml(courseName(p.c))}</small>
            <h3>${escapeHtml(p.t)}</h3>
            <p style="color:var(--mu)">${escapeHtml(p.x)}</p>
            ${
              isStudent
                ? kind === "Assignment"
                  ? `<button class="btn" data-do="sub" data-id="${p.id}">${state.sub[p.id] ? "Submitted ✓" : "Mark submitted"}</button>`
                  : ""
                : `<button class="btn" data-do="del" data-id="${p.id}">Delete</button>`
            }
          </div>`
      )
      .join("");

    return `<h3 class="ph">${title}</h3>${postForm}${items || emptyMsg("Nothing posted yet.")}`;
  }

  const VIEWS = {
    o(isStudent) {
      const ids = Object.keys(state.enr);
      const avg = ids.length
        ? Math.round(ids.reduce((acc, id) => acc + courseProgress(id), 0) / ids.length)
        : 0;
      const assignments = state.posts.filter((p) => p.k === "Assignment");
      const pending = assignments.filter((p) => !state.sub[p.id]).length;
      const present = state.att.filter((a) => a.s === "P").length;
      const upcoming = [...state.sch]
        .sort((a, b) => ((a.d || "") + (a.tm || "")).localeCompare((b.d || "") + (b.tm || "")))
        .slice(0, 3);

      return `<h3 class="ph">Overview</h3>
        <div class="sg">
          ${kpiCard(ids.length, "Enrolled courses")}
          ${kpiCard(avg + "%", "Average progress")}
          ${isStudent ? kpiCard(pending, "Pending assignments") : kpiCard(assignments.length, "Assignments posted")}
          ${kpiCard(state.att.length ? Math.round((present / state.att.length) * 100) + "%" : "–", "Attendance")}
        </div>
        <div class="cardp">
          <h3>Course progress</h3>
          ${
            ids
              .map(
                (id) =>
                  `<div class="br"><span>${escapeHtml(courseName(id))}</span><div class="pb"><i style="width:${courseProgress(id)}%"></i></div><b>${courseProgress(id)}%</b></div>`
              )
              .join("") || emptyMsg("Enrol in a course to see progress.")
          }
        </div>
        <div class="cardp">
          <h3>Next classes</h3>
          ${
            upcoming
              .map(
                (x) =>
                  `<div class="dm"><b>${escapeHtml(x.d)}</b>${escapeHtml(x.t)} · ${escapeHtml(courseName(x.c))}</div>`
              )
              .join("") || emptyMsg("No classes scheduled.")
          }
        </div>`;
    },

    c(isStudent) {
      const ids = Object.keys(state.enr);
      const enrolBox = isStudent
        ? `<div class="cardp">
            <h3>Enrol in a course</h3>
            <select id="en">${courseOptions(false)}</select>
            <button class="btn p" data-do="enrol">Enrol</button>
          </div>`
        : "";

      const list = ids
        .map((id) => {
          const course = COURSES.find((c) => c[0] === id);
          if (!course) return "";
          const done = state.enr[id] || [];
          const modules = isStudent
            ? course[5]
                .map(
                  (m, i) =>
                    `<label class="dm"><input type="checkbox" data-do="tick" data-id="${id}" data-i="${i}" ${done.includes(i) ? "checked" : ""}>${m}</label>`
                )
                .join("") + `<button class="btn" data-do="drop" data-id="${id}">Leave course</button>`
            : "";

          return `<div class="cardp">
            <h3>${course[1]} · ${courseProgress(id)}%</h3>
            <div class="pb"><i style="width:${courseProgress(id)}%"></i></div>
            ${modules}
          </div>`;
        })
        .join("");

      return `<h3 class="ph">Courses</h3>${enrolBox}${list || emptyMsg(isStudent ? "No enrolled courses yet." : "No enrolments in this browser yet.")}`;
    },

    s(isStudent) {
      const list = [...state.sch]
        .sort((a, b) => ((a.d || "") + (a.tm || "")).localeCompare((b.d || "") + (b.tm || "")))
        .filter((x) => !isStudent || x.c === "all" || state.enr[x.c]);

      const addForm = isStudent
        ? ""
        : `<div class="cardp">
            <h3>Add a class</h3>
            <select id="sc">${courseOptions(true)}</select>
            <input id="st" placeholder="Topic / title">
            <input id="sd" type="date">
            <input id="sm" type="time">
            <button class="btn p" data-do="sched">Add class</button>
          </div>`;

      const items = list
        .map(
          (x) =>
            `<div class="cardp row">
              <div>
                <b>${escapeHtml(x.d)} ${escapeHtml(x.tm || "")}</b><br>
                <small style="color:var(--te)">${escapeHtml(courseName(x.c))}</small>
                <h3 style="margin:6px 0 0">${escapeHtml(x.t)}</h3>
              </div>
              ${isStudent ? "" : `<button class="btn" data-do="delc" data-id="${x.id}">Delete</button>`}
            </div>`
        )
        .join("");

      return `<h3 class="ph">Class schedule</h3>${addForm}${items || emptyMsg("No classes scheduled.")}`;
    },

    a: (isStudent) => renderPostsTab("Assignment", isStudent, "Assignments"),
    n: (isStudent) => renderPostsTab("Announcement", isStudent, "Notices"),

    t(isStudent) {
      const total = state.att.length;
      const present = state.att.filter((a) => a.s === "P").length;
      const pct = total ? Math.round((present / total) * 100) : 0;

      const form = isStudent
        ? ""
        : `<div class="cardp">
            <h3>Mark attendance</h3>
            <input id="ad" type="date">
            <select id="as">
              <option value="P">Present</option>
              <option value="A">Absent</option>
            </select>
            <button class="btn p" data-do="att">Save</button>
          </div>`;

      const rows = state.att
        .slice()
        .sort((a, b) => b.d.localeCompare(a.d))
        .map((a) => `<div class="dm"><b>${escapeHtml(a.d)}</b>${a.s === "P" ? "Present" : "Absent"}</div>`)
        .join("");

      return `<h3 class="ph">Attendance</h3>
        <div class="cardp row">
          <svg class="ring" viewBox="0 0 36 36">
            <circle cx="18" cy="18" r="15.9" fill="none" stroke="var(--ln)" stroke-width="3"/>
            <circle cx="18" cy="18" r="15.9" fill="none" stroke="var(--or)" stroke-width="3" stroke-linecap="round" stroke-dasharray="${pct} 100" transform="rotate(-90 18 18)"/>
          </svg>
          <div>
            <h3>${total ? pct + "%" : "–"}</h3>
            <p style="color:var(--mu);margin:0">${present} present of ${total} recorded classes</p>
          </div>
        </div>
        ${form}
        ${rows}`;
    },

    e() {
      const saved = getSavedEnquiries();
      const items = saved
        .map(
          (x) =>
            `<div class="cardp">
              <small style="color:var(--te)">${escapeHtml(x.type)}</small>
              <h3>${escapeHtml(x.data.name || x.data.company || "Visitor")}</h3>
              <p style="color:var(--mu);margin:0">${escapeHtml(x.data.email || "")} ${escapeHtml(x.data.course || x.data.req || x.data.msg || "")}</p>
            </div>`
        )
        .join("");

      return `<h3 class="ph">Enquiries (${saved.length})</h3>${items || emptyMsg("No enquiries saved in this browser yet.")}`;
    },

    p() {
      return `<h3 class="ph">Profile</h3>
        <div class="cardp">
          <input id="pn" placeholder="Full name" value="${escapeHtml(state.name || "")}">
          <input id="pe" type="email" placeholder="Email" value="${escapeHtml(state.email || "")}">
          <button class="btn p" data-do="prof">Save profile</button>
        </div>`;
    },
  };

  RT.renderPortal = function () {
    const container = $("#ptc");
    if (!container) return;

    const isStudent = state.role === "s";
    const visibleTabs = TABS.filter((t) => (isStudent ? t[0] !== "e" : true));
    if (!visibleTabs.some((t) => t[0] === state.tab)) {
      state.tab = "o";
    }

    const initials = (state.name || "RT")
      .split(" ")
      .filter(Boolean)
      .map((x) => x[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "RT";

    container.innerHTML = `<div class="db">
      <aside class="sb">
        <div class="av">${escapeHtml(initials)}</div>
        <b>${escapeHtml(state.name || "Your name")}</b>
        <small>${isStudent ? "Student" : "Faculty"} dashboard</small>
        <div class="chips" style="margin:14px 0">
          <button class="chip${isStudent ? " a" : ""}" data-role="s">Student</button>
          <button class="chip${isStudent ? "" : " a"}" data-role="f">Faculty</button>
        </div>
        <div class="sbs">
          ${visibleTabs
            .map(
              (t) =>
                `<button class="sbt${state.tab === t[0] ? " on" : ""}" data-tab="${t[0]}"><i>${t[2]}</i>${t[1]}</button>`
            )
            .join("")}
        </div>
      </aside>
      <div class="dp">
        <div class="note" style="margin-bottom:18px">Demo mode: data stays in this browser. Real logins, shared data and official attendance need a backend.</div>
        ${VIEWS[state.tab](isStudent)}
      </div>
    </div>`;
  };

  RT.initPortal = function () {
    const container = $("#ptc");
    if (!container) return;

    container.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-role],[data-tab],[data-do]");
      if (!btn) return;

      const { role, tab, do: action, id, i, k } = btn.dataset;
      const val = (sel) => ($(sel) && $(sel).value.trim()) || "";

      if (role) state.role = role;
      if (tab) state.tab = tab;

      if (action === "enrol") {
        const courseId = $("#en").value;
        if (courseId && !state.enr[courseId]) state.enr[courseId] = [];
      }
      if (action === "drop") delete state.enr[id];
      if (action === "tick") {
        const list = state.enr[id];
        if (!list) return;
        const idx = Number(i);
        const pos = list.indexOf(idx);
        if (pos < 0) list.push(idx);
        else list.splice(pos, 1);
      }
      if (action === "sub") state.sub[id] = !state.sub[id];
      if (action === "del") state.posts = state.posts.filter((p) => String(p.id) !== String(id));
      if (action === "delc") state.sch = state.sch.filter((p) => String(p.id) !== String(id));
      if (action === "post") {
        const title = val("#pt3");
        if (!title) {
          $("#pt3").focus();
          return;
        }
        state.posts.unshift({
          id: Date.now(),
          k,
          c: $("#pc3").value,
          t: title,
          x: val("#px3"),
        });
      }
      if (action === "sched") {
        const title = val("#st");
        const date = val("#sd");
        if (!title || !date) {
          $(title ? "#sd" : "#st").focus();
          return;
        }
        state.sch.push({
          id: Date.now(),
          c: $("#sc").value,
          t: title,
          d: date,
          tm: val("#sm"),
        });
      }
      if (action === "att") {
        const date = val("#ad");
        if (!date) {
          $("#ad").focus();
          return;
        }
        state.att = state.att.filter((a) => a.d !== date);
        state.att.push({ d: date, s: $("#as").value });
      }
      if (action === "prof") {
        state.name = val("#pn");
        state.email = val("#pe");
      }

      savePortalState();
      RT.renderPortal();
    });
  };
})(window.RT);
