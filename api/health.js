"use strict";

const { sendJson } = require("./_lib/auth");
const { checkRateLimit } = require("./_lib/security");

module.exports = async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    return sendJson(res, 405, { error: "Method not allowed" }, req);
  }

  const rl = await checkRateLimit(req, res, "health", { max: 120, windowMs: 60 * 1000 });
  if (rl.unavailable) return sendJson(res, 503, { error: "Request limits are temporarily unavailable. Please try again." }, req);
  if (!rl.allowed) {
    return sendJson(res, 429, { error: "Too many requests." }, req);
  }

  return sendJson(res, 200, {
    ok: true,
    status: "healthy",
    timestamp: new Date().toISOString(),
  }, req);
};
