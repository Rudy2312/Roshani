/**
 * Roshani Technologies – Main Application Logic & Routing
 */

(function (RT) {
  "use strict";

  const {
    $,
    $$,
    CATEGORIES,
    COURSES,
    SERVICES,
    PROJECTS,
    MARQUEE_LABELS,
    KEY_FEATURES,
    generateArtSvg,
    getSavedEnquiries,
    saveEnquiries,
  } = RT;

  const { ARCH, MECH } = CATEGORIES;
  let activeCategory = "All";
  let activeProjectCategory = "All";

  /* --------------------------------------------------------------------------
     TextLoop Wave Banner & Course Catalog
     -------------------------------------------------------------------------- */
  function initMarquee() {
    const tl = $("#tl");
    if (!tl || !RT.createTextLoop) return;

    const courseNames = COURSES.map((c) =>
      c[1].split(" / ")[0].replace(/Autodesk |Trimble /, "")
    ).join(" ✦ ");

    RT.createTextLoop(tl, {
      text: "AutoCAD ✦ Revit ✦ Tekla ✦ Rhino ✦ Grasshopper ✦ CATIA ✦ Inventor ✦ Fusion 360",
      shape: "wave",
      speed: 75,
      direction: "forward",
      separator: "✦",
      curviness: 44,
      tilt: 0,
      fontSize: 28,
      fontWeight: 700,
      letterSpacing: 3,
      uppercase: true,
      color: "#E9DCCB",
      ribbon: true,
      ribbonColor: "#1E3224",
      ribbonWidth: 68,
      edgeFade: 0.14,
      cross: true,
      crossColor: "#C4552F",
      crossAngle: 10,
      draggable: true,
      scrollBoost: 0.5,
      outline: false,
      pauseOnHover: true,
    });
  }

  function renderCourses() {
    const queryEl = $("#q");
    const sortEl = $("#so");
    const countEl = $("#cnt");
    const gridEl = $("#grid");
    if (!queryEl || !sortEl || !countEl || !gridEl) return;

    const query = queryEl.value.toLowerCase();
    let list = COURSES.filter(
      (c) =>
        (activeCategory === "All" || c[2] === activeCategory) &&
        (c[1] + c[3] + c[5].join() + c[4].join()).toLowerCase().includes(query)
    );

    const sortMode = sortEl.value;
    if (sortMode === "a") list.sort((a, b) => a[1].localeCompare(b[1]));
    if (sortMode === "z") list.sort((a, b) => b[1].localeCompare(a[1]));

    countEl.textContent = `${list.length} of ${COURSES.length} courses`;

    gridEl.innerHTML =
      list
        .map((c) => {
          const badge = (c[1].match(/[A-Z]/g) || ["R", "T"]).slice(0, 2).join("");
          const thumbSrc = c[2] === ARCH ? "/assets/images/arch-bim.jpg" : "/assets/images/mech-design.jpg";
          return `<article class="cc rv in">
            <div class="th"><img src="${thumbSrc}" alt="${c[1]}" loading="lazy"><b>${badge}</b></div>
            <div class="cb">
              <small>${c[2]}</small>
              <h3>${c[1]}</h3>
              <p>${c[3]}</p>
              <div class="tp">${c[4].map((t) => `<span>${t}</span>`).join("")}</div>
              <p>Fees &amp; batches: Contact us for details</p>
              <div class="ac">
                <a class="btn p" href="#course-${c[0]}">Explore Course</a>
                <a class="btn" href="#contact" data-e="${c[1]}">Enquire Now</a>
              </div>
            </div>
          </article>`;
        })
        .join("") || '<p style="color:var(--mu)">No matching courses.</p>';
  }

  function initCourses() {
    const courseSelect = $("#cs");
    if (courseSelect) {
      courseSelect.innerHTML =
        '<option value="">Select course</option>' +
        COURSES.map((c) => `<option>${c[1]}</option>`).join("");
    }

    const chips = $("#chips");
    if (chips) {
      chips.innerHTML = ["All", ARCH, MECH]
        .map((x) => `<button class="chip${x === "All" ? " a" : ""}" data-c="${x}">${x}</button>`)
        .join("");

      chips.onclick = (e) => {
        const btn = e.target.closest(".chip");
        if (!btn) return;
        activeCategory = btn.dataset.c;
        $$("#chips .chip").forEach((x) => x.classList.toggle("a", x === btn));
        renderCourses();
      };
    }

    $("#q").oninput = renderCourses;
    $("#so").onchange = renderCourses;
    renderCourses();

    document.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-e]");
      if (btn && $("#cs")) {
        setTimeout(() => {
          $("#cs").value = btn.dataset.e;
        }, 50);
      }
    });
  }

  /* --------------------------------------------------------------------------
     Sections: Expand, Gallery, Expertise, Key Features, Services, Projects
     -------------------------------------------------------------------------- */
  function initSections() {
    const se = $("#se");
    if (se) {
      se.innerHTML = '<img src="/assets/images/banner-cad.jpg" alt="CAD, BIM and Engineering Design"><h2>From drawing to design to build.</h2>';
    }

    const ag = $("#ag");
    if (ag) {
      const approachImages = [
        "/assets/images/banner-cad.jpg",
        "/assets/images/studio-training.jpg",
        "/assets/images/arch-bim.jpg",
        "/assets/images/mech-design.jpg",
        "/assets/images/studio-training.jpg",
      ];
      ag.innerHTML = [
        "Concepts",
        "Hands-on practice",
        "Guided projects",
        "Trainer feedback",
        "Industry workflow",
      ]
        .map((t, i) => `<div class="${i === 2 ? "on" : ""}" tabindex="0"><img src="${approachImages[i]}" alt="${t}" loading="lazy"><b>${t}</b></div>`)
        .join("");

      const panels = $$("#ag div");
      const activate = (e) => panels.forEach((x) => x.classList.toggle("on", x === e.currentTarget));
      panels.forEach((x) => {
        x.onmouseenter = activate;
        x.onfocus = activate;
        x.onclick = (e) => {
          if (x.classList.contains("on")) location.hash = "courses";
          activate(e);
        };
      });
    }

    const archCount = COURSES.filter((c) => c[2] === ARCH).length;
    const mechCount = COURSES.filter((c) => c[2] === MECH).length;
    const expertiseTabs = [
      [
        "Architecture & BIM",
        "AutoCAD, Revit, Tekla Structures, SketchUp Pro, Rhinoceros and Grasshopper take you from drafting to BIM and parametric design.",
        archCount,
        "courses",
      ],
      [
        "Mechanical design",
        "CATIA, Inventor Professional, iLogic programming and Fusion 360 cover parts, assemblies and product design.",
        mechCount,
        "courses",
      ],
      [
        "Automation",
        "Programming with iLogic and Grasshopper add rule-based and parametric automation to your workflow.",
        2,
        "courses",
      ],
      [
        "Consultancy",
        "Architecture, interior, structural and product design consultancy sit alongside our training.",
        4,
        "services",
      ],
    ];

    const xt = $("#xt");
    if (xt) {
      xt.innerHTML = expertiseTabs
        .map((x, i) => `<button class="chip" data-x="${i}">${x[0]}</button>`)
        .join("");

      function selectExpertise(idx) {
        $$("#xt .chip").forEach((c, j) => c.classList.toggle("a", j === idx));
        $("#xtx").innerHTML = `<h3 style="font-size:1.8rem;margin-bottom:14px">${expertiseTabs[idx][0]}</h3><p style="color:var(--mu);max-width:44ch">${expertiseTabs[idx][1]}</p>`;
        $("#xl").textContent = expertiseTabs[idx][3];
        const target = expertiseTabs[idx][2];
        const t0 = performance.now();
        function animateNum(t) {
          const p = Math.min(1, (t - t0) / 900);
          $("#xn").textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
          if (p < 1) requestAnimationFrame(animateNum);
        }
        requestAnimationFrame(animateNum);
      }

      xt.onclick = (e) => {
        const btn = e.target.closest("[data-x]");
        if (btn) selectExpertise(Number(btn.dataset.x));
      };
      selectExpertise(0);

      new IntersectionObserver((entries, observer) => {
        if (entries[0].isIntersecting) {
          selectExpertise(0);
          observer.disconnect();
        }
      }).observe($("#xn"));
    }

    const kf = $("#kf");
    if (kf) {
      kf.innerHTML = KEY_FEATURES.map(
        (r) => `<div><b>${r[0]}</b><h3>${r[1]}</h3><p>${r[2]}</p></div>`
      ).join("");
      RT.animateContent("#kf", "div");
    }

    const sv = $("#sv");
    if (sv) {
      sv.innerHTML = SERVICES.map(
        (s, i) =>
          `<div class="rv" style="--d:${(i % 4) * 0.08}s"><h3>${s[0]}</h3><p>${s[1]} Detailed scope: contact us.</p><a href="#contact">Enquire →</a></div>`
      ).join("");
      RT.animateContent("#sv", "div");
    }

    const pch = $("#pch");
    const pj = $("#pj");
    if (pch && pj) {
      const projCats = ["All", ...new Set(PROJECTS.map((p) => p[1]))];
      pch.innerHTML = projCats
        .map((x) => `<button class="chip${x === "All" ? " a" : ""}" data-p="${x}">${x}</button>`)
        .join("");

      function renderProjects() {
        pj.innerHTML = PROJECTS.map((p, i) => [p, i])
          .filter((x) => activeProjectCategory === "All" || x[0][1] === activeProjectCategory)
          .map(([p, i]) => {
            const isArch = p[1].includes("Architectural") || p[1].includes("BIM") || p[1].includes("Structural");
            const imgSrc = isArch ? "/assets/images/arch-bim.jpg" : "/assets/images/mech-design.jpg";
            return `<div class="pc" tabindex="0"><img src="${imgSrc}" alt="${p[0]}" loading="lazy"><div><small>${p[1]} · ${p[2]} · Sample</small><b>${p[0]}</b><p>${p[3]}</p></div></div>`;
          })
          .join("");
      }

      pch.onclick = (e) => {
        const btn = e.target.closest(".chip");
        if (!btn) return;
        activeProjectCategory = btn.dataset.p;
        $$("#pch .chip").forEach((x) => x.classList.toggle("a", x === btn));
        renderProjects();
      };
      renderProjects();
    }

    $$(".mt .rv").forEach((x, i) => x.classList.add(i % 2 ? "r" : "l"));
    RT.animateContent(".mt", "div");
  }

  /* --------------------------------------------------------------------------
     Forms & Contact Modal
     -------------------------------------------------------------------------- */
  function initForms() {
    document.addEventListener("submit", (e) => {
      const form = e.target;
      if (!form.dataset.k) return;
      e.preventDefault();

      let valid = true;
      const data = Object.fromEntries(new FormData(form));
      form.querySelectorAll(".er").forEach((el) => {
        el.textContent = "";
      });

      const setError = (name, msg) => {
        const el = form.elements[name];
        if (el) {
          const er = el.parentElement.querySelector(".er");
          if (er) er.textContent = msg;
        }
        valid = false;
      };

      Object.entries({
        name: "Enter your name",
        company: "Enter company",
        person: "Enter contact person",
        req: "Describe requirement",
        course: "Select a course",
      }).forEach(([key, msg]) => {
        if (key in data && !data[key].trim()) setError(key, msg);
      });

      if (!/^\S+@\S+\.\S+$/.test(data.email || "")) setError("email", "Valid email required");
      if (!/^[+\d][\d\s-]{7,15}$/.test((data.phone || "").trim())) setError("phone", "Valid phone required");
      if ("n" in data && !(Number(data.n) > 0)) setError("n", "Enter participants");

      const statusEl = form.querySelector(".st");
      const btn = form.querySelector("button[type='submit']") || form.querySelector("button");
      if (!valid) return;

      const saved = getSavedEnquiries();
      const key = JSON.stringify([form.dataset.k, data.email, data.course || data.req]);
      if (saved.some((s) => s.key === key)) {
        statusEl.innerHTML = '<div class="ok">You have already submitted this enquiry.</div>';
        return;
      }

      btn.disabled = true;
      btn.textContent = "Sending…";
      setTimeout(() => {
        saved.push({ key, type: form.dataset.k, data, at: new Date().toISOString() });
        saveEnquiries(saved);
        btn.disabled = false;
        btn.textContent = "Sent ✓";
        statusEl.innerHTML =
          '<div class="ok">Thank you! Your enquiry is saved in this browser. A live backend is needed to deliver it to Roshani.</div>';
        form.reset();
      }, 700);
    });

    const setupMiniForm = (form, type, requireConsent) => {
      if (!form) return;
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(form));
        let valid = true;
        form.querySelectorAll(".er").forEach((el) => {
          el.textContent = "";
        });

        const setError = (name, msg) => {
          valid = false;
          const el = form.elements[name];
          if (!el) return;
          const er = el.parentElement.querySelector(".er") || el.parentElement.nextElementSibling;
          if (er) er.textContent = msg;
        };

        if ("name" in data && !data.name.trim()) setError("name", "Enter your name");
        if ("msg" in data && !data.msg.trim()) setError("msg", "Enter a message");
        if (!/^\S+@\S+\.\S+$/.test(data.email || "")) setError("email", "Valid email required");
        if (requireConsent && !data.ok) setError("ok", "Please accept to continue");
        if (!valid) return;

        const saved = getSavedEnquiries();
        const key = JSON.stringify([type, data.email, data.msg || ""]);
        const statusEl = form.querySelector(".st");
        const btn = form.querySelector('button[type="submit"]');

        if (saved.some((s) => s.key === key)) {
          statusEl.innerHTML = '<div class="ok">Already submitted.</div>';
          return;
        }

        btn.disabled = true;
        const origText = btn.textContent;
        btn.textContent = "Sending…";
        setTimeout(() => {
          saved.push({ key, type, data, at: new Date().toISOString() });
          saveEnquiries(saved);
          btn.disabled = false;
          btn.textContent = origText;
          statusEl.innerHTML =
            '<div class="ok">Thank you! Saved in this browser. A live backend is needed to deliver it to Roshani.</div>';
          form.reset();
        }, 700);
      });
    };

    setupMiniForm($("#ft"), "talk", true);
    setupMiniForm($("#qa"), "question", false);

    const modal = $("#md");
    const closeModal = () => modal && modal.classList.remove("open");
    if ($("#lt") && modal) {
      $("#lt").onclick = () => {
        modal.classList.add("open");
        setTimeout(() => $("#ft").elements.name.focus(), 300);
      };
    }
    if ($("#mx")) $("#mx").onclick = closeModal;
    if (modal) {
      modal.onclick = (e) => {
        if (e.target === modal) closeModal();
      };
    }
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeModal();
    });
  }

  /* --------------------------------------------------------------------------
     Hash Routing & Navigation
     -------------------------------------------------------------------------- */
  function route() {
    const hash = location.hash.slice(1);
    const course = COURSES.find((c) => "course-" + c[0] === hash);
    const isPortal = hash === "portal";

    $("#main").style.display = course || isPortal ? "none" : "";
    $("#det").style.display = course ? "block" : "none";
    $("#pt").style.display = isPortal ? "block" : "none";

    if (!course && !isPortal && RT.resizeHeroCanvas) {
      RT.resizeHeroCanvas();
    }

    if (isPortal) {
      window.scrollTo({ top: 0, behavior: "instant" });
      RT.renderPortal();
    }

    if (course) {
      const related = COURSES.filter((x) => x[2] === course[2] && x !== course).slice(0, 3);
      $("#dc").innerHTML = `<a href="#courses" class="btn">← All courses</a>
        <div class="eyebrow" style="margin-top:40px">${course[2]}</div>
        <h2 class="rv in">${course[1]}</h2>
        <p style="color:var(--mu);max-width:60ch;font-size:1.15rem">${course[3]}</p>
        <div class="two" style="margin-top:50px">
          <div>
            <h3 style="margin-bottom:10px">Curriculum, beginner to advanced</h3>
            <p class="note">Proposed curriculum – pending company review before publishing.</p>
            ${course[5].map((m, i) => `<div class="dm"><b>0${i + 1}</b>${m}</div>`).join("")}
            <h3 style="margin:34px 0 12px">Skills developed</h3>
            <div class="tp">${course[4].map((t) => `<span>${t}</span>`).join("")}</div>
            <p style="color:var(--mu)">Fees, batch dates, duration and certification: Contact us for details.</p>
          </div>
          <div>
            <h3 style="margin-bottom:14px">Enquire about ${course[1]}</h3>
            <p class="note">Use the main enquiry form.</p>
            <p><a class="btn p" href="#contact" data-e="${course[1]}">Enquire Now</a></p>
            <h3 style="margin:34px 0 12px">Related courses</h3>
            ${related.map((r) => `<p><a href="#course-${r[0]}" style="color:var(--te)">${r[1]} →</a></p>`).join("")}
          </div>
        </div>`;

      document.title = `${course[1]} Course – Roshani Technologies`;
      window.scrollTo({ top: 0, behavior: "instant" });
    } else {
      document.title = "Roshani Technologies – CAD, BIM & Product Design Training, Vadodara";
    }
  }

  function initNavigation() {
    if ($("#top")) {
      $("#top").onclick = () => window.scrollTo({ top: 0 });
    }
    if ($("#mb") && $("#lk")) {
      $("#mb").onclick = () => $("#lk").classList.toggle("o");
      $("#lk").onclick = () => $("#lk").classList.remove("o");
    }

    window.addEventListener("hashchange", () => {
      route();
      const hash = location.hash.slice(1);
      const target = hash && document.getElementById(hash);
      if (target && $("#main").style.display !== "none") {
        setTimeout(() => target.scrollIntoView(), 30);
      }
    });
    route();
  }

  /* --------------------------------------------------------------------------
     Bootstrap
     -------------------------------------------------------------------------- */
  initMarquee();
  initCourses();
  initSections();
  initForms();
  RT.initPortal();
  RT.initEffects();
  initNavigation();
})(window.RT);
