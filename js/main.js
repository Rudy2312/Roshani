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

  const { PDM, AEC, SPECIAL } = CATEGORIES;
  let activeCategory = "All";
  let activeProjectCategory = "All";

  const ORGANIZED_SERVICES = [
    [
      "Software Solutions",
      "Licensed CAD, BIM and product design software tailored for engineering offices, studios and educational labs.",
    ],
    [
      "Hardware Compatibility",
      "Practical guidance on workstations, GPUs and hardware configurations suited to demanding CAD and BIM workloads.",
    ],
    [
      "Skilled Manpower",
      "Trained CAD, BIM and product design professionals ready to support project delivery and drafting schedules.",
    ],
    [
      "Corporate Training",
      "Customised team training programmes delivered on site or at Technology Park Roshani to standardise team output.",
    ],
    [
      "Architecture, Interior & Structural Consultancy",
      "Technical consultancy covering architectural planning, interior detailing, structural steel and concrete modelling and BIM coordination.",
    ],
    [
      "Product Design Consultancy",
      "Concept-to-model mechanical and industrial product design support, assemblies, surface modelling and manufacturing drawings.",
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
      crossItems: RT.CLIENT_RIBBONS.government,
      logoTone: "light",
      crossLogoTone: "dark",
      ribbonGap: 0,
      crossMirror: true,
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
      edgeFade: 0.12,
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

  // Tries the next image type for a course card when the current file does not exist
  RT.courseImgFallback = (img) => {
    const exts = ["png", "jpeg", "webp", "svg"];
    const n = +img.dataset.n;
    if (n < exts.length) {
      img.dataset.n = n + 1;
      img.src = `/assets/images/courses/${img.dataset.b}.${exts[n]}`;
    } else {
      img.onerror = null;
    }
  };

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
          const imgBase = (RT.COURSE_IMAGES && RT.COURSE_IMAGES[c[0]]
            ? RT.COURSE_IMAGES[c[0]]
            : c[0]
          ).replace(/\.[^.]+$/, "");
          const thumbSrc = `/assets/images/courses/${imgBase}.jpg`;
          return `<article class="cc rv in">
            <a class="cc-course-link" href="/courses/${c[0]}" data-route="/courses/${c[0]}" aria-label="View ${c[1]} course details"></a>
            <div class="th"><img src="${thumbSrc}" data-b="${imgBase}" data-n="0" onerror="RT.courseImgFallback(this)" alt="${c[1]}" loading="lazy"></div>
            <div class="cb">
              <small>${c[2]}</small>
              <h3>${c[1]}</h3>
              <p>${c[3]}</p>
              <div class="tp">${c[4].map((t) => `<span>${t}</span>`).join("")}</div>
              <div class="ac">
                <a class="btn" href="/contact" data-route="/contact" data-course-slug="${c[0]}">Enquire Now</a>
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
      const categoryCards = [
        [PDM, "Product Designing and Manufacturing", "Mechanical CAD, assemblies, product design and automation."],
        [AEC, "Architecture, Engineering, and Construction", "Architecture, civil engineering, BIM and 3D modelling."],
        [SPECIAL, "Professional Courses", "Code Warrior, Lakshya Nirman, Prayojanarthak Nirman, Rachnakar and Nav Nirman."],
      ];

      activeCategory = PDM;
      chips.innerHTML = categoryCards
        .map(([category, title, description], index) => `
          <button class="course-category-card${index === 0 ? " a" : ""}" data-c="${category}" type="button">
            <small>${String(index + 1).padStart(2, "0")}</small>
            <h3>${title}</h3>
            <p>${description}</p>
          </button>
        `)
        .join("");

      chips.onclick = (e) => {
        const btn = e.target.closest(".course-category-card");
        if (!btn) return;
        activeCategory = btn.dataset.c;
        $$("#chips .course-category-card").forEach((x) => x.classList.toggle("a", x === btn));
        renderCourses();
      };
    }

    if ($("#q")) $("#q").oninput = renderCourses;
    if ($("#so")) $("#so").onchange = renderCourses;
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
        "Explore focused professional training programmes, including Code Warrior, Lakshya Nirman, Prayojanarthak Nirman, Rachnakar and Nav Nirman.",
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
            `<a class="service-card" href="/contact" data-route="/contact"${duplicate ? ' tabindex="-1"' : ""}><h3>${s[0]}</h3><p>${s[1]}</p><span>Enquire →</span></a>`
        ).join("");

      sv.innerHTML = `
        <div class="sv-track">
          <div class="sv-group">${renderServiceCards(false)}</div>
          <div class="sv-group" aria-hidden="true">${renderServiceCards(true)}</div>
        </div>`;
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
    if (!/^[+\d][\d\s\-]{7,15}$/.test(phone)) setErr('phone', 'Valid phone required');

    if (type === 'course') {
      const courseType = (form.elements.courseType?.value || '').trim();
      const course = (form.elements.course?.value || '').trim();
      if (!courseType) setErr('courseType', 'Select a category');
      else if (!course) setErr('course', 'Select a course');
    } else {
      const interest = (form.elements.interest?.value || '').trim();
      if (!interest) setErr('interest', 'Describe your interest');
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
    } else {
      data.interest = (form.elements.interest?.value || '').trim();
    }

    try {
      const res = await postEnquiry(type, data);
      form.reset();
      const courseWrap = $("#iq-course-wrap");
      if (courseWrap) courseWrap.style.display = "none";
      if (form.elements.course) form.elements.course.innerHTML = '<option value="">Choose a course\u2026</option>';
      if (status) status.innerHTML = `<div class="ok">${res.message || 'Thank you. We\u2019ll be in touch soon.'}</div>`;
    } catch (err) {
      if (status) status.innerHTML = `<div class="er">${err.message || 'Something went wrong. Please try again.'}</div>`;
    } finally {
      btn.disabled    = false;
      btn.textContent = 'Send Enquiry';
    }
  }

  function initInquirySection() {
    const form = $("#qa");
    if (!form) return;
    // Always course type - no tabs
    form.dataset.type = "course";
    const typeSelect = form.elements.courseType;
    const courseWrap = $("#iq-course-wrap");
    const courseSelect = form.elements.course;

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

    function setEnquiryCourse(slug) {
      if (!typeSelect || !courseSelect) return;
      const course = COURSES.find((item) => item[0] === slug);
      if (!course) {
        typeSelect.value = "";
        populateCoursesByCategory("");
        return;
      }

      typeSelect.value = course[2];
      populateCoursesByCategory(course[2]);
      courseSelect.value = course[0];
    }

    RT.setEnquiryCourse = setEnquiryCourse;

    if (typeSelect) {
      typeSelect.addEventListener("change", () => {
        populateCoursesByCategory(typeSelect.value);
      });
      populateCoursesByCategory(typeSelect.value);
    }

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

  /* --------------------------------------------------------------------------
     Multi-Page History Routing (/ , /services , /blogs , /blogs/:slug , /faq , /contact , /login , /signup , /dashboard)
     -------------------------------------------------------------------------- */
  function hideAllPages() {
    var hd = $("#hd"); if (hd) hd.style.display = "";
    var ft = $("footer"); if (ft) ft.style.display = "";
    var wa = $(".whatsapp-chat-button"); if (wa) wa.style.display = "";
    $("#main").style.display = "none";
    $("#page-services").style.display = "none";
    $("#page-blogs").style.display = "none";
    $("#page-faq").style.display = "none";
    $("#page-contact").style.display = "none";
    $("#det").style.display = "none";
    $("#blog-det").style.display = "none";
    $("#pt").style.display = "none";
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

    if (path === "/login" || path === "/signup") {
      if (RT.currentUser) {
        const dest = RT.getDashboardUrl ? RT.getDashboardUrl(RT.currentUser) : "/dashboard/student/";
        window.location.replace(dest);
        return;
      } else {
        if (RT.openAuthScreen) RT.openAuthScreen(path === "/signup" ? "signup" : "login");
        return;
      }
    } else if (RT.closeAuthScreen) {
      RT.closeAuthScreen();
    }

    hideAllPages();

    if (RT.syncGooeyNavRoute) RT.syncGooeyNavRoute(path);

    if (path === "/dashboard") {
      if (!RT.currentUser) {
        history.replaceState(null, "", "/login");
        if (RT.openAuthScreen) RT.openAuthScreen("login", "Please sign in to access your dashboard.");
        return;
      }
      const dest = RT.getDashboardUrl ? RT.getDashboardUrl(RT.currentUser) : "/dashboard/student/";
      window.location.replace(dest);
      return;
    }

    if (path === "/services") {
      $("#page-services").style.display = "block";
      window.scrollTo({ top: 0, behavior: "instant" });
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
      window.scrollTo({ top: 0, behavior: "instant" });
      document.title = "Inquiry – Roshani Technologies";
      return;
    }

    if (path.startsWith("/courses/")) {
      const slug = path.slice(9);
      const course = COURSES.find((c) => c[0] === slug);
      if (course) {
        const related = COURSES.filter((x) => x[2] === course[2] && x !== course).slice(0, 3);
        $("#det").style.display = "block";
        $("#dc").innerHTML = `<a href="/services" data-route="/services" class="btn">← Back to Services &amp; Courses</a>
          <div class="eyebrow" style="margin-top:36px">${course[2]}</div>
          <h2 class="rv in">${course[1]}</h2>
          <p style="color:var(--mu);max-width:60ch;font-size:1.15rem">${course[3]}</p>
          <div class="two" style="margin-top:44px">
            <div>
              <h3 style="margin-bottom:10px">Curriculum outline</h3>
              <p class="note">Course topics from foundational workflows to practical project application.</p>
              ${course[5].map((m, i) => `<div class="dm"><b>0${i + 1}</b>${m}</div>`).join("")}
              <h3 style="margin:34px 0 12px">Skills developed</h3>
              <div class="tp">${course[4].map((t) => `<span>${t}</span>`).join("")}</div>
              <p style="color:var(--mu)">Batch dates and fees: contact our team for current details.</p>
            </div>
            <div>
              <h3 style="margin-bottom:14px">Enquire about ${course[1]}</h3>
              <p class="note">Use our enquiry form and our team will respond with schedule options.</p>
              <p><a class="btn p" href="/contact" data-route="/contact" data-course-slug="${course[0]}">Enquire Now</a></p>
              <h3 style="margin:34px 0 12px">Related courses</h3>
              ${related.map((r) => `<p><a href="/courses/${r[0]}" data-route="/courses/${r[0]}" style="color:var(--or)">${r[1]} →</a></p>`).join("")}
            </div>
          </div>`;

        document.title = `${course[1]} Course – Roshani Technologies`;
        window.scrollTo({ top: 0, behavior: "instant" });
        return;
      }
    }

    // Default: Homepage /
    $("#main").style.display = "";
    window.scrollTo({ top: 0, behavior: "instant" });
    document.title = "Roshani Technologies – CAD, BIM & Product Design Training, Vadodara";
  }

  function navigate(targetPath) {
    if (!targetPath) return;
    if (targetPath === "/dashboard" || targetPath.startsWith("/dashboard/")) {
      if (targetPath === "/dashboard" && !RT.currentUser) {
        history.pushState(null, "", "/login");
        route();
        return;
      }
      const dest =
        targetPath === "/dashboard" && RT.getDashboardUrl
          ? RT.getDashboardUrl(RT.currentUser)
          : targetPath;
      window.location.href = dest;
      return;
    }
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
      navigate(link.dataset.route);
      if (isContactRoute && RT.setEnquiryCourse) {
        RT.setEnquiryCourse(link.dataset.courseSlug || "");
      }
    });

    window.addEventListener("popstate", route);
    window.addEventListener("hashchange", route);
    route();
  }

  function initHomeServiceTicker() {
    const ticker = $(".home-service-ticker");
    const group = ticker && ticker.querySelector(".home-service-group");
    if (!ticker || !group) return;

    const cards = Array.from(group.querySelectorAll(".home-service-card"));
    if (!cards.length) return;

    // Add decorative orbital ring
    if (!ticker.querySelector(".home-service-orbit-ring")) {
      const ring = document.createElement("div");
      ring.className = "home-service-orbit-ring";
      ring.setAttribute("aria-hidden", "true");
      ticker.prepend(ring);
    }

    // Add Prev / Pause / Next controls
    const controls = document.createElement("div");
    controls.className = "home-service-orbit-controls";
    controls.innerHTML = `
      <button type="button" class="home-service-orbit-btn" data-orbit="prev" aria-label="Previous service">← Prev</button>
      <button type="button" class="home-service-orbit-btn" data-orbit="toggle">Pause Orbit</button>
      <button type="button" class="home-service-orbit-btn" data-orbit="next" aria-label="Next service">Next →</button>
    `;
    ticker.appendChild(controls);

    const n = cards.length;
    const step = (Math.PI * 2) / n;
    let angle = Math.PI / 2; // Start card 01 at the front-bottom
    let targetAngle = angle;
    let isSnapping = false;
    let manualPaused = false;
    let hoverPaused = false;
    let lastTime = performance.now();
    let rafId = 0;
    let visible = false;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) manualPaused = true;

    const toggleBtn = controls.querySelector('[data-orbit="toggle"]');
    if (toggleBtn && manualPaused) toggleBtn.textContent = "Resume Orbit";

    function layout() {
      const w = ticker.clientWidth || 1100;
      const mobile = w < 720;
      const rx = mobile ? Math.min(w * 0.27, 130) : Math.min(w * 0.34, 390);
      const ry = mobile ? 72 : 108;

      let bestIdx = 0;
      let bestDepth = -1;

      cards.forEach((card, i) => {
        const theta = angle + i * step;
        const x = Math.cos(theta) * rx;
        const y = Math.sin(theta) * ry;
        const depth = (Math.sin(theta) + 1) / 2; // 0 (back) -> 1 (front)
        const scale = (mobile ? 0.78 : 0.72) + depth * (mobile ? 0.22 : 0.3);
        const opacity = 0.56 + depth * 0.44;
        card.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
        card.style.opacity = opacity.toFixed(3);
        card.style.zIndex = String(Math.round(10 + depth * 50));
        if (depth > bestDepth) {
          bestDepth = depth;
          bestIdx = i;
        }
      });

      cards.forEach((card, i) => {
        card.classList.toggle("is-front", i === bestIdx);
      });
    }

    function stop() {
      if (!rafId) return;
      cancelAnimationFrame(rafId);
      rafId = 0;
    }

    function start() {
      if (
        rafId ||
        !visible ||
        document.hidden ||
        (!isSnapping && (manualPaused || hoverPaused))
      ) {
        return;
      }
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    }

    function bringToFront(index) {
      const desired = Math.PI / 2 - index * step;
      const twoPi = Math.PI * 2;
      let delta = ((desired - angle) % twoPi + twoPi) % twoPi;
      if (delta > Math.PI) delta -= twoPi;
      targetAngle = angle + delta;
      isSnapping = true;
      start();
    }

    cards.forEach((card, i) => {
      card.addEventListener("click", () => bringToFront(i));
      card.addEventListener("focus", () => {
        hoverPaused = true;
        bringToFront(i);
      });
      card.addEventListener("blur", () => {
        hoverPaused = false;
      });
    });

    ticker.addEventListener("mouseenter", () => {
      hoverPaused = true;
      if (!isSnapping) stop();
    });
    ticker.addEventListener("mouseleave", () => {
      hoverPaused = false;
      start();
    });

    controls.querySelector('[data-orbit="prev"]').addEventListener("click", () => {
      targetAngle = angle + step;
      isSnapping = true;
      start();
    });
    controls.querySelector('[data-orbit="next"]').addEventListener("click", () => {
      targetAngle = angle - step;
      isSnapping = true;
      start();
    });
    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => {
        manualPaused = !manualPaused;
        toggleBtn.textContent = manualPaused ? "Resume Orbit" : "Pause Orbit";
        if (manualPaused && !isSnapping) stop();
        else start();
      });
    }

    function tick(now) {
      rafId = 0;
      if (!visible || document.hidden) return;

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (isSnapping) {
        const diff = targetAngle - angle;
        if (Math.abs(diff) < 0.004) {
          angle = targetAngle;
          isSnapping = false;
        } else {
          angle += diff * Math.min(1, dt * 8);
        }
      } else if (!manualPaused && !hoverPaused) {
        angle -= dt * 0.24; // Smooth circular orbital rotation
      }

      layout();
      if (isSnapping || (!manualPaused && !hoverPaused)) {
        rafId = requestAnimationFrame(tick);
      }
    }

    layout();
    window.addEventListener("resize", () => {
      layout();
      start();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stop();
      else start();
    });

    if (typeof IntersectionObserver !== "undefined") {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) start();
        else stop();
      }).observe(ticker);
    } else {
      visible = true;
      start();
    }
  }

  /* --------------------------------------------------------------------------
     Bootstrap
     -------------------------------------------------------------------------- */
  initMarquee();
  initHomeServiceTicker();
  initCourses();
  initSections();
  initForms();
  if (RT.initBlogs) RT.initBlogs();
  RT.initEffects();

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
})(window.RT);
