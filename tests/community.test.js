const test = require("node:test");
const assert = require("node:assert/strict");

const handler = require("../api/community");

function createMockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: "",
    setHeader(k, v) { this.headers[k] = v; },
    writeHead(code, h) { this.statusCode = code; Object.assign(this.headers, h || {}); },
    end(chunk) { if (chunk) this.body += chunk; },
    json() { return JSON.parse(this.body || "{}"); },
  };
}

test("Community API: returns 503 cleanly when Supabase is not configured", async () => {
  const prevUrl = process.env.SUPABASE_URL;
  const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;

  try {
    const req = { method: "GET", url: "/api/community?resource=questions", headers: {} };
    const res = createMockRes();
    await handler(req, res);
    assert.equal(res.statusCode, 503);
    assert.match(res.json().error, /Supabase/i);
  } finally {
    if (prevUrl !== undefined) process.env.SUPABASE_URL = prevUrl;
    if (prevKey !== undefined) process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey;
  }
});
