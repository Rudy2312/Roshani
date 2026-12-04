
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const DIST = path.join(ROOT, "dist");

function copyRecursive(src, dest) {
  const stat = fs.statSync(src);

  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });

    for (const entry of fs.readdirSync(src)) {
      copyRecursive(
        path.join(src, entry),
        path.join(dest, entry)
      );
    }
  } else {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
}

// 1. Validate all client-side JavaScript files
const jsDir = path.join(ROOT, "js");

for (const file of fs.readdirSync(jsDir)) {
  if (file.endsWith(".js")) {
    execFileSync(
      process.execPath,
      ["--check", path.join(jsDir, file)],
      { stdio: "inherit" }
    );
  }
}

// Validate API JavaScript files
const apiDir = path.join(ROOT, "api");

if (fs.existsSync(apiDir)) {
  for (const file of fs.readdirSync(apiDir)) {
    if (file.endsWith(".js")) {
      execFileSync(
        process.execPath,
        ["--check", path.join(apiDir, file)],
        { stdio: "inherit" }
      );
    }
  }
}

// 2. Verify required assets exist
const requiredFiles = [
  "index.html",
  "css/styles.css",
  "css/extra.css",
  "css/auth.css",
  "css/specular-button.css",
  "css/leadership.css",

  "js/data.js",
  "js/specular-button.js",
  "js/text-loop.js",
  "js/masked-heading.js",
  "js/effects.js",
  "js/blogs.js",
  "js/portal.js",
  "js/main.js",
  "js/modules.js",
  "js/sections.js",
  "js/gate.js",
  "js/leadership.js",

  "assets/images/arch-bim.jpg",
  "assets/images/auth-arch-cad.jpg",
  "assets/images/banner-cad.jpg",
  "assets/images/draw-model-build.jpg",
  "assets/images/hero-arch-cad.jpg",
  "assets/images/hero-bim.jpg",
  "assets/images/mech-design.jpg",
  "assets/images/studio-training.jpg",
  "assets/images/team-dipak-o-shah.webp",
  "assets/images/team-dipak-o-shah-cutout.webp",
  "assets/images/team-jagruti-d-shah.webp",
  "assets/images/team-jagruti-d-shah-cutout.webp",
  "assets/images/team-nachiket-d-shah-cutout.webp",
  "assets/images/team-nachiket-d-shah.webp",
  "assets/images/team-ujala-d-shah-cutout.webp",
  "assets/images/team-ujala-d-shah.webp",

  // Dashboard files
  "dashboard/index.html",
  "dashboard/student/index.html",
  "dashboard/faculty/index.html",
  "dashboard/admin/index.html",
  "dashboard/roshani-logo.jpg",
];

for (const rel of requiredFiles) {
  const full = path.join(ROOT, rel);

  if (!fs.existsSync(full)) {
    throw new Error(`Missing required production file: ${rel}`);
  }
}

// 3. Clean and build dist/
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

// Copy website files
fs.copyFileSync(
  path.join(ROOT, "index.html"),
  path.join(DIST, "index.html")
);

copyRecursive(path.join(ROOT, "css"), path.join(DIST, "css"));
copyRecursive(path.join(ROOT, "js"), path.join(DIST, "js"));
copyRecursive(path.join(ROOT, "assets"), path.join(DIST, "assets"));
copyRecursive(path.join(ROOT, "dashboard"), path.join(DIST, "dashboard"));

console.log("Production build succeeded -> dist/");
