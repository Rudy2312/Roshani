const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { hashPassword } = require("./auth");

const LOCAL_DB_PATH = path.join(process.cwd(), "data", "db.json");
const TMP_DB_PATH = "/tmp/roshani-db.json";
const KV_KEY = "roshani_technologies_db_v1";
const STORE_VERSION = Symbol("roshaniStoreVersion");

function normalizeVersion(val) {
  if (typeof val === "number") {
    if (!Number.isSafeInteger(val) || val <= 0) return null;
    return String(val);
  }
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (/^[1-9]\d*$/.test(trimmed)) return trimmed;
  }
  return null;
}

const DEFAULT_CATEGORIES = [
  "Engineering and Technology",
  "CAD / CAM / CAE",
  "BIM and Architecture",
  "Mechanical and Product Design",
  "Manufacturing and Industrial Automation",
  "AI, IoT and Emerging Technologies",
  "Student Projects and Learning",
  "Career Guidance and Skill Development",
  "Sustainable Design and Innovation",
  "Company News and Events",
];

const DEFAULT_SERVICES = [
  {
    id: "software-solutions",
    title: "Software Solutions",
    description: "Licensed CAD, BIM and product design software tailored for engineering offices, studios and educational labs.",
    tag: "Licensing & Workflows",
  },
  {
    id: "hardware-compatibility",
    title: "Hardware Compatibility",
    description: "Practical guidance on workstations, GPUs and hardware configurations suited to demanding CAD and BIM workloads.",
    tag: "Workstation Sizing",
  },
  {
    id: "skilled-manpower",
    title: "Skilled Manpower",
    description: "Trained CAD, BIM and product design professionals ready to support project delivery and drafting schedules.",
    tag: "Project Staffing",
  },
  {
    id: "corporate-training",
    title: "Corporate Training",
    description: "Customised team training programmes delivered on site or at Technology Park Roshani to standardise team output.",
    tag: "Team Upskilling",
  },
  {
    id: "consultancy-aec",
    title: "Architecture, Interior & Structural Consultancy",
    description: "Technical consultancy covering architectural planning, interior detailing, structural steel/concrete modelling and BIM coordination.",
    tag: "AEC Consultancy",
  },
  {
    id: "product-design-consultancy",
    title: "Product Design Consultancy",
    description: "Concept-to-model mechanical and industrial product design support, assemblies, surface modelling and manufacturing drawings.",
    tag: "Mechanical & Industrial",
  },
];

const DEFAULT_COURSES = [
  {
    slug: "autocad",
    name: "Autodesk AutoCAD",
    category: "AEC",
    description: "2D drafting and 3D design for architectural and engineering drawings.",
    topics: ["2D drafting", "Layers", "Dimensioning", "Plotting"],
    modules: [
      "Interface and drawing setup",
      "Drawing and modify tools",
      "Annotation and dimensions",
      "Blocks and layouts",
      "Plotting and 3D basics",
    ],
  },
  {
    slug: "revit",
    name: "Revit Architecture / Structure / MEP",
    category: "AEC",
    description: "BIM modelling across architecture, structure and MEP disciplines.",
    topics: ["BIM", "Families", "Documentation", "Coordination"],
    modules: [
      "BIM concepts and interface",
      "Architectural modelling",
      "Structural modelling",
      "MEP systems",
      "Sheets and schedules",
    ],
  },
  {
    slug: "tekla-structures",
    name: "Trimble Tekla Structures",
    category: "AEC",
    description: "Detailed structural steel and concrete modelling.",
    topics: ["Steel detailing", "Concrete", "Drawings", "Reports"],
    modules: [
      "Interface and grids",
      "Steel members and connections",
      "Concrete modelling",
      "Drawings and numbering",
      "Reports and exports",
    ],
  },
  {
    slug: "sketchup-pro",
    name: "Trimble SketchUp Pro",
    category: "AEC",
    description: "Fast 3D modelling for architecture and interiors.",
    topics: ["3D modelling", "Components", "Scenes", "LayOut"],
    modules: [
      "Interface and navigation",
      "Drawing and push-pull",
      "Groups and components",
      "Materials and scenes",
      "Presentation with LayOut",
    ],
  },
  {
    slug: "rhinoceros",
    name: "Rhinoceros (Rhino 3D)",
    category: "AEC",
    description: "Free-form NURBS modelling for design and architecture.",
    topics: ["NURBS", "Surfaces", "Curves", "Rendering"],
    modules: [
      "Interface and navigation",
      "Curves and surfaces",
      "Solid modelling",
      "Editing and analysis",
      "Presentation output",
    ],
  },
  {
    slug: "grasshopper",
    name: "Grasshopper",
    category: "AEC",
    description: "Visual programming for parametric and generative design in Rhino.",
    topics: ["Parametric", "Algorithms", "Data trees", "Generative"],
    modules: [
      "Canvas and components",
      "Numbers and geometry",
      "Lists and data trees",
      "Parametric patterns",
      "Design to model workflow",
    ],
  },
  {
    slug: "autolisp-programming",
    name: "AutoLISP Programming",
    category: "Architecture, Engineering and Construction",
    description: "Programming language for automating AutoCAD tasks, creating custom commands and improving CAD drafting workflows.",
    topics: ["AutoCAD Automation", "LISP Programming", "Custom Commands"],
    modules: [
      "Introduction to AutoLISP",
      "Variables and Data Types",
      "Functions and Programming Logic",
      "Creating Custom AutoCAD Commands",
      "Automation and Practical Projects",
    ],
  },
  {
    slug: "microstation",
    name: "MicroStation",
    category: "Architecture, Engineering and Construction",
    description: "CAD software for infrastructure engineering, technical drawings and detailed 2D and 3D design.",
    topics: ["CAD Drafting", "Infrastructure Design", "3D Modelling"],
    modules: [
      "Interface and Workspace Setup",
      "2D Drawing and Drafting",
      "3D Modelling and Design",
      "References and Drawing Management",
      "Documentation and Plotting",
    ],
  },
  {
    slug: "staad-pro",
    name: "STAAD.Pro",
    category: "Architecture, Engineering and Construction",
    description: "Structural analysis and design software for evaluating buildings, bridges and other civil engineering structures.",
    topics: ["Structural Analysis", "Steel Design", "Concrete Design"],
    modules: [
      "Introduction to Structural Analysis",
      "Model Creation and Geometry",
      "Loads and Load Combinations",
      "Structural Analysis and Design",
      "Results Interpretation and Reporting",
    ],
  },
  {
    slug: "openroads-designer",
    name: "OpenRoads Designer",
    category: "Architecture, Engineering and Construction",
    description: "Civil infrastructure design software for road modelling, geometric design, terrain modelling and roadway documentation.",
    topics: ["Road Design", "Civil Engineering", "Terrain Modelling"],
    modules: [
      "Interface and Project Setup",
      "Survey and Terrain Modelling",
      "Horizontal and Vertical Alignment",
      "Road Corridor Modelling",
      "Cross Sections and Documentation",
    ],
  },
  {
    slug: "mxroad",
    name: "MXROAD",
    category: "Architecture, Engineering and Construction",
    description: "Road design and civil engineering software for highway alignment, earthworks and infrastructure modelling.",
    topics: ["Highway Design", "Road Modelling", "Earthworks"],
    modules: [
      "Introduction to MXROAD",
      "Survey Data and Terrain Modelling",
      "Horizontal and Vertical Alignment",
      "Road Design and Corridor Modelling",
      "Cross Sections and Quantity Calculations",
    ],
  },
  {
    slug: "smartplant-3d",
    name: "SmartPlant 3D (SP3D)",
    category: "Architecture, Engineering and Construction",
    description: "3D engineering design software for plant layout, piping, equipment and industrial facility modelling.",
    topics: ["Plant Design", "Piping Design", "3D Modelling"],
    modules: [
      "Introduction to SP3D",
      "Project Setup and Reference Data",
      "Equipment and Structural Modelling",
      "Piping Design and Routing",
      "Isometric Drawings and Reports",
    ],
  },
  {
    slug: "aveva-e3d",
    name: "AVEVA E3D",
    category: "Architecture, Engineering and Construction",
    description: "Advanced 3D plant design software for engineering, equipment layout, piping and industrial facility projects.",
    topics: ["Plant Design", "Piping", "Equipment Modelling"],
    modules: [
      "Interface and Project Setup",
      "Equipment and Structural Design",
      "Piping Modelling and Routing",
      "HVAC and Cable Tray Modelling",
      "Isometrics and Project Documentation",
    ],
  },
  {
    slug: "aveva-pdms",
    name: "AVEVA PDMS",
    category: "Architecture, Engineering and Construction",
    description: "Plant design management software used for 3D modelling of process plants, piping systems and industrial structures.",
    topics: ["Plant Engineering", "Piping Design", "3D Plant Modelling"],
    modules: [
      "Introduction to PDMS",
      "Design Database and Administration",
      "Equipment and Structural Modelling",
      "Piping Design and Routing",
      "Drawings and Isometric Extraction",
    ],
  },
  {
    slug: "pds",
    name: "Plant Design System (PDS)",
    category: "Architecture, Engineering and Construction",
    description: "Plant engineering design system for developing 3D models of industrial facilities, piping and structural components.",
    topics: ["Plant Design", "Piping Engineering", "Structural Modelling"],
    modules: [
      "Introduction to PDS",
      "Project Setup and Design Environment",
      "Equipment and Piping Modelling",
      "Structural Design and Integration",
      "Drawings and Project Documentation",
    ],
  },
  {
    slug: "lumion",
    name: "Lumion",
    category: "Architecture, Engineering and Construction",
    description: "Architectural visualization software for creating realistic renders, animations and presentations from 3D models.",
    topics: ["Architectural Rendering", "Visualization", "Animation"],
    modules: [
      "Interface and Project Setup",
      "Importing 3D Models",
      "Materials and Textures",
      "Lighting and Landscape Design",
      "Rendering and Animation",
    ],
  },
  {
    slug: "enscape",
    name: "Enscape",
    category: "Architecture, Engineering and Construction",
    description: "Real-time architectural rendering and virtual reality visualization software integrated with popular design applications.",
    topics: ["Real-Time Rendering", "Virtual Reality", "Architectural Visualization"],
    modules: [
      "Interface and Software Integration",
      "Materials and Asset Placement",
      "Lighting and Environment Setup",
      "Real-Time Rendering",
      "VR Walkthroughs and Presentations",
    ],
  },
  {
    slug: "vray",
    name: "V-Ray",
    category: "Architecture, Engineering and Construction",
    description: "Professional rendering software for producing photorealistic architectural images, animations and visualizations.",
    topics: ["Photorealistic Rendering", "Lighting", "Materials"],
    modules: [
      "Introduction to V-Ray",
      "Materials and Textures",
      "Lighting and Camera Setup",
      "Rendering Settings and Optimization",
      "Photorealistic Rendering Projects",
    ],
  },
  {
    slug: "twinmotion",
    name: "Twinmotion",
    category: "Architecture, Engineering and Construction",
    description: "Real-time 3D visualization software for creating architectural presentations, animations and immersive environments.",
    topics: ["Real-Time Visualization", "Architectural Design", "Animation"],
    modules: [
      "Interface and Project Setup",
      "Importing CAD and BIM Models",
      "Materials and Environment Design",
      "Lighting and Weather Effects",
      "Rendering and Video Presentation",
    ],
  },
  {
    slug: "d5-render",
    name: "D5 Render",
    category: "Architecture, Engineering and Construction",
    description: "Real-time rendering software for creating high-quality architectural visualizations, animations and design presentations.",
    topics: ["Real-Time Rendering", "Architectural Visualization", "Animation"],
    modules: [
      "Interface and Project Setup",
      "Model Import and Scene Preparation",
      "Materials and Lighting",
      "Environment and Landscape Design",
      "Rendering and Animation",
    ],
  },
  {
    slug: "autodesk-forma",
    name: "Autodesk Forma",
    category: "Architecture, Engineering and Construction",
    description: "Cloud-based planning and early-stage design software for evaluating building concepts, site conditions and environmental performance.",
    topics: ["Site Planning", "Building Design", "Environmental Analysis"],
    modules: [
      "Introduction to Autodesk Forma",
      "Site and Project Setup",
      "Conceptual Building Design",
      "Environmental and Site Analysis",
      "Design Evaluation and Collaboration",
    ],
  },
  {
    slug: "autodesk-insight",
    name: "Autodesk Insight",
    category: "Architecture, Engineering and Construction",
    description: "Building performance analysis tools for evaluating energy consumption, environmental impact and sustainable design decisions.",
    topics: ["Energy Analysis", "Building Performance", "Sustainability"],
    modules: [
      "Introduction to Building Performance Analysis",
      "Energy Modelling Fundamentals",
      "Building Energy Evaluation",
      "Environmental Performance Analysis",
      "Results and Sustainability Reporting",
    ],
  },
  {
    slug: "autodesk-navisworks-manage",
    name: "Autodesk Navisworks Manage",
    category: "Architecture, Engineering and Construction",
    description: "BIM coordination software for model review, clash detection, construction simulation and project coordination.",
    topics: ["BIM Coordination", "Clash Detection", "4D Simulation"],
    modules: [
      "Interface and Model Integration",
      "Model Review and Navigation",
      "Clash Detection and Resolution",
      "TimeLiner and Construction Simulation",
      "Reports and Coordination Workflows",
    ],
  },
  {
    slug: "coreldraw",
    name: "CorelDRAW",
    category: "Architecture, Engineering and Construction",
    description: "Vector graphic design software for creating technical illustrations, layouts, signage and professional design materials.",
    topics: ["Vector Graphics", "Graphic Design", "Page Layout"],
    modules: [
      "Interface and Workspace",
      "Vector Drawing and Editing",
      "Typography and Text Design",
      "Colour Management and Effects",
      "Layout and Export",
    ],
  },
  {
    slug: "adobe-photoshop",
    name: "Adobe Photoshop",
    category: "Architecture, Engineering and Construction",
    description: "Image editing and graphic design software for enhancing architectural renders, photographs and visual presentations.",
    topics: ["Image Editing", "Photo Manipulation", "Digital Design"],
    modules: [
      "Interface and Workspace",
      "Layers and Selection Tools",
      "Image Editing and Retouching",
      "Colour Correction and Effects",
      "Architectural Presentation and Export",
    ],
  },
  {
    slug: "adobe-illustrator",
    name: "Adobe Illustrator",
    category: "Architecture, Engineering and Construction",
    description: "Vector graphics software for creating illustrations, diagrams, icons, layouts and professional design assets.",
    topics: ["Vector Design", "Illustration", "Graphic Design"],
    modules: [
      "Interface and Drawing Tools",
      "Shapes and Pen Tool",
      "Typography and Colour",
      "Advanced Vector Illustrations",
      "Design Export and Presentation",
    ],
  },
  {
    slug: "adobe-indesign",
    name: "Adobe InDesign",
    category: "Architecture, Engineering and Construction",
    description: "Professional page layout and publishing software for creating brochures, portfolios, reports and technical documents.",
    topics: ["Page Layout", "Publishing", "Document Design"],
    modules: [
      "Interface and Document Setup",
      "Text and Typography",
      "Images and Graphic Placement",
      "Multi-Page Layout Design",
      "Print and Digital Publishing",
    ],
  },
  {
    slug: "3ds-max",
    name: "Autodesk 3ds Max",
    category: "Architecture, Engineering and Construction",
    description: "3D modelling, rendering and animation software used for architectural visualization and realistic scene creation.",
    topics: ["3D Modelling", "Architectural Visualization", "Animation"],
    modules: [
      "Interface and Basic Modelling",
      "Advanced Modelling and Modifiers",
      "Materials and Textures",
      "Lighting and Rendering",
      "Animation and Visualization",
    ],
  },
  {
    slug: "autodesk-maya",
    name: "Autodesk Maya",
    category: "Architecture, Engineering and Construction",
    description: "Professional 3D modelling, animation and rendering software for creating detailed digital scenes and visual content.",
    topics: ["3D Modelling", "Animation", "Rendering"],
    modules: [
      "Interface and 3D Fundamentals",
      "Polygon and NURBS Modelling",
      "Materials and Lighting",
      "Rigging and Animation",
      "Rendering and Scene Production",
    ],
  },


  {
    slug: "catia",
    name: "CATIA",
    category: "PDM",
    description: "Advanced 3D CAD for complex product and mechanical design.",
    topics: ["Part design", "Assembly", "Surfaces", "Drafting"],
    modules: [
      "Interface and sketcher",
      "Part design",
      "Assembly design",
      "Surface basics",
      "Drafting",
    ],
  },
  {
    slug: "inventor-professional",
    name: "Autodesk Inventor Professional",
    category: "PDM",
    description: "Mechanical design, assemblies and engineering drawings.",
    topics: ["Parts", "Assemblies", "Sheet metal", "Drawings"],
    modules: [
      "Sketching and parts",
      "Assemblies and constraints",
      "Sheet metal",
      "Presentations",
      "Drawings and BOM",
    ],
  },
  {
    slug: "ilogic-programming",
    name: "Programming with iLogic",
    category: "PDM",
    description: "Automate Inventor designs with rule-based programming.",
    topics: ["Rules", "Parameters", "Automation", "Forms"],
    modules: [
      "iLogic basics and parameters",
      "Rules and logic",
      "Conditional design",
      "Forms and automation",
      "Configurable assemblies",
    ],
  },
  {
    slug: "fusion-360",
    name: "Autodesk Fusion 360",
    category: "PDM",
    description: "Cloud CAD for modelling, assemblies and product design.",
    topics: ["Modelling", "Assemblies", "Rendering", "Collaboration"],
    modules: [
      "Interface and sketches",
      "Solid and form modelling",
      "Assemblies and joints",
      "Rendering",
      "Drawings and sharing",
    ],
  },

  {
    slug: "autodesk-nastran",
    name: "Autodesk Nastran",
    category: "Product Designing and Manufacturing",
    description: "Advanced finite element analysis software for evaluating product strength, stress, vibration and structural performance.",
    topics: ["FEA", "Stress Analysis", "Simulation"],
    modules: [
      "Introduction to FEA and Nastran",
      "Model Preparation and Meshing",
      "Linear Static Analysis",
      "Modal and Frequency Analysis",
      "Results Interpretation and Reporting",
    ],
  },
  {
    slug: "autodesk-infraworks",
    name: "Autodesk InfraWorks",
    category: "Architecture, Engineering and Construction",
    description: "Infrastructure planning and conceptual design software for creating real-world 3D models of roads, bridges and urban environments.",
    topics: ["Infrastructure", "Road Design", "3D Modelling"],
    modules: [
      "Interface and Project Setup",
      "Model Builder and GIS Data",
      "Roadway and Bridge Design",
      "Terrain and Drainage Modelling",
      "Visualization and Presentation",
    ],
  },
  {
    slug: "autocad-map-3d",
    name: "AutoCAD Map 3D",
    category: "Architecture, Engineering and Construction",
    description: "GIS and mapping software that connects CAD drawings with spatial data for infrastructure and land development projects.",
    topics: ["GIS", "Mapping", "Spatial Data"],
    modules: [
      "Interface and Project Setup",
      "Coordinate Systems and Map Data",
      "Working with GIS Data",
      "Data Management and Analysis",
      "Map Creation and Documentation",
    ],
  },
  {
    slug: "reverse-engineering",
    name: "Reverse Engineering",
    category: "Product Designing and Manufacturing",
    description: "A technical process of converting existing physical components into digital 3D models using scanning, measurement and CAD tools.",
    topics: ["3D Scanning", "CAD Modelling", "Product Development"],
    modules: [
      "Introduction to Reverse Engineering",
      "3D Scanning and Data Capture",
      "Point Cloud and Mesh Processing",
      "Surface Reconstruction and CAD Modelling",
      "Model Validation and Manufacturing",
    ],
  },
  {
    slug: "advanced-engineering-drawing-technology",
    name: "Advanced Engineering Drawing Technology",
    category: "Product Designing and Manufacturing",
    description: "Advanced engineering drawing techniques covering technical documentation, geometric dimensioning and manufacturing drawings.",
    topics: ["Engineering Drawing", "GD&T", "Technical Documentation"],
    modules: [
      "Advanced Engineering Drawing Concepts",
      "Orthographic and Sectional Views",
      "Geometric Dimensioning and Tolerancing",
      "Assembly and Detail Drawings",
      "Manufacturing Drawings and Standards",
    ],
  },
  {
    slug: "vr-using-trezi",
    name: "VR Using Trezi",
    category: "Architecture, Engineering and Construction",
    description: "Virtual reality-based design visualization and collaboration training for architecture and interior design projects.",
    topics: ["Virtual Reality", "Architecture", "Design Visualization"],
    modules: [
      "Introduction to Virtual Reality and Trezi",
      "Project Import and Model Setup",
      "VR Navigation and Interaction",
      "Design Review and Collaboration",
      "Presentation and Project Walkthrough",
    ],
  },
  {
    slug: "autodesk-recap-pro",
    name: "Autodesk ReCap Pro",
    category: "Architecture, Engineering and Construction",
    description: "Reality capture software for processing laser scans and photographs into accurate point clouds and 3D models.",
    topics: ["Reality Capture", "Point Cloud", "3D Scanning"],
    modules: [
      "Introduction to Reality Capture",
      "Laser Scanning and Photo Capture",
      "Point Cloud Processing",
      "Registration and Data Cleaning",
      "Exporting and Sharing Scan Data",
    ],
  },
  {
    slug: "autodesk-raster-design",
    name: "Autodesk Raster Design",
    category: "Architecture, Engineering and Construction",
    description: "Raster image editing software for converting, editing and integrating scanned drawings and images into CAD workflows.",
    topics: ["Raster Editing", "Image Conversion", "CAD Integration"],
    modules: [
      "Introduction to Raster Design",
      "Image Insertion and Management",
      "Raster Image Editing",
      "Vectorization and Conversion",
      "CAD Drawing Integration",
    ],
  },
  {
    slug: "autodesk-mudbox",
    name: "Autodesk Mudbox",
    category: "Product Designing and Manufacturing",
    description: "Digital sculpting and texture painting software for creating detailed 3D models and visual assets.",
    topics: ["Digital Sculpting", "3D Modelling", "Texture Painting"],
    modules: [
      "Interface and Workspace",
      "Sculpting Tools and Techniques",
      "Detailing and Surface Refinement",
      "UV Mapping and Texture Painting",
      "Rendering and Model Export",
    ],
  },
  {
    slug: "autodesk-showcase",
    name: "Autodesk Showcase",
    category: "Product Designing and Manufacturing",
    description: "Presentation and visualization software for creating interactive product design reviews and realistic visual presentations.",
    topics: ["Product Visualization", "Rendering", "Design Presentation"],
    modules: [
      "Introduction to Showcase",
      "Importing CAD Models",
      "Materials and Environment Setup",
      "Lighting and Visualization",
      "Presentation and Design Review",
    ],
  },
  {
    slug: "matlab",
    name: "MATLAB – MathWorks",
    category: "Product Designing and Manufacturing",
    description: "Programming and numerical computing platform used for engineering calculations, data analysis, modelling and simulation.",
    topics: ["Programming", "Data Analysis", "Simulation"],
    modules: [
      "MATLAB Interface and Fundamentals",
      "Programming and Matrix Operations",
      "Data Visualization and Analysis",
      "Mathematical Modelling and Simulation",
      "Engineering Applications and Projects",
    ],
  },
  {
    slug: "eplan-electric-p8",
    name: "EPLAN Electric P8",
    category: "Product Designing and Manufacturing",
    description: "Electrical engineering design software for creating circuit diagrams, control panel documentation and electrical project layouts.",
    topics: ["Electrical Design", "Circuit Diagrams", "Control Panels"],
    modules: [
      "Interface and Project Setup",
      "Electrical Schematics and Symbols",
      "PLC and Control Circuit Design",
      "Cable and Terminal Documentation",
      "Reports and Project Documentation",
    ],
  },
  {
    slug: "mastercam",
    name: "Mastercam",
    category: "Product Designing and Manufacturing",
    description: "Computer-aided manufacturing software for CNC programming, toolpath generation and machining operations.",
    topics: ["CNC Programming", "CAM", "Machining"],
    modules: [
      "Interface and Machine Setup",
      "2D and 3D Geometry Creation",
      "Toolpath Generation",
      "CNC Milling and Turning",
      "Simulation and G-Code Generation",
    ],
  },
  {
    slug: "vuforia-studio",
    name: "Vuforia Studio",
    category: "Product Designing and Manufacturing",
    description: "Augmented reality development platform for creating interactive industrial experiences and connected product instructions.",
    topics: ["Augmented Reality", "Industrial IoT", "3D Visualization"],
    modules: [
      "Introduction to Augmented Reality",
      "Project and Experience Creation",
      "3D Model Integration",
      "Interactive Components and Data Binding",
      "Publishing and Deploying AR Experiences",
    ],
  },
  {
    slug: "unigraphics",
    name: "Unigraphics (UG)",
    category: "Product Designing and Manufacturing",
    description: "Advanced CAD/CAM/CAE software for mechanical design, product development, assemblies and manufacturing workflows.",
    topics: ["CAD", "CAM", "CAE"],
    modules: [
      "Interface and Sketching",
      "Part Modelling and Surface Design",
      "Assemblies and Product Structures",
      "Engineering Drawings",
      "Manufacturing and CAM Fundamentals",
    ],
  },
  {
    slug: "creo-parametric",
    name: "Creo Parametric – PTC",
    category: "Product Designing and Manufacturing",
    description: "Parametric 3D CAD software for mechanical engineering, product design, assemblies and engineering documentation.",
    topics: ["Parametric CAD", "Product Design", "Assemblies"],
    modules: [
      "Interface and Sketcher",
      "Part Modelling and Features",
      "Assembly Design and Constraints",
      "Sheet Metal and Surface Modelling",
      "Drafting and Engineering Drawings",
    ],
  },
  {
    slug: "siemens-nx",
    name: "Siemens NX",
    category: "Product Designing and Manufacturing",
    description: "Integrated CAD/CAM/CAE platform for advanced product engineering, simulation and manufacturing.",
    topics: ["CAD", "CAE", "CAM"],
    modules: [
      "NX Interface and Sketching",
      "Solid and Surface Modelling",
      "Assembly Design",
      "Engineering Drawings and Documentation",
      "Simulation and Manufacturing Fundamentals",
    ],
  },
  {
    slug: "ansys",
    name: "ANSYS",
    category: "Product Designing and Manufacturing",
    description: "Engineering simulation software used for structural, thermal, fluid flow and multiphysics analysis.",
    topics: ["FEA", "CFD", "Engineering Simulation"],
    modules: [
      "Introduction to ANSYS Workbench",
      "Geometry Preparation and Meshing",
      "Structural Analysis",
      "Thermal and Fluid Flow Analysis",
      "Results Evaluation and Reporting",
    ],
  },
  {
    slug: "solidworks",
    name: "SOLIDWORKS",
    category: "Product Designing and Manufacturing",
    description: "3D CAD software for mechanical design, product development, assemblies, simulation and manufacturing documentation.",
    topics: ["3D CAD", "Mechanical Design", "Simulation"],
    modules: [
      "Sketching and Part Modelling",
      "Advanced Features and Sheet Metal",
      "Assembly Design and Mates",
      "Engineering Drawings",
      "Simulation and Design Validation",
    ],
  },
  {
    slug: "solidedge",
    name: "Solid Edge",
    category: "Product Designing and Manufacturing",
    description: "Mechanical CAD software combining synchronous technology and parametric modelling for product design and engineering.",
    topics: ["3D CAD", "Synchronous Technology", "Mechanical Design"],
    modules: [
      "Interface and Sketching",
      "Part and Feature Modelling",
      "Synchronous Technology",
      "Assembly Design",
      "Drafting and Manufacturing Documentation",
    ],
  },


  {
    slug: "nav-nirman",
    name: "Nav Nirman",
    category: "Special Courses",
    description: "Specialised engineering and construction course for practical project development.",
    topics: ["Project planning", "Engineering concepts", "Construction", "Professional practice"],
    modules: [
      "Course orientation",
      "Project fundamentals",
      "Technical workflow",
      "Practical application",
      "Professional project review",
    ],
  },
  {
    slug: "rachnakar",
    name: "Rachnakar",
    category: "Special Courses",
    description: "Specialised professional training for creative design and engineering project development.",
    topics: ["Creative design", "Planning", "Modelling", "Project work"],
    modules: [
      "Course orientation",
      "Design fundamentals",
      "Technical modelling",
      "Project development",
      "Professional project review",
    ],
  },
  {
    slug: "lakshya-nirman",
    name: "Lakshya Nirman",
    category: "Special Courses",
    description: "Specialised construction and engineering course focused on practical project execution.",
    topics: ["Construction", "Planning", "Execution", "Project work"],
    modules: [
      "Course orientation",
      "Planning fundamentals",
      "Technical workflows",
      "Project execution",
      "Final project review",
    ],
  },
  {
    slug: "code-warrior",
    name: "Code Warrior",
    category: "Professional Courses",
    description: "Specialised programming and coding course for problem-solving and software development.",
    topics: ["Programming", "Problem solving", "Logic", "Project work"],
    modules: [
      "Course orientation",
      "Programming fundamentals",
      "Coding logic",
      "Hands-on projects",
      "Code review",
    ],
  },
  {
    slug: "prayojanarthak-nirman",
    name: "Prayojanarthak Nirman",
    category: "Professional Courses",
    description: "Specialised course for purposeful planning and construction project delivery.",
    topics: ["Prayojanarthak Nirman", "Construction", "Coordination", "Project work"],
    modules: [
      "Course orientation",
      "Purpose and planning",
      "Construction workflows",
      "Project coordination",
      "Final project review",
    ],
  },
];

const BLOG_SEED_MIGRATION = "published-blogs-nata-baroda-2026-12";

function createNataBlogSeed(now) {
  return {
    id: "blog-seed-nata-training-institute",
    slug: "nata-training-institute-dream-big-excel-bigger",
    title: "NATA Training Institute: Dream Big, Excel Bigger in Exams with India’s Top Ranked #1",
    excerpt: "An overview of architecture entrance pathways, eligibility and the NATA drawing, composition and MCQ pattern included in this guide.",
    content: `Architecture is a highly preferred specialization that deals with study and creating designs of buildings and structures.

There are a variety of entrance examinations in India to offer admission to the most popular B.Arch and M.Arch programs.

The admission to Architecture courses are offered through marks obtained by students in various entrance tests like NATA, JEE Main Paper 2 for B.Arch and B.Plan, JEE Advanced AAT and more.

The entrance exams for Design and Architecture admission are conducted at state level, national level, and university levels.

The individuals can opt pursuing a Design and Architecture program for a well established career with a handsome salary.

The students who completed 10+2 with Mathematics as a compulsory subject and looking for better career opportunities in the Architecture field must choose this specialization for a rewarding career.

The admission to the course is offered based on the entrance test score following online seat allotment counseling process.

NATA EXAM PATTERN
Mode: Computer-Based Test (Online)
Duration: 3 Hours
Part A – Drawing and Composition Test: 90 Minutes
Part B – MCQs: 90 Minutes
Medium: English and Hindi
Number of Questions: 48

PART A – DRAWING AND COMPOSITION TEST
A1 – Composition and Colour: 25 marks
A2 – Sketching and Composition (Black and White): 25 marks
A3 – 3D Composition: 30 marks

PART B – MCQs
B1 – 30 Questions × 2 marks: 60 marks
B2 – 15 Questions × 4 marks: 60 marks`,
    category: "Career Guidance and Skill Development",
    tags: ["NATA", "B.Arch", "M.Arch", "Architecture Entrance", "JEE Main Paper 2"],
    featuredImage: "/assets/images/arch-bim.webp",
    authorId: "usr-faculty-1",
    authorName: "Roshani Technical Faculty",
    authorRole: "Faculty",
    sourceLinks: [],
    status: "Published",
    readingTime: "3 min read",
    createdAt: now,
    updatedAt: now,
    publishedAt: now,
  };
}

function createBarodaBlogSeed(now) {
  return {
    id: "blog-seed-baroda-heritage-innovation",
    slug: "baroda-heritage-innovation-dreams",
    title: "Baroda: Where Heritage Meets Innovation, and Dreams Find Their Path",
    excerpt: "A celebration of Baroda’s heritage, opportunity and the people shaping its future, including Roshani Technologies’ role in the city’s learning community.",
    content: `Heritage and Innovation in Baroda — a city where the echoes of history harmonize with the pulse of tomorrow.
From timeless architecture to cutting-edge ideas, every corner inspires new possibilities.

As an educational hub and a flourishing business ecosystem, Baroda is a vibrant blend of talent, creativity, and ambition. It’s a city where global giants thrive, startups rise, and knowledge connects to opportunity.

At Roshani Technologies Pvt. Ltd., we’re honored to be part of this journey — nurturing the minds and dreams that will shape the future.

— Dipak Shah

Watch Now: https://www.instagram.com/reel/DKoR7W_TDe3/?utm_source=ig_web_copy_link&igsh=MWJ2bmp0aDRsYzB5bA==

Roshani Technologies Pvt. Ltd.: Illuminating Baroda’s Path to Excellence and Innovation

In vibrant Baroda, where timeless heritage meets a forward-looking spirit, Roshani Technologies Pvt. Ltd. has spent nearly four decades nurturing minds and shaping futures.

With a rich heritage rooted in experience and excellence, Roshani Technologies has touched the lives of over 10 million students. Each student’s journey is a story of growth, discovery and triumph, fueled by a commitment to bridge education and real-world opportunity.

Our curriculum features over 100 industry-ready courses designed to ignite creativity, foster critical thinking and build skills for today’s evolving industries. Our faculty guide learners with practical experience and personal mentorship.

Situated in Baroda, Roshani Technologies embodies innovation meeting tradition. We are proud to help learners pursue opportunities in India and beyond.

As a torchbearer of educational excellence for nearly four decades, Roshani Technologies continues to redefine learning. Our legacy is built on trust, our progress fueled by passion, and our future shaped by every student who walks through our doors.

Ready to take the next step toward a brighter future? Explore our courses, connect with expert mentors and join a community of innovators. Your journey to excellence begins here.`,
    category: "Company News and Events",
    tags: ["Baroda", "Vadodara", "Heritage", "Innovation", "Education"],
    featuredImage: "/assets/images/arch-bim.webp",
    authorId: "usr-admin-1",
    authorName: "Dipak Shah",
    authorRole: "Founder",
    sourceLinks: [
      "https://www.instagram.com/reel/DKoR7W_TDe3/?utm_source=ig_web_copy_link&igsh=MWJ2bmp0aDRsYzB5bA==",
    ],
    status: "Published",
    readingTime: "5 min read",
    createdAt: now,
    updatedAt: now,
    publishedAt: now,
  };
}

function createSeedData() {
  const isProd = isProductionRuntime();
  const rawAdminEmail = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const rawAdminPassword = String(process.env.ADMIN_PASSWORD || "");

  let adminEmail;
  let adminPassword;
  if (isProd) {
    if (!/^\S+@\S+\.\S+$/.test(rawAdminEmail)) {
      throw new Error("Production initialization requires a valid ADMIN_EMAIL.");
    }
    if (rawAdminPassword.length < 12) {
      throw new Error("Production initialization requires ADMIN_PASSWORD (at least 12 characters).");
    }
    adminEmail = rawAdminEmail;
    adminPassword = rawAdminPassword;
  } else {
    adminEmail = rawAdminEmail || "admin@roshani.net";
    adminPassword = rawAdminPassword || "Roshani@Admin2026";
  }

  const { salt, hash } = hashPassword(adminPassword);
  const now = new Date().toISOString();

  const adminId = "usr-admin-1";
  const facultyId = "usr-faculty-1";
  const studentId = "usr-student-1";

  const users = [
    {
      id: adminId,
      name: "Roshani Editorial Admin",
      email: adminEmail,
      role: "admin",
      verified: true,
      salt,
      passwordHash: hash,
      bio: "Platform administrator and editorial reviewer at Roshani Technologies.",
      organization: "Roshani Technologies Pvt. Ltd.",
      status: "active",
      createdAt: now,
    },
  ];

  if (!isProd) {
    users.push(
      {
        id: facultyId,
        name: "Roshani Technical Faculty",
        email: "faculty@roshani.net",
        role: "faculty",
        verified: true,
        ...(() => {
          const p = hashPassword("Faculty@2026");
          return { salt: p.salt, passwordHash: p.hash };
        })(),
        bio: "CAD, BIM and mechanical design instructor.",
        organization: "Technology Park Roshani, Vadodara",
        status: "active",
        createdAt: now,
      },
      {
        id: studentId,
        name: "Roshani Demo Student",
        email: "student@roshani.net",
        role: "student",
        verified: true,
        ...(() => {
          const p = hashPassword("Student@2026");
          return { salt: p.salt, passwordHash: p.hash };
        })(),
        bio: "Engineering trainee enrolled in CAD & BIM programs.",
        organization: "Roshani Technologies Pvt. Ltd.",
        status: "active",
        createdAt: now,
      }
    );
  }

  return {
    users,
    categories: DEFAULT_CATEGORIES,
    services: DEFAULT_SERVICES,
    courses: DEFAULT_COURSES,
    blogs: [
      {
        id: "blog-1",
        slug: "coordinated-bim-workflows-digital-construction",
        title: "Coordinated BIM Workflows in Modern Digital Construction",
        excerpt: "How multi-discipline BIM modelling across architecture, structure and MEP reduces rework and improves construction documentation.",
        content: `Building Information Modelling (BIM) has shifted project delivery from isolated 2D drawings to shared, data-rich 3D models. When architectural, structural and MEP teams collaborate in a coordinated environment, clashes are resolved before site execution begins.\n\nKey practices for reliable BIM coordination include:\n\n1. Consistent shared coordinates and naming standards across disciplines.\n2. Clean parametric family creation with lightweight geometry.\n3. Regular clash-review cycles and automated schedule extraction.\n\nFor students and practising engineers alike, mastering both modelling accuracy and documentation standards is what turns software knowledge into project-ready capability.`,
        category: "BIM and Architecture",
        tags: ["BIM", "Revit", "Digital Construction", "Coordination"],
        featuredImage: "/assets/images/hero-bim.jpg",
        authorId: facultyId,
        authorName: "Roshani Technical Faculty",
        authorRole: "Faculty",
        sourceLinks: ["https://roshani.net/"],
        status: "Published",
        readingTime: "4 min read",
        createdAt: now,
        updatedAt: now,
        publishedAt: now,
      },
      {
        id: "blog-2",
        slug: "fusion-360-and-rule-driven-product-design",
        title: "From Concept to Manufacturable Assembly with Fusion 360 and iLogic",
        excerpt: "Exploring cloud-enabled product modelling alongside rule-based automation for configurable mechanical components.",
        content: `Modern product design teams need both rapid concept iteration and strict engineering repeatability. Cloud-connected CAD platforms like Autodesk Fusion 360 simplify early form exploration, joint validation and collaborative reviews.\n\nWhen product families share standard design rules—such as mounting hole patterns, bracket thicknesses or shaft clearances—rule-based automation with Inventor iLogic removes repetitive manual edits.\n\nCombining parametric CAD discipline with clean assembly constraints helps mechanical engineers move from initial concept to production drawings with fewer errors.`,
        category: "CAD / CAM / CAE",
        tags: ["Fusion 360", "iLogic", "Inventor", "Product Design"],
        featuredImage: "/assets/images/mech-design.jpg",
        authorId: facultyId,
        authorName: "Roshani Technical Faculty",
        authorRole: "Trainer",
        sourceLinks: ["https://roshani.net/"],
        status: "Published",
        readingTime: "5 min read",
        createdAt: now,
        updatedAt: now,
        publishedAt: now,
      },
      {
        id: "blog-3",
        slug: "industrial-automation-and-industry-4-skills",
        title: "Industrial Automation and Industry 4.0: Essential Skills for Engineers",
        excerpt: "Why practical CAD/CAM fluency, digital twins and cross-disciplinary thinking matter in modern manufacturing.",
        content: `As manufacturing facilities adopt connected machinery and automated quality checks, the gap between design intent and shop-floor execution continues to narrow.\n\nEngineers entering industrial automation and mechanical design roles benefit from understanding:\n\n- Accurate GD&T and tolerance stack-ups in 3D assemblies.\n- How digital models feed directly into CAM toolpaths and simulation.\n- Clear documentation for maintenance, tooling and assembly teams.\n\nHands-on practice on real-world assembly problems builds the confidence needed for modern manufacturing environments.`,
        category: "Manufacturing and Industrial Automation",
        tags: ["Industry 4.0", "Automation", "CATIA", "Manufacturing"],
        featuredImage: "/assets/images/banner-cad.jpg",
        authorId: adminId,
        authorName: "Roshani Editorial Team",
        authorRole: "Professional",
        sourceLinks: ["https://roshani.net/blog/"],
        status: "Published",
        readingTime: "4 min read",
        createdAt: now,
        updatedAt: now,
        publishedAt: now,
      },
      createNataBlogSeed(now),
      {
        id: "blog-5",
        slug: "sustainable-design-parametric-facades",
        title: "Sustainable Design Thinking in Parametric Architecture and Product Engineering",
        excerpt: "Using algorithmic geometry and lightweight structural modelling to reduce material waste in buildings and products.",
        content: `Sustainability in engineering begins at the concept and modelling stage. Whether designing a building envelope with Rhino and Grasshopper or optimising a mechanical bracket for minimal mass, digital tools let engineers test efficiency early.\n\nParametric workflows allow designers to evaluate solar orientation, shading geometry and structural spans rapidly before committing to physical materials.\n\nClean, intentional engineering reduces waste across both construction and manufacturing lifecycles.`,
        category: "Sustainable Design and Innovation",
        tags: ["Sustainable Design", "Grasshopper", "Rhino 3D", "Green Engineering"],
        featuredImage: "/assets/images/draw-model-build.jpg",
        authorId: adminId,
        authorName: "Roshani Editorial Team",
        authorRole: "Professional",
        sourceLinks: ["https://roshani.net/"],
        status: "Published",
        readingTime: "4 min read",
        createdAt: now,
        updatedAt: now,
        publishedAt: now,
      },
      createBarodaBlogSeed(now),
    ],
    notifications: [
      {
        id: "notif-1",
        userId: adminId,
        title: "Moderation queue ready",
        message: "Welcome to the Roshani Technologies admin workspace. Submitted blogs will appear here for review.",
        read: false,
        createdAt: now,
      },
    ],
    enquiries: [],
    activity: [
      {
        id: "act-1",
        userId: adminId,
        userName: "Roshani Editorial Admin",
        action: "System initialized",
        detail: "Initial courses, services and editorial articles seeded.",
        createdAt: now,
      },
    ],
    _demoSeeded: true,
    _seedMigrations: [BLOG_SEED_MIGRATION],
  };
}

function isProductionRuntime() {
  return Boolean(process.env.VERCEL || process.env.NODE_ENV === "production");
}

function getSupabaseConfig() {
  const baseUrl = String(process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "")
    .trim()
    .replace(/\/+$/, "");
  const secret = String(process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  const isProd = isProductionRuntime();

  // Explicit local-only mode must not validate or connect to Supabase storage.
  if (!isProd && process.env.ROSHANI_LOCAL_ONLY === "1") {
    return { baseUrl: "", secret: "" };
  }

  if (baseUrl && !secret) {
    throw new Error("Incomplete Supabase configuration: SUPABASE_URL is set but SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY) is missing.");
  }
  if (!baseUrl && secret) {
    throw new Error("Incomplete Supabase configuration: SUPABASE_SECRET_KEY is set but SUPABASE_URL is missing.");
  }

  if (baseUrl) {
    let parsed;
    try {
      parsed = new URL(baseUrl);
    } catch (e) {
      throw new Error(`Invalid SUPABASE_URL configuration: ${e.message}`);
    }
    if (isProd && parsed.protocol !== "https:") {
      throw new Error("Invalid SUPABASE_URL protocol in production: must use https://");
    }
    if (!isProd && parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      throw new Error("Invalid SUPABASE_URL protocol: must be https:// or http://");
    }
  }

  return { baseUrl, secret };
}

function buildSupabaseHeaders(secret, extra = {}) {
  const headers = { apikey: secret, ...extra };
  if (secret && !String(secret).startsWith("sb_")) {
    headers.Authorization = `Bearer ${secret}`;
  }
  return headers;
}

async function supabaseFetch(url, options = {}) {
  try {
    return await fetch(url, options);
  } catch (err) {
    const causeCode = err && err.cause && err.cause.code ? err.cause.code : "";
    const causeMsg = err && err.cause && err.cause.message ? err.cause.message : "";
    const detail = [err.message, causeCode, causeMsg].filter(Boolean).join(" | ");
    throw new Error(`Supabase network error: ${detail}`);
  }
}

async function supabaseGet() {
  const { baseUrl, secret } = getSupabaseConfig();
  if (!baseUrl || !secret) return null;

  const res = await supabaseFetch(`${baseUrl}/rest/v1/roshani_store?id=eq.${encodeURIComponent(KV_KEY)}&select=data,version:version::text`, {
    cache: "no-store",
    headers: buildSupabaseHeaders(secret, { "Cache-Control": "no-cache" }),
  });
  if (!res.ok) {
    const msg = await res.text().catch(() => "");
    throw new Error(`Supabase GET error (${res.status}): ${msg}`);
  }
  const rows = await res.json();
  if (!rows || !rows[0]) return undefined;
  const data = rows[0].data;
  const ver = normalizeVersion(rows[0].version ?? 1);
  if (!ver) {
    throw new Error("Supabase GET error: invalid store version.");
  }
  if (data && typeof data === "object") {
    Object.defineProperty(data, STORE_VERSION, {
      value: ver,
      writable: true,
      enumerable: false,
      configurable: true,
    });
  }
  return data;
}

async function supabaseUpsert(table, rows, conflictCol = "id") {
  const { baseUrl, secret } = getSupabaseConfig();
  if (!baseUrl || !secret || !rows || !rows.length) return;

  const maxAttempts = 2;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const res = await supabaseFetch(`${baseUrl}/rest/v1/${table}?on_conflict=${conflictCol}`, {
        method: "POST",
        headers: buildSupabaseHeaders(secret, {
          "Content-Type": "application/json",
          Prefer: "resolution=merge-duplicates,return=minimal",
        }),
        body: JSON.stringify(rows),
      });
      if (res.ok) return;
      const msg = await res.text().catch(() => "");
      if (res.status >= 500 && attempt < maxAttempts) continue;
      console.error(`Supabase ${table} sync error:`, res.status, msg);
      throw new Error(`Supabase ${table} sync error (${res.status}): ${msg}`);
    } catch (err) {
      if (attempt < maxAttempts && /network error/i.test(err && err.message ? err.message : "")) {
        continue;
      }
      throw err;
    }
  }
}

async function supabaseSet(db, options = {}) {
  const { baseUrl, secret } = getSupabaseConfig();
  if (!baseUrl || !secret) return false;

  const expectedVersion =
    db && typeof db === "object" && db[STORE_VERSION] !== undefined
      ? db[STORE_VERSION]
      : null;

  const res = await supabaseFetch(`${baseUrl}/rest/v1/rpc/roshani_cas_store`, {
    method: "POST",
    headers: buildSupabaseHeaders(secret, {
      "Content-Type": "application/json",
    }),
    body: JSON.stringify({
      p_id: KV_KEY,
      p_expected_version: expectedVersion,
      p_data: db,
    }),
  });
  if (!res.ok) {
    const msg = await res.text().catch(() => "");
    throw new Error(`Supabase SET error (${res.status}): ${msg}`);
  }
  let casResult;
  try {
    casResult = await res.json();
  } catch {
    throw new Error("Supabase SET error: invalid RPC JSON response.");
  }
  if (Array.isArray(casResult) && casResult.length !== 1) {
    throw new Error(`Supabase SET error: expected 1 RPC row, got ${casResult.length}.`);
  }
  const casRow = Array.isArray(casResult) ? casResult[0] : casResult;
  if (!casRow || typeof casRow !== "object" || typeof casRow.applied !== "boolean") {
    throw new Error("Supabase SET error: malformed RPC response (missing boolean applied).");
  }
  if (!casRow.applied) {
    const conflictErr = new Error("Supabase concurrency conflict: stale snapshot version.");
    conflictErr.code = "CONFLICT";
    throw conflictErr;
  }
  const nextVer = normalizeVersion(casRow.new_version);
  if (!nextVer) {
    throw new Error("Supabase SET error: invalid new_version in RPC response.");
  }
  if (db && typeof db === "object") {
    Object.defineProperty(db, STORE_VERSION, {
      value: nextVer,
      writable: true,
      enumerable: false,
      configurable: true,
    });
  }

  const syncTables = Array.isArray(options.syncTables)
    ? new Set(options.syncTables)
    : new Set(["users", "blogs", "enquiries"]);
  if (syncTables.size === 0) return true;

  // Also sync requested structured tables so rows stay visible in Supabase Table Editor
  const tasks = [];

  if (syncTables.has("users")) {
    const userRows = (db.users || []).map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      verified: Boolean(u.verified),
      status: u.status || "active",
      organization: u.organization || "",
      phone: u.phone || "",
      bio: u.bio || "",
      created_at: u.createdAt || new Date().toISOString(),
    }));
    tasks.push(supabaseUpsert("roshani_users", userRows));
  }

  if (syncTables.has("blogs")) {
    const blogRows = (db.blogs || []).map((b) => ({
      id: b.id,
      slug: b.slug,
      title: b.title,
      excerpt: b.excerpt || "",
      content: b.content || "",
      category: b.category || "Engineering and Technology",
      tags: b.tags || [],
      featured_image: b.featuredImage || "",
      author_id: b.authorId || null,
      author_name: b.authorName || "",
      author_role: b.authorRole || "",
      status: b.status || "Draft",
      moderation_note: b.moderationNote || "",
      created_at: b.createdAt || new Date().toISOString(),
      published_at: b.publishedAt || null,
    }));
    tasks.push(supabaseUpsert("roshani_blogs", blogRows));
  }

  if (syncTables.has("enquiries")) {
    const enquiryRows = (db.enquiries || []).map((e) => ({
      id: e.id,
      type: e.type || "general",
      name: (e.data && (e.data.name || e.data.company || e.data.person)) || "",
      email: (e.data && e.data.email) || "",
      phone: (e.data && e.data.phone) || "",
      subject: (e.data && (e.data.course || e.data.service || e.data.req)) || "",
      mode: (e.data && e.data.mode) || "",
      message: (e.data && (e.data.message || e.data.msg)) || "",
      status: e.status || "New",
      data: e.data || {},
      created_at: e.createdAt || new Date().toISOString(),
    }));
    tasks.push(supabaseUpsert("roshani_enquiries", enquiryRows));
  }

  if (tasks.length) {
    try {
      await Promise.all(tasks);
    } catch (syncErr) {
      const wrapped = new Error(
        syncErr && syncErr.message ? syncErr.message : "Structured table sync failed.",
        { cause: syncErr }
      );
      wrapped.code = "SYNC_FAILED";
      wrapped.canonicalCommitted = true;
      throw wrapped;
    }
  }

  return true;
}

async function kvFetch(command, ...args) {
  const url = String(process.env.KV_REST_API_URL || "").trim();
  const token = String(process.env.KV_REST_API_TOKEN || "").trim();
  if (!url || !token) return null;

  const res = await fetch(url, {
    method: "POST",
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([command, ...args]),
  });
  if (!res.ok) throw new Error(`KV error: ${res.status}`);
  const data = await res.json();
  return data.result;
}

function getWritableFilePath() {
  if (process.env.ROSHANI_DB_PATH) return process.env.ROSHANI_DB_PATH;
  if (process.env.VERCEL) return TMP_DB_PATH;
  return LOCAL_DB_PATH;
}

function ensureDemoAccounts(db) {
  if (isProductionRuntime()) return false;
  if (!Array.isArray(db.users)) db.users = [];
  if (db._demoSeeded) return false;

  const demoEmails = new Set([
    (process.env.ADMIN_EMAIL || "admin@roshani.net").trim().toLowerCase(),
    "faculty@roshani.net",
    "student@roshani.net",
  ]);
  const existingEmails = new Set(db.users.map((user) => String(user.email || "").trim().toLowerCase()));
  const missingEmails = [...demoEmails].filter((email) => !existingEmails.has(email));
  db._demoSeeded = true;
  if (!missingEmails.length) return true;

  const demoUsers = createSeedData().users.filter((user) => missingEmails.includes(user.email));
  db.users.push(...demoUsers);
  return true;
}

function ensurePublishedBlogSeeds(db) {
  const completedMigrations = Array.isArray(db._seedMigrations) ? db._seedMigrations : [];
  if (completedMigrations.includes(BLOG_SEED_MIGRATION)) return false;

  if (!Array.isArray(db.blogs)) db.blogs = [];
  const existingSlugs = new Set(
    db.blogs.map((blog) => String((blog && blog.slug) || "").trim().toLowerCase()).filter(Boolean)
  );
  const now = new Date().toISOString();
  for (const article of [createNataBlogSeed(now), createBarodaBlogSeed(now)]) {
    if (existingSlugs.has(article.slug)) continue;
    db.blogs.push(article);
    existingSlugs.add(article.slug);
  }

  db._seedMigrations = [...completedMigrations, BLOG_SEED_MIGRATION];
  return true;
}

function ensureDbMigrations(db) {
  let changed = ensureDemoAccounts(db);
  if (ensurePublishedBlogSeeds(db)) changed = true;
  return changed;
}

async function saveDbMigrations(db, reloadDb) {
  if (!ensureDbMigrations(db)) return db;
  try {
    await saveDb(db);
    return db;
  } catch (err) {
    if (!reloadDb || !err || err.code !== "CONFLICT") throw err;
    const latest = await reloadDb();
    if (!latest) throw err;
    if (!ensureDbMigrations(latest)) return latest;
    await saveDb(latest);
    return latest;
  }
}

async function loadDb() {
  const isProd = isProductionRuntime();
  const { baseUrl: supaUrl, secret: supaSecret } = getSupabaseConfig();

  if ((isProd || process.env.ROSHANI_LOCAL_ONLY !== "1") && supaUrl && supaSecret) {
    const existing = await supabaseGet();
    if (existing) {
      return saveDbMigrations(existing, supabaseGet);
    }
    const seeded = createSeedData();
    try {
      await supabaseSet(seeded);
      return seeded;
    } catch (err) {
      if (err && err.code === "CONFLICT") {
        const reloaded = await supabaseGet();
        if (reloaded) {
          return saveDbMigrations(reloaded, supabaseGet);
        }
      }
      throw err;
    }
  }

  if (!isProd && process.env.ROSHANI_LOCAL_ONLY !== "1" && process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN) {
    const raw = await kvFetch("GET", KV_KEY);
    if (raw) {
      const existing = JSON.parse(raw);
      return saveDbMigrations(existing);
    }
    const seeded = createSeedData();
    await kvFetch("SET", KV_KEY, JSON.stringify(seeded));
    return seeded;
  }

  if (isProd) {
    throw new Error("Persistent storage is not configured. Set SUPABASE_URL and SUPABASE_SECRET_KEY in environment variables.");
  }

  const filePath = getWritableFilePath();
  if (fs.existsSync(filePath)) {
    let existing;
    try {
      existing = JSON.parse(fs.readFileSync(filePath, "utf8"));
    } catch {
      existing = null;
    }

    if (existing) {
      return saveDbMigrations(existing);
    }
  }

  const seeded = createSeedData();
  await saveDb(seeded);
  return seeded;
}

async function saveDb(db, options = {}) {
  const isProd = isProductionRuntime();
  const { baseUrl: supaUrl, secret: supaSecret } = getSupabaseConfig();

  if ((isProd || process.env.ROSHANI_LOCAL_ONLY !== "1") && supaUrl && supaSecret) {
    await supabaseSet(db, options);
    return;
  }

  if (!isProd && process.env.ROSHANI_LOCAL_ONLY !== "1" && process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN) {
    await kvFetch("SET", KV_KEY, JSON.stringify(db));
    return;
  }

  if (isProd) {
    throw new Error("Persistent storage is not configured. Set SUPABASE_URL and SUPABASE_SECRET_KEY in environment variables.");
  }

  const filePath = getWritableFilePath();
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(db, null, 2), "utf8");
}

function addNotification(db, userId, title, message) {
  db.notifications = db.notifications || [];
  db.notifications.unshift({
    id: "n-" + crypto.randomBytes(6).toString("hex"),
    userId,
    title,
    message,
    read: false,
    createdAt: new Date().toISOString(),
  });
  if (db.notifications.length > 200) db.notifications.length = 200;
}

function addActivity(db, user, action, detail) {
  db.activity = db.activity || [];
  db.activity.unshift({
    id: "act-" + crypto.randomBytes(6).toString("hex"),
    userId: user ? user.id : null,
    userName: user ? user.name : "Visitor",
    action,
    detail,
    createdAt: new Date().toISOString(),
  });
  if (db.activity.length > 200) db.activity.length = 200;
}

function ensureCoursesCatalog(db) {
  if (!db || typeof db !== "object") return [];
  db.courses = Array.isArray(db.courses) ? db.courses : [];
  const deletedSlugs = new Set(
    (Array.isArray(db.deletedCourseSlugs) ? db.deletedCourseSlugs : []).map((s) =>
      String(s || "").trim().toLowerCase()
    )
  );
  const existingSlugs = new Set(
    db.courses.map((c) => c && c.slug && String(c.slug).trim().toLowerCase()).filter(Boolean)
  );
  for (const def of DEFAULT_COURSES) {
    if (!def || !def.slug) continue;
    const key = def.slug.trim().toLowerCase();
    if (existingSlugs.has(key) || deletedSlugs.has(key)) continue;
    db.courses.push({ ...def });
    existingSlugs.add(key);
  }
  return db.courses;
}

function assignNextStudentCode(db) {
  if (!db || typeof db !== "object") return "ROS-STU-000001";
  db.counters = db.counters && typeof db.counters === "object" ? db.counters : {};
  const used = new Set(
    (Array.isArray(db.users) ? db.users : [])
      .map((u) => String((u && u.studentCode) || "").trim().toUpperCase())
      .filter(Boolean)
  );
  let seq = Number(db.counters.studentSeq || 0);
  if (!Number.isFinite(seq) || seq < 0) seq = 0;
  let code = "";
  do {
    seq += 1;
    code = `ROS-STU-${String(seq).padStart(6, "0")}`;
  } while (used.has(code));
  db.counters.studentSeq = seq;
  return code;
}

function ensureStudentCodes(db) {
  if (!db || !Array.isArray(db.users)) return false;
  let changed = false;
  for (const user of db.users) {
    if (!user || typeof user !== "object") continue;
    const role = String(user.role || "").toLowerCase();
    if ((role === "student" || role === "guest") && !String(user.studentCode || "").trim()) {
      user.studentCode = assignNextStudentCode(db);
      changed = true;
    }
  }
  return changed;
}

function assignNextCertCode(db) {
  if (!db || typeof db !== "object") return "ROS-CERT-000001";
  db.counters = db.counters && typeof db.counters === "object" ? db.counters : {};
  const used = new Set(
    (Array.isArray(db.certificates) ? db.certificates : [])
      .map((c) => String((c && (c.certificateNumber || c.certCode)) || "").trim().toUpperCase())
      .filter(Boolean)
  );
  let seq = Number(db.counters.certSeq || 0);
  if (!Number.isFinite(seq) || seq < 0) seq = 0;
  let code = "";
  do {
    seq += 1;
    code = `ROS-CERT-${String(seq).padStart(6, "0")}`;
  } while (used.has(code));
  db.counters.certSeq = seq;
  return code;
}

module.exports = {
  loadDb,
  saveDb,
  addNotification,
  addActivity,
  DEFAULT_CATEGORIES,
  DEFAULT_COURSES,
  ensureCoursesCatalog,
  assignNextStudentCode,
  ensureStudentCodes,
  assignNextCertCode,
};
