/* Course modules + specific assignments (extends the portal with a "Modules" tab) */
(function (RT) {
  "use strict";
  const A = {
    autocad: ["Set up a template with layers, units and a title block", "Draft the plan of a 2BHK flat using draw and modify tools", "Dimension and annotate the plan to drafting standards", "Create blocks and a plotted A3 layout sheet", "Model a simple 3D object and plot its views"],
    "revit-architecture-structure-mep": ["Set up levels, grids and a BIM project template", "Model walls, doors, windows and floors of a small house", "Model columns, beams and a slab for the same building", "Add a basic MEP layout: ducts, pipes and lights", "Produce sheets and a door schedule"],
    "tekla-structures": ["Create a grid and place steel columns and beams", "Model a portal frame with bolted connections", "Model a reinforced concrete beam and column", "Generate numbered general-arrangement and assembly drawings", "Export a material report and an IFC file"],
    "sketchup-pro": ["Model a one-room building using push/pull", "Convert the model into groups and components", "Apply materials and set up scenes for a walkthrough", "Add furniture and landscape components", "Send the model to LayOut and make a presentation sheet"],
    rhinoceros: ["Draw curves of a free-form shape and edit control points", "Build surfaces with loft, sweep and revolve", "Create a solid product using booleans and fillets", "Analyse the model and fix surface continuity", "Render and export a presentation view"],
    grasshopper: ["Build a parametric grid driven by sliders", "Drive a facade pattern using lists and attractor points", "Organise data with trees: graft and flatten", "Create a parametric tower with twisting floors", "Bake the result to Rhino and document the definition"],
    catia: ["Sketch a fully constrained profile in the Sketcher", "Model a mechanical part using pad, pocket and fillet", "Assemble three parts using constraints", "Create a basic surface model with loft and sweep", "Produce a drafting sheet with views and dimensions"],
    "inventor-professional": ["Create a sketch-based part driven by parameters", "Assemble a vice or bearing assembly with constraints", "Design a sheet metal bracket and generate its flat pattern", "Create an exploded presentation view", "Produce drawings with a parts list and BOM"],
    "ilogic-programming": ["Create user parameters and drive a part from them", "Write a rule that changes size based on a condition", "Use if-then logic to suppress features", "Build a form to configure an assembly", "Automate a drawing update and export rule"],
    "fusion-360": ["Sketch and extrude a part with parametric dimensions", "Model an assembly with joints and motion", "Create an organic shape with the Form workspace", "Render a scene with materials", "Produce a drawing and share the design"],
  };
  RT.ASSIGNMENTS = A;
  const save = (s) => { try { localStorage.setItem("rp", JSON.stringify(s)); } catch (e) {} };

  RT.modulesView = function (state, isStudent) {
    const esc = RT.escapeHtml;
    const cards = RT.COURSES.map((c) => {
      const id = c[0], on = !!state.enr[id], done = state.enr[id] || [], sub = (state.mod || {})[id] || {};
      const pct = on ? Math.round((done.length / c[5].length) * 100) : 0;
      const mods = c[5].map((m, i) => `<div class="mdl"><b>M${i + 1}</b><div><h4>${esc(m)}</h4>
        <p><em>Assignment:</em> ${esc((A[id] || [])[i] || "Contact your trainer")}</p>
        ${isStudent && on ? `<textarea data-note="${id}:${i}" rows="2" placeholder="Notes or link to your submission">${esc(sub[i] || "")}</textarea>
        <button class="btn p" data-m="submit" data-id="${id}" data-i="${i}">${done.includes(i) ? "Update submission ✓" : "Submit assignment"}</button>
        ${done.includes(i) ? `<button class="btn" data-m="undo" data-id="${id}" data-i="${i}">Mark incomplete</button>` : ""}` : (sub[i] ? `<small>Submission saved in this browser</small>` : "")}</div></div>`).join("");
      return `<details class="cardp mcard"><summary><span>${esc(c[1])}</span><small>${on ? pct + "% complete" : "Not enrolled"}</small></summary>
        ${isStudent && !on ? `<button class="btn p" data-m="enrol" data-id="${id}">Enrol to unlock</button>` : `<div class="pb"><i style="width:${pct}%"></i></div>`}${mods}</details>`;
    }).join("");
    return `<h3 class="ph">Modules and assignments</h3>${cards}`;
  };

  document.addEventListener("DOMContentLoaded", () => {
    const box = document.getElementById("ptc");
    if (!box) return;
    box.addEventListener("click", (e) => {
      const b = e.target.closest("[data-m]");
      const s = RT.portalState;
      if (!b || !s) return;
      const { m, id, i } = b.dataset, n = Number(i);
      s.mod = s.mod || {};
      s.mod[id] = s.mod[id] || {};
      if (m === "enrol" && !s.enr[id]) s.enr[id] = [];
      if (m === "submit") {
        const t = box.querySelector(`[data-note="${id}:${n}"]`);
        s.mod[id][n] = t ? t.value.trim() : "";
        if (!s.enr[id].includes(n)) s.enr[id].push(n);
      }
      if (m === "undo") s.enr[id] = s.enr[id].filter((x) => x !== n);
      save(s);
      const open = [...box.querySelectorAll("details.mcard")].map((d) => d.open);
      RT.renderPortal();
      box.querySelectorAll("details.mcard").forEach((d, k) => (d.open = open[k]));
    });
  });
})(window.RT);
