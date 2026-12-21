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

test("Community API: allows guest public read and rejects guest mutations with 401", async () => {
  const prevUrl = process.env.SUPABASE_URL;
  const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const prevFetch = global.fetch;
  process.env.SUPABASE_URL = "https://example.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "sb_secret_test";
  global.fetch = async () => ({ status: 200, ok: true, json: async () => [{ id: 1, title: "Sample" }], text: async () => "[]" });

  try {
    const getReq = { method: "GET", url: "/api/community?resource=questions&limit=10", headers: {} };
    const getRes = createMockRes();
    await handler(getReq, getRes);
    assert.equal(getRes.statusCode, 200);
    assert.equal(getRes.json().questions.length, 1);

    const postReq = { method: "POST", url: "/api/community", headers: { host: "localhost:4000", origin: "http://localhost:4000" } };
    const postRes = createMockRes();
    await handler(postReq, postRes);
    assert.equal(postRes.statusCode, 401);
  } finally {
    global.fetch = prevFetch;
    if (prevUrl !== undefined) process.env.SUPABASE_URL = prevUrl; else delete process.env.SUPABASE_URL;
    if (prevKey !== undefined) process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey; else delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  }
});

test("Community API: validates question id and returns 502 on Supabase network failure", async () => {
  const prevUrl = process.env.SUPABASE_URL;
  const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const prevFetch = global.fetch;
  process.env.SUPABASE_URL = "https://example.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "sb_secret_test";

  try {
    const badReq = { method: "GET", url: "/api/community?resource=question&id=-5", headers: {} };
    const badRes = createMockRes();
    await handler(badReq, badRes);
    assert.equal(badRes.statusCode, 400);

    global.fetch = async () => { throw new Error("network down"); };
    const failReq = { method: "GET", url: "/api/community?resource=questions", headers: {} };
    const failRes = createMockRes();
    await handler(failReq, failRes);
    assert.equal(failRes.statusCode, 502);
  } finally {
    global.fetch = prevFetch;
    if (prevUrl !== undefined) process.env.SUPABASE_URL = prevUrl; else delete process.env.SUPABASE_URL;
    if (prevKey !== undefined) process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey; else delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  }
});
