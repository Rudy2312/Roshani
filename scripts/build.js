
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { buildExport, verifyExport } = require("./dashboard");

const ROOT = path.resolve(__dirname, "..");
const DIST = path.join(ROOT, "dist");

// Validate a child path and ensure it stays inside its parent directory.
function resolveChildPath(parent, name) {
  if (
    typeof name !== "string" ||
    name.length === 0 ||
    name === "." ||
    name === ".." ||
    name.includes("/") ||
    name.includes("\\") ||
    path.isAbsolute(name)
  ) {
    throw new Error(`Invalid directory entry name: ${name}`);
  }

  const parentPath = path.resolve(parent);
  const childPath = path.resolve(parentPath, name);
  const relative = path.relative(parentPath, childPath);

  if (
    relative === "" ||
    relative === ".." ||
    relative.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relative)
  ) {
    throw new Error(`Directory entry escapes its parent: ${name}`);
  }

  return childPath;
}

// Recursively copy files while rejecting symbolic links.
function copyRecursive(src, dest) {
  const stat = fs.lstatSync(src);

  if (stat.isSymbolicLink()) {
    throw new Error(`Symbolic links are not allowed: ${src}`);
  }

  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });

    for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
      if (entry.isSymbolicLink()) {
        throw new Error(`Symbolic links are not allowed: ${entry.name}`);
      }

      const sourcePath = resolveChildPath(src, entry.name);
      const destinationPath = resolveChildPath(dest, entry.name);

      if (entry.isDirectory()) {
        copyRecursive(sourcePath, destinationPath);
      } else if (entry.isFile()) {
        copyRecursive(sourcePath, destinationPath);
      } else {
        throw new Error(`Unsupported filesystem entry: ${entry.name}`);
      }
    }
  } else if (stat.isFile()) {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  } else {
    throw new Error(`Unsupported filesystem entry: ${src}`);
  }
}

// Validate all client-side and backend JavaScript files recursively.
function checkJsRecursive(dir) {
  if (!fs.existsSync(dir)) return;

  const stat = fs.lstatSync(dir);

  if (stat.isSymbolicLink() || !stat.isDirectory()) {
    throw new Error(`Invalid JavaScript directory: ${dir}`);
  }

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isSymbolicLink()) {
      throw new Error(`Symbolic links are not allowed: ${entry.name}`);
    }

    const full = resolveChildPath(dir, entry.name);

    if (entry.isDirectory()) {
      checkJsRecursive(full);
    } else if (entry.isFile()) {
      if (path.extname(entry.name).toLowerCase() === ".js") {
        execFileSync(process.execPath, ["--check", full], { stdio: "pipe" });
      }
    } else {
      throw new Error(`Unsupported filesystem entry: ${entry.name}`);
    }
  }
}

checkJsRecursive(path.join(ROOT, "js"));
checkJsRecursive(path.join(ROOT, "api"));

// 2. Verify required assets exist
const requiredFiles = [
  "index.html",
  "community.html",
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
fs.copyFileSync(
  path.join(ROOT, "community.html"),
  path.join(DIST, "community.html")
);
if (fs.existsSync(path.join(ROOT, "verify.html"))) {
  fs.copyFileSync(
    path.join(ROOT, "verify.html"),
    path.join(DIST, "verify.html")
  );
}

copyRecursive(path.join(ROOT, "css"), path.join(DIST, "css"));
copyRecursive(path.join(ROOT, "js"), path.join(DIST, "js"));
copyRecursive(path.join(ROOT, "assets"), path.join(DIST, "assets"));
if (fs.existsSync(path.join(ROOT, "courses"))) {
  copyRecursive(path.join(ROOT, "courses"), path.join(DIST, "courses"));
}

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
