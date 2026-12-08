(function () {
  const TOOLS = [
    { name: "SolidWorks", category: "Mechanical Design", desc: "Parametric 3D CAD, assemblies, sheet metal, and manufacturing drawings.", focus: "Part modelling, mates, weldments, GD&T", duration: "6–8 weeks", icon: "gear" },
    { name: "Fusion 360", category: "Mechanical Design", desc: "Cloud CAD/CAM/CAE platform for product design and CNC toolpaths.", focus: "Sculpting, parametric assemblies, 3-axis CAM", duration: "4–6 weeks", icon: "cube" },
    { name: "Inventor", category: "Mechanical Design", desc: "Industrial mechanical design, frame generator, and iLogic automation.", focus: "Assemblies, stress check, iLogic rules", duration: "6 weeks", icon: "gear" },
    { name: "ANSYS", category: "Simulation", desc: "Finite element analysis (FEA) and CFD for structural and thermal validation.", focus: "Meshing, static structural, modal & thermal", duration: "6 weeks", icon: "wave" },
    { name: "MATLAB", category: "Simulation", desc: "Numerical computing, control systems, and engineering data analysis.", focus: "Matrices, Simulink, signal & data plots", duration: "4–6 weeks", icon: "wave" },
    { name: "Lumion", category: "Visualization", desc: "Real-time architectural rendering, landscapes, and cinematic walkthroughs.", focus: "Materials, lighting, 4K walkthroughs", duration: "3–4 weeks", icon: "prism" },
    { name: "V-Ray", category: "Visualization", desc: "Photorealistic ray-traced rendering for SketchUp, 3ds Max, and Rhino.", focus: "Global illumination, PBR shaders, camera", duration: "4 weeks", icon: "prism" },
    { name: "Python", category: "Programming", desc: "Automation, scripting, data science, and engineering computation.", focus: "Core Python, NumPy, automation scripts", duration: "6 weeks", icon: "code" },
    { name: "C++", category: "Programming", desc: "High-performance object-oriented programming and algorithmic problem solving.", focus: "OOP, STL, memory & data structures", duration: "6 weeks", icon: "code" },
    { name: "Java", category: "Programming", desc: "Enterprise application development, OOP architecture, and backend logic.", focus: "Core Java, collections, project build", duration: "6–8 weeks", icon: "code" },
    { name: "MS Project", category: "Project Management", desc: "Gantt scheduling, critical path planning, and resource allocation.", focus: "WBS, baselines, tracking & reporting", duration: "3 weeks", icon: "chart" },
    { name: "Tally", category: "Project Management", desc: "Accounting, GST billing, inventory, and business financial management.", focus: "Ledgers, GST returns, payroll & audit", duration: "4 weeks", icon: "chart" },
    { name: "AI Tools", category: "Project Management", desc: "Generative AI workflows for engineering docs, coding, and productivity.", focus: "Prompting, workflow automation, copilot", duration: "3 weeks", icon: "spark" },
    { name: "Civil 3D", category: "Civil Engineering", desc: "BIM for civil infrastructure, corridors, grading, and pipe networks.", focus: "Surfaces, alignments, profiles & corridors", duration: "6 weeks", icon: "grid" },
    { name: "Tekla", category: "Civil Engineering", desc: "Constructible 3D BIM for structural steel, rebar, and concrete detailing.", focus: "Steel connections, rebar & shop drawings", duration: "6 weeks", icon: "grid" }
  ];

  const ICONS = {
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle class="mt-spin" cx="12" cy="12" r="4" stroke-dasharray="2 2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/></svg>',
    cube: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path class="mt-pulse" d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/></svg>',
    wave: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path class="mt-pulse" d="M2 12c2.5-5 4.5-5 7 0s4.5 5 7 0 4.5-5 6 0"/><path d="M2 18h20" opacity="0.45"/></svg>',
    prism: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><polygon class="mt-pulse" points="12,3 21,19 3,19"/><line x1="12" y1="3" x2="12" y2="19" opacity="0.5"/></svg>',
    code: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><polyline points="8 7 3 12 8 17"/><polyline points="16 7 21 12 16 17"/><line class="mt-pulse" x1="14" y1="5" x2="10" y2="19"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="12" width="4" height="8" rx="1"/><rect class="mt-pulse" x="10" y="7" width="4" height="13" rx="1"/><rect x="16" y="4" width="4" height="16" rx="1"/></svg>',
    spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path class="mt-pulse" d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4L12 2z"/></svg>',
    grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="2"/><path class="mt-pulse" d="M3 12h18M12 3v18"/></svg>'
  };

  const grid = document.getElementById("mtGrid");
  const empty = document.getElementById("mtEmpty");
  const search = document.getElementById("mtSearch");
  const filters = document.getElementById("mtFilters");
  if (!grid || !filters || !search) return;

  let activeCat = "All";
  let query = "";

  function render() {
    const q = query.trim().toLowerCase();
    const list = TOOLS.filter((t) => {
      const catOk = activeCat === "All" || t.category === activeCat;
      const qOk = !q || t.name.toLowerCase().includes(q) || t.category.toLowerCase().includes(q) || t.desc.toLowerCase().includes(q);
      return catOk && qOk;
    });

    grid.innerHTML = list
      .map(
        (t, idx) => `
      <article class="mt-card" style="animation-delay:${Math.min(idx * 0.03, 0.3)}s">
        <div>
          <div class="mt-card-head">
            <div class="mt-icon-box" aria-hidden="true">${ICONS[t.icon] || ICONS.cube}</div>
            <span class="mt-cat-pill">${t.category}</span>
          </div>
          <h2>${t.name}</h2>
          <p>${t.desc}</p>
        </div>
        <div>
          <button type="button" class="mt-expand-btn" aria-expanded="false">View syllabus &amp; details</button>
          <div class="mt-details" hidden>
            <div><strong>Key Focus:</strong> ${t.focus}</div>
            <div><strong>Typical Duration:</strong> ${t.duration}</div>
          </div>
        </div>
      </article>`
      )
      .join("");

    if (empty) empty.hidden = list.length > 0;

    grid.querySelectorAll(".mt-expand-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const panel = btn.nextElementSibling;
        if (!panel) return;
        const open = panel.hidden;
        panel.hidden = !open;
        btn.setAttribute("aria-expanded", String(open));
        btn.textContent = open ? "Hide details" : "View syllabus & details";
      });
    });
  }

  filters.addEventListener("click", (e) => {
    const btn = e.target.closest(".mt-filter");
    if (!btn) return;
    activeCat = btn.dataset.cat || "All";
    filters.querySelectorAll(".mt-filter").forEach((b) => b.classList.toggle("is-active", b === btn));
    render();
  });

  search.addEventListener("input", () => {
    query = search.value;
    render();
  });

  render();
})();
