
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { buildExport, verifyExport } = require("./dashboard");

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

  // Dashboard files are verified separately after the dashboard is copied
  // into dist/ (see verifyExport below).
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

const rootAssets = [
  "all-pages.css", "all-pages.js", "brand.css", "theme.js",
  "autocad.html", "autocad.css", "autocad.js",
  "revit.html", "revit.css", "revit.js",
  "grasshopper.html", "grasshopper.css", "grasshopper.js",
  "rhino.html", "rhino.css", "rhino.js",
  "sketchup.html", "sketchup.css", "sketchup.js",
  "ilogic.html", "ilogic.css", "ilogic.js",
  "catia.html", "catia.css", "catia.js",
  "more-tools.html", "more-tools.css", "more-tools.js",
];
for (const asset of rootAssets) {
  const srcAsset = path.join(ROOT, asset);
  if (fs.existsSync(srcAsset)) {
    fs.copyFileSync(srcAsset, path.join(DIST, asset));
  }
}

copyRecursive(path.join(ROOT, "css"), path.join(DIST, "css"));
copyRecursive(path.join(ROOT, "js"), path.join(DIST, "js"));
copyRecursive(path.join(ROOT, "assets"), path.join(DIST, "assets"));

// Dashboard: on Vercel (or BUILD_DASHBOARD=1) build a fresh export from
// dashboard-src/ so the deployed dashboard can never be out of sync with the
// source or missing hashed CSS/JS files. Otherwise use the committed export.
let dashboardSource = path.join(ROOT, "dashboard");
if (process.env.VERCEL || process.env.BUILD_DASHBOARD === "1") {
  try {
    dashboardSource = buildExport();
    console.log("Dashboard built fresh from dashboard-src/");
  } catch (err) {
    console.warn(`WARNING: fresh dashboard build failed (${err.message}).`);
    console.warn("Falling back to the committed dashboard/ export.");
  }
}
copyRecursive(dashboardSource, path.join(DIST, "dashboard"));

// Fail the build (instead of deploying an unstyled dashboard) if any page
// references a CSS/JS/image file that is not present.
const checkedRefs = verifyExport(path.join(DIST, "dashboard"));
console.log(`Dashboard verified: ${checkedRefs} asset references resolved.`);

console.log("Production build succeeded -> dist/");
