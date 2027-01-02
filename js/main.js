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
    PROJECTS,
    MARQUEE_LABELS,
    KEY_FEATURES,
    generateArtSvg,
  } = RT;
  const esc = RT.escapeHtml || ((s) => String(s));

  const { PDM, AEC, SPECIAL } = CATEGORIES;
  let activeCategory = PDM;
  let activeProjectCategory = "All";

  const ORGANIZED_SERVICES = [
    [
      "Software Solutions",
      "Licensed CAD, BIM and product design software tailored for engineering offices, studios and educational labs.",
      "software-solutions",
    ],
    [
      "Hardware Compatibility",
      "Practical guidance on workstations, GPUs and hardware configurations suited to demanding CAD and BIM workloads.",
      "hardware-compatibility",
    ],
    [
      "Skilled Manpower",
      "Trained CAD, BIM and product design professionals ready to support project delivery and drafting schedules.",
      "skilled-manpower",
    ],
    [
      "Corporate Training",
      "Customised team training programmes delivered on site or at Technology Park Roshani to standardise team output.",
      "corporate-training",
    ],
    [
      "Architecture, Interior & Structural Consultancy",
      "Technical consultancy covering architectural planning, interior detailing, structural steel/concrete modelling and BIM coordination.",
      "architecture-interior-structural-consultancy",
    ],
    [
      "Product Design Consultancy",
      "Concept-to-model mechanical and industrial product design support, assemblies, surface modelling and manufacturing drawings.",
      "product-design-consultancy",
    ],
  ];

  /* --------------------------------------------------------------------------
     Client & Organisation Dual Wavy Ribbons
     -------------------------------------------------------------------------- */
  function initMarquee() {
    const tl = $("#tl");
    if (!tl || !RT.createTextLoop || !RT.CLIENT_RIBBONS) return;

    RT.createTextLoop(tl, {
      items: RT.CLIENT_RIBBONS.companies,
      logoSheet: RT.CLIENT_RIBBONS.sheet,
      crossItems: RT.CLIENT_RIBBONS.government,
      logoTone: "light",
      crossLogoTone: "light",
      ribbonGap: 0,
      crossMirror: true,
      crossOnTop: true,
      shape: "wave",
      speed: 62,
      direction: "forward",
      separator: "✦",
      curviness: 40,
      tilt: 0,
      fontSize: 22,
      fontWeight: 700,
      letterSpacing: 1.5,
      uppercase: false,
      color: "#FFFDF7",
      ribbon: true,
      ribbonColor: "#244C3A",
      ribbonWidth: 60,
      itemHeight: 32,
      itemPad: 28,
      logoMaxWidth: 118,
      edgeFade: 0,
      cross: true,
      crossColor: "#C96B50",
      crossTextColor: "#18382B",
      crossAngle: 10,
      draggable: true,
      scrollBoost: 0.4,
      outline: false,
      pauseOnHover: true,
    });
  }

  const STATIC_COURSES_BY_SLUG = new Map(COURSES.map((c) => [c[0], c]));
  let refreshCourseConsumers = () => {};

  function mapApiCategoryToLanding(rawCategory) {
    const cat = String(rawCategory || "").trim();
    const low = cat.toLowerCase();
    if (low === "aec" || low.includes("architecture, engineering")) return AEC;
    if (low === "pdm" || low.includes("product designing and manufacturing")) return PDM;
    if (low === "professional" || low === "professional courses" || low === "special courses") {
      return SPECIAL;
    }
    return PDM;
  }

  function getSafeCourseCoverUrl(raw) {
    const s = String(raw || "").trim();
    if (!s) return "";
    if (s.startsWith("/") && !s.startsWith("//")) return s;
    if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(s)) return s;
    try {
      const parsed = new URL(s);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") return parsed.toString();
    } catch {
      return "";
    }
    return "";
  }

  // Tries the next image type for a course card when the current file does not exist
  RT.courseImgFallback = (img) => {
    const exts = ["png", "jpeg", "webp", "svg"];
    const n = +img.dataset.n;
    if (n < exts.length) {
      img.dataset.n = n + 1;
      img.src = `/assets/images/courses/${encodeURIComponent(img.dataset.b)}.${exts[n]}`;
    } else if (!img.dataset.fallbackDone) {
      img.dataset.fallbackDone = "1";
      img.src = img.dataset.catFallback || "/assets/images/banner-cad.jpg";
    } else {
      img.onerror = null;
    }
  };

  function coursePath(slug) {
    return `/courses/${encodeURIComponent(slug)}`;
  }

  function renderCourses() {
    const queryEl = $("#q");
    const sortEl = $("#so");
    const countEl = $("#cnt");
    const gridEl = $("#grid");
    if (!queryEl || !sortEl || !countEl || !gridEl) return;

    const query = queryEl.value.toLowerCase();
    const categoryCourses = COURSES.filter((course) => course[2] === activeCategory);
    let list = categoryCourses.filter(
      (c) =>
        (c[1] + c[3] + (c[5] || []).join() + (c[4] || []).join()).toLowerCase().includes(query)
    );

    const sortMode = sortEl.value;
    if (sortMode === "a") list.sort((a, b) => a[1].localeCompare(b[1]));
    if (sortMode === "z") list.sort((a, b) => b[1].localeCompare(a[1]));

    countEl.textContent = `${list.length} of ${categoryCourses.length} courses`;
    const cardHtml = (c) => {
      const imgBase = (RT.COURSE_IMAGES && RT.COURSE_IMAGES[c[0]]
        ? RT.COURSE_IMAGES[c[0]]
        : c[0]
      ).replace(/\.[^.]+$/, "");
      const catFallback =
        c[2] === AEC
          ? "/assets/images/arch-bim.jpg"
          : c[2] === SPECIAL
            ? "/assets/images/studio-training.jpg"
            : "/assets/images/mech-design.jpg";
      const banner = {
        "code-warrior": "code-warrior-banner.webp",
        "rachnakar": "creative-designer-banner.webp",
        "nav-nirman": "master-builder-banner.webp",
        "lakshya-nirman": "solid-foundations-banner.webp",
        "purposeful-construction": "prayojanarthak-nirman.webp"
      }[c[0]];
      const safeCover = banner ? "/assets/images/courses/" + banner : getSafeCourseCoverUrl(c[6]);
      const thumbSrc = safeCover || `/assets/images/courses/${encodeURIComponent(imgBase)}.jpg`;
      const onErrorAttr = safeCover
        ? `this.onerror=null;this.src='${esc(catFallback)}'`
        : `RT.courseImgFallback(this)`;
      const topicsHtml = (c[4] || []).map((t) => `<span>${esc(t)}</span>`).join("");
      return `<article class="cc rv in cc-${esc(c[0])}${c[2] === SPECIAL ? " professional-course" : ""}">
        <a class="cc-course-link" href="${coursePath(c[0])}" data-route="${coursePath(c[0])}" aria-label="View ${esc(c[1])} course details"></a>
        <div class="th"><img src="${esc(thumbSrc)}" data-b="${esc(imgBase)}" data-n="0" data-cat-fallback="${esc(catFallback)}" onerror="${onErrorAttr}" alt="${esc(c[1])}" loading="lazy"></div>
        <div class="cb">
          <small>${esc(c[2])}</small>
          <h3>${esc(c[1])}</h3>
          <p>${esc(c[3])}</p>
          ${topicsHtml ? `<div class="tp">${topicsHtml}</div>` : ""}
          <div class="ac">
            <a class="btn" href="/contact?enquiry=course&course=${encodeURIComponent(c[0])}" data-route="/contact" data-course-slug="${esc(c[0])}">Enquire Now</a>
          </div>
        </div>
      </article>`;
    };

    gridEl.innerHTML = list.length ? list.map(cardHtml).join("") : "<p>No matching courses.</p>";
    updateCoursePage(0);
  }

  let coursePage = 0;
  let pageSize = 1;
  let pageCount = 0;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  let movingCards = [];
  let courseGap = 0;
  let progress = 0;
  let syncCourseMotion = () => {};

  function positionCourses() {
    for (const { card, incoming } of movingCards) {
      const shift = progress - (incoming ? 1 : 0);
      card.style.translate = "calc(" + shift * 100 + "% + " + shift * courseGap + "px) 0";
    }
  }

  function updateCoursePage(page, offset = 0) {
    const grid = $("#grid");
    const cards = grid.querySelectorAll(".cc");
    pageSize = Number(getComputedStyle(grid).getPropertyValue("--per-page")) || 1;
    courseGap = parseFloat(getComputedStyle(grid).columnGap) || 0;
    pageCount = cards.length > pageSize ? cards.length : 1;
    coursePage = pageCount ? (page + pageCount) % pageCount : 0;
    $("#course-controls").hidden = pageCount < 2;
    $("#course-position").textContent = (coursePage + 1) + " / " + pageCount;
    progress = offset;
    movingCards = [];
    cards.forEach((card, index) => {
      const slot = (index - coursePage + cards.length) % cards.length;
      const incoming = pageCount > 1 && slot === cards.length - 1;
      const visible = slot < pageSize;
      card.style.gridColumn = String(visible ? slot + 1 : 1);
      card.inert = !visible && !incoming;
      card.querySelectorAll("a").forEach(link => { link.tabIndex = visible ? 0 : -1; });
      card.style.visibility = visible || incoming ? "visible" : "hidden";
      if (visible || incoming) movingCards.push({ card, incoming });
    });
    positionCourses();
    syncCourseMotion();
  }

  async function syncCoursesFromApi() {
    try {
      const res = await fetch("/api/content");
      if (!res.ok) return;
      const data = await res.json().catch(() => null);
      if (!data || !Array.isArray(data.courses) || data.courses.length === 0) return;

      const deletedSlugs = new Set(
        Array.isArray(data.deletedCourseSlugs)
          ? data.deletedCourseSlugs.map((s) => String(s || "").trim().toLowerCase())
          : []
      );
      const seenSlugs = new Set();
      const nextList = [];

      data.courses
        .filter((item) => item && item.slug && item.name)
        .forEach((item) => {
          const slugKey = String(item.slug).trim().toLowerCase();
          if (slugKey === "prayojanarthak-nirman" || deletedSlugs.has(slugKey) || seenSlugs.has(slugKey)) return;
          seenSlugs.add(slugKey);
          const fallback = STATIC_COURSES_BY_SLUG.get(item.slug);
          const landingCategory = mapApiCategoryToLanding(item.category);
          const topics =
            Array.isArray(item.topics) && item.topics.length
              ? item.topics
              : (fallback && fallback[4]) || [];
          const modules =
            Array.isArray(item.modules) && item.modules.length
              ? item.modules
              : (fallback && fallback[5]) || [item.description || `${item.name} overview`];
          const coverImage = getSafeCourseCoverUrl(item.coverImage);
          nextList.push([
            item.slug,
            item.name,
            landingCategory,
            item.description || (fallback && fallback[3]) || "",
            topics,
            modules,
            coverImage,
          ]);
        });

      STATIC_COURSES_BY_SLUG.forEach((tuple, slug) => {
        const slugKey = String(slug).trim().toLowerCase();
        if (!seenSlugs.has(slugKey) && !deletedSlugs.has(slugKey)) {
          seenSlugs.add(slugKey);
          nextList.push(tuple);
        }
      });

      if (nextList.length > 0) {
        COURSES.length = 0;
        COURSES.push(...nextList);
        renderCourses();
        const courseSelect = $("#cs");
        if (courseSelect) {
          const prevVal = courseSelect.value;
          courseSelect.innerHTML =
            '<option value="">Select course</option>' +
            COURSES.map((c) => `<option>${esc(c[1])}</option>`).join("");
          if (prevVal) courseSelect.value = prevVal;
        }
        refreshCourseConsumers();
        if (location.pathname.startsWith("/courses/")) {
          route();
        }
      }
    } catch {
      // Fall back silently to static RT.COURSES
    }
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
      const categoryCards = [
        [PDM, "Product Designing and Manufacturing", "Mechanical CAD, assemblies, product design and automation."],
        [AEC, "Architecture, Engineering, and Construction", "Architecture, civil engineering, BIM and 3D modelling."],
        [SPECIAL, "Professional Courses", "Code Warrior, Solid Foundations, Creative Designer and Master Builder."],
      ];

      chips.innerHTML = categoryCards
        .map(([category, title, description], index) => `
          <button class="course-category-card${category === activeCategory ? " a" : ""}" aria-pressed="${category === activeCategory}" data-c="${category}" type="button">
            <small>${String(index + 1).padStart(2, "0")}</small>
            <h3>${title}</h3>
            <p>${description}</p>
          </button>
        `)
        .join("");

      chips.onclick = (e) => {
        const btn = e.target.closest(".course-category-card");
        if (!btn) return;
        if (activeCategory === btn.dataset.c) return;
        activeCategory = btn.dataset.c;
        $$("#chips .course-category-card").forEach((x) => {
          const on = x === btn;
          x.classList.toggle("a", on);
          x.setAttribute("aria-pressed", on ? "true" : "false");
        });
        renderCourses();
      };
    }

    function selectServiceTab(key) {
      $$("#svc-tabs .svc-tab").forEach((t) => {
        const on = t.dataset.svc === key;
        t.classList.toggle("is-active", on);
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
      });
      const panels = { software: "#svc-panel-software", training: "#courses", consultancy: "#svc-panel-consultancy" };
      Object.keys(panels).forEach((k) => {
        const el = $(panels[k]);
        if (el) el.hidden = k !== key;
      });
    }
    RT.selectServiceTab = selectServiceTab;
    const svcTabs = $("#svc-tabs");
    if (svcTabs) {
      svcTabs.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-svc]");
        if (btn) selectServiceTab(btn.dataset.svc);
      });
      svcTabs.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        const tabs = $$("#svc-tabs .svc-tab");
        const i = tabs.findIndex((t) => t.classList.contains("is-active"));
        const next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
        selectServiceTab(next.dataset.svc);
        next.focus();
      });
      selectServiceTab("training");
    }

    if ($("#q")) $("#q").oninput = renderCourses;
    if ($("#so")) $("#so").onchange = renderCourses;
    const courseCarousel = $("#course-carousel");
    if (courseCarousel) {
      const toggle = $("#course-toggle");
      let paused = reducedMotion.matches;
      const grid = $("#grid");
      let frame;
      let lastTime;
      let inView = false;
      let hovering = false;
      const advance = (now) => {
        progress += Math.min(now - lastTime, 100) / 8500;
        lastTime = now;
        if (progress >= 1) {
          updateCoursePage(coursePage - 1, progress - 1);
          return;
        }
        positionCourses();
        frame = requestAnimationFrame(advance);
      };
      syncCourseMotion = () => {
        cancelAnimationFrame(frame);
        toggle.textContent = paused ? "Play" : "Pause";
        if (paused || hovering || !inView || pageCount < 2 || grid.matches(":focus-within")) return;
        lastTime = performance.now();
        frame = requestAnimationFrame(advance);
      };
      toggle.addEventListener("click", () => {
        paused = !paused;
        if (paused) updateCoursePage(coursePage - Math.round(progress));
        else syncCourseMotion();
      });
      grid.addEventListener("pointerenter", (event) => {
        hovering = event.pointerType === "mouse";
        syncCourseMotion();
      });
      grid.addEventListener("pointerleave", () => {
        hovering = false;
        syncCourseMotion();
      });
      grid.addEventListener("focusin", (event) => {
        if (event.target.matches(":focus-visible")) updateCoursePage(coursePage);
        else syncCourseMotion();
      });
      grid.addEventListener("focusout", () => requestAnimationFrame(syncCourseMotion));
      courseCarousel.addEventListener("click", (event) => {
        const button = event.target.closest("[data-course-direction]");
        if (button) updateCoursePage(coursePage + Number(button.dataset.courseDirection));
      });
      new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        syncCourseMotion();
      }).observe(courseCarousel);
      new ResizeObserver(() => {
        const size = Number(getComputedStyle($("#grid")).getPropertyValue("--per-page")) || 1;
        if (size !== pageSize) updateCoursePage(coursePage);
      }).observe(courseCarousel);
    }
    renderCourses();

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

    const pdmCount = COURSES.filter((c) => c[2] === PDM).length;
    const aecCount = COURSES.filter((c) => c[2] === AEC).length;
    const specialCount = COURSES.filter((c) => c[2] === SPECIAL).length;
    const expertiseTabs = [
      [
        "Product Designing and Manufacturing",
        "CATIA, Inventor Professional, iLogic programming and Fusion 360 cover parts, assemblies and product design.",
        pdmCount,
        "courses",
      ],
      [
        "Architecture, Engineering, and Construction",
        "AutoCAD, Revit, Tekla Structures, SketchUp Pro, Rhinoceros and Grasshopper take you from drafting to BIM and parametric design.",
        aecCount,
        "courses",
      ],
      [
        "Professional Courses",
        "Explore focused professional training programmes, including Code Warrior, Solid Foundations, Creative Designer and Master Builder.",
        specialCount,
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
        6,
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
      const renderServiceCards = (duplicate) =>
        ORGANIZED_SERVICES.map(
          (s) =>
            `<a class="service-card" href="/contact?enquiry=service&service=${s[2]}" data-route="/contact" data-service-slug="${s[2]}"${duplicate ? ' tabindex="-1"' : ""}><h3>${s[0]}</h3><p>${s[1]}</p><span>Enquire →</span></a>`
        ).join("");

      sv.innerHTML = `
        <div class="sv-track">
          <div class="sv-group">${renderServiceCards(false)}</div>
          <div class="sv-group" aria-hidden="true">${renderServiceCards(true)}</div>
        </div>`;

      let svDragging = false;
      let svStartX = 0;
      let svStartScroll = 0;
      sv.addEventListener("pointerdown", (e) => {
        if (e.button !== 0 && e.pointerType === "mouse") return;
        svDragging = true;
        svStartX = e.clientX;
        svStartScroll = sv.scrollLeft;
        sv.classList.add("is-dragging");
        if (sv.setPointerCapture) {
          try { sv.setPointerCapture(e.pointerId); } catch {}
        }
      });
      sv.addEventListener("pointermove", (e) => {
        if (!svDragging) return;
        sv.scrollLeft = svStartScroll - (e.clientX - svStartX);
      });
      const endSvDrag = (e) => {
        if (!svDragging) return;
        svDragging = false;
        sv.classList.remove("is-dragging");
        if (e && sv.releasePointerCapture) {
          try { sv.releasePointerCapture(e.pointerId); } catch {}
        }
      };
      sv.addEventListener("pointerup", endSvDrag);
      sv.addEventListener("pointercancel", endSvDrag);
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
          .map(([p]) => {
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
  }

  // ── Inquiry Section ──────────────────────────────────────────────────────────

  function validateInquiryForm(form) {
    let valid = true;

    function setErr(name, msg) {
      const field = form.elements[name];
      if (!field) return;
      const err = field.closest('.iq-field, .fr')?.querySelector('.er');
      if (err) err.textContent = msg;
      if (msg) valid = false;
    }

    // Clear all errors first
    form.querySelectorAll('.er').forEach(el => el.textContent = '');

    const type = form.dataset.type || 'course';
    const name  = (form.elements.name?.value  || '').trim();
    const email = (form.elements.email?.value || '').trim();
    const phone = (form.elements.phone?.value || '').trim();

    if (!name)                              setErr('name',  'Enter your name');
    if (!/^\S+@\S+\.\S+$/.test(email))     setErr('email', 'Valid email required');
    if (!/^\d{8,16}$/.test(phone)) setErr('phone', 'Enter 8 to 16 digits');

    if (type === 'course') {
      const courseType = (form.elements.courseType?.value || '').trim();
      const course = (form.elements.course?.value || '').trim();
      if (!courseType) setErr('courseType', 'Select a category');
      else if (!course) setErr('course', 'Select a course');
    } else if (type === 'service') {
      const service = (form.elements.service?.value || '').trim();
      if (!service) setErr('service', 'Select a service');
    }

    return valid;
  }

  async function submitInquiryForm(form) {
    const btn    = form.querySelector('[type="submit"]');
    const status = form.querySelector('.iq-status');

    btn.disabled    = true;
    btn.textContent = 'Sending…';
    if (status) status.innerHTML = '';

    const type = form.dataset.type || 'course';
    const data = {
      name:  (form.elements.name?.value  || '').trim(),
      email: (form.elements.email?.value || '').trim(),
      phone: (form.elements.phone?.value || '').trim(),
      msg:   (form.elements.msg?.value   || '').trim(),
    };

    if (type === 'course') {
      const courseOption = form.elements.course?.selectedOptions[0];
      data.course = (courseOption?.textContent || '').trim();
      data.courseSlug = (form.elements.course?.value || '').trim();
      data.courseCategory = (form.elements.courseType?.value || '').trim();
      data.mode   = (form.elements.mode?.value   || '').trim();
    } else if (type === 'service') {
      const serviceOption = form.elements.service?.selectedOptions[0];
      data.service = (serviceOption?.textContent || '').trim();
      data.serviceSlug = (form.elements.service?.value || '').trim();
    }

    try {
      const res = await postEnquiry(type, data);
      form.reset();
      form.dataset.type = (form.elements.enquiryType?.value || "course").trim();
      const courseTypeField = $("#iq-course-type-field");
      const courseWrap = $("#iq-course-wrap");
      const serviceWrap = $("#iq-service-wrap");
      if (courseTypeField) courseTypeField.style.display = "";
      if (courseWrap) courseWrap.style.display = "none";
      if (serviceWrap) serviceWrap.style.display = "none";
      if (form.elements.course) form.elements.course.innerHTML = '<option value="">Choose a course\u2026</option>';
      if (form.elements.service) form.elements.service.innerHTML = '<option value="">Select a service\u2026</option>';
      if (status) status.innerHTML = `<div class="ok">${esc(res.message || 'Thank you. We\u2019ll be in touch soon.')}</div>`;
    } catch (err) {
      if (status) status.innerHTML = `<div class="er">${esc(err.message || 'Something went wrong. Please try again.')}</div>`;
    } finally {
      btn.disabled    = false;
      btn.textContent = 'Send Enquiry';
    }
  }

  function initInquirySection() {
    const form = $("#qa");
    if (!form) return;

    const phoneInput = form.elements.phone;
    phoneInput.addEventListener("input", () => {
      const value = phoneInput.value;
      if (!/\D/.test(value)) return;
      const caret = value.slice(0, phoneInput.selectionStart).replace(/\D/g, "").length;
      phoneInput.value = value.replace(/\D/g, "");
      phoneInput.setSelectionRange(caret, caret);
    });

    const enquiryTypeSelect = form.elements.enquiryType;
    const typeSelect = form.elements.courseType;
    const courseSelect = form.elements.course;
    const courseWrap = $("#iq-course-wrap");
    const serviceWrap = $("#iq-service-wrap");
    const serviceSelect = form.elements.service;

    function populateCoursesByCategory(category) {
      if (!courseSelect) return;
      courseSelect.innerHTML = '<option value="">Choose a course\u2026</option>';
      if (!category || !COURSES) {
        if (courseWrap) courseWrap.style.display = "none";
        return;
      }
      const filtered = COURSES.filter(c => c[2] === category);
      filtered.forEach(c => {
        const opt = document.createElement("option");
        opt.value = c[0];
        opt.textContent = c[1];
        courseSelect.appendChild(opt);
      });
      if (courseWrap) courseWrap.style.display = "flex";
    }

    function populateServices() {
      if (!serviceSelect) return;
      serviceSelect.innerHTML = '<option value="">Select a service\u2026</option>';
      (ORGANIZED_SERVICES || []).forEach((s) => {
        const opt = document.createElement("option");
        opt.value = s[2];
        opt.textContent = s[0];
        serviceSelect.appendChild(opt);
      });
    }

    function applyEnquiryType(type) {
      const nextType = type === "service" ? "service" : "course";
      form.dataset.type = nextType;
      if (enquiryTypeSelect) enquiryTypeSelect.value = nextType;

      const courseTypeField = $("#iq-course-type-field");
      if (nextType === "course") {
        if (courseTypeField) courseTypeField.style.display = "";
        if (typeSelect) populateCoursesByCategory(typeSelect.value);
      } else {
        if (courseTypeField) courseTypeField.style.display = "none";
        if (courseWrap) courseWrap.style.display = "none";
      }
      if (serviceWrap) serviceWrap.style.display = nextType === "service" ? "flex" : "none";

      const formTitle = $("#iq-form-title");
      if (formTitle) formTitle.textContent = nextType === "service" ? "Service Enquiry" : "Course Enquiry";
    }

    function setEnquiryCourse(slug) {
      const course = COURSES.find((item) => item[0] === slug);
      if (!course) {
        applyEnquiryType("course");
        return;
      }
      applyEnquiryType("course");
      if (typeSelect) typeSelect.value = course[2];
      populateCoursesByCategory(course[2]);
      if (courseSelect) courseSelect.value = course[0];
    }

    function setEnquiryService(slug) {
      const service = (ORGANIZED_SERVICES || []).find((s) => s[2] === slug);
      if (!service) {
        applyEnquiryType("course");
        return;
      }
      applyEnquiryType("service");
      populateServices();
      if (serviceSelect) serviceSelect.value = slug;
    }

    RT.setEnquiryCourse = setEnquiryCourse;
    RT.setEnquiryService = setEnquiryService;

    refreshCourseConsumers = () => {
      if (form.dataset.type === "course" && typeSelect && typeSelect.value) {
        const prevCourse = courseSelect ? courseSelect.value : "";
        populateCoursesByCategory(typeSelect.value);
        if (courseSelect && prevCourse) courseSelect.value = prevCourse;
      }
      applyEnquiryPreset();
    };

    typeSelect.addEventListener("change", () => {
      populateCoursesByCategory(typeSelect.value);
    });

    if (enquiryTypeSelect) {
      enquiryTypeSelect.addEventListener("change", () => {
        applyEnquiryType(enquiryTypeSelect.value);
      });
    }

    applyEnquiryType("course");
    populateServices();

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (validateInquiryForm(form)) {
        await submitInquiryForm(form);
      }
    });
  }

  /* --------------------------------------------------------------------------
     Forms & Contact Modal (Persisted via /api/enquiries)
     -------------------------------------------------------------------------- */
  async function postEnquiry(type, data) {
    const res = await fetch("/api/enquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, data }),
    });
    const out = await res.json();
    if (!res.ok) throw new Error(out.error || "Could not submit enquiry.");
    return out;
  }

  function initForms() {
    document.addEventListener("submit", async (e) => {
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

      const statusEl = form.querySelector(".st");
      const btn = form.querySelector("button[type='submit']") || form.querySelector("button");
      if (!valid) return;

      btn.disabled = true;
      btn.textContent = "Sending…";
      try {
        const out = await postEnquiry(form.dataset.k, data);
        btn.textContent = "Sent ✓";
        statusEl.innerHTML = `<div class="ok">${out.message}</div>`;
        form.reset();
      } catch (err) {
        btn.textContent = "Send enquiry";
        statusEl.innerHTML = `<div class="er">${err.message}</div>`;
      } finally {
        btn.disabled = false;
      }
    });

    const setupMiniForm = (form, type, requireConsent) => {
      if (!form) return;
      form.addEventListener("submit", async (e) => {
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

        const statusEl = form.querySelector(".st");
        const btn = form.querySelector('button[type="submit"]');
        btn.disabled = true;
        const origText = btn.textContent;
        btn.textContent = "Sending…";
        try {
          const out = await postEnquiry(type, data);
          statusEl.innerHTML = `<div class="ok">${out.message}</div>`;
          form.reset();
        } catch (err) {
          statusEl.innerHTML = `<div class="er">${err.message}</div>`;
        } finally {
          btn.disabled = false;
          btn.textContent = origText;
        }
      });
    };

    setupMiniForm($("#ft"), "talk", true);
    initInquirySection();

    const modal = $("#md");
    const closeModal = () => modal && modal.classList.remove("open");
    RT.bindModalButton = () => {
      if ($("#lt") && modal) {
        $("#lt").onclick = () => {
          modal.classList.add("open");
          setTimeout(() => $("#ft").elements.name.focus(), 300);
        };
      }
    };
    RT.bindModalButton();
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

  /* Reads the enquiry category + item passed via URL query params, e.g.
     /contact?enquiry=course&course=autocad or /contact?enquiry=service&service=software-solutions */
  function enquiryQuery() {
    const params = new URLSearchParams(location.search);
    const type = (params.get("enquiry") || "").trim().toLowerCase();
    const slug = (params.get("course") || params.get("service") || "").trim();
    return { type, slug };
  }

  function applyEnquiryPreset() {
    const { type, slug } = enquiryQuery();
    if (type === "course" && slug && RT.setEnquiryCourse) {
      RT.setEnquiryCourse(slug);
    } else if (type === "service" && slug && RT.setEnquiryService) {
      RT.setEnquiryService(slug);
    }
  }

  /* --------------------------------------------------------------------------
     Multi-Page History Routing (/ , /services , /blogs , /blogs/:slug , /faq , /contact , /login , /signup , /dashboard)
     -------------------------------------------------------------------------- */
  function hideAllPages() {
    var hd = $("#hd"); if (hd) hd.style.display = "";
    var ft = $("footer"); if (ft) ft.style.display = "";
    var wa = $(".whatsapp-chat-button"); if (wa) wa.style.display = "";
    ["#main", "#page-services", "#page-blogs", "#page-faq", "#page-contact", "#det", "#blog-det", "#pt"].forEach((sel) => {
      const el = $(sel);
      if (el) el.style.display = "none";
    });
  }

  function route() {
    const rawPath = location.pathname.replace(/\/+$/, "") || "/";
    const hash = location.hash.slice(1);

    // Support legacy hash routes seamlessly
    let path = rawPath;
    if (hash === "services" || hash === "courses") path = "/services";
    else if (hash === "blogs") path = "/blogs";
    else if (hash === "faq") path = "/faq";
    else if (hash === "contact") path = "/contact";
    else if (hash === "login") path = "/login";
    else if (hash === "signup") path = "/signup";
    else if (hash === "dashboard" || hash === "portal") path = "/dashboard";
    else if (hash.startsWith("course-")) path = "/courses/" + hash.slice(7);
    else if (hash.startsWith("blog-")) path = "/blogs/" + hash.slice(5);

    if (path === "/login" || path === "/signup" || path === "/auth/callback" || path === "/verify-email") {
      if (RT.currentUser) {
        history.replaceState(null, "", "/dashboard");
        path = "/dashboard";
      } else {
        if (RT.hasInitialAuthState && RT.hasInitialAuthState()) return;
        if (RT.openAuthScreen) RT.openAuthScreen(path === "/signup" ? "signup" : "login");
        return;
      }
    } else if (RT.closeAuthScreen) {
      RT.closeAuthScreen();
    }

    hideAllPages();

    if (RT.syncRubberSegmentRoute) RT.syncRubberSegmentRoute(path);

    if (path === "/dashboard") {
      if (!RT.currentUser) {
        history.replaceState(null, "", "/login");
        if (RT.openAuthScreen) RT.openAuthScreen("login", "Please sign in to access your dashboard.");
        return;
      }
      $("#pt").style.display = "block";
      window.scrollTo({ top: 0, behavior: "instant" });
      RT.renderPortal();
      document.title = "Dashboard – Roshani Technologies";
      return;
    }

    if (path === "/services") {
      $("#page-services").style.display = "block";
      if (new URLSearchParams(location.search).get("tab") === "training") {
        RT.selectServiceTab("training");
        $("#svc-tabs").scrollIntoView({ behavior: "instant" });
      } else {
        window.scrollTo({ top: 0, behavior: "instant" });
      }
      document.title = "Services & Training Courses – Roshani Technologies";
      return;
    }

    if (path === "/blogs") {
      $("#page-blogs").style.display = "block";
      window.scrollTo({ top: 0, behavior: "instant" });
      document.title = "Engineering Blogs – Roshani Technologies";
      return;
    }

    if (path.startsWith("/blogs/")) {
      const slug = path.slice(7);
      $("#blog-det").style.display = "block";
      window.scrollTo({ top: 0, behavior: "instant" });
      if (RT.renderBlogDetail) RT.renderBlogDetail(slug);
      return;
    }

    if (path === "/faq") {
      $("#page-faq").style.display = "block";
      window.scrollTo({ top: 0, behavior: "instant" });
      document.title = "FAQ – Roshani Technologies";
      return;
    }

    if (path === "/contact") {
      var hd = $("#hd"); if (hd) hd.style.display = "none";
      var ft = $("footer"); if (ft) ft.style.display = "none";
      var wa = $(".whatsapp-chat-button"); if (wa) wa.style.display = "none";
      $("#page-contact").style.display = "block";
      const fromCourse = enquiryQuery().type === "course";
      const back = $("#enquiry-back");
      back.href = fromCourse ? "/services?tab=training" : "/";
      back.dataset.route = fromCourse ? "/services" : "/";
      back.querySelector("span").textContent = fromCourse ? "Back to Services" : "Back to Home";
      window.scrollTo({ top: 0, behavior: "instant" });
      document.title = "Inquiry – Roshani Technologies";
      applyEnquiryPreset();
      return;
    }

    if (path.startsWith("/courses/")) {
      const slug = decodeURIComponent(path.slice(9));
      const course = COURSES.find((c) => c[0] === slug);
      if (course) {
        const related = COURSES.filter((x) => x[2] === course[2] && x !== course).slice(0, 3);
        const safeCover = getSafeCourseCoverUrl(course[6]);
        $("#det").style.display = "block";
        $("#dc").innerHTML = `<a href="/services" data-route="/services" class="btn">← Back to Services &amp; Courses</a>
          <div class="eyebrow" style="margin-top:36px">${esc(course[2])}</div>
          <h2 class="rv in">${esc(course[1])}</h2>
          <p style="color:var(--mu);max-width:60ch;font-size:1.15rem">${esc(course[3])}</p>
          ${safeCover ? `<div style="margin-top:24px;max-width:680px;border-radius:18px;overflow:hidden;border:1px solid var(--ln)"><img src="${esc(safeCover)}" alt="${esc(course[1])}" style="width:100%;max-height:340px;object-fit:cover;display:block"></div>` : ""}
          <div class="two" style="margin-top:44px">
            <div>
              <h3 style="margin-bottom:10px">Curriculum outline</h3>
              <p class="note">Course topics from foundational workflows to practical project application.</p>
              ${(course[5] || []).map((m, i) => `<div class="dm"><b>0${i + 1}</b>${esc(m)}</div>`).join("")}
              <h3 style="margin:34px 0 12px">Skills developed</h3>
              <div class="tp">${(course[4] || []).map((t) => `<span>${esc(t)}</span>`).join("")}</div>
              <p style="color:var(--mu)">Batch dates and fees: contact our team for current details.</p>
            </div>
            <div>
              <h3 style="margin-bottom:14px">Enquire about ${esc(course[1])}</h3>
              <p class="note">Use our enquiry form and our team will respond with schedule options.</p>
              <p><a class="btn p" href="/contact?enquiry=course&course=${encodeURIComponent(course[0])}" data-route="/contact" data-course-slug="${esc(course[0])}">Enquire Now</a></p>
              <h3 style="margin:34px 0 12px">Related courses</h3>
              ${related.map((r) => `<p><a href="${coursePath(r[0])}" data-route="${coursePath(r[0])}" style="color:var(--or)">${esc(r[1])} →</a></p>`).join("")}
            </div>
          </div>`;

        document.title = `${course[1]} Course – Roshani Technologies`;
        window.scrollTo({ top: 0, behavior: "instant" });
        return;
      }
    }

    // Default: Homepage /
    $("#main").style.display = "";
    if (RT.wakeToolsShowcase) RT.wakeToolsShowcase();
    window.scrollTo({ top: 0, behavior: "instant" });
    document.title = "Roshani Technologies – CAD, BIM & Product Design Training, Vadodara";
  }

  function navigate(targetPath) {
    if (!targetPath) return;
    if (location.pathname !== targetPath || location.hash) {
      history.pushState(null, "", targetPath);
    }
    route();
  }

  RT.navigate = navigate;
  RT.onRouteRefresh = route;

  function initNavigation() {
    if ($("#top")) {
      $("#top").onclick = () => window.scrollTo({ top: 0 });
    }
    if ($("#mb") && $("#lk")) {
      $("#mb").onclick = () => {
        const open = $("#lk").classList.toggle("o");
        $("#mb").setAttribute("aria-expanded", String(open));
      };
    }

    document.addEventListener("click", (e) => {
      const link = e.target.closest("[data-route]");
      if (!link) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      const lk = $("#lk");
      if (lk) lk.classList.remove("o");
      if ($("#mb")) $("#mb").setAttribute("aria-expanded", "false");
      const isContactRoute = link.dataset.route === "/contact";
      navigate(link.pathname + link.search);
      if (isContactRoute) {
        if (link.dataset.courseSlug && RT.setEnquiryCourse) {
          RT.setEnquiryCourse(link.dataset.courseSlug);
        } else if (link.dataset.serviceSlug && RT.setEnquiryService) {
          RT.setEnquiryService(link.dataset.serviceSlug);
        }
      }
    });

    window.addEventListener("popstate", route);
    window.addEventListener("hashchange", route);
    route();
  }

  function initHomeServiceTicker() {
    const ticker = $(".home-service-ticker");
    if (!ticker) return;

    const track = ticker.querySelector(".home-service-track");
    const originalGroup = track && track.querySelector(".home-service-group");
    if (!track || !originalGroup) return;

    const carousel = ticker.closest(".home-service-carousel");
    const previousButton = carousel && carousel.querySelector(".home-service-arrow--prev");
    const nextButton = carousel && carousel.querySelector(".home-service-arrow--next");
    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    const makeCloneGroup = () => {
      const clone = originalGroup.cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      clone.querySelectorAll("[tabindex]").forEach((el) => el.setAttribute("tabindex", "-1"));
      return clone;
    };

    // Mount leading and trailing clones for seamless infinite wrapping in both directions
    if (!track.dataset.infiniteReady) {
      track.insertBefore(makeCloneGroup(), originalGroup);
      track.appendChild(makeCloneGroup());
      track.dataset.infiniteReady = "1";
    }

    let groupWidth = 0;
    let isDragging = false;
    let isHovered = false;
    let isFocused = false;
    let isVisible = !("IntersectionObserver" in window);
    let pauseAutoUntil = 0;
    let startX = 0;
    let startScroll = 0;
    let rafId = 0;
    let lastTime = 0;
    let subPixelCarry = 0;

    function measureGroup() {
      const nextWidth = originalGroup.getBoundingClientRect().width;
      if (nextWidth > 0) {
        const hadWidth = groupWidth > 0;
        groupWidth = nextWidth;
        if (!hadWidth) {
          ticker.scrollLeft = groupWidth;
        }
      }
      const canScroll = groupWidth > ticker.clientWidth + 1;
      if (previousButton) previousButton.hidden = !canScroll;
      if (nextButton) nextButton.hidden = !canScroll;
    }

    function normalizeLoopScroll() {
      if (groupWidth <= 0) return;
      if (ticker.scrollLeft >= groupWidth * 2) {
        ticker.scrollLeft -= groupWidth;
      } else if (ticker.scrollLeft <= 1) {
        ticker.scrollLeft += groupWidth;
      }
    }

    function scrollByCard(direction) {
      normalizeLoopScroll();
      const card = originalGroup.querySelector(".home-service-card");
      const gap = parseFloat(getComputedStyle(originalGroup).columnGap) || 0;
      const distance = card ? card.getBoundingClientRect().width + gap : ticker.clientWidth * 0.8;
      pauseAutoUntil = performance.now() + 900;
      ticker.scrollBy({
        left: direction * distance,
        behavior: reducedMotionQuery.matches ? "auto" : "smooth",
      });
    }

    function tick(now) {
      rafId = 0;
      if (
        document.hidden ||
        !isVisible ||
        isDragging ||
        isHovered ||
        isFocused ||
        reducedMotionQuery.matches ||
        groupWidth <= ticker.clientWidth + 1
      ) {
        lastTime = 0;
        return;
      }

      if (now < pauseAutoUntil) {
        lastTime = now;
        rafId = requestAnimationFrame(tick);
        return;
      }

      if (!lastTime) lastTime = now;
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      subPixelCarry += dt * 42;
      const step = Math.trunc(subPixelCarry);
      if (step >= 1) {
        subPixelCarry -= step;
        ticker.scrollLeft += step;
        normalizeLoopScroll();
      }
      rafId = requestAnimationFrame(tick);
    }

    function wakeAutoScroll() {
      if (!rafId && !reducedMotionQuery.matches && !document.hidden && isVisible) {
        lastTime = 0;
        rafId = requestAnimationFrame(tick);
      }
    }

    if (previousButton) previousButton.addEventListener("click", () => scrollByCard(-1));
    if (nextButton) nextButton.addEventListener("click", () => scrollByCard(1));
    ticker.addEventListener("scroll", normalizeLoopScroll, { passive: true });
    window.addEventListener("resize", measureGroup);
    document.addEventListener("visibilitychange", wakeAutoScroll);

    if (carousel) {
      carousel.addEventListener("mouseenter", () => { isHovered = true; });
      carousel.addEventListener("mouseleave", () => {
        isHovered = false;
        wakeAutoScroll();
      });
      carousel.addEventListener("focusin", () => { isFocused = true; });
      carousel.addEventListener("focusout", (e) => {
        if (!carousel.contains(e.relatedTarget)) {
          isFocused = false;
          wakeAutoScroll();
        }
      });
    }

    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries) => {
          isVisible = Boolean(entries[0] && entries[0].isIntersecting);
          if (isVisible) wakeAutoScroll();
        },
        { threshold: 0.05 }
      );
      io.observe(ticker);
    }

    if (window.ResizeObserver) {
      const resizeObserver = new ResizeObserver(measureGroup);
      resizeObserver.observe(ticker);
      resizeObserver.observe(originalGroup);
    }

    ticker.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      if (e.target && e.target.closest && e.target.closest("a, button")) return;
      isDragging = true;
      startX = e.clientX;
      startScroll = ticker.scrollLeft;
      ticker.classList.add("is-dragging");
      if (ticker.setPointerCapture) {
        try { ticker.setPointerCapture(e.pointerId); } catch {}
      }
    });

    ticker.addEventListener("pointermove", (e) => {
      if (!isDragging) return;
      ticker.scrollLeft = startScroll - (e.clientX - startX);
      normalizeLoopScroll();
      startScroll = ticker.scrollLeft;
      startX = e.clientX;
    });

    const endDrag = (e) => {
      if (!isDragging) return;
      isDragging = false;
      ticker.classList.remove("is-dragging");
      if (e && ticker.releasePointerCapture) {
        try { ticker.releasePointerCapture(e.pointerId); } catch {}
      }
      wakeAutoScroll();
    };

    ticker.addEventListener("pointerup", endDrag);
    ticker.addEventListener("pointercancel", endDrag);
    measureGroup();
    wakeAutoScroll();
  }

  /* --------------------------------------------------------------------------
     Tools That Build Careers — Horizontal Scroll Showcase
     -------------------------------------------------------------------------- */
  function initToolsShowcase() {
    const pin = $("#tools-pin");
    const hole = $("#tools-hole");
    const track = $("#tools-track");
    const bar = $("#tools-bar");
    if (!pin || !hole || !track || !bar) return;

    const mainEl = $("#main");
    let pinVisible = !("IntersectionObserver" in window);
    let rafId = 0;

    function shouldPause() {
      if (document.hidden) return true;
      if (document.body.classList.contains("gate-on")) return true;
      if (mainEl && mainEl.style.display === "none") return true;
      return !pinVisible;
    }

    function wake() {
      if (!rafId && !shouldPause()) {
        rafId = requestAnimationFrame(frame);
      }
    }

    RT.wakeToolsShowcase = wake;
    document.addEventListener("visibilitychange", wake);

    const visEls = Array.from(pin.querySelectorAll(".vis"));
    if ("IntersectionObserver" in window) {
      const visObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            pinVisible = entry.isIntersecting;
            visEls.forEach((v) => v.classList.toggle("off", !entry.isIntersecting));
            if (pinVisible) wake();
          });
        },
        { threshold: 0.02 }
      );
      visObserver.observe(pin);
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let cur = 0;

    // Save scroll position when opening any software card, and restore it on return
    pin.querySelectorAll("a.sw").forEach((card) => {
      card.addEventListener("click", () => {
        try {
          sessionStorage.setItem("rt_return_scroll", String(window.scrollY || 0));
        } catch {}
      });
    });

    try {
      const savedY = sessionStorage.getItem("rt_return_scroll");
      if (savedY !== null) {
        sessionStorage.removeItem("rt_return_scroll");
        const y = parseFloat(savedY);
        if (!Number.isNaN(y) && y > 0) {
          window.scrollTo(0, y);
          const r = pin.getBoundingClientRect();
          const span = Math.max(1, r.height - (window.innerHeight || 1));
          cur = Math.min(Math.max(-r.top / span, 0), 1);
        }
      }
    } catch {}

    function applyFrame() {
      const r = pin.getBoundingClientRect();
      const h = window.innerHeight || 1;
      const w = window.innerWidth || 1;
      const span = Math.max(1, r.height - h);
      const tgt = Math.min(Math.max(-r.top / span, 0), 1);

      cur = reducedMotion ? tgt : cur + (tgt - cur) * 0.1;

      const hp = Math.min(cur / 0.2, 1);
      const R = Math.pow(hp, 2) * Math.hypot(w, h) * 0.55;
      hole.style.clipPath = `circle(${R.toFixed(1)}px at 50% 50%)`;

      const hp2 = Math.max((cur - 0.18) / 0.82, 0);
      const dist = Math.max(0, track.scrollWidth - w);
      const tx = w * (1 - Math.min(cur / 0.2, 1)) - hp2 * dist;
      track.style.transform = `translate3d(${tx.toFixed(1)}px, 0, 0)`;
      bar.style.width = `${(hp2 * 100).toFixed(2)}%`;
    }

    function frame() {
      rafId = 0;
      if (shouldPause()) return;
      applyFrame();
      rafId = requestAnimationFrame(frame);
    }

    applyFrame();
    wake();
  }

  function initToolboxPopup() {
    const popup = $("#toolboxPopup");
    const exploreBtn = $("#tbPopupExplore");
    const closeBtn = $("#tbPopupClose");
    const laterBtn = $("#tbPopupLater");
    if (!popup || !exploreBtn) return;

    let shown = false;
    let delayTimer = null;

    function closePopup() {
      popup.classList.remove("open");
      setTimeout(() => {
        if (!popup.classList.contains("open")) popup.hidden = true;
      }, 320);
    }

    function isSafeToShow() {
      const mainEl = $("#main");
      const gateEl = $("#gate");
      const mdEl = $("#md");
      if (document.hidden) return false;
      if (mainEl && mainEl.style.display === "none") return false;
      if (gateEl && gateEl.classList.contains("open")) return false;
      if (mdEl && mdEl.classList.contains("open")) return false;
      return true;
    }

    function showPopup() {
      if (shown) return;
      if (!isSafeToShow()) {
        delayTimer = setTimeout(showPopup, 3000);
        return;
      }
      shown = true;
      popup.hidden = false;
      requestAnimationFrame(() => popup.classList.add("open"));
    }

    function goToToolbox() {
      closePopup();
      if (location.pathname !== "/" && RT.navigate) {
        RT.navigate("/");
      }
      const pin = $("#tools-pin");
      if (!pin) return;
      requestAnimationFrame(() => {
        const r = pin.getBoundingClientRect();
        const pinTop = window.scrollY + r.top;
        const span = Math.max(1, pin.offsetHeight - (window.innerHeight || 1));
        const targetY = Math.round(pinTop + span * 0.21);
        if (RT.wakeToolsShowcase) RT.wakeToolsShowcase();
        window.scrollTo({ top: targetY, behavior: "smooth" });
      });
    }

    exploreBtn.addEventListener("click", goToToolbox);
    if (closeBtn) closeBtn.addEventListener("click", closePopup);
    if (laterBtn) laterBtn.addEventListener("click", closePopup);
    popup.addEventListener("click", (e) => {
      if (e.target === popup) closePopup();
    });
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && popup.classList.contains("open")) closePopup();
    });

    delayTimer = setTimeout(showPopup, 30000);
    window.addEventListener("beforeunload", () => {
      if (delayTimer) clearTimeout(delayTimer);
    });
  }

  /* --------------------------------------------------------------------------
     About Stats Count-Up Animation
     -------------------------------------------------------------------------- */
  function initAboutStats() {
    const card = $(".about-stats-card");
    if (!card) return;
    const nums = Array.from(card.querySelectorAll("b[data-count]"));
    if (!nums.length) return;

    const formatVal = (el, val) => {
      const suffix = el.dataset.suffix || "";
      const str = el.dataset.comma === "1" ? Math.round(val).toLocaleString("en-US") : String(Math.round(val));
      el.textContent = str + suffix;
    };

    const run = () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        nums.forEach((el) => formatVal(el, Number(el.dataset.count || 0)));
        return;
      }
      const start = performance.now();
      const duration = 1400;
      const step = (now) => {
        const p = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        nums.forEach((el) => {
          const target = Number(el.dataset.count || 0);
          formatVal(el, target * eased);
        });
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };

    if ("IntersectionObserver" in window) {
      const obs = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            obs.disconnect();
            run();
          }
        },
        { threshold: 0.25 }
      );
      obs.observe(card);
    } else {
      run();
    }
  }

  /* --------------------------------------------------------------------------
     Bootstrap
     -------------------------------------------------------------------------- */
  initMarquee();
  initHomeServiceTicker();
  initAboutStats();
  initToolsShowcase();
  initToolboxPopup();
  initCourses();
  initSections();
  initForms();
  if (RT.initBlogs) RT.initBlogs();
  RT.initEffects();

  const qCards = $$(".q-grid .q-card");
  if (qCards.length) {
    qCards.forEach((card) => {
      card.addEventListener("mouseenter", () => {
        qCards.forEach((c) => {
          if (c !== card) c.open = false;
        });
        card.open = true;
      });
    });
  }

  // ── Cursor-gradient heading ─────────────────────────────────────────────
  (function initGradientHeading() {
    const el = document.querySelector(".mh-gradient");
    if (!el) return;

    // Build the gradient overlay layer
    const layer = document.createElement("span");
    layer.className = "mh-gradient__layer";
    layer.setAttribute("aria-hidden", "true");
    layer.textContent = el.textContent;
    el.style.position = "relative";
    el.appendChild(layer);

    let cx = -200, cy = -200;
    let targetX = -200, targetY = -200;
    let raf = 0;
    let inside = false;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function updateMask() {
      el.style.setProperty("--mh-cx", cx.toFixed(1) + "px");
      el.style.setProperty("--mh-cy", cy.toFixed(1) + "px");
      layer.style.maskImage = `radial-gradient(circle 160px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.6) 40%, rgba(0,0,0,0.1) 70%, transparent 100%)`;
      layer.style.webkitMaskImage = layer.style.maskImage;
    }

    function animate() {
      raf = 0;
      if (reduced) { updateMask(); return; }
      const ease = inside ? 0.18 : 0.08;
      cx += (targetX - cx) * ease;
      cy += (targetY - cy) * ease;
      updateMask();
      if (Math.abs(targetX - cx) > 0.3 || Math.abs(targetY - cy) > 0.3) {
        raf = requestAnimationFrame(animate);
      }
    }

    function wake() { if (!raf) raf = requestAnimationFrame(animate); }

    el.addEventListener("pointermove", function(e) {
      const r = el.getBoundingClientRect();
      targetX = e.clientX - r.left;
      targetY = e.clientY - r.top;
      wake();
    });

    el.addEventListener("pointerenter", function() {
      inside = true;
      el.classList.add("is-active");
    });

    el.addEventListener("pointerleave", function() {
      inside = false;
      // Fade out: move target off-screen
      targetX = -200;
      targetY = -200;
      el.classList.remove("is-active");
      wake();
    });
  })();
  initNavigation();
  syncCoursesFromApi();
})(window.RT);

const footerYear = document.getElementById("ftYear");
if (footerYear) footerYear.textContent = new Date().getFullYear();
