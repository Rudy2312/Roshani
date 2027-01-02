"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

function setupSupabaseEnv() {
  process.env.NODE_ENV = "production";
  process.env.SUPABASE_URL = "https://mock.supabase.co";
  process.env.SUPABASE_SECRET_KEY = "sb_secret_mock_key_1234567890";
  process.env.ADMIN_EMAIL = "admin@roshani.net";
  process.env.ADMIN_PASSWORD = "StrongAdminPassword!2026";
  delete process.env.ROSHANI_LOCAL_ONLY;
}

test("CAS RPC: initial seed, concurrent conflict, syncTables, bigint strings, and malformed RPC responses", async () => {
  const origEnv = { ...process.env };
  const origFetch = global.fetch;

  try {
    setupSupabaseEnv();

    let remoteRow = null;
    const syncedTables = [];
    let rpcOverride = null;
    let tableSyncMode = "ok"; // "ok" | "transient500" | "persistent500" | "400"
    let tableSyncAttempts = 0;
    let visibleProfiles;

    global.fetch = async (url, opts = {}) => {
      const u = String(url);
      if (u.includes("/rest/v1/roshani_store?id=eq.")) {
        return {
          ok: true,
          status: 200,
          json: async () => (remoteRow ? [{ data: JSON.parse(JSON.stringify(remoteRow.data)), version: remoteRow.version }] : []),
        };
      }
      if (u.includes("/rest/v1/rpc/roshani_cas_store")) {
        if (rpcOverride) return rpcOverride(opts);
        const body = JSON.parse(opts.body);
        if (body.p_expected_version === null || body.p_expected_version === "0") {
          if (!remoteRow) {
            remoteRow = { data: body.p_data, version: "1" };
            return { ok: true, status: 200, json: async () => [{ applied: true, new_version: "1" }] };
          }
          return { ok: true, status: 200, json: async () => [{ applied: false, new_version: remoteRow.version }] };
        }
        if (remoteRow && String(remoteRow.version) === String(body.p_expected_version)) {
          remoteRow = { data: body.p_data, version: String(BigInt(remoteRow.version) + 1n) };
          return { ok: true, status: 200, json: async () => [{ applied: true, new_version: remoteRow.version }] };
        }
        return { ok: true, status: 200, json: async () => [{ applied: false, new_version: remoteRow ? remoteRow.version : null }] };
      }
      if (u.includes("/rest/v1/roshani_users?select=")) {
        return { ok: true, json: async () => visibleProfiles ?? remoteRow.data.users };
      }
      if (u.includes("/rest/v1/roshani_")) {
        tableSyncAttempts += 1;
        if (tableSyncMode === "transient500" && tableSyncAttempts === 1) {
          return { ok: false, status: 500, text: async () => "transient 500" };
        }
        if (tableSyncMode === "persistent500") {
          return { ok: false, status: 500, text: async () => "table sync error" };
        }
        if (tableSyncMode === "400") {
          return { ok: false, status: 400, text: async () => "bad request" };
        }
        const m = u.match(/\/rest\/v1\/(roshani_[a-z]+)/);
        if (m) syncedTables.push(m[1]);
        return { ok: true, status: 201, text: async () => "" };
      }
      throw new Error(`Unexpected fetch: ${u}`);
    };

    const { loadDb, saveDb } = require("../api/_lib/store");

    // 1. Initial database creation & concurrent conflict
    const seeded = await loadDb();
    assert.equal(remoteRow.version, "1");
    assert.equal(seeded.users.length, 1);
    assert.equal(seeded.blogs.filter(blog => blog.status === "Published").length, 5);

    const dbA = await loadDb();
    const dbB = await loadDb();
    dbA.enquiries = [{ id: "enq-1", type: "general", data: { email: "a@b.com", message: "Hi" } }];
    syncedTables.length = 0;
    await saveDb(dbA, { syncTables: ["enquiries"] });
    assert.equal(remoteRow.version, "2");
    assert.deepEqual(syncedTables, ["roshani_enquiries"]);

    await assert.rejects(
      () => saveDb(dbB),
      (err) => err && err.code === "CONFLICT" && /concurrency conflict/i.test(err.message)
    );

    // 2. Bigint version string handling (> Number.MAX_SAFE_INTEGER) + subsequent save
    remoteRow.version = "9007199254740993";
    const dbBig = await loadDb();
    await saveDb(dbBig, { syncTables: [] });
    assert.equal(remoteRow.version, "9007199254740994");
    await saveDb(dbBig, { syncTables: [] });
    assert.equal(remoteRow.version, "9007199254740995");

    // 3. Malformed RPC responses must NOT be classified as CONFLICT
    const badResponses = [
      { name: "empty array", fn: async () => ({ ok: true, status: 200, json: async () => [] }) },
      { name: "invalid JSON", fn: async () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError("Unexpected token"); } }) },
      { name: "multiple rows", fn: async () => ({ ok: true, status: 200, json: async () => [{ applied: true, new_version: "1" }, { applied: true, new_version: "2" }] }) },
      { name: "missing applied", fn: async () => ({ ok: true, status: 200, json: async () => [{ new_version: "2" }] }) },
      { name: "invalid applied", fn: async () => ({ ok: true, status: 200, json: async () => [{ applied: "yes", new_version: "2" }] }) },
      { name: "invalid new_version", fn: async () => ({ ok: true, status: 200, json: async () => [{ applied: true, new_version: "0" }] }) },
    ];
    for (const c of badResponses) {
      rpcOverride = c.fn;
      await assert.rejects(
        () => saveDb(dbBig, { syncTables: [] }),
        (err) => err && err.code !== "CONFLICT" && /Supabase SET error/i.test(err.message),
        `Failed case: ${c.name}`
      );
    }

    // 4. Network failure after simulated commit leaves dbBig at stale version
    rpcOverride = async (opts) => {
      const body = JSON.parse(opts.body);
      remoteRow = { data: body.p_data, version: String(BigInt(remoteRow.version) + 1n) };
      throw new TypeError("fetch failed");
    };
    await assert.rejects(() => saveDb(dbBig, { syncTables: [] }), /Supabase network error/);
    rpcOverride = null;
    await assert.rejects(() => saveDb(dbBig, { syncTables: [] }), (err) => err && err.code === "CONFLICT");

    // 5a. Transient HTTP 500 followed by 201 succeeds in exactly 2 attempts
    const dbSyncTransient = await loadDb();
    tableSyncAttempts = 0;
    tableSyncMode = "transient500";
    await saveDb(dbSyncTransient, { syncTables: ["blogs"] });
    assert.equal(tableSyncAttempts, 2);

    // 5b. Persistent HTTP 500 retries once (2 attempts), throws SYNC_FAILED with canonicalCommitted=true, and advances version
    const verBefore = BigInt(remoteRow.version);
    tableSyncAttempts = 0;
    tableSyncMode = "persistent500";
    await assert.rejects(
      () => saveDb(dbSyncTransient, { syncTables: ["blogs"] }),
      (err) => err && err.code === "SYNC_FAILED" && err.canonicalCommitted === true && /roshani_blogs sync error/.test(err.message)
    );
    assert.equal(tableSyncAttempts, 2);
    assert.equal(BigInt(remoteRow.version), verBefore + 1n);

    // 5c. Permanent 4xx does not retry (1 attempt)
    tableSyncAttempts = 0;
    tableSyncMode = "400";
    await assert.rejects(
      () => saveDb(dbSyncTransient, { syncTables: ["blogs"] }),
      (err) => err && err.code === "SYNC_FAILED" && err.canonicalCommitted === true
    );
    assert.equal(tableSyncAttempts, 1);
    tableSyncMode = "ok";

    // A Supabase edit is visible on the next read, while authentication data stays private.
    const original = remoteRow.data.users[0];
    visibleProfiles = [{ id: original.id, email: original.email, name: "Edited in Supabase" }];
    const edited = await loadDb();
    assert.equal(edited.users[0].name, "Edited in Supabase");
    assert.equal(edited.users[0].passwordHash, original.passwordHash);
    visibleProfiles = [];
    const afterDeletion = await loadDb();
    assert.equal(afterDeletion.users.length, 0);
    syncedTables.length = 0;
    await saveDb(edited, { syncTables: ["users"] });
    assert.deepEqual(syncedTables, []);
    assert.equal((await loadDb()).users.length, 0);
    visibleProfiles = undefined;

    // 6. Concurrent first-time initialization: CONFLICT on seed reloads existing DB
    remoteRow = null;
    let firstGet = true;
    const origMockFetch = global.fetch;
    global.fetch = async (url, opts = {}) => {
      const u = String(url);
      if (u.includes("/rest/v1/roshani_store?id=eq.") && firstGet) {
        firstGet = false;
        // Simulate another instance inserting right after our empty GET
        remoteRow = { data: { users: [{ id: "u-other", email: "other@roshani.net" }], blogs: [], enquiries: [] }, version: "1" };
        return { ok: true, status: 200, json: async () => [] };
      }
      return origMockFetch(url, opts);
    };
    const concurrentSeeded = await loadDb();
    assert.equal(concurrentSeeded.users[0].id, "u-other");
  } finally {
    global.fetch = origFetch;
    process.env = origEnv;
  }
});

test("Existing production store clears published posts once", async () => {
  const origEnv = { ...process.env };
  const origFetch = global.fetch;
  const legacyGateArticle = {
    id: "blog-6",
    slug: "gate-preparation-and-practical-engineering-careers",
    title: "Balancing GATE Preparation with Practical CAD and BIM Skills",
    status: "Published",
  };
  const existingArticle = {
    id: "blog-existing",
    slug: "existing-editorial",
    title: "Existing editorial",
    status: "Published",
  };
  let remoteRow = {
    data: {
      users: [],
      blogs: [legacyGateArticle, existingArticle],
      enquiries: [],
    },
    version: "41",
  };
  let casWrites = 0;

  try {
    setupSupabaseEnv();

    global.fetch = async (url, opts = {}) => {
      const requestUrl = String(url);
      if (requestUrl.includes("/rest/v1/roshani_store?id=eq.")) {
        return {
          ok: true,
          status: 200,
          json: async () => [{ data: JSON.parse(JSON.stringify(remoteRow.data)), version: remoteRow.version }],
        };
      }
      if (requestUrl.includes("/rest/v1/rpc/roshani_cas_store")) {
        const body = JSON.parse(opts.body);
        if (String(body.p_expected_version) !== remoteRow.version) {
          return {
            ok: true,
            status: 200,
            json: async () => [{ applied: false, new_version: remoteRow.version }],
          };
        }
        remoteRow = {
          data: body.p_data,
          version: String(BigInt(remoteRow.version) + 1n),
        };
        casWrites += 1;
        return {
          ok: true,
          status: 200,
          json: async () => [{ applied: true, new_version: remoteRow.version }],
        };
      }
      if (requestUrl.includes("/rest/v1/roshani_users?select=")) {
        return { ok: true, json: async () => remoteRow.data.users };
      }
      if (requestUrl.includes("/rest/v1/roshani_")) {
        return { ok: true, status: 201, text: async () => "" };
      }
      throw new Error(`Unexpected fetch: ${requestUrl}`);
    };

    const { loadDb } = require("../api/_lib/store");
    const migrated = await loadDb();
    assert.equal(migrated.blogs.length, 7);
    assert.equal(migrated.blogs.filter(blog => blog.status === "Draft").length, 2);
    assert.equal(migrated.blogs.find((blog) => blog.id === legacyGateArticle.id).title, legacyGateArticle.title);
    assert.equal(migrated.blogs.find((blog) => blog.id === existingArticle.id).title, existingArticle.title);
    assert.equal(remoteRow.version, "42");
    assert.equal(casWrites, 1);

    await loadDb();
    assert.equal(remoteRow.version, "42");
    assert.equal(casWrites, 1);
  } finally {
    global.fetch = origFetch;
    process.env = origEnv;
  }
});


test("Production never falls back to KV when Supabase is unconfigured", async () => {
  const origEnv = { ...process.env };
  const origFetch = global.fetch;
  let kvRequests = 0;

  try {
    process.env.NODE_ENV = "production";
    delete process.env.VERCEL;
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SECRET_KEY;
    delete process.env.ROSHANI_LOCAL_ONLY;

    // KV is deliberately configured. Production must still refuse it.
    process.env.KV_REST_API_URL = "https://mock-kv.example.com";
    process.env.KV_REST_API_TOKEN = "mock-kv-token";

    global.fetch = async () => {
      kvRequests += 1;
      throw new Error("KV must not be called in production");
    };

    const { loadDb, saveDb } = require("../api/_lib/store");

    await assert.rejects(
      () => loadDb(),
      /Persistent storage is not configured/i
    );

    await assert.rejects(
      () => saveDb({ users: [], blogs: [], enquiries: [] }),
      /Persistent storage is not configured/i
    );

    assert.equal(kvRequests, 0, "Production must never send KV requests");
  } finally {
    global.fetch = origFetch;
    process.env = origEnv;
  }
});
