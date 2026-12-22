const http = require("http");
const fs = require("fs");
const path = require("path");
const { applySecurityHeaders } = require("./api/_lib/security");

// Load local .env and .env.local if present (Vercel injects env vars automatically)
for (const envFile of [".env", ".env.local"]) {
  const envPath = path.join(__dirname, envFile);
  if (fs.existsSync(envPath)) {
    fs.readFileSync(envPath, "utf8")
      .split(/\r?\n/)
      .forEach((line) => {
        const m = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/.exec(line);
        if (m && !process.env[m[1]]) {
          process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, "");
        }
      });
  }
}

const PORT = Number(process.env.PORT) || 4000;
const ROOT = __dirname;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
};

const API_HANDLERS = {
  auth: require("./api/auth"),
  blogs: require("./api/blogs"),
  profile: require("./api/profile"),
  content: require("./api/content"),
  admin: require("./api/admin"),
  enquiries: require("./api/enquiries"),
  health: require("./api/health"),
  lms: require("./api/lms"),
  support: require("./api/support"),
  community: require("./api/community"),
  certificates: require("./api/certificates"),
};

const BLOCKED_STATIC_PREFIXES = [
  "/api/",
  "/data/",
  "/scripts/",
  "/supabase/",
  "/tests/",
  "/dashboard-src/",
  "/node_modules/",
  "/dist/",
];

const BLOCKED_STATIC_EXACT = new Set([
  "/package.json",
  "/package-lock.json",
  "/server.js",
  "/vercel.json",
  "/readme.md",
  "/foundation_setup.md",
]);

function isBlockedStaticPath(urlPath) {
  const slashNormalized = String(urlPath || "").replace(/\\/g, "/");
  const canonical = path.posix.normalize(slashNormalized.startsWith("/") ? slashNormalized : "/" + slashNormalized).toLowerCase();
  // Block dotfiles / dotdirs (/.env, /.git, etc.) anywhere in path
  if (canonical.split("/").some((seg) => seg.startsWith(".") && seg.length > 1)) {
    return true;
  }
  if (BLOCKED_STATIC_EXACT.has(canonical)) return true;
  return BLOCKED_STATIC_PREFIXES.some((prefix) => canonical === prefix.slice(0, -1) || canonical.startsWith(prefix));
}

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || "/").split("?")[0];
  const isApi = urlPath.startsWith("/api/");
  applySecurityHeaders(req, res, { isApi });

  // Route /verify and /verify/:code to verify.html
  if (urlPath === "/verify" || urlPath.startsWith("/verify/")) {
    fs.readFile(path.join(ROOT, "verify.html"), (vErr, vData) => {
      if (vErr) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("404 Not Found");
        return;
      }
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" });
      res.end(vData);
    });
    return;
  }

  // Route /api/* to Vercel-compatible serverless handlers
  if (urlPath === "/api/auth/google/callback") {
    return require("./api/auth/google/callback")(req, res);
  }
  if (isApi) {
    const endpoint = urlPath.slice(5).replace(/\/+$/, "");
    const handler = API_HANDLERS[endpoint];
    if (!handler) {
      res.writeHead(404, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
      res.end(JSON.stringify({ error: "API endpoint not found" }));
      return;
    }
    try {
      await handler(req, res);
    } catch (err) {
      console.error("Local API error:", err);
      if (!res.headersSent) {
        res.writeHead(500, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
        res.end(JSON.stringify({ error: "Internal server error" }));
      }
    }
    return;
  }

  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Method Not Allowed");
    return;
  }

  let decodedPath;
  try {
    decodedPath = decodeURIComponent(urlPath);
  } catch {
    res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Bad Request");
    return;
  }

  if (decodedPath.includes("\0") || decodedPath.split(/[\\/]/).includes("..") || isBlockedStaticPath(decodedPath)) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Forbidden");
    return;
  }

  const safePath = path.normalize(decodedPath).replace(/^(\.\.[/\\])+/, "");
  let filePath = path.resolve(ROOT, safePath === "/" || safePath === "\\" ? "index.html" : safePath.replace(/^[/\\]+/, ""));

  if (filePath !== ROOT && !filePath.startsWith(ROOT + path.sep)) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Forbidden");
    return;
  }

  fs.stat(filePath, (err, stats) => {
    if (!err && stats.isDirectory()) {
      filePath = path.join(filePath, "index.html");
    }

    fs.readFile(filePath, (readErr, data) => {
      if (readErr) {
        // SPA / Multi-page route fallback (matches vercel.json rewrites)
        const isAssetPath =
          urlPath.startsWith("/css/") ||
          urlPath.startsWith("/js/") ||
          urlPath.startsWith("/assets/") ||
          urlPath === "/dashboard" ||
          urlPath.startsWith("/dashboard/");
        if (!isAssetPath) {
          fs.readFile(path.join(ROOT, "index.html"), (idxErr, idxData) => {
            if (idxErr) {
              res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
              res.end("404 Not Found");
              return;
            }
            res.writeHead(200, {
              "Content-Type": "text/html; charset=utf-8",
              "Cache-Control": "no-cache",
            });
            res.end(idxData);
          });
          return;
        }
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("404 Not Found");
        return;
      }

      const ext = path.extname(filePath).toLowerCase();
      const cacheControl = urlPath.startsWith("/dashboard/_next/static/")
        ? "public, max-age=31536000, immutable"
        : urlPath.startsWith("/assets/")
          ? "public, max-age=86400, stale-while-revalidate=604800"
          : "no-cache";
      res.writeHead(200, {
        "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
        "Cache-Control": cacheControl,
      });
      res.end(data);
    });
  });
});

server.requestTimeout = 30000;
server.headersTimeout = 15000;
server.keepAliveTimeout = 5000;

if (require.main === module) {
  server.on("error", (err) => {
    if (err && err.code === "EADDRINUSE") {
      console.error(
        `Port ${PORT} is already in use (another Roshani server is likely already running at http://localhost:${PORT}). Stop the existing process or set PORT to another number.`
      );
      process.exit(1);
    }
    console.error("Failed to start server:", err && err.message ? err.message : err);
    process.exit(1);
  });
  server.listen(PORT, () => {
    console.log(`Roshani Technologies server running at http://localhost:${PORT}`);
  });
}

module.exports = server;
