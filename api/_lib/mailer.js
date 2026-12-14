"use strict";

/**
 * Roshani Technologies – Nodemailer SMTP mailer
 * Configured via environment variables. Never exposes credentials to the frontend.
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
    // Return a no-op transporter in dev when credentials are not configured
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

/**
 * Send the OTP verification email.
 * @param {string} toEmail  Recipient email
 * @param {string} name     Recipient display name
 * @param {string} otp      Plaintext 6-digit OTP (only used here, never stored)
 */
async function sendOtpEmail(toEmail, name, otp) {
  const from = process.env.EMAIL_FROM || `Roshani Technologies <${process.env.EMAIL_USER}>`;
  const transport = createTransport();

  // Development fallback: log OTP to console when SMTP not configured
  if (!transport) {
    if (process.env.NODE_ENV === "production" || process.env.VERCEL) {
      throw new Error("SMTP is not configured in production (EMAIL_USER and EMAIL_PASS are required).");
    }
    console.log(`[OTP DEV] Email: ${toEmail} | OTP: ${otp}`);
    return { ok: true, dev: true };
  }

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Verify Your Login – Roshani Technologies</title>
</head>
<body style="margin:0;padding:0;background:#F6F0E4;font-family:'Helvetica Neue',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#F6F0E4;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="520" cellpadding="0" cellspacing="0" style="background:#FFFDF7;border-radius:16px;overflow:hidden;box-shadow:0 8px 32px rgba(24,56,43,0.12);">

          <!-- Header -->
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

          <!-- Body -->
          <tr>
            <td style="padding:36px 36px 28px;">
              <p style="margin:0 0 8px;font-size:1.25rem;font-weight:700;color:#292722;">
                Verify Your Login
              </p>
              <p style="margin:0 0 20px;color:#716C62;font-size:0.9rem;line-height:1.6;">
                Hi ${escapeText(name)}, use the verification code below to complete your sign-in.
                This code expires in <strong>5 minutes</strong>.
              </p>

              <!-- OTP Box -->
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" style="padding:20px 0;">
                    <div style="display:inline-block;background:#F6F0E4;border:2px solid rgba(201,107,80,0.35);border-radius:12px;padding:18px 40px;">
                      <span style="font-size:2.4rem;font-weight:800;letter-spacing:0.25em;color:#18382B;font-family:'Courier New',monospace;">
                        ${otp}
                      </span>
                    </div>
                  </td>
                </tr>
              </table>

              <p style="margin:12px 0 0;color:#716C62;font-size:0.85rem;line-height:1.6;">
                Enter this code in the verification screen. It is valid for one use only.
              </p>
            </td>
          </tr>

          <!-- Security notice -->
          <tr>
            <td style="padding:0 36px 32px;">
              <div style="background:rgba(185,34,24,0.07);border-left:3px solid #B42318;border-radius:6px;padding:12px 16px;">
                <p style="margin:0;font-size:0.82rem;color:#7A1A12;line-height:1.5;">
                  <strong>Security notice:</strong> Roshani Technologies will never ask you to share
                  this code over phone, chat or email. If you did not request this login, please
                  ignore this message — your account is not at risk.
                </p>
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#F6F0E4;padding:18px 36px;border-top:1px solid rgba(41,39,34,0.1);">
              <p style="margin:0;font-size:0.78rem;color:#A09890;text-align:center;line-height:1.5;">
                Technology Park Roshani, near Karelibaug Water Tank, Vadodara, Gujarat, India.<br>
                &copy; ${new Date().getFullYear()} Roshani Technologies Pvt. Ltd.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = `Roshani Technologies – Login Verification\n\nHi ${name},\n\nYour verification code is: ${otp}\n\nThis code is valid for 5 minutes and can only be used once.\n\nIf you did not request this, please ignore this email.\n\n– Roshani Technologies Pvt. Ltd., Vadodara`;

  await transport.sendMail({
    from,
    to: toEmail,
    subject: `${otp} – Your Roshani Technologies Login Code`,
    text,
    html,
  });

  return { ok: true };
}

function escapeText(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function sendResetEmail(toEmail, name, code) {
  const from = process.env.EMAIL_FROM || `Roshani Technologies <${process.env.EMAIL_USER}>`;
  const transport = createTransport();

  if (!transport) {
    if (process.env.NODE_ENV === "production" || process.env.VERCEL) {
      throw new Error("SMTP is not configured in production (EMAIL_USER and EMAIL_PASS are required).");
    }
    console.log(`[RESET DEV] Email: ${toEmail} | Reset Code: ${code}`);
    return { ok: true, dev: true };
  }

  const text = `Roshani Technologies – Password Reset\n\nHi ${name},\n\nYour password reset code is: ${code}\n\nThis code is valid for 15 minutes. If you did not request a password reset, please ignore this email.\n\n– Roshani Technologies Pvt. Ltd., Vadodara`;
  await transport.sendMail({
    from,
    to: toEmail,
    subject: `${code} – Roshani Technologies Password Reset Code`,
    text,
    html: `<p>Hi ${escapeText(name)},</p><p>Your password reset code is: <strong>${escapeText(code)}</strong></p><p>This code is valid for 15 minutes. If you did not request this, please ignore this email.</p>`,
  });

  return { ok: true };
}

module.exports = { sendOtpEmail, sendResetEmail, isMailerConfigured };
