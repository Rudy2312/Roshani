"use strict";

/**
 * Roshani Technologies – Nodemailer SMTP mailer (Forgot Password / password reset only)
 * Configured via environment variables. Never logs secrets, reset codes, or credentials.
 */

const nodemailer = require("nodemailer");

function isMailerConfigured() {
  return Boolean(
    String(process.env.EMAIL_USER || "").trim() &&
    String(process.env.EMAIL_PASS || "").trim()
  );
}

function createTransport() {
  const host = (process.env.EMAIL_HOST || "smtp.gmail.com").trim();
  const port = Number(process.env.EMAIL_PORT) || 587;
  const secure =
    process.env.EMAIL_SECURE !== undefined
      ? String(process.env.EMAIL_SECURE).trim().toLowerCase() === "true"
      : port === 465;
  const user = String(process.env.EMAIL_USER || "").trim();
  const pass = String(process.env.EMAIL_PASS || "").trim();

  if (!user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
    tls: { rejectUnauthorized: process.env.NODE_ENV === "production" },
  });
}

function escapeText(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Send password reset email via Nodemailer SMTP.
 * Never prints reset codes or tokens to terminal/console logs.
 */
async function sendResetEmail(toEmail, name, code) {
  const userEmail = String(process.env.EMAIL_USER || "").trim();
  const from = String(process.env.EMAIL_FROM || "").trim() || `Roshani Technologies <${userEmail}>`;
  const transport = createTransport();

  if (!transport) {
    if (process.env.ROSHANI_LOCAL_ONLY === "1" && process.env.NODE_ENV !== "production" && !process.env.VERCEL) {
      return { ok: true, dev: true };
    }
    throw new Error("Password reset email service is not configured.");
  }

  const text = `Roshani Technologies – Password Reset\n\nHi ${name},\n\nYour password reset code is: ${code}\n\nThis code is valid for 15 minutes. If you did not request a password reset, please ignore this email.\n\n– Roshani Technologies Pvt. Ltd., Vadodara`;
  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Password Reset – Roshani Technologies</title>
</head>
<body style="margin:0;padding:0;background:#F6F0E4;font-family:'Helvetica Neue',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#F6F0E4;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="520" cellpadding="0" cellspacing="0" style="background:#FFFDF7;border-radius:16px;overflow:hidden;box-shadow:0 8px 32px rgba(24,56,43,0.12);">
          <tr>
            <td style="background:linear-gradient(135deg,#18382B 0%,#244C3A 60%,#1C3E30 100%);padding:28px 36px;">
              <p style="margin:0;font-size:1.1rem;font-weight:700;color:#FFFDF7;letter-spacing:0.04em;">
                ROSHANI<span style="color:#C96B50;">.</span>TECH
              </p>
              <p style="margin:4px 0 0;font-size:0.78rem;color:rgba(246,240,228,0.72);letter-spacing:0.1em;text-transform:uppercase;">
                Roshani Technologies Pvt. Ltd. &middot; Vadodara
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:36px 36px 28px;">
              <p style="margin:0 0 8px;font-size:1.25rem;font-weight:700;color:#292722;">
                Password Reset Code
              </p>
              <p style="margin:0 0 20px;color:#716C62;font-size:0.9rem;line-height:1.6;">
                Hi ${escapeText(name)}, use the reset code below to choose a new password.
                This code expires in <strong>15 minutes</strong>.
              </p>
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" style="padding:20px 0;">
                    <div style="display:inline-block;background:#F6F0E4;border:2px solid rgba(201,107,80,0.35);border-radius:12px;padding:18px 40px;">
                      <span style="font-size:2.2rem;font-weight:800;letter-spacing:0.22em;color:#18382B;font-family:'Courier New',monospace;">
                        ${escapeText(code)}
                      </span>
                    </div>
                  </td>
                </tr>
              </table>
              <p style="margin:12px 0 0;color:#716C62;font-size:0.85rem;line-height:1.6;">
                If you did not request a password reset, you can safely ignore this email.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  await transport.sendMail({
    from,
    to: toEmail,
    subject: `${code} – Roshani Technologies Password Reset Code`,
    text,
    html,
  });

  return { ok: true };
}

module.exports = { sendResetEmail, isMailerConfigured };
