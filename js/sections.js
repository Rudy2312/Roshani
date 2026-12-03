/* Extra sections inspired by Novatr / Kaarwan / Coursera: facts come from roshani.net and the company profile supplied */
(function () {
  "use strict";
  const faq = document.getElementById("faq");
  if (!faq) return;
  const T = [
    ["Architect &amp; BIM Modeller", "From drafting to coordinated BIM models.", ["AutoCAD", "Revit", "SketchUp Pro"], "revit-architecture-structure-mep"],
    ["Structural Detailer", "Steel and concrete modelling, drawings and reports.", ["AutoCAD", "Tekla Structures", "Revit"], "tekla-structures"],
    ["Computational Designer", "Free-form and parametric design for façades and forms.", ["Rhinoceros", "Grasshopper"], "grasshopper"],
    ["Mechanical &amp; Product Designer", "Parts, assemblies, automation and product design.", ["CATIA", "Inventor", "iLogic", "Fusion 360"], "catia"],
  ];
  const html = `
  <section id="why" class="x-sec"><div class="w">
    <div class="eyebrow">Why Roshani</div><h2 class="x-h">Trusted engineering training, since 1988.</h2>
    <div class="x-stats">
      <div><b data-n="1988">0</b><span>Training since (per company profile)</span></div>
      <div><b data-n="25000" data-s="+">0</b><span>Engineers placed in industry (company profile)</span></div>
      <div><b data-n="10">0</b><span>Focused software courses</span></div>
      <div><b data-n="2">0</b><span>Learning tracks: Architecture/BIM and Mechanical</span></div>
    </div>
    <div class="x-partners"><span>Autodesk Learning Partner · Authorized Training Center</span><span>Dassault Systèmes partner</span></div>
  </div></section>
  <section id="careers" class="x-sec alt"><div class="w">
    <div class="eyebrow">Career tracks</div><h2 class="x-h">Pick a path, then learn the tools.</h2>
    <div class="x-grid">${T.map((t, i) => `<a class="x-card" href="#course-${t[3]}"><small>Track 0${i + 1}</small><h3>${t[0]}</h3><p>${t[1]}</p><div class="tp">${t[2].map((s) => `<span>${s}</span>`).join("")}</div></a>`).join("")}</div>
    <div class="x-path"><div><b>01 Beginner</b><span>Interface, core tools, first drawings</span></div><div><b>02 Intermediate</b><span>Modelling, assemblies, documentation</span></div><div><b>03 Advanced</b><span>Automation, coordination, real-style projects</span></div></div>
  </div></section>
  <section id="leaders" class="x-sec"><div class="w">
    <div class="eyebrow">Managing committee</div><h2 class="x-h">The people behind Roshani.</h2>
    <div class="x-grid">${[["Dipak Shah", "Director"], ["Jagruti Shah", "Director"], ["Roshani Parikh", "Chief Architect"], ["Ujala Shah", "Technical Director"]].map((p) => `<div class="x-card"><div class="x-av">${p[0].split(" ").map((w) => w[0]).join("")}</div><h3>${p[0]}</h3><p>${p[1]}</p></div>`).join("")}</div>
  </div></section>
  <section id="reviews" class="x-sec alt"><div class="w">
    <div class="eyebrow">Student feedback</div><h2 class="x-h">What students say.</h2>
    <div class="x-grid">${[["Excellent teaching staff. Goes directly to practical concepts and helps us to understand them thoroughly.", "Om K Patel"], ["Highly experienced teachers who connect every design to our day to day life.", "Hunaid Dhankot"], ["Highly recommended for anyone searching for an institute.", "Vishva Patel"]].map((r) => `<figure class="x-card"><blockquote>“${r[0]}”</blockquote><figcaption>${r[1]}</figcaption></figure>`).join("")}</div>
    <p class="x-src">Feedback as published on roshani.net.</p>
  </div></section>`;
  faq.insertAdjacentHTML("beforebegin", html);
  const bar = document.createElement("div");
  bar.id = "xbar";
  bar.innerHTML = `<span>Free demo class and counselling</span><a class="btn p" href="tel:+919408788205">Call +91 94087 88205</a><button type="button" aria-label="Dismiss">×</button>`;
  document.body.appendChild(bar);
  bar.querySelector("button").onclick = () => (bar.dataset.x = "1", bar.classList.remove("show"));
  addEventListener("scroll", () => bar.classList.toggle("show", !bar.dataset.x && scrollY > 700), { passive: true });
  const reveal = (el) => {
    el.classList.add("in");
    el.querySelectorAll("[data-n]").forEach((b) => { const n = +b.dataset.n, t0 = performance.now(); (function f(t) { const p = Math.min(1, (t - t0) / 1200); b.textContent = Math.round(n * (1 - Math.pow(1 - p, 3))) + (p === 1 ? b.dataset.s || "" : ""); if (p < 1) requestAnimationFrame(f); })(t0); });
  };
  const io = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { reveal(e.target); io.unobserve(e.target); } }), { threshold: .15 }) : null;
  document.querySelectorAll(".x-sec").forEach((s) => (io ? io.observe(s) : reveal(s)));
})();
