(() => {
  const panel = document.getElementById("svc-panel-consultancy");
  if (!panel) return;

  // Illustrative examples only. Update the gallery notices when verified work replaces these.
  const projects = [
    {
      title: "Industrial Shed Design",
      category: "Structural Engineering",
      image: "consultancy/shed",
      alt: "Steel roof trusses spanning a warehouse floor",
      description: "A clear-span roof layout that leaves room for storage and material handling."
    },
    {
      title: "Corporate Office Interiors",
      category: "Interior Design",
      image: "consultancy/office",
      alt: "Office corridor with glass partitions and timber finishes",
      description: "Glazed meeting rooms bring daylight into shared office spaces."
    },
    {
      title: "Plant BIM Model",
      category: "BIM Consultancy",
      image: "courses/pds",
      alt: "Digital plant model showing piping and industrial equipment",
      description: "A coordinated model for checking pipe routes and equipment clearances."
    },
    {
      title: "Equipment Product Design",
      category: "Product Development",
      image: "courses/catia",
      alt: "Exploded CAD view of a turbine assembly",
      description: "An exploded assembly showing how turbine components fit together."
    }
  ];

  function projectCard(project) {
    const article = document.createElement("article");
    article.className = "ec-card";
    const frame = document.createElement("div");
    frame.className = "ec-image";
    const image = new Image();
    image.loading = "lazy";
    image.alt = project.alt;
    image.src = "/assets/images/" + project.image + ".webp";
    frame.append(image);
    const category = document.createElement("small");
    category.textContent = project.category;
    const title = document.createElement("h5");
    title.textContent = project.title;
    const description = document.createElement("p");
    description.textContent = project.description;
    article.append(frame, category, title, description);
    return article;
  }

  panel.querySelector(".ec-projects").append(...projects.slice(0, 4).map(projectCard));
  const dialog = panel.querySelector("dialog");
  panel.querySelector(".ec-all").addEventListener("click", () => {
    const gallery = dialog.querySelector(".ec-gallery");
    if (!gallery.childElementCount) gallery.append(...projects.map(projectCard));
    dialog.showModal();
    dialog.scrollTop = 0;
  });
  window.addEventListener("popstate", () => dialog.close());

  if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("ec-visible");
        observer.unobserve(entry.target);
      }
    });
    panel.querySelectorAll(".ec-services article, .ec-steps, .ec-features, .ec-projects, .ec-banner")
      .forEach(element => observer.observe(element));
  }
})();
