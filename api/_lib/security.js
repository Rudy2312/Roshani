"use strict";

/**
 * Roshani Technologies – Centralized Node.js Security Utilities
 *
 * Provides defense-in-depth protections:
 *  - Strict HTTP security headers (CSP, HSTS, X-Frame-Options, nosniff, etc.)
 *  - Sliding-window IP rate limiting with automatic memory pruning
 *  - CSRF / Origin & Sec-Fetch-Site validation for mutating endpoints
 *  - Prototype-pollution stripping (__proto__, constructor, prototype)
 *  - Input & URL sanitization (blocks javascript:, data:text/html, control chars)
 *  - Timing-safe string comparison & per-account brute-force lockout
 */

const crypto = require("crypto");

const DANGEROUS_KEYS = new Set(["__proto__", "constructor", "prototype"]);

// In-memory rate limit store: Map<string, { count: number, resetAt: number }>
const rateLimitStore = new Map();
const RATE_WINDOW_SCRIPT = `
  local count = redis.call("INCR", KEYS[1])
  if count == 1 then redis.call("PEXPIRE", KEYS[1], ARGV[1]) end
  return {count, redis.call("PTTL", KEYS[1])}
`;
const MAX_RATE_BUCKETS = 10000;

const ACCOUNT_LOCK_THRESHOLD = 5;
const ACCOUNT_LOCK_DURATION_MS = 15 * 60 * 1000; // 15 minutes

/**
 * Extract client IP from forwarded headers or socket.
 */
function getClientIp(req) {
  if (process.env.VERCEL) {
    const vercelIp = req && req.headers && req.headers["x-vercel-forwarded-for"];
    if (typeof vercelIp === "string" && vercelIp.trim()) {
      return vercelIp.split(",")[0].trim().slice(0, 64);
    }
    return (req && req.socket && req.socket.remoteAddress) || "127.0.0.1";
  }
  if (process.env.TRUST_PROXY === "1") {
    const xff = req && req.headers && req.headers["x-forwarded-for"];
    if (typeof xff === "string" && xff.trim()) {
      return xff.split(",")[0].trim().slice(0, 64);
    }
    const realIp = req && req.headers && req.headers["x-real-ip"];
    if (typeof realIp === "string" && realIp.trim()) {
      return realIp.trim().slice(0, 64);
    }
  }
  return (req && req.socket && req.socket.remoteAddress) || "127.0.0.1";
}

/**
 * Apply strict HTTP security headers to all responses.
 */
function applySecurityHeaders(req, res, options = {}) {
  if (!res || res.headersSent) return;
  const isApi = Boolean(options.isApi);

  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
  res.setHeader("X-XSS-Protection", "0");

  if (isApi) {
    res.setHeader("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'");
  } else {
    res.setHeader(
      "Content-Security-Policy",
      [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline'",
        ...(/^\/dashboard(?:[/?]|$)/.test(req?.url || "") ? [] : ["script-src-elem 'self'"]),
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' https://fonts.gstatic.com data:",
        "img-src 'self' data: https: blob:",
        "frame-src 'self' data: blob:",
        "object-src 'none'",
        "connect-src 'self' https://accounts.google.com https://oauth2.googleapis.com",
        "frame-ancestors 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ].join("; ")
    );
  }

  const proto = req && req.headers && String(req.headers["x-forwarded-proto"] || "").split(",")[0].trim();
  if (process.env.VERCEL || proto === "https") {
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
}

/**
 * Enforce an IP+bucket rate limit.
 * Returns { allowed: true, remaining, resetAt } or { allowed: false, retryAfterSeconds }.
 */
async function checkRateLimit(req, res, bucket, { max = 60, windowMs = 60 * 1000 } = {}) {
  const production = Boolean(process.env.VERCEL || process.env.NODE_ENV === "production");
  if (!production && process.env.DISABLE_RATE_LIMIT === "1") {
    return { allowed: true, remaining: max, resetAt: Date.now() + windowMs };
  }

  const now = Date.now();
  const key = `roshani:rate:${bucket}:${getClientIp(req)}`;
  const endpoint = process.env.RATE_LIMIT_REDIS_URL;
  let entry;
  if (production || endpoint) {
    try {
      const url = new URL(endpoint);
      const token = process.env.RATE_LIMIT_REDIS_TOKEN;
      if (url.protocol !== "https:" || !token) throw new Error("Invalid rate limiter configuration");
      const response = await fetch(url, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(["EVAL", RATE_WINDOW_SCRIPT, 1, key, windowMs]),
        signal: AbortSignal.timeout(3000),
      });
      if (!response.ok) throw new Error("Rate counter unavailable");
      const { result } = await response.json();
      if (!Array.isArray(result) || result.length !== 2 ||
          !result.every(Number.isSafeInteger) || result[0] < 1 || result[1] < 0) {
        throw new Error("Invalid rate counter response");
      }
      entry = { count: result[0], resetAt: now + result[1] };
    } catch {
      return { allowed: false, unavailable: true };
    }
  } else {
    if (rateLimitStore.size > MAX_RATE_BUCKETS) {
      for (const [k, v] of rateLimitStore) {
        if (now >= v.resetAt) rateLimitStore.delete(k);
      }
    }
    entry = rateLimitStore.get(key);
    if (!entry || now >= entry.resetAt) {
      entry = { count: 0, resetAt: now + windowMs };
      rateLimitStore.set(key, entry);
    }
    entry.count += 1;
  }
  const remaining = Math.max(0, max - entry.count);
  const retryAfterSeconds = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));

  if (res && !res.headersSent) {
    res.setHeader("X-RateLimit-Limit", String(max));
    res.setHeader("X-RateLimit-Remaining", String(remaining));
    res.setHeader("X-RateLimit-Reset", String(Math.ceil(entry.resetAt / 1000)));
  }

  if (entry.count > max) {
    if (res && !res.headersSent) {
      res.setHeader("Retry-After", String(retryAfterSeconds));
    }
    return { allowed: false, retryAfterSeconds };
  }

  return { allowed: true, remaining, resetAt: entry.resetAt };
}

/**
 * Reset rate limit store (for test isolation).
 */
function resetRateLimits() {
  rateLimitStore.clear();
}

/**
 * Validate Origin / Referer / Sec-Fetch-Site on state-changing requests to mitigate CSRF.
 * Allows requests with no Origin/Referer (e.g., same-origin curl/server tests) unless Sec-Fetch-Site is cross-site.
 */
function validateOrigin(req) {
  if (!req || !req.headers) return { ok: true };
  const method = String(req.method || "GET").toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return { ok: true };
  }

  const secFetchSite = String(req.headers["sec-fetch-site"] || "").toLowerCase();
  if (secFetchSite === "cross-site") {
    return { ok: false, error: "Cross-site requests are not allowed." };
  }

  const host = String(req.headers.host || "").toLowerCase();
  const origin = req.headers.origin;
  const referer = req.headers.referer;
  const candidate = origin || referer;

  if (!candidate || !host) {
    return { ok: true };
  }

  try {
    const parsed = new URL(candidate);
    const candidateHost = parsed.host.toLowerCase();
    const allowedHosts = new Set([host]);
    if (process.env.VERCEL_URL) {
      allowedHosts.add(String(process.env.VERCEL_URL).toLowerCase());
    }
    if (process.env.ALLOWED_ORIGINS) {
      process.env.ALLOWED_ORIGINS.split(",").forEach((o) => {
        const trimmed = o.trim().toLowerCase();
        if (trimmed) {
          try {
            allowedHosts.add(new URL(trimmed).host.toLowerCase());
          } catch {
            allowedHosts.add(trimmed);
          }
        }
      });
    }
    if (!allowedHosts.has(candidateHost)) {
      return { ok: false, error: "Invalid request origin." };
    }
  } catch {
    return { ok: false, error: "Malformed request origin." };
  }

  return { ok: true };
}

/**
 * Recursively strip __proto__, constructor, and prototype keys to prevent prototype pollution.
 */
function stripDangerousKeys(value, depth = 0) {
  if (depth > 20 || value === null || typeof value !== "object") {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => stripDangerousKeys(item, depth + 1));
  }
  const clean = {};
  for (const key of Object.keys(value)) {
    if (DANGEROUS_KEYS.has(key)) continue;
    clean[key] = stripDangerousKeys(value[key], depth + 1);
  }
  return clean;
}

/**
 * Sanitize plain text: remove NUL bytes and unsafe ASCII control chars, trim, and bound length.
 */
function sanitizePlainText(input, maxLen = 2000) {
  const s = String(input || "")
    .replace(/\u0000/g, "")
    .replace(/[\u0001-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();
  return maxLen > 0 ? s.slice(0, maxLen) : s;
}

/**
 * Validate URLs to prevent javascript:, vbscript:, or unsafe data: URI injection.
 */
function sanitizeUrl(input, { allowRelative = true, allowDataImage = false, maxLen = 2048 } = {}) {
  const s = sanitizePlainText(input, maxLen);
  if (!s) return "";

  if (allowRelative && s.startsWith("/") && !s.startsWith("//")) {
    return s;
  }

  if (allowDataImage && /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(s)) {
    if (s.length <= 2 * 1024 * 1024) return s;
    return "";
  }

  try {
    const parsed = new URL(s);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    return "";
  }
  return "";
}

/**
 * Timing-safe string equality using SHA-256 digests so lengths never leak.
 */
function timingSafeStringEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const ha = crypto.createHash("sha256").update(a).digest();
  const hb = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

/**
 * Validate Host header against safe hostname[:port] format to prevent Host Header Injection.
 */
function getSafeOriginFromRequest(req) {
  const trustProxy = Boolean(process.env.VERCEL || process.env.TRUST_PROXY === "1");
  const protoRaw = String(
    (req && req.headers && req.headers["x-forwarded-proto"]) || (process.env.VERCEL ? "https" : "http")
  )
    .split(",")[0]
    .trim()
    .toLowerCase();
  const proto = protoRaw === "https" ? "https" : "http";
  const forwardedHost = trustProxy && req && req.headers ? String(req.headers["x-forwarded-host"] || "").split(",")[0].trim() : "";
  const rawHost = String(forwardedHost || (req && req.headers && req.headers.host) || "localhost:4000").trim();
  const safeHost = /^[a-zA-Z0-9.-]+(:\d{1,5})?$/.test(rawHost) ? rawHost : "localhost:4000";
  return `${proto}://${safeHost}`;
}

/**
 * Per-account brute-force lockout helpers.
 */
function isAccountLocked(user) {
  if (!user || !user.lockUntil) return { locked: false, retryAfterSeconds: 0 };
  const now = Date.now();
  if (now < user.lockUntil) {
    return {
      locked: true,
      retryAfterSeconds: Math.max(1, Math.ceil((user.lockUntil - now) / 1000)),
    };
  }
  return { locked: false, retryAfterSeconds: 0 };
}

function recordFailedLogin(user) {
  if (!user) return;
  user.failedLogins = (user.failedLogins || 0) + 1;
  if (user.failedLogins >= ACCOUNT_LOCK_THRESHOLD) {
    user.lockUntil = Date.now() + ACCOUNT_LOCK_DURATION_MS;
    user.failedLogins = 0;
  }
}

function clearFailedLogin(user) {
  if (!user) return;
  delete user.failedLogins;
  delete user.lockUntil;
}

module.exports = {
  getClientIp,
  applySecurityHeaders,
  checkRateLimit,
  resetRateLimits,
  validateOrigin,
  stripDangerousKeys,
  sanitizePlainText,
  sanitizeUrl,
  timingSafeStringEqual,
  getSafeOriginFromRequest,
  isAccountLocked,
  recordFailedLogin,
  clearFailedLogin,
};
