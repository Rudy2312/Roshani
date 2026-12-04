const authHandler = require("../../auth");

module.exports = function handler(req, res) {
  const url = new URL(req.url || "/api/auth/google/callback", "http://localhost");
  url.pathname = "/api/auth";
  url.searchParams.set("provider", "google");
  req.url = url.pathname + url.search;
  return authHandler(req, res);
};
