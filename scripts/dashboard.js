"use strict";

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

function run(args, cwd) {
  const npmCli = process.env.npm_execpath;

  if (!npmCli || !fs.existsSync(npmCli)) {
    throw new Error(
      "Could not locate npm CLI. Please run this script using npm."
    );
  }

  const result = spawnSync(process.execPath, [npmCli, ...args], {
    cwd,
    stdio: "inherit",
    shell: false,
  });

  if (result.error) throw result.error;

  if (result.status !== 0) {
    throw new Error(
      `npm ${args.join(" ")} failed in ${cwd} (exit ${result.status})`
    );
  }
}

function buildExport() {
  if (!fs.existsSync(path.join(SRC, "package.json"))) {
    throw new Error("dashboard-src/package.json not found");
  }

  if (!fs.existsSync(path.join(SRC, "node_modules"))) {
    const hasLock = fs.existsSync(path.join(SRC, "package-lock.json"));
    run([hasLock ? "ci" : "install"], SRC);
  }

  fs.rmSync(OUT, { recursive: true, force: true });
  run(["run", "build"], SRC);

  if (!fs.existsSync(path.join(OUT, "student", "index.html"))) {
    throw new Error(
      "Next export did not produce dashboard-src/out/student/index.html"
    );
  }

  return OUT;
}

// Validate a child name and ensure its resolved path stays inside its parent.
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

function assertSafeDirectory(dir) {
  let stat;

  try {
    stat = fs.lstatSync(dir);
  } catch (err) {
    if (err && err.code === "ENOENT") {
      throw new Error(`Directory does not exist: ${dir}`);
    }
    throw new Error(`Could not inspect directory: ${dir}`);
  }

  if (stat.isSymbolicLink()) {
    throw new Error(`Symbolic links are not allowed: ${dir}`);
  }

  if (!stat.isDirectory()) {
    throw new Error(`Unsafe directory path (not a directory): ${dir}`);
  }
}

function copyDir(src, dest) {
  assertSafeDirectory(src);
  fs.mkdirSync(dest, { recursive: true });

  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (entry.isSymbolicLink()) {
      throw new Error(`Symbolic links are not allowed: ${entry.name}`);
    }

    const from = resolveChildPath(src, entry.name);
    const to = resolveChildPath(dest, entry.name);

    if (entry.isDirectory()) {
      copyDir(from, to);
    } else if (entry.isFile()) {
      fs.copyFileSync(from, to);
    } else {
      throw new Error(`Unsupported filesystem entry: ${entry.name}`);
    }
  }
}

function walk(dir, visit) {
  assertSafeDirectory(dir);

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isSymbolicLink()) {
      throw new Error(`Symbolic links are not allowed: ${entry.name}`);
    }

    const full = resolveChildPath(dir, entry.name);

    if (entry.isDirectory()) {
      walk(full, visit);
    } else if (entry.isFile()) {
      visit(full);
    }
  }
}

function syncToRepo(outDir = OUT) {
  fs.rmSync(COMMITTED, { recursive: true, force: true });
  copyDir(outDir, COMMITTED);
}

function isInsideDirectory(root, target) {
  const relative = path.relative(root, target);

  return (
    relative !== ".." &&
    !relative.startsWith(`..${path.sep}`) &&
    !path.isAbsolute(relative)
  );
}

function verifyExport(dir) {
  const problems = [];
  const root = path.resolve(dir);

  if (!isInsideDirectory(ROOT, root)) {
    throw new Error(`Unsafe export directory outside project root: ${root}`);
  }

  if (fs.existsSync(root)) {
    assertSafeDirectory(root);
  }

  for (const rel of REQUIRED_PAGES) {
    const target = path.resolve(root, rel);

    if (!isInsideDirectory(root, target)) {
      problems.push(`Invalid required page path: ${rel}`);
      continue;
    }

    if (!fs.existsSync(target)) {
      problems.push(`missing page/file: dashboard/${rel}`);
    }
  }

  const refPattern =
    /\/dashboard\/(_next\/[^"'\s\\)<>?]+|[A-Za-z0-9_.\-]+\.(?:jpg|jpeg|png|svg|webp|ico))/g;

  const missing = new Map();
  let checked = 0;

  if (fs.existsSync(root)) {
    walk(root, (file) => {
      if (!/\.(html|txt)$/.test(file)) return;

      const content = fs.readFileSync(file, "utf8");

      for (const match of content.matchAll(refPattern)) {
        checked += 1;

        const rel = match[1];

        // Reject empty, current-directory and parent-directory segments.
        const segments = rel.split("/");

        if (
          segments.some(
            (segment) =>
              segment.length === 0 ||
              segment === "." ||
              segment === ".."
          )
        ) {
          problems.push(`invalid asset path: ${rel}`);
          continue;
        }

        const target = path.resolve(root, rel);

        if (!isInsideDirectory(root, target)) {
          problems.push(`invalid asset path: ${rel}`);
          continue;
        }

        if (!fs.existsSync(target) && !missing.has(rel)) {
          missing.set(rel, path.relative(root, file));
        }
      }
    });
  }

  for (const [rel, from] of missing) {
    problems.push(
      `dashboard/${rel} is referenced by dashboard/${from} but does not exist`
    );
  }

  if (problems.length) {
    const shown = problems
      .slice(0, 20)
      .map((problem) => `  - ${problem}`)
      .join("\n");

    const more =
      problems.length > 20
        ? `\n  ...and ${problems.length - 20} more`
        : "";

    throw new Error(
      `Dashboard export is incomplete (${problems.length} problem(s)).\n` +
        `${shown}${more}\n` +
        `Fix: run "npm run build:dashboard" and commit the whole dashboard/ folder.`
    );
  }

  return checked;
}

module.exports = {
  buildExport,
  syncToRepo,
  verifyExport,
  COMMITTED,
  OUT,
};

if (require.main === module) {
  const cmd = process.argv[2];

  try {
    if (cmd === "build") {
      syncToRepo(buildExport());
      const count = verifyExport(COMMITTED);

      console.log(
        `Dashboard rebuilt and synced to dashboard/ (${count} asset references verified).`
      );
      console.log("Now commit the whole folder: git add dashboard dashboard-src");
    } else if (cmd === "verify") {
      const count = verifyExport(COMMITTED);
      console.log(`dashboard/ OK (${count} asset references verified).`);
    } else {
      console.log("Usage: node scripts/dashboard.js <build|verify>");
      process.exit(1);
    }
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}
