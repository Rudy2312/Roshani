"use strict";

/**
 * Roshani Technologies – Database-backed OTP service
 *
 * OTPs are stored as HMAC-SHA256 hashes in the existing DB store (db.otps array).
 * Plaintext OTP is never stored or logged in production.
 *
 * Rules:
 *  - 6 numeric digits, cryptographically random
 *  - Valid for exactly 5 minutes (server clock authority)
 *  - Maximum 3 failed attempts before lockout
 *  - One-time use (consumed on successful verification)
 *  - New OTP for the same user+purpose invalidates the previous one
 *  - Resend rate limit: max 5 sends per 10 minutes per email
 */

const crypto = require("crypto");

const OTP_TTL_MS = 5 * 60 * 1000;         // 5 minutes
const MAX_ATTEMPTS = 3;
const RESEND_WINDOW_MS = 10 * 60 * 1000;  // 10 minutes
const RESEND_LIMIT = 5;                    // max resends per window

const SECRET = process.env.AUTH_SECRET || "roshani-dev-secret-change-in-production-2026";

/** Generate a cryptographically secure 6-digit OTP string */
function generateOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

/** HMAC-SHA256 hash of the OTP so the plaintext never touches the DB */
function hashOtp(otp) {
  return crypto.createHmac("sha256", SECRET).update(String(otp)).digest("hex");
}

/** Timing-safe comparison of two hex strings */
function safeEqual(a, b) {
  try {
    const ba = Buffer.from(String(a), "hex");
    const bb = Buffer.from(String(b), "hex");
    if (ba.length !== bb.length) return false;
    return crypto.timingSafeEqual(ba, bb);
  } catch {
    return false;
  }
}

/**
 * Create and store a new OTP for the given email + purpose.
 * Invalidates any existing active OTP for the same email + purpose.
 * Enforces resend rate limiting.
 *
 * @param {object} db       The loaded DB object (mutated in place)
 * @param {string} email
 * @param {string} purpose  "login" | "2fa"
 * @returns {{ otp: string, record: object } | { rateLimited: true, retryAfterSeconds: number }}
 */
function createOtp(db, email, purpose) {
  db.otps = db.otps || [];
  const now = Date.now();

  // --- Resend rate limit ---
  const recentSends = db.otps.filter(
    (r) =>
      r.email === email &&
      r.purpose === purpose &&
      now - r.createdAt < RESEND_WINDOW_MS
  );
  if (recentSends.length >= RESEND_LIMIT) {
    const oldest = Math.min(...recentSends.map((r) => r.createdAt));
    const retryAfterSeconds = Math.ceil((oldest + RESEND_WINDOW_MS - now) / 1000);
    return { rateLimited: true, retryAfterSeconds };
  }

  // Invalidate previous active OTPs for same email + purpose
  db.otps.forEach((r) => {
    if (r.email === email && r.purpose === purpose && !r.consumedAt) {
      r.consumedAt = now;
      r.invalidated = true;
    }
  });

  // Prune OTP records older than 1 hour to prevent unbounded growth
  db.otps = db.otps.filter((r) => now - r.createdAt < 60 * 60 * 1000);

  const otp = generateOtp();
  const record = {
    id: "otp-" + crypto.randomBytes(8).toString("hex"),
    email,
    purpose,
    otpHash: hashOtp(otp),
    expiresAt: now + OTP_TTL_MS,
    failedAttempts: 0,
    maxAttempts: MAX_ATTEMPTS,
    consumedAt: null,
    invalidated: false,
    createdAt: now,
  };

  db.otps.push(record);
  return { otp, record };
}

/**
 * Verify a submitted OTP for the given email + purpose.
 *
 * @returns {{ ok: true, record: object }}
 *        | { error: string, code: string }
 *
 * Possible error codes:
 *   "not_found"   – No active OTP
 *   "expired"     – OTP past expiry
 *   "consumed"    – Already used
 *   "locked"      – Too many failed attempts
 *   "invalid"     – Wrong OTP (attempt counter incremented)
 */
function verifyOtp(db, email, purpose, submittedOtp) {
  db.otps = db.otps || [];
  const now = Date.now();

  // Find the most recent non-invalidated OTP for this email + purpose
  const record = db.otps
    .filter((r) => r.email === email && r.purpose === purpose && !r.invalidated)
    .sort((a, b) => b.createdAt - a.createdAt)[0];

  if (!record) {
    return { error: "No active verification code found. Please request a new one.", code: "not_found" };
  }

  if (record.consumedAt) {
    return { error: "This verification code has already been used.", code: "consumed" };
  }

  if (now > record.expiresAt) {
    return { error: "Your verification code has expired. Please request a new one.", code: "expired" };
  }

  if (record.failedAttempts >= record.maxAttempts) {
    return { error: "Too many incorrect attempts. Please request a new verification code.", code: "locked" };
  }

  const submittedHash = hashOtp(submittedOtp);
  if (!safeEqual(record.otpHash, submittedHash)) {
    record.failedAttempts += 1;
    const remaining = record.maxAttempts - record.failedAttempts;
    if (remaining <= 0) {
      return { error: "Too many incorrect attempts. Please request a new verification code.", code: "locked" };
    }
    return {
      error: `Incorrect code. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`,
      code: "invalid",
    };
  }

  // Success – consume the record
  record.consumedAt = now;
  return { ok: true, record };
}

/**
 * Returns the seconds remaining until the most recent active OTP expires,
 * or 0 if none/expired.
 */
function getOtpTtlSeconds(db, email, purpose) {
  db.otps = db.otps || [];
  const now = Date.now();
  const record = db.otps
    .filter((r) => r.email === email && r.purpose === purpose && !r.invalidated && !r.consumedAt)
    .sort((a, b) => b.createdAt - a.createdAt)[0];

  if (!record) return 0;
  return Math.max(0, Math.ceil((record.expiresAt - now) / 1000));
}

module.exports = { createOtp, verifyOtp, getOtpTtlSeconds };
