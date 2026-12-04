/**
 * Roshani Technologies – Shared Data & Utilities
 */

window.RT = window.RT || {};

(function (RT) {
  "use strict";

  RT.$ = (selector) => document.querySelector(selector);
  RT.$$ = (selector) => [...document.querySelectorAll(selector)];

  RT.CATEGORIES = {
    ARCH: "Architecture, Engineering, and Construction",
    MECH: "Product Designing and Manufacturing",
  };

  const { ARCH, MECH } = RT.CATEGORIES;

  RT.COURSES = [
    [
      "autocad",
      "Autodesk AutoCAD",
      ARCH,
      "2D drafting and 3D design for architectural and engineering drawings.",
      ["2D drafting", "Layers", "Dimensioning", "Plotting"],
      [
        "Interface and drawing setup",
        "Drawing and modify tools",
        "Annotation and dimensions",
        "Blocks and layouts",
        "Plotting and 3D basics",
      ],
    ],
    [
      "revit-architecture-structure-mep",
      "Revit Architecture / Structure / MEP",
      ARCH,
      "BIM modelling across architecture, structure and MEP disciplines.",
      ["BIM", "Families", "Documentation", "Coordination"],
      [
        "BIM concepts and interface",
        "Architectural modelling",
        "Structural modelling",
        "MEP systems",
        "Sheets and schedules",
      ],
    ],
    [
      "tekla-structures",
      "Trimble Tekla Structures",
      ARCH,
      "Detailed structural steel and concrete modelling.",
      ["Steel detailing", "Concrete", "Drawings", "Reports"],
      [
        "Interface and grids",
        "Steel members and connections",
        "Concrete modelling",
        "Drawings and numbering",
        "Reports and exports",
      ],
    ],
    [
      "sketchup-pro",
      "Trimble SketchUp Pro",
      ARCH,
      "Fast 3D modelling for architecture and interiors.",
      ["3D modelling", "Components", "Scenes", "LayOut"],
      [
        "Interface and navigation",
        "Drawing and push-pull",
        "Groups and components",
        "Materials and scenes",
        "Presentation with LayOut",
      ],
    ],
    [
      "rhinoceros",
      "Rhinoceros (Rhino)",
      ARCH,
      "Free-form NURBS modelling for design and architecture.",
      ["NURBS", "Surfaces", "Curves", "Rendering"],
      [
        "Interface and navigation",
        "Curves and surfaces",
        "Solid modelling",
        "Editing and analysis",
        "Presentation output",
      ],
    ],
    [
      "grasshopper",
      "Grasshopper",
      ARCH,
      "Visual programming for parametric and generative design in Rhino.",
      ["Parametric", "Algorithms", "Data trees", "Generative"],
      [
        "Canvas and components",
        "Numbers and geometry",
        "Lists and data trees",
        "Parametric patterns",
        "Design to model workflow",
      ],
    ],
    [
      "catia",
      "CATIA",
      MECH,
      "Advanced 3D CAD for complex product and mechanical design.",
      ["Part design", "Assembly", "Surfaces", "Drafting"],
      [
        "Interface and sketcher",
        "Part design",
        "Assembly design",
        "Surface basics",
        "Drafting",
      ],
    ],
    [
      "inventor-professional",
      "Autodesk Inventor Professional",
      MECH,
      "Mechanical design, assemblies and engineering drawings.",
      ["Parts", "Assemblies", "Sheet metal", "Drawings"],
      [
        "Sketching and parts",
        "Assemblies and constraints",
        "Sheet metal",
        "Presentations",
        "Drawings and BOM",
      ],
    ],
    [
      "ilogic-programming",
      "Programming with iLogic",
      MECH,
      "Automate Inventor designs with rule-based programming.",
      ["Rules", "Parameters", "Automation", "Forms"],
      [
        "iLogic basics and parameters",
        "Rules and logic",
        "Conditional design",
        "Forms and automation",
        "Configurable assemblies",
      ],
    ],
    [
      "fusion-360",
      "Autodesk Fusion 360",
      MECH,
      "Cloud CAD for modelling, assemblies and product design.",
      ["Modelling", "Assemblies", "Rendering", "Collaboration"],
      [
        "Interface and sketches",
        "Solid and form modelling",
        "Assemblies and joints",
        "Rendering",
        "Drawings and sharing",
      ],
    ],
  ];

  RT.SERVICES = [
    ["Software Solutions", "Software for engineering and design workflows."],
    ["Hardware Compatibility", "Guidance on hardware suited to CAD and BIM software."],
    ["Skilled Manpower", "Trained professionals for your project needs."],
    ["Corporate Training", "Customised team training programmes."],
    ["Architecture Consultancy", "Architectural design and planning support."],
    ["Interior Design Consultancy", "Interior design concepts and detailing."],
    ["Structural Consultancy", "Structural design and detailing support."],
    ["Product Design Consultancy", "Concept-to-model product design support."],
  ];

  RT.PROJECTS = [
    ["Residential concept", "Architectural design", "SketchUp Pro", "Sample massing and presentation."],
    ["Parametric facade", "Architectural design", "Rhino, Grasshopper", "Sample algorithmic pattern."],
    ["Building model", "BIM modelling", "Revit", "Sample multi-discipline BIM."],
    ["Steel frame", "Structural engineering", "Tekla Structures", "Sample steel detailing."],
    ["Gearbox assembly", "Mechanical product design", "Inventor", "Sample parts and drawings."],
    ["Configurable bracket", "Mechanical product design", "iLogic", "Sample rule-driven design."],
    ["Consumer housing", "Industrial design", "Fusion 360", "Sample form modelling."],
    ["Surface body", "Industrial design", "CATIA", "Sample surface modelling."],
  ];

  RT.MARQUEE_LABELS = [
    "Architecture",
    "BIM",
    "Structure",
    "MEP",
    "Product Design",
    "Parametric",
    "Automation",
    "Assemblies",
  ];

  RT.KEY_FEATURES = [
    [
      "01",
      "Ten focused software courses",
      "Architecture, BIM and mechanical design tools, and nothing else.",
    ],
    [
      "02",
      "Beginner-to-advanced structure",
      "Every course is laid out in stages. Proposed curriculum, pending company review.",
    ],
    [
      "03",
      "Training and consultancy together",
      "Roshani also works in architecture, structural and product design consultancy.",
    ],
  ];

  RT.escapeHtml = function (str) {
    return String(str).replace(/[&<>"]/g, (ch) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
    })[ch]);
  };

  RT.generateArtSvg = function (index, radius) {
    const hues = [222, 68, 32, 12, 230];
    const h = hues[index % hues.length];
    let paths = "";
    for (let k = 0; k < 7; k++) {
      paths += `<path d="M${20 + k * 40} 180 L${60 + k * 30} ${20 + ((k + index) * 23) % 90} L${140 + k * 20} 180Z" fill="none" stroke="hsla(${h + k * 8},70%,60%,.55)"/>`;
    }
    return `<svg viewBox="0 0 300 180" preserveAspectRatio="xMidYMid slice"><rect width="300" height="180" fill="hsl(${h},35%,16%)"/>${paths}<circle cx="${60 + index * 20}" cy="50" r="${radius || 22}" fill="none" stroke="#C4552F"/></svg>`;
  };

  RT.getSavedEnquiries = function () {
    try {
      return JSON.parse(localStorage.getItem("rt") || "[]");
    } catch {
      return [];
    }
  };

  RT.saveEnquiries = function (list) {
    try {
      localStorage.setItem("rt", JSON.stringify(list));
    } catch {
      // Ignore storage quota or private-mode errors
    }
  };
})(window.RT);
