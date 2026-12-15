"use strict";

/**
 * Roshani Technologies – Supabase Auth REST helper
 *
 * Powers password reset emails (and optional email OTP flows later) via
 * Supabase Auth + Custom SMTP without replacing custom `rt_session` cookies
 * or migrating the entire user directory out of Roshani's store.
 *
 * Supports both newer Supabase keys (`sb_publishable_*` / `sb_secret_*`)
 * and legacy JWT keys (`anon` / `service_role`). Never logs tokens or keys.
 */

function getSupabaseAuthConfig() {
  const baseUrl = String(
    process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || ""
  )
    .trim()
    .replace(/\/+$/, "");

  const publicKey = String(
    process.env.SUPABASE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.SUPABASE_ANON_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      ""
  ).trim();

  const secretKey = String(
    process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || ""
  ).trim();

  return { baseUrl, publicKey, secretKey };
}

function isSupabaseAuthConfigured() {
  const { baseUrl, publicKey } = getSupabaseAuthConfig();
  return Boolean(baseUrl && publicKey);
}

function isJwtKey(key) {
  return typeof key === "string" && key.startsWith("eyJ") && key.split(".").length === 3;
}

/**
 * Supabase `sb_publishable_*` / `sb_secret_*` keys must be sent in `apikey`
 * ONLY (never `Authorization: Bearer`, which only accepts JWTs).
 */
function buildSupabaseAuthHeaders(apiKey, bearerJwt) {
  const headers = {
    "Content-Type": "application/json",
    apikey: apiKey,
  };
  if (bearerJwt) {
    headers.Authorization = `Bearer ${bearerJwt}`;
  } else if (isJwtKey(apiKey)) {
    headers.Authorization = `Bearer ${apiKey}`;
  }
  return headers;
}

function parseSupabaseError(data, fallback) {
  if (!data || typeof data !== "object") return fallback;
  return String(
    data.msg || data.error_description || data.error || data.message || fallback
  ).trim();
}

function parseRetrySeconds(res, message) {
  const headerVal = res && res.headers && typeof res.headers.get === "function"
    ? Number(res.headers.get("retry-after"))
    : NaN;
  if (Number.isFinite(headerVal) && headerVal > 0) return Math.ceil(headerVal);
  const match = /(\d+)\s*seconds?/i.exec(String(message || ""));
  return match ? Number(match[1]) : 60;
}

async function supabaseAuthFetch(endpointPath, { method = "POST", apiKey, bearerJwt, body } = {}) {
  const { baseUrl } = getSupabaseAuthConfig();
  if (!baseUrl || !apiKey) {
    return {
      ok: false,
      status: 503,
      serviceError: true,
      error: "Supabase Auth is not configured on this server.",
    };
  }

  let res;
  try {
    res = await fetch(`${baseUrl}/auth/v1${endpointPath}`, {
      method,
      headers: buildSupabaseAuthHeaders(apiKey, bearerJwt),
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: typeof AbortSignal !== "undefined" && AbortSignal.timeout ? AbortSignal.timeout(15000) : undefined,
    });
  } catch {
    return {
      ok: false,
      status: 502,
      serviceError: true,
      error: "Unable to reach Supabase Auth right now. Please try again.",
    };
  }

  const data = await res.json().catch(() => ({}));
  if (res.ok) {
    return { ok: true, status: res.status, data };
  }

  const errMsg = parseSupabaseError(data, `Supabase Auth request failed (${res.status})`);
  const lower = errMsg.toLowerCase();
  const errorCode = String(data.error_code || data.code || "").toLowerCase();

  if (
    res.status === 429 ||
    errorCode === "over_email_send_rate_limit" ||
    errorCode === "over_request_rate_limit" ||
    lower.includes("rate limit")
  ) {
    return {
      ok: false,
      status: 429,
      rateLimited: true,
      retryAfterSeconds: parseRetrySeconds(res, errMsg),
      error: errMsg,
      data,
    };
  }

  const isKeyOrServerError =
    res.status >= 500 ||
    lower.includes("invalid api key") ||
    lower.includes("no api key found") ||
    lower.includes("jwt");

  return {
    ok: false,
    status: res.status,
    serviceError: isKeyOrServerError,
    errorCode,
    error: errMsg,
    data,
  };
}

/**
 * Best-effort provision of a Roshani DB user inside Supabase `auth.users` so
 * password recovery (`/auth/v1/recover`) delivers to users originally registered
 * via Roshani's custom signup or Google OAuth. Requires `SUPABASE_SECRET_KEY`.
 */
async function ensureSupabaseUser(email, metadata = {}) {
  const { baseUrl, secretKey } = getSupabaseAuthConfig();
  if (!baseUrl || !secretKey) {
    return { ok: false, skipped: true };
  }

  const result = await supabaseAuthFetch("/admin/users", {
    method: "POST",
    apiKey: secretKey,
    body: {
      email,
      email_confirm: true,
      user_metadata: metadata,
    },
  });

  if (result.ok) {
    return { ok: true, created: true };
  }

  const lower = String(result.error || "").toLowerCase();
  const code = String(result.errorCode || "");
  if (
    result.status === 422 ||
    code === "email_exists" ||
    code === "user_already_exists" ||
    lower.includes("already") ||
    lower.includes("exists")
  ) {
    return { ok: true, existed: true };
  }

  return { ok: false, error: result.error, status: result.status };
}

/**
 * Send an email OTP code via Supabase Auth (`/auth/v1/otp`) using Custom SMTP.
 */
async function sendEmailOtp(email, { shouldCreateUser = true, data = {} } = {}) {
  const { publicKey } = getSupabaseAuthConfig();
  return supabaseAuthFetch("/otp", {
    method: "POST",
    apiKey: publicKey,
    body: {
      email,
      create_user: Boolean(shouldCreateUser),
      data,
    },
  });
}

/**
 * Verify a Supabase Auth OTP / recovery token (`type`: "email" | "recovery" | "signup").
 */
async function verifyEmailOtp(email, token, type = "email") {
  const { publicKey } = getSupabaseAuthConfig();
  return supabaseAuthFetch("/verify", {
    method: "POST",
    apiKey: publicKey,
    body: {
      email,
      token: String(token || "").trim(),
      type,
    },
  });
}

/**
 * Trigger a password reset code email via Supabase Auth + Custom SMTP.
 *
 * Strategy:
 *  1. If `SUPABASE_SECRET_KEY` is present, ensure the user exists in `auth.users`
 *     then call `/auth/v1/recover` (uses Supabase's Reset Password template + `type: "recovery"`).
 *  2. Otherwise (or if admin provisioning fails), call `/auth/v1/otp` with
 *     `create_user: true` so recovery works with `SUPABASE_URL` +
 *     `SUPABASE_PUBLISHABLE_KEY` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` alone (`type: "email"`).
 */
async function sendPasswordResetOtp(email, metadata = {}) {
  const { publicKey } = getSupabaseAuthConfig();
  if (!isSupabaseAuthConfigured()) {
    return {
      ok: false,
      status: 503,
      serviceError: true,
      error: "Password reset email is not configured on this server. Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY).",
    };
  }

  const ensured = await ensureSupabaseUser(email, metadata);
  if (ensured.ok) {
    const recRes = await supabaseAuthFetch("/recover", {
      method: "POST",
      apiKey: publicKey,
      body: { email },
    });
    if (recRes.ok) {
      return { ok: true, verifyType: "recovery" };
    }
    return recRes;
  }

  const otpRes = await sendEmailOtp(email, { shouldCreateUser: true, data: metadata });
  if (otpRes.ok) {
    return { ok: true, verifyType: "email" };
  }
  return otpRes;
}

async function verifyPasswordResetOtp(email, token, verifyType = "recovery") {
  const type = verifyType === "email" ? "email" : "recovery";
  return verifyEmailOtp(email, token, type);
}

module.exports = {
  getSupabaseAuthConfig,
  isSupabaseAuthConfigured,
  buildSupabaseAuthHeaders,
  ensureSupabaseUser,
  sendEmailOtp,
  verifyEmailOtp,
  sendPasswordResetOtp,
  verifyPasswordResetOtp,
};
