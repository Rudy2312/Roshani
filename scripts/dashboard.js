"use strict";

/**
 * Dashboard build helpers.
 *
 * The dashboard is a Next.js app (dashboard-src/) exported as static files.
 * The export is served under /dashboard and contains content-hashed assets
 * (dashboard/_next/static/chunks/<hash>.css, .js ...). Every rebuild produces
 * NEW file names, so if only the HTML is committed/deployed but the new hashed
 * assets are not, the page loads with no CSS and no JS.
 *
 * This module:
 *   - buildExport():      builds dashboard-src -> dashboard-src/out (fresh)
 *   - syncToRepo():       replaces ./dashboard with the fresh export (no stale files)
 *   - verifyExport(dir):  fails if any page references an asset that is missing
 *
 * CLI:  node scripts/dashboard.js build    (npm run build:dashboard)
 *       node scripts/dashboard.js verify   (npm run verify:dashboard)
 */

const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const SRC = path.join(ROOT, "dashboard-src");
const OUT = path.join(SRC, "out");
const COMMITTED = path.join(ROOT, "dashboard");

const REQUIRED_PAGES = [
  "index.html",
  "student/index.html",
  "faculty/index.html",
  "faculty/dashboard/index.html",
  "admin/index.html",
  "roshani-logo.jpg",
];

function run(cmd, args, cwd) {
  // shell:true is needed for npm.cmd on Windows; args are all static strings.
  const result = spawnSync(cmd, args, {
    cwd,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (result.status !== 0) {
    throw new Error(`"${cmd} ${args.join(" ")}" failed in ${cwd} (exit ${result.status})`);
  }
}

function buildExport() {
  if (!fs.existsSync(path.join(SRC, "package.json"))) {
    throw new Error("dashboard-src/package.json not found");
  }
  if (!fs.existsSync(path.join(SRC, "node_modules"))) {
    const hasLock = fs.existsSync(path.join(SRC, "package-lock.json"));
    run("npm", [hasLock ? "ci" : "install"], SRC);
  }
  fs.rmSync(OUT, { recursive: true, force: true });
  run("npm", ["run", "build"], SRC);
  if (!fs.existsSync(path.join(OUT, "student", "index.html"))) {
    throw new Error("Next export did not produce dashboard-src/out/student/index.html");
  }
  return OUT;
}

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, entry.name);
    const to = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(from, to);
    else fs.copyFileSync(from, to);
  }
}

function walk(dir, visit) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, visit);
    else visit(full);
  }
}

/** Replace ./dashboard with a fresh export so no stale hashed files linger. */
function syncToRepo(outDir = OUT) {
  fs.rmSync(COMMITTED, { recursive: true, force: true });
  copyDir(outDir, COMMITTED);
}

/**
 * Throws if a required page is missing, or if any page/payload references a
 * /dashboard/_next/... (or root-level image) asset that does not exist.
 */
function verifyExport(dir) {
  const problems = [];

  for (const rel of REQUIRED_PAGES) {
    if (!fs.existsSync(path.join(dir, rel))) problems.push(`missing page/file: dashboard/${rel}`);
  }

  const refPattern =
    /\/dashboard\/(_next\/[^"'\s\\)<>?]+|[A-Za-z0-9_.\-]+\.(?:jpg|jpeg|png|svg|webp|ico))/g;
  const missing = new Map();
  let checked = 0;

  if (fs.existsSync(dir)) {
    walk(dir, (file) => {
      if (!/\.(html|txt)$/.test(file)) return;
      const text = fs.readFileSync(file, "utf8");
      for (const match of text.matchAll(refPattern)) {
        checked += 1;
        const rel = match[1];
        if (!fs.existsSync(path.join(dir, rel))) {
          if (!missing.has(rel)) missing.set(rel, path.relative(dir, file));
        }
      }
    });
  }

  for (const [rel, from] of missing) {
    problems.push(`dashboard/${rel} is referenced by dashboard/${from} but does not exist`);
  }

  if (problems.length) {
    const shown = problems.slice(0, 20).map((p) => `  - ${p}`).join("\n");
    const more = problems.length > 20 ? `\n  ...and ${problems.length - 20} more` : "";
    throw new Error(
      `Dashboard export is incomplete (${problems.length} problem(s)). The page would load without CSS/JS.\n` +
        `${shown}${more}\n` +
        `Fix: run "npm run build:dashboard" and commit the WHOLE dashboard/ folder (git add dashboard).`
    );
  }
  return checked;
}

module.exports = { buildExport, syncToRepo, verifyExport, COMMITTED, OUT };

if (require.main === module) {
  const cmd = process.argv[2];
  try {
    if (cmd === "build") {
      syncToRepo(buildExport());
      const n = verifyExport(COMMITTED);
      console.log(`Dashboard rebuilt and synced to dashboard/ (${n} asset references verified).`);
      console.log('Now commit the whole folder: git add dashboard dashboard-src');
    } else if (cmd === "verify") {
      const n = verifyExport(COMMITTED);
      console.log(`dashboard/ OK (${n} asset references verified).`);
    } else {
      console.log("Usage: node scripts/dashboard.js <build|verify>");
      process.exit(1);
    }
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}
