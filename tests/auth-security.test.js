"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { signToken, buildSessionClaims, getSessionUser } = require("../api/_lib/auth");
const { checkRateLimit } = require("../api/_lib/security");

test("authorization follows the current account role, status and session version", () => {
  const user = { id: "sample", email: "member@example.test", verified: true, role: "admin" };
  const req = { headers: { cookie: "rt_session=" + signToken(buildSessionClaims(user)) } };
  const db = { users: [user] };
  user.role = "student";
  assert.equal(getSessionUser(req, db).role, "student");
  user.status = "suspended";
  assert.equal(getSessionUser(req, db), null);
  user.status = "active";
  user.tokenVersion = 1;
  assert.equal(getSessionUser(req, db), null);
  db.users = [{ ...user, id: "replacement", tokenVersion: 0 }];
  assert.equal(getSessionUser(req, db), null);
  assert.equal(db.users.length, 1);
});

test("shared limiter honors the backend count and fails closed during outages", async (t) => {
  const env = { ...process.env };
  t.after(() => { process.env = env; });
  process.env.NODE_ENV = "production";
  process.env.SUPABASE_URL = "https://db.example.test";
  process.env.SUPABASE_SECRET_KEY = "local-test";
  delete process.env.DISABLE_RATE_LIMIT;
  let count = 0;
  t.mock.method(global, "fetch", async (_url, options) => {
    assert.equal(String(_url), "https://db.example.test/rest/v1/rpc/roshani_rate_limit");
    assert.deepEqual(JSON.parse(options.body), { p_key: "roshani:rate:test:127.0.0.1", p_window_ms: 60000 });
    return Response.json([++count, 30000]);
  });
  const req = { headers: {} };
  const res = { setHeader() {} };
  assert.equal((await checkRateLimit(req, res, "test", { max: 1 })).allowed, true);
  assert.equal((await checkRateLimit(req, res, "test", { max: 1 })).retryAfterSeconds, 30);
  global.fetch.mock.mockImplementation(async () => { throw new Error("offline"); });
  assert.equal((await checkRateLimit(req, res, "test")).unavailable, true);
});
