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
  process.env.RATE_LIMIT_REDIS_URL = "https://redis.example.test";
  process.env.RATE_LIMIT_REDIS_TOKEN = "local-test";
  delete process.env.DISABLE_RATE_LIMIT;
  let count = 0;
  t.mock.method(global, "fetch", async (_url, options) => {
    const [command, , keys, key, window] = JSON.parse(options.body);
    assert.deepEqual([command, keys, key, window], ["EVAL", 1, "roshani:rate:test:127.0.0.1", 60000]);
    return Response.json({ result: [++count, 30000] });
  });
  const req = { headers: {} };
  const res = { setHeader() {} };
  assert.equal((await checkRateLimit(req, res, "test", { max: 1 })).allowed, true);
  assert.equal((await checkRateLimit(req, res, "test", { max: 1 })).retryAfterSeconds, 30);
  global.fetch.mock.mockImplementation(async () => { throw new Error("offline"); });
  assert.equal((await checkRateLimit(req, res, "test")).unavailable, true);
});
