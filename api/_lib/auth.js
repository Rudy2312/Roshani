const crypto = require("crypto");
const { applySecurityHeaders, stripDangerousKeys } = require("./security");

const SESSION_COOKIE = "rt_session";
const DEV_FALLBACK_SECRET = "roshani-dev-secret-change-in-production-2026";

function getAuthSecret() {
  const configured = String(process.env.AUTH_SECRET || "").trim();
  if (configured.length >= 32) return configured;
  if (process.env.VERCEL || process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET is missing or too short in production (minimum 32 characters).");
  }
  return configured || DEV_FALLBACK_SECRET;
}

function hashPassword(password, existingSalt) {
  const salt = existingSalt || crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(String(password), salt, 64).toString("hex");
  return { salt, hash };
}

function verifyPassword(password, salt, expectedHash) {
  if (!password || !salt || !expectedHash) return false;
  const { hash } = hashPassword(password, salt);
  const a = Buffer.from(hash, "hex");
  const b = Buffer.from(expectedHash, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function signToken(payload, ttlSeconds = 60 * 60 * 24 * 7) {
  const secret = getAuthSecret();
  const data = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(data)).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== "string") return null;
  let secret;
  try {
    secret = getAuthSecret();
  } catch {
    return null;
  }
  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) return null;
    if (typeof payload.exp !== "number" || !Number.isFinite(payload.exp) || payload.exp <= Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

function parseCookies(req) {
  const header = (req.headers && req.headers.cookie) || "";
  const out = {};
  header.split(";").forEach((part) => {
    const idx = part.indexOf("=");
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      try {
        out[k] = decodeURIComponent(v);
      } catch {
        out[k] = v;
      }
    }
  });
  return out;
}

function getSessionPayload(req) {
  const cookies = parseCookies(req);
  const authHeader = (req.headers && req.headers.authorization) || "";
  const bearer = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  const token = bearer || cookies[SESSION_COOKIE];
  const payload = verifyToken(token);
  // Reject pending 2FA tokens or any non-session token
  if (!payload || !payload.uid || payload.pending2fa || (payload.type && payload.type !== "session")) {
    return null;
  }
  return payload;
}

function buildSessionClaims(user) {
  return {
    uid: user.id,
    role: user.role,
    email: user.email,
    name: user.name,
    verified: Boolean(user.verified),
    authProvider: user.oauthProvider || "password",
    type: "session",
    tv: user.tokenVersion || 0,
  };
}

function getSessionUser(req, db) {
  const payload = getSessionPayload(req);
  if (!payload) return null;

  const users = db && Array.isArray(db.users) ? db.users : [];
  let user = users.find((u) => u.id === payload.uid);
  if (user) {
    if (user.status === "suspended") return null;
    if (!user.verified) return null;
    // Verify tokenVersion so password resets/changes/suspensions immediately revoke old sessions
    if ((payload.tv ?? 0) !== (user.tokenVersion ?? 0)) {
      return null;
    }
    return user;
  }

  // Fallback for separate serverless functions when ephemeral /tmp or lagging stores
  // haven't replicated a newly created session user (e.g., Google OAuth callback -> /api/auth)
  const deletedIds = db && Array.isArray(db.deletedUserIds) ? db.deletedUserIds : [];
  if (deletedIds.includes(payload.uid)) return null;

  const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
  if (!email) return null;

  const existingByEmail = users.find((u) => String(u.email || "").trim().toLowerCase() === email);
  if (existingByEmail) {
    if (existingByEmail.status === "suspended") return null;
    if (!existingByEmail.verified) return null;
    if ((payload.tv ?? 0) !== (existingByEmail.tokenVersion ?? 0)) return null;
    return existingByEmail;
  }

  if (!payload.verified) return null;

  user = {
    id: payload.uid,
    name: String(payload.name || email.split("@")[0] || "User").slice(0, 100),
    email,
    role: String(payload.role || "student"),
    verified: Boolean(payload.verified),
    oauthProvider: payload.authProvider || "password",
    tokenVersion: payload.tv ?? 0,
    bio: "",
    phone: "",
    organization: "",
    status: "active",
    createdAt: new Date().toISOString(),
  };
  if (db && Array.isArray(db.users)) {
    db.users.push(user);
  }
  return user;
}

function appendCookie(res, cookieValue) {
  const existing = res.getHeader("Set-Cookie");
  if (!existing) {
    res.setHeader("Set-Cookie", cookieValue);
  } else if (Array.isArray(existing)) {
    res.setHeader("Set-Cookie", [...existing, cookieValue]);
  } else {
    res.setHeader("Set-Cookie", [String(existing), cookieValue]);
  }
}

function setSessionCookie(res, token, remember, req) {
  const maxAge = remember ? 60 * 60 * 24 * 30 : 60 * 60 * 24;
  const proto = req && req.headers && String(req.headers["x-forwarded-proto"] || "").split(",")[0].trim();
  const secure = process.env.VERCEL || proto === "https" ? "; Secure" : "";
  appendCookie(
    res,
    `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`
  );
}

function clearSessionCookie(res, req) {
  const proto = req && req.headers && String(req.headers["x-forwarded-proto"] || "").split(",")[0].trim();
  const secure = process.env.VERCEL || proto === "https" ? "; Secure" : "";
  appendCookie(res, `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`);
}

function sanitizeUser(u) {
  if (!u) return null;
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    studentCode: u.studentCode || "",
    verified: Boolean(u.verified),
    bio: u.bio || "",
    phone: u.phone || "",
    organization: u.organization || "",
    status: u.status || "active",
    createdAt: u.createdAt,
  };
}

function readBody(req, maxBytes = 256 * 1024) {
  if (req.body && typeof req.body === "object") {
    if (Array.isArray(req.body)) {
      return Promise.reject(new Error("JSON body must be an object"));
    }
    return Promise.resolve(stripDangerousKeys(req.body));
  }
  return new Promise((resolve, reject) => {
    let raw = "";
    let byteLength = 0;
    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      try { req.destroy(); } catch {}
      reject(new Error("Request body timeout"));
    }, 15000);
    if (timer.unref) timer.unref();

    req.on("data", (chunk) => {
      if (settled) return;
      byteLength += Buffer.isBuffer(chunk) ? chunk.length : Buffer.byteLength(String(chunk));
      if (byteLength > maxBytes) {
        settled = true;
        clearTimeout(timer);
        req.pause();
        reject(new Error("Payload too large"));
        return;
      }
      raw += chunk;
    });
    req.on("end", () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (!raw) return resolve({});
      try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          return reject(new Error("JSON body must be an object"));
        }
        resolve(stripDangerousKeys(parsed));
      } catch {
        reject(new Error("Invalid JSON"));
      }
    });
    req.on("error", (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(err);
    });
  });
}

function sendJson(res, status, data, req) {
  applySecurityHeaders(req, res, { isApi: true });
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(data));
}

module.exports = {
  hashPassword,
  verifyPassword,
  signToken,
  verifyToken,
  parseCookies,
  appendCookie,
  buildSessionClaims,
  getSessionPayload,
  getSessionUser,
  setSessionCookie,
  clearSessionCookie,
  sanitizeUser,
  readBody,
  sendJson,
};
