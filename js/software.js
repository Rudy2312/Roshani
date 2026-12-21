(() => {
  const panel = document.querySelector(".ss-wrap");
  if (!panel) return;
  const categories = {
    CAD: "autocad microstation autocad-map-3d eplan-electric-p8 autodesk-raster-design rhinoceros",
    BIM: "revit autodesk-navisworks-manage autodesk-forma autodesk-infraworks openroads-designer smartplant-3d aveva-e3d aveva-pdms pds mxroad autodesk-recap-pro",
    Structural: "staad-pro tekla-structures",
    Mechanical: "solidworks catia inventor-professional fusion-360 mastercam creo-parametric siemens-nx solidedge",
    Simulation: "ansys autodesk-nastran matlab autodesk-insight",
    Visualization: "sketchup-pro lumion enscape vray twinmotion d5-render 3ds-max autodesk-maya autodesk-showcase autodesk-mudbox"
  };
  const lookup = new Map(RT.COURSES.map(course => [course[0], course]));
  const products = Object.entries(categories).flatMap(([category, ids]) =>
    ids.split(" ").filter(id => lookup.has(id)).map(id => ({category, course: lookup.get(id)})));
  const search = panel.querySelector("#ss-search");
  const more = panel.querySelector("#ss-more");
  const escape = RT.escapeHtml;
  let filter = "All Software";
  let limit = 6;

  function render() {
    const query = search.value.trim().toLowerCase();
    const matches = products.filter(({category, course}) =>
      (filter === "All Software" || category === filter) &&
      (course[1] + " " + category).toLowerCase().includes(query));
    panel.querySelector("#ss-products").innerHTML = matches.slice(0, limit).map(({category, course}) => {
      const [id, name, , description, capabilities, details] = course;
      const image = (RT.COURSE_IMAGES[id] || id).replace(/\.[^.]+$/, "");
      return `<article class="ss-product"><div class="ss-body"><img loading="lazy" src="/assets/images/courses/${encodeURIComponent(image)}.webp" alt="">
        <small>${category}</small><h5>${escape(name)}</h5><p>${escape(description)}</p>
        <ul>${capabilities.map(item => "<li>" + escape(item) + "</li>").join("")}</ul>
        <details><summary>View Details</summary><ul>${details.map(item => "<li>" + escape(item) + "</li>").join("")}</ul></details>
        <a class="btn" href="/contact?enquiry=service&amp;service=software-solutions" data-route="/contact" data-service-slug="software-solutions">Request a Quote</a></div></article>`;
    }).join("");
    panel.querySelector("#ss-count").textContent = matches.length
      ? "Showing " + Math.min(limit, matches.length) + " of " + matches.length + " products"
      : "No matching software. Try another name or category.";
    more.hidden = limit >= matches.length;
  }

  panel.addEventListener("click", event => {
    const control = event.target.closest("[data-filter]");
    if (!control) return;
    event.preventDefault();
    filter = control.dataset.filter;
    if (control.tagName === "A") {
      search.value = "";
      search.focus({preventScroll: true});
      panel.querySelector("#ss-catalogue").scrollIntoView({block: "start"});
    }
    panel.querySelectorAll(".ss-filters button").forEach(button =>
      button.setAttribute("aria-pressed", String(button.dataset.filter === filter)));
    limit = 6;
    render();
  });
  search.addEventListener("input", () => { limit = 6; render(); });
  more.addEventListener("click", () => { limit += 6; render(); });
  render();
})();
