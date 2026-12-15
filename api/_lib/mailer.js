"use strict";

/**
 * Roshani Technologies – Supabase Auth Email / OTP Helper
 * Uses Supabase Auth (/auth/v1/otp, /auth/v1/verify, /auth/v1/recover)
 * so emails are delivered via Supabase SMTP without Nodemailer.
 */

const { getSupabaseConfig } = require("./supabase");

function isMailerConfigured() {
  const { baseUrl, secret, publishable } = getSupabaseConfig();
  return Boolean(baseUrl && (secret || publishable));
}

function getAuthHeaders() {
  const { secret, publishable } = getSupabaseConfig();
  const key = publishable || secret;
  const headers = {
    apikey: key,
    "Content-Type": "application/json",
  };
  if (secret && !String(secret).startsWith("sb_secret_")) {
    headers.Authorization = `Bearer ${secret}`;
  }
  return headers;
}

async function sendOtpEmail(toEmail, name, otp) {
  const { baseUrl } = getSupabaseConfig();
  if (!isMailerConfigured()) {
    if (process.env.NODE_ENV === "production" || process.env.VERCEL) {
      throw new Error("Supabase Auth SMTP is not configured in production (SUPABASE_URL and key required).");
    }
    console.log(`[OTP DEV] Email: ${toEmail} | OTP: ${otp}`);
    return { ok: true, dev: true };
  }

  const res = await fetch(`${baseUrl}/auth/v1/otp`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify({
      email: toEmail,
      create_user: true,
    }),
  });
  if (!res.ok) {
    const msg = await res.text().catch(() => "");
    throw new Error(`Supabase OTP email error (${res.status}): ${msg}`);
  }
  return { ok: true };
}

async function verifySupabaseOtp(toEmail, token) {
  const { baseUrl } = getSupabaseConfig();
  if (!isMailerConfigured()) {
    return { ok: false, unconfigured: true };
  }

  const res = await fetch(`${baseUrl}/auth/v1/verify`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify({
      email: toEmail,
      token: String(token || "").trim(),
      type: "email",
    }),
  });
  if (!res.ok) {
    const msg = await res.text().catch(() => "");
    return { ok: false, error: msg || "Invalid or expired verification code." };
  }
  return { ok: true };
}

async function sendResetEmail(toEmail, name, code) {
  const { baseUrl } = getSupabaseConfig();
  if (!isMailerConfigured()) {
    if (process.env.NODE_ENV === "production" || process.env.VERCEL) {
      throw new Error("Supabase Auth SMTP is not configured in production (SUPABASE_URL and key required).");
    }
    console.log(`[RESET DEV] Email: ${toEmail} | Reset Code: ${code}`);
    return { ok: true, dev: true };
  }

  const res = await fetch(`${baseUrl}/auth/v1/recover`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify({ email: toEmail }),
  });
  if (!res.ok) {
    const msg = await res.text().catch(() => "");
    throw new Error(`Supabase reset email error (${res.status}): ${msg}`);
  }
  return { ok: true };
}

module.exports = { sendOtpEmail, verifySupabaseOtp, sendResetEmail, isMailerConfigured };
