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

test("Community API: accept action validates answerId (mocked)", async () => {
  const prevUrl = process.env.SUPABASE_URL;
  const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const prevFetch = global.fetch;
  process.env.SUPABASE_URL = "https://example.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "sb_secret_test";

  let rpcCalls = 0;
  global.fetch = async (url) => {
    const u = String(url);
    if (u.includes("/rest/v1/rpc/community_accept_answer")) {
      rpcCalls++;
      return { status: 200, ok: true, json: async () => ({ ok: true }) };
    }
    if (u.includes("/rest/v1/roshani_users")) {
      const payload = JSON.stringify([{ id: "u-test", role: "student", status: "Active", verified: true, token_version: 0 }]);
      return { status: 200, ok: true, json: async () => JSON.parse(payload), text: async () => payload };
    }
    if (u.includes("/rest/v1/roshani_store")) {
      const payload = JSON.stringify([{ data: { users: [{ id: "u-test", role: "student", status: "Active", verified: true, tokenVersion: 0 }] } }]);
      return { status: 200, ok: true, json: async () => JSON.parse(payload), text: async () => payload };
    }
    if (u.includes("/rest/v1/rpc/")) {
      const payload = JSON.stringify({ applied: true, new_version: "1" });
      return { status: 200, ok: true, json: async () => ({ applied: true, new_version: "1" }), text: async () => payload };
    }
    return { status: 200, ok: true, json: async () => ({}), text: async () => "{}" };
  };

  const { signToken, buildSessionClaims } = require("../api/_lib/auth");
  const token = signToken(buildSessionClaims({ id: "u-test", role: "student" }));

  try {
    const { Readable } = require("node:stream");
    const makeReq = (payload) => {
      const req = Readable.from([Buffer.from(JSON.stringify(payload))]);
      req.method = "POST";
      req.url = "/api/community";
      req.headers = {
        host: "localhost:4000",
        origin: "http://localhost:4000",
        cookie: `rt_session=${token}`,
      };
      return req;
    };

    for (const bad of [undefined, "", 0, -1, 1.5, "abc"]) {
      const body = bad === undefined ? { action: "accept", questionId: 10 } : { action: "accept", questionId: 10, answerId: bad };
      const res = createMockRes();
      await handler(makeReq(body), res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(rpcCalls, 0);

    const resNull = createMockRes();
    await handler(makeReq({ action: "accept", questionId: 10, answerId: null }), resNull);
    assert.equal(resNull.statusCode, 200);

    const resValid = createMockRes();
    await handler(makeReq({ action: "accept", questionId: 10, answerId: 42 }), resValid);
    assert.equal(resValid.statusCode, 200);
    assert.equal(rpcCalls, 2);
  } finally {
    global.fetch = prevFetch;
    if (prevUrl !== undefined) process.env.SUPABASE_URL = prevUrl; else delete process.env.SUPABASE_URL;
    if (prevKey !== undefined) process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey; else delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  }
});

test("Community API: quiz_submit validates answers object and option IDs (mocked)", async () => {
  const prevUrl = process.env.SUPABASE_URL;
  const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const prevFetch = global.fetch;
  process.env.SUPABASE_URL = "https://example.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "sb_secret_test";

  let rpcCalls = 0;
  global.fetch = async (url) => {
    const u = String(url);
    if (u.includes("/rest/v1/rpc/community_submit_quiz_attempt")) {
      rpcCalls++;
      return { status: 200, ok: true, json: async () => ({ ok: true, score: 1 }) };
    }
    if (u.includes("/rest/v1/roshani_users")) {
      const payload = JSON.stringify([{ id: "u-test", role: "student", status: "Active", verified: true, token_version: 0 }]);
      return { status: 200, ok: true, json: async () => JSON.parse(payload), text: async () => payload };
    }
    if (u.includes("/rest/v1/roshani_store")) {
      const payload = JSON.stringify([{ data: { users: [{ id: "u-test", role: "student", status: "Active", verified: true, tokenVersion: 0 }] } }]);
      return { status: 200, ok: true, json: async () => JSON.parse(payload), text: async () => payload };
    }
    if (u.includes("/rest/v1/rpc/")) {
      const payload = JSON.stringify({ applied: true, new_version: "1" });
      return { status: 200, ok: true, json: async () => ({ applied: true, new_version: "1" }), text: async () => payload };
    }
    return { status: 200, ok: true, json: async () => ({}), text: async () => "{}" };
  };

  const { signToken, buildSessionClaims } = require("../api/_lib/auth");
  const token = signToken(buildSessionClaims({ id: "u-test", role: "student" }));
  const { Readable } = require("node:stream");
  const makeReq = (payload) => {
    const req = Readable.from([Buffer.from(JSON.stringify(payload))]);
    req.method = "POST";
    req.url = "/api/community";
    req.socket = { remoteAddress: "10.0.0.210" };
    req.headers = { host: "localhost:4000", origin: "http://localhost:4000", cookie: `rt_session=${token}` };
    return req;
  };

  try {
    for (const badAnswers of [null, [], "bad", { "1": "abc" }, { "1": 1.5 }, { "1": -1 }, { "1": 0 }, { "1": null }]) {
      const res = createMockRes();
      await handler(makeReq({ action: "quiz_submit", quizId: 1, answers: badAnswers }), res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(rpcCalls, 0);

    const resOk = createMockRes();
    await handler(makeReq({ action: "quiz_submit", quizId: 1, answers: { "1": 10 } }), resOk);
    assert.equal(resOk.statusCode, 200);

    const resStr = createMockRes();
    await handler(makeReq({ action: "quiz_submit", quizId: 1, answers: { "1": "10" } }), resStr);
    assert.equal(resStr.statusCode, 200);

    const resEmpty = createMockRes();
    await handler(makeReq({ action: "quiz_submit", quizId: 1, answers: {} }), resEmpty);
    assert.equal(resEmpty.statusCode, 200);
    assert.equal(rpcCalls, 3);
  } finally {
    global.fetch = prevFetch;
    if (prevUrl !== undefined) process.env.SUPABASE_URL = prevUrl; else delete process.env.SUPABASE_URL;
    if (prevKey !== undefined) process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey; else delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  }
});

test("Community API: resource=me returns 401 for guest and 200 with member info for rt_session (mocked)", async () => {
  const prevUrl = process.env.SUPABASE_URL;
  const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const prevFetch = global.fetch;
  process.env.SUPABASE_URL = "https://example.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "sb_secret_test";

  global.fetch = async (url) => {
    const u = String(url);
    if (u.includes("/rest/v1/rpc/community_get_balance")) {
      return { status: 200, ok: true, json: async () => 250 };
    }
    if (u.includes("/rest/v1/community_point_transactions")) {
      return { status: 200, ok: true, json: async () => [] };
    }
    if (u.includes("/rest/v1/roshani_users")) {
      const payload = JSON.stringify([{ id: "u-test", name: "Roshani Member", role: "student", status: "Active", verified: true, token_version: 0 }]);
      return { status: 200, ok: true, json: async () => JSON.parse(payload), text: async () => payload };
    }
    if (u.includes("/rest/v1/roshani_store")) {
      const payload = JSON.stringify([{ data: { users: [{ id: "u-test", name: "Roshani Member", role: "student", status: "Active", verified: true, tokenVersion: 0 }] } }]);
      return { status: 200, ok: true, json: async () => JSON.parse(payload), text: async () => payload };
    }
    if (u.includes("/rest/v1/rpc/")) {
      const payload = JSON.stringify({ applied: true, new_version: "1" });
      return { status: 200, ok: true, json: async () => ({ applied: true, new_version: "1" }), text: async () => payload };
    }
    return { status: 200, ok: true, json: async () => ({}), text: async () => "{}" };
  };

  const { signToken, buildSessionClaims } = require("../api/_lib/auth");
  const token = signToken(buildSessionClaims({ id: "u-test", role: "student" }));

  try {
    const guestRes = createMockRes();
    await handler({ method: "GET", url: "/api/community?resource=me", headers: {} }, guestRes);
    assert.equal(guestRes.statusCode, 401);

    const memberRes = createMockRes();
    await handler({ method: "GET", url: "/api/community?resource=me", headers: { cookie: `rt_session=${token}` } }, memberRes);
    assert.equal(memberRes.statusCode, 200);
    const body = memberRes.json();
    assert.equal(body.userId, "u-test");
    assert.equal(body.name, "Roshani Member");
    assert.equal(body.balance, 250);
  } finally {
    global.fetch = prevFetch;
    if (prevUrl !== undefined) process.env.SUPABASE_URL = prevUrl; else delete process.env.SUPABASE_URL;
    if (prevKey !== undefined) process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey; else delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  }
});

test("Community API: ask and answer actions validate input and call RPCs (mocked)", async () => {
  const prevUrl = process.env.SUPABASE_URL;
  const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const prevFetch = global.fetch;
  process.env.SUPABASE_URL = "https://example.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "sb_secret_test";

  let askCalls = 0, ansCalls = 0;
  let lastAskBody = null, lastAnsBody = null;
  let forceRpcError = false;
  global.fetch = async (url, opts) => {
    const u = String(url);
    if (u.includes("/rest/v1/rpc/community_create_question")) {
      askCalls++;
      lastAskBody = JSON.parse(opts.body);
      if (forceRpcError) return { status: 400, ok: false, json: async () => ({ message: "DB error" }) };
      return { status: 200, ok: true, json: async () => ({ id: 99, title: "Valid Question" }) };
    }
    if (u.includes("/rest/v1/rpc/community_create_answer")) {
      ansCalls++;
      lastAnsBody = JSON.parse(opts.body);
      if (forceRpcError) return { status: 400, ok: false, json: async () => ({ message: "Published question not found" }) };
      return { status: 200, ok: true, json: async () => ({ id: 101, question_id: 99 }) };
    }
    if (u.includes("/rest/v1/roshani_users")) {
      const payload = JSON.stringify([{ id: "u-test", role: "student", status: "Active", verified: true, token_version: 0 }]);
      return { status: 200, ok: true, json: async () => JSON.parse(payload), text: async () => payload };
    }
    if (u.includes("/rest/v1/roshani_store")) {
      const payload = JSON.stringify([{ data: { users: [{ id: "u-test", role: "student", status: "Active", verified: true, tokenVersion: 0 }] } }]);
      return { status: 200, ok: true, json: async () => JSON.parse(payload), text: async () => payload };
    }
    if (u.includes("/rest/v1/rpc/")) {
      const payload = JSON.stringify({ applied: true, new_version: "1" });
      return { status: 200, ok: true, json: async () => ({ applied: true, new_version: "1" }), text: async () => payload };
    }
    return { status: 200, ok: true, json: async () => ({}), text: async () => "{}" };
  };

  const { signToken, buildSessionClaims } = require("../api/_lib/auth");
  const token = signToken(buildSessionClaims({ id: "u-test", role: "student" }));
  const { Readable } = require("node:stream");
  const makeReq = (payload) => {
    const req = Readable.from([Buffer.from(JSON.stringify(payload))]);
    req.method = "POST";
    req.url = "/api/community";
    req.socket = { remoteAddress: "10.0.0.210" };
    req.headers = { host: "localhost:4000", origin: "http://localhost:4000", cookie: `rt_session=${token}` };
    return req;
  };

  try {
    const guestAsk = createMockRes();
    const gReq = Readable.from([Buffer.from(JSON.stringify({ action: "ask", title: "Valid Question", description: "Detailed question body", clientRequestId: "req-12345678" }))]);
    gReq.method = "POST"; gReq.url = "/api/community"; gReq.headers = { host: "localhost:4000", origin: "http://localhost:4000" };
    await handler(gReq, guestAsk);
    assert.equal(guestAsk.statusCode, 401);

    const badSess = createMockRes();
    const bReq = Readable.from([Buffer.from(JSON.stringify({ action: "ask", title: "Valid Question", description: "Detailed question body", clientRequestId: "req-12345678" }))]);
    bReq.method = "POST"; bReq.url = "/api/community"; bReq.headers = { host: "localhost:4000", origin: "http://localhost:4000", cookie: "rt_session=invalid.token.sig" };
    await handler(bReq, badSess);
    assert.equal(badSess.statusCode, 401);

    const badAsk = createMockRes();
    await handler(makeReq({ action: "ask", title: "hi", description: "short", clientRequestId: "req-12345678" }), badAsk);
    assert.equal(badAsk.statusCode, 400);

    const okAsk = createMockRes();
    await handler(makeReq({ action: "ask", userId: "spoofed-user", title: "Valid Question", description: "Detailed question body", category: "CAD", tags: ["autocad"], clientRequestId: "req-12345678" }), okAsk);
    assert.equal(okAsk.statusCode, 201);
    assert.equal(askCalls, 1);
    assert.equal(lastAskBody.p_author_id, "u-test");
    assert.equal(lastAskBody.p_client_request_id, "req-12345678");

    const badAnsId = createMockRes();
    await handler(makeReq({ action: "answer", questionId: -1, content: "Helpful answer", clientRequestId: "req-12345678" }), badAnsId);
    assert.equal(badAnsId.statusCode, 400);

    const badAns = createMockRes();
    await handler(makeReq({ action: "answer", questionId: 99, content: "a", clientRequestId: "req-12345678" }), badAns);
    assert.equal(badAns.statusCode, 400);

    const okAns = createMockRes();
    await handler(makeReq({ action: "answer", userId: "spoofed-user", questionId: 99, content: "Helpful answer", clientRequestId: "req-ans-12345" }), okAns);
    assert.equal(okAns.statusCode, 201);
    assert.equal(ansCalls, 1);
    assert.equal(lastAnsBody.p_author_id, "u-test");
    assert.equal(lastAnsBody.p_question_id, 99);
    assert.equal(lastAnsBody.p_client_request_id, "req-ans-12345");

    forceRpcError = true;
    const rpcErr = createMockRes();
    await handler(makeReq({ action: "answer", questionId: 999, content: "Helpful answer", clientRequestId: "req-err-12345" }), rpcErr);
    assert.equal(rpcErr.statusCode, 400);
    forceRpcError = false;
  } finally {
    global.fetch = prevFetch;
    if (prevUrl !== undefined) process.env.SUPABASE_URL = prevUrl; else delete process.env.SUPABASE_URL;
    if (prevKey !== undefined) process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey; else delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  }
});

test("Community API: maps upstream 5xx to 502 and enforces 429 rate limit (mocked)", async () => {
  const prevUrl = process.env.SUPABASE_URL;
  const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const prevFetch = global.fetch;
  process.env.SUPABASE_URL = "https://example.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "sb_secret_test";

  let mode = "500";
  let rpcCalls = 0;
  global.fetch = async (url) => {
    const u = String(url);
    if (u.includes("/rest/v1/rpc/community_create_question")) {
      rpcCalls++;
      if (mode === "net") throw new Error("network down");
      return { status: 500, ok: false, json: async () => ({ message: "internal pg detail" }) };
    }
    if (u.includes("/rest/v1/roshani_users")) {
      const payload = JSON.stringify([{ id: "u-test", role: "student", status: "Active", verified: true, token_version: 0 }]);
      return { status: 200, ok: true, json: async () => JSON.parse(payload), text: async () => payload };
    }
    if (u.includes("/rest/v1/roshani_store")) {
      const payload = JSON.stringify([{ data: { users: [{ id: "u-test", role: "student", status: "Active", verified: true, tokenVersion: 0 }] } }]);
      return { status: 200, ok: true, json: async () => JSON.parse(payload), text: async () => payload };
    }
    if (u.includes("/rest/v1/rpc/")) {
      const payload = JSON.stringify({ applied: true, new_version: "1" });
      return { status: 200, ok: true, json: async () => ({ applied: true, new_version: "1" }), text: async () => payload };
    }
    return { status: 200, ok: true, json: async () => ({}), text: async () => "{}" };
  };

  const { signToken, buildSessionClaims } = require("../api/_lib/auth");
  const token = signToken(buildSessionClaims({ id: "u-test", role: "student" }));
  const { Readable } = require("node:stream");
  const makeReq = (ip = "10.0.0.99") => {
    const req = Readable.from([Buffer.from(JSON.stringify({ action: "ask", title: "Valid Question", description: "Detailed question body", clientRequestId: "req-5xx-12345" }))]);
    req.method = "POST";
    req.url = "/api/community";
    req.headers = { host: "localhost:4000", origin: "http://localhost:4000", cookie: `rt_session=${token}`, "x-forwarded-for": ip };
    return req;
  };

  try {
    const res500 = createMockRes();
    await handler(makeReq(), res500);
    assert.equal(res500.statusCode, 502);
    assert.equal(res500.json().error, "Database service error.");
    assert.equal(res500.json().error.includes("internal pg detail"), false);

    mode = "net";
    const resNet = createMockRes();
    await handler(makeReq(), resNet);
    assert.equal(resNet.statusCode, 502);

    let got429 = false;
    let callsBefore429 = 0;
    for (let i = 0; i < 65; i++) {
      const prevCalls = rpcCalls;
      const r = createMockRes();
      await handler(makeReq("10.0.0.200"), r);
      if (r.statusCode === 429) {
        got429 = true;
        callsBefore429 = rpcCalls - prevCalls;
        break;
      }
    }
    assert.equal(got429, true);
    assert.equal(callsBefore429, 0);
  } finally {
    global.fetch = prevFetch;
    if (prevUrl !== undefined) process.env.SUPABASE_URL = prevUrl; else delete process.env.SUPABASE_URL;
    if (prevKey !== undefined) process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey; else delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  }
});

test("Community API: resource=question returns voteScore, myVote, and bookmarked safely (mocked)", async () => {
  const prevUrl = process.env.SUPABASE_URL;
  const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const prevFetch = global.fetch;
  process.env.SUPABASE_URL = "https://example.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "sb_secret_test";

  global.fetch = async (url) => {
    const u = String(url);
    if (u.includes("/rest/v1/community_questions")) {
      return { status: 200, ok: true, json: async () => [{ id: 10, author_id: "u-other", title: "Q10", description: "Desc", category: "CAD", tags: [], status: "published", accepted_answer_id: null }] };
    }
    if (u.includes("/rest/v1/community_answers")) {
      return { status: 200, ok: true, json: async () => [{ id: 20, question_id: 10, author_id: "u-ans", content: "Ans", is_accepted: false }] };
    }
    if (u.includes("/rest/v1/community_votes?target_type=eq.question")) {
      return { status: 200, ok: true, json: async () => [{ user_id: "u-test", value: 1 }, { user_id: "u-2", value: 1 }] };
    }
    if (u.includes("/rest/v1/community_votes?target_type=eq.answer")) {
      return { status: 200, ok: true, json: async () => [{ target_id: 20, user_id: "u-test", value: -1 }] };
    }
    if (u.includes("/rest/v1/community_bookmarks")) {
      return { status: 200, ok: true, json: async () => [{ id: 1 }] };
    }
    if (u.includes("/rest/v1/roshani_users")) {
      const payload = JSON.stringify([{ id: "u-test", role: "student", status: "Active", verified: true, token_version: 0 }]);
      return { status: 200, ok: true, json: async () => JSON.parse(payload), text: async () => payload };
    }
    if (u.includes("/rest/v1/roshani_store")) {
      const payload = JSON.stringify([{ data: { users: [{ id: "u-test", role: "student", status: "Active", verified: true, tokenVersion: 0 }] } }]);
      return { status: 200, ok: true, json: async () => JSON.parse(payload), text: async () => payload };
    }
    if (u.includes("/rest/v1/rpc/")) {
      const payload = JSON.stringify({ applied: true, new_version: "1" });
      return { status: 200, ok: true, json: async () => ({ applied: true, new_version: "1" }), text: async () => payload };
    }
    return { status: 200, ok: true, json: async () => ({}), text: async () => "{}" };
  };

  const { signToken, buildSessionClaims } = require("../api/_lib/auth");
  const token = signToken(buildSessionClaims({ id: "u-test", role: "student" }));

  try {
    const guestRes = createMockRes();
    await handler({ method: "GET", url: "/api/community?resource=question&id=10", headers: {} }, guestRes);
    assert.equal(guestRes.statusCode, 200);
    assert.equal(guestRes.json().question.voteScore, 2);
    assert.equal(guestRes.json().question.myVote, 0);
    assert.equal(guestRes.json().question.bookmarked, false);

    const memberRes = createMockRes();
    await handler({ method: "GET", url: "/api/community?resource=question&id=10", headers: { cookie: `rt_session=${token}` } }, memberRes);
    assert.equal(memberRes.statusCode, 200);
    const body = memberRes.json();
    assert.equal(body.question.voteScore, 2);
    assert.equal(body.question.myVote, 1);
    assert.equal(body.question.bookmarked, true);
    assert.equal(body.answers[0].voteScore, -1);
    assert.equal(body.answers[0].myVote, -1);
  } finally {
    global.fetch = prevFetch;
    if (prevUrl !== undefined) process.env.SUPABASE_URL = prevUrl; else delete process.env.SUPABASE_URL;
    if (prevKey !== undefined) process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey; else delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  }
});

test("Community API: vote, bookmark, and read-failure error handling (mocked)", async () => {
  const prevUrl = process.env.SUPABASE_URL;
  const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const prevFetch = global.fetch;
  process.env.SUPABASE_URL = "https://example.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "sb_secret_test";

  let lastVoteBody = null;
  let voteFail = false;
  let qVotesStatus = 200;
  let bmStatus = 200;

  global.fetch = async (url, opts) => {
    const u = String(url);
    if (u.includes("/rest/v1/rpc/community_cast_vote")) {
      lastVoteBody = JSON.parse(opts.body);
      if (voteFail) return { status: 400, ok: false, json: async () => ({ message: "Self-voting is not allowed" }) };
      return { status: 200, ok: true, json: async () => ({ ok: true }) };
    }
    if (u.includes("/rest/v1/community_questions")) {
      return { status: 200, ok: true, json: async () => [{ id: 10, author_id: "u-other", title: "Q10", description: "Desc", category: "CAD", tags: [], status: "published" }] };
    }
    if (u.includes("/rest/v1/community_answers")) {
      return { status: 200, ok: true, json: async () => [] };
    }
    if (u.includes("/rest/v1/community_votes?target_type=eq.question")) {
      return { status: qVotesStatus, ok: qVotesStatus === 200, json: async () => (qVotesStatus === 200 ? [] : { message: "db err" }) };
    }
    if (u.includes("/rest/v1/community_bookmarks")) {
      if (opts && opts.method === "POST") return { status: 201, ok: true, json: async () => ({}) };
      if (opts && opts.method === "DELETE") return { status: 200, ok: true, json: async () => ({}) };
      return { status: bmStatus, ok: bmStatus === 200, json: async () => (bmStatus === 200 ? [] : { message: "db err" }) };
    }
    if (u.includes("/rest/v1/roshani_users")) {
      const payload = JSON.stringify([{ id: "u-test", role: "student", status: "Active", verified: true, token_version: 0 }]);
      return { status: 200, ok: true, json: async () => JSON.parse(payload), text: async () => payload };
    }
    if (u.includes("/rest/v1/roshani_store")) {
      const payload = JSON.stringify([{ data: { users: [{ id: "u-test", role: "student", status: "Active", verified: true, tokenVersion: 0 }] } }]);
      return { status: 200, ok: true, json: async () => JSON.parse(payload), text: async () => payload };
    }
    if (u.includes("/rest/v1/rpc/")) {
      const payload = JSON.stringify({ applied: true, new_version: "1" });
      return { status: 200, ok: true, json: async () => ({ applied: true, new_version: "1" }), text: async () => payload };
    }
    return { status: 200, ok: true, json: async () => ({}), text: async () => "{}" };
  };

  const { signToken, buildSessionClaims } = require("../api/_lib/auth");
  const token = signToken(buildSessionClaims({ id: "u-test", role: "student" }));
  const { Readable } = require("node:stream");
  const makeReq = (payload) => {
    const req = Readable.from([Buffer.from(JSON.stringify(payload))]);
    req.method = "POST";
    req.url = "/api/community";
    req.socket = { remoteAddress: "10.0.0.210" };
    req.headers = { host: "localhost:4000", origin: "http://localhost:4000", cookie: `rt_session=${token}` };
    return req;
  };

  try {
    const okVote = createMockRes();
    await handler(makeReq({ action: "vote", userId: "spoofed", targetType: "question", targetId: 10, value: 1 }), okVote);
    assert.equal(okVote.statusCode, 200);
    assert.equal(lastVoteBody.p_user_id, "u-test");

    voteFail = true;
    const selfVote = createMockRes();
    await handler(makeReq({ action: "vote", targetType: "question", targetId: 10, value: 1 }), selfVote);
    assert.equal(selfVote.statusCode, 400);
    voteFail = false;

    const okBm = createMockRes();
    await handler(makeReq({ action: "bookmark", questionId: 10 }), okBm);
    assert.equal(okBm.statusCode, 200);
    assert.equal(okBm.json().bookmarked, true);

    const okUnbm = createMockRes();
    await handler(makeReq({ action: "unbookmark", questionId: 10 }), okUnbm);
    assert.equal(okUnbm.statusCode, 200);
    assert.equal(okUnbm.json().bookmarked, false);

    qVotesStatus = 500;
    const voteReadErr = createMockRes();
    await handler({ method: "GET", url: "/api/community?resource=question&id=10", headers: {} }, voteReadErr);
    assert.equal(voteReadErr.statusCode, 502);
    qVotesStatus = 200;

    bmStatus = 500;
    const bmReadErr = createMockRes();
    await handler({ method: "GET", url: "/api/community?resource=question&id=10", headers: { cookie: `rt_session=${token}` } }, bmReadErr);
    assert.equal(bmReadErr.statusCode, 502);
  } finally {
    global.fetch = prevFetch;
    if (prevUrl !== undefined) process.env.SUPABASE_URL = prevUrl; else delete process.env.SUPABASE_URL;
    if (prevKey !== undefined) process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey; else delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  }
});

test("Community API: accept lifecycle, guest/invalid-session vote/bookmark, and duplicate bookmark (mocked)", async () => {
  const prevUrl = process.env.SUPABASE_URL;
  const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const prevFetch = global.fetch;
  process.env.SUPABASE_URL = "https://example.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "sb_secret_test";

  let questionPublished = true;
  let acceptMode = "ok";

  global.fetch = async (url, opts) => {
    const u = String(url);
    if (u.includes("/rest/v1/rpc/community_cast_vote")) {
      if (!questionPublished) return { status: 400, ok: false, json: async () => ({ message: "Published target not found" }) };
      return { status: 200, ok: true, json: async () => ({ ok: true }) };
    }
    if (u.includes("/rest/v1/rpc/community_accept_answer")) {
      if (acceptMode === "unauth") return { status: 400, ok: false, json: async () => ({ message: "Only the question author or an admin can accept an answer" }) };
      if (acceptMode === "self") return { status: 400, ok: false, json: async () => ({ message: "Cannot accept your own answer" }) };
      const b = JSON.parse(opts.body);
      return { status: 200, ok: true, json: async () => ({ ok: true, accepted_answer_id: b.p_answer_id }) };
    }
    if (u.includes("/rest/v1/community_questions")) {
      return { status: 200, ok: true, json: async () => (questionPublished ? [{ id: 10 }] : []) };
    }
    if (u.includes("/rest/v1/community_bookmarks")) {
      return { status: 201, ok: true, json: async () => ({}) };
    }
    if (u.includes("/rest/v1/roshani_users")) {
      const payload = JSON.stringify([
        { id: "u-test", role: "student", status: "Active", verified: true, token_version: 0 },
        { id: "u-admin", role: "admin", status: "Active", verified: true, token_version: 0 },
      ]);
      return { status: 200, ok: true, json: async () => JSON.parse(payload), text: async () => payload };
    }
    if (u.includes("/rest/v1/roshani_store")) {
      const payload = JSON.stringify([{
        data: {
          users: [
            { id: "u-test", role: "student", status: "Active", verified: true, tokenVersion: 0 },
            { id: "u-admin", role: "admin", status: "Active", verified: true, tokenVersion: 0 },
          ],
        },
      }]);
      return { status: 200, ok: true, json: async () => JSON.parse(payload), text: async () => payload };
    }
    if (u.includes("/rest/v1/rpc/")) {
      const payload = JSON.stringify({ applied: true, new_version: "1" });
      return { status: 200, ok: true, json: async () => ({ applied: true, new_version: "1" }), text: async () => payload };
    }
    return { status: 200, ok: true, json: async () => ({}), text: async () => "{}" };
  };

  const { signToken, buildSessionClaims } = require("../api/_lib/auth");
  const studentToken = signToken(buildSessionClaims({ id: "u-test", role: "student" }));
  const adminToken = signToken(buildSessionClaims({ id: "u-admin", role: "admin" }));
  const { Readable } = require("node:stream");
  const makeReq = (payload, cookie = `rt_session=${studentToken}`) => {
    const req = Readable.from([Buffer.from(JSON.stringify(payload))]);
    req.method = "POST";
    req.url = "/api/community";
    req.socket = { remoteAddress: "10.0.0.215" };
    req.headers = { host: "localhost:4000", origin: "http://localhost:4000" };
    if (cookie) req.headers.cookie = cookie;
    return req;
  };

  try {
    // Guest & invalid session rejected for vote and bookmark
    for (const action of [{ action: "vote", targetType: "question", targetId: 10, value: 1 }, { action: "bookmark", questionId: 10 }]) {
      const gRes = createMockRes();
      await handler(makeReq(action, null), gRes);
      assert.equal(gRes.statusCode, 401);

      const badRes = createMockRes();
      await handler(makeReq(action, "rt_session=bad.tok.sig"), badRes);
      assert.equal(badRes.statusCode, 401);
    }

    // Duplicate bookmark succeeds idempotently
    const bm1 = createMockRes();
    await handler(makeReq({ action: "bookmark", questionId: 10 }), bm1);
    assert.equal(bm1.statusCode, 200);
    const bm2 = createMockRes();
    await handler(makeReq({ action: "bookmark", questionId: 10 }), bm2);
    assert.equal(bm2.statusCode, 200);

    // Unpublished target rejected for vote (400) and bookmark (404)
    questionPublished = false;
    const unpubVote = createMockRes();
    await handler(makeReq({ action: "vote", targetType: "question", targetId: 10, value: 1 }), unpubVote);
    assert.equal(unpubVote.statusCode, 400);
    const unpubBm = createMockRes();
    await handler(makeReq({ action: "bookmark", questionId: 10 }), unpubBm);
    assert.equal(unpubBm.statusCode, 404);
    questionPublished = true;

    // Accept lifecycle: author accept, admin accept, unauthorized, self-accept, unaccept
    const authAcc = createMockRes();
    await handler(makeReq({ action: "accept", questionId: 10, answerId: 20 }), authAcc);
    assert.equal(authAcc.statusCode, 200);
    assert.equal(authAcc.json().accepted_answer_id, 20);

    const admAcc = createMockRes();
    await handler(makeReq({ action: "accept", questionId: 10, answerId: 21 }, `rt_session=${adminToken}`), admAcc);
    assert.equal(admAcc.statusCode, 200);

    acceptMode = "unauth";
    const unauthAcc = createMockRes();
    await handler(makeReq({ action: "accept", questionId: 10, answerId: 20 }), unauthAcc);
    assert.equal(unauthAcc.statusCode, 400);

    acceptMode = "self";
    const selfAcc = createMockRes();
    await handler(makeReq({ action: "accept", questionId: 10, answerId: 20 }), selfAcc);
    assert.equal(selfAcc.statusCode, 400);

    acceptMode = "ok";
    const unacc = createMockRes();
    await handler(makeReq({ action: "accept", questionId: 10, answerId: null }), unacc);
    assert.equal(unacc.statusCode, 200);
    assert.equal(unacc.json().accepted_answer_id, null);
  } finally {
    global.fetch = prevFetch;
    if (prevUrl !== undefined) process.env.SUPABASE_URL = prevUrl; else delete process.env.SUPABASE_URL;
    if (prevKey !== undefined) process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey; else delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  }
});

test("Community API: quizzes and quiz_attempts endpoints (mocked)", async () => {
  const prevUrl = process.env.SUPABASE_URL;
  const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const prevFetch = global.fetch;
  process.env.SUPABASE_URL = "https://example.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "sb_secret_test";

  global.fetch = async (url) => {
    const u = String(url);
    if (u.includes("/rest/v1/community_quizzes")) {
      return {
        status: 200,
        ok: true,
        json: async () => [{
          id: 1,
          title: "CAD Basics",
          category: "CAD",
          difficulty: "easy",
          community_quiz_questions: [{ id: 10, prompt: "What is CAD?", sort_order: 1, community_quiz_options: [{ id: 100, label: "Design" }] }],
        }],
      };
    }
    if (u.includes("/rest/v1/community_quiz_attempts")) {
      return { status: 200, ok: true, json: async () => [{ id: 5, quiz_id: 1, score: 1, total_questions: 1, points_awarded: 7 }] };
    }
    if (u.includes("/rest/v1/roshani_users")) {
      const payload = JSON.stringify([{ id: "u-test", role: "student", status: "Active", verified: true, token_version: 0 }]);
      return { status: 200, ok: true, json: async () => JSON.parse(payload), text: async () => payload };
    }
    if (u.includes("/rest/v1/roshani_store")) {
      const payload = JSON.stringify([{ data: { users: [{ id: "u-test", role: "student", status: "Active", verified: true, tokenVersion: 0 }] } }]);
      return { status: 200, ok: true, json: async () => JSON.parse(payload), text: async () => payload };
    }
    if (u.includes("/rest/v1/rpc/")) {
      const payload = JSON.stringify({ applied: true, new_version: "1" });
      return { status: 200, ok: true, json: async () => ({ applied: true, new_version: "1" }), text: async () => payload };
    }
    return { status: 200, ok: true, json: async () => ({}), text: async () => "{}" };
  };

  const { signToken, buildSessionClaims } = require("../api/_lib/auth");
  const token = signToken(buildSessionClaims({ id: "u-test", role: "student" }));

  try {
    const qzRes = createMockRes();
    await handler({ method: "GET", url: "/api/community?resource=quizzes", headers: {} }, qzRes);
    assert.equal(qzRes.statusCode, 200);
    const qzBody = qzRes.json();
    assert.equal(qzBody.quizzes[0].questionCount, 1);
    assert.equal(JSON.stringify(qzBody).includes("is_correct"), false);

    const gAtt = createMockRes();
    await handler({ method: "GET", url: "/api/community?resource=quiz_attempts", headers: {} }, gAtt);
    assert.equal(gAtt.statusCode, 401);

    const mAtt = createMockRes();
    await handler({ method: "GET", url: "/api/community?resource=quiz_attempts", headers: { cookie: `rt_session=${token}` } }, mAtt);
    assert.equal(mAtt.statusCode, 200);
    assert.equal(mAtt.json().attempts.length, 1);
  } finally {
    global.fetch = prevFetch;
    if (prevUrl !== undefined) process.env.SUPABASE_URL = prevUrl; else delete process.env.SUPABASE_URL;
    if (prevKey !== undefined) process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey; else delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  }
});

test("Community API: quiz security, DB failure 502, RPC identity & frontend sync (mocked)", async () => {
  const prevUrl = process.env.SUPABASE_URL;
  const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const prevFetch = global.fetch;
  process.env.SUPABASE_URL = "https://example.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "sb_secret_test";

  let quizDbFail = false;
  let duplicateAttempt = false;
  let rpcCalls = [];
  let attemptUrls = [];

  global.fetch = async (url, opts = {}) => {
    const u = String(url);
    if (u.includes("/rest/v1/community_quizzes")) {
      if (quizDbFail) {
        return { status: 500, ok: false, json: async () => ({ message: "pg internal error" }), text: async () => "pg internal error" };
      }
      return { status: 200, ok: true, json: async () => [] };
    }
    if (u.includes("/rest/v1/community_quiz_attempts")) {
      attemptUrls.push(u);
      return { status: 200, ok: true, json: async () => [{ id: 5, quiz_id: 1, score: 1, total_questions: 1, points_awarded: 7 }] };
    }
    if (u.includes("/rest/v1/rpc/community_submit_quiz_attempt")) {
      const body = opts.body ? JSON.parse(opts.body) : {};
      rpcCalls.push(body);
      if (duplicateAttempt) {
        return { status: 400, ok: false, json: async () => ({ message: "Quiz already completed" }), text: async () => "Quiz already completed" };
      }
      return {
        status: 200,
        ok: true,
        json: async () => ({ score: 2, total_questions: 2, points_awarded: 15, balance: 215 }),
        text: async () => JSON.stringify({ score: 2, total_questions: 2, points_awarded: 15, balance: 215 }),
      };
    }
    if (u.includes("/rest/v1/roshani_users")) {
      const payload = JSON.stringify([{ id: "u-test", role: "student", status: "Active", verified: true, token_version: 0 }]);
      return { status: 200, ok: true, json: async () => JSON.parse(payload), text: async () => payload };
    }
    if (u.includes("/rest/v1/roshani_store")) {
      const payload = JSON.stringify([{ data: { users: [{ id: "u-test", role: "student", status: "Active", verified: true, tokenVersion: 0 }] } }]);
      return { status: 200, ok: true, json: async () => JSON.parse(payload), text: async () => payload };
    }
    if (u.includes("/rest/v1/rpc/")) {
      const payload = JSON.stringify({ applied: true, new_version: "1" });
      return { status: 200, ok: true, json: async () => ({ applied: true, new_version: "1" }), text: async () => payload };
    }
    return { status: 200, ok: true, json: async () => ({}), text: async () => "{}" };
  };

  const { signToken, buildSessionClaims } = require("../api/_lib/auth");
  const token = signToken(buildSessionClaims({ id: "u-test", role: "student" }));
  const { Readable } = require("node:stream");
  const makePost = (payload, cookie = `rt_session=${token}`) => {
    const req = Readable.from([Buffer.from(JSON.stringify(payload))]);
    req.method = "POST";
    req.url = "/api/community";
    req.socket = { remoteAddress: "10.0.0.216" };
    req.headers = { host: "localhost:4000", origin: "http://localhost:4000" };
    if (cookie) req.headers.cookie = cookie;
    return req;
  };

  try {
    // 1. Quiz-list DB failure returns safe 502
    quizDbFail = true;
    const failQz = createMockRes();
    await handler({ method: "GET", url: "/api/community?resource=quizzes", headers: {} }, failQz);
    assert.equal(failQz.statusCode, 502);
    assert.equal(JSON.stringify(failQz.json()).includes("pg internal error"), false);
    quizDbFail = false;

    // 2. Invalid session on quiz_attempts returns 401
    const badAtt = createMockRes();
    await handler({ method: "GET", url: "/api/community?resource=quiz_attempts", headers: { cookie: "rt_session=bad.tok.sig" } }, badAtt);
    assert.equal(badAtt.statusCode, 401);

    // 3. Authenticated attempt history uses verified session userId, ignoring query userId
    const okAtt = createMockRes();
    await handler({ method: "GET", url: "/api/community?resource=quiz_attempts&userId=u-attacker", headers: { cookie: `rt_session=${token}` } }, okAtt);
    assert.equal(okAtt.statusCode, 200);
    assert.equal(attemptUrls[0].includes("user_id=eq.u-test"), true);
    assert.equal(attemptUrls[0].includes("u-attacker"), false);

    // 4. Invalid quizId / malformed answers rejected without calling RPC
    const badId = createMockRes();
    await handler(makePost({ action: "quiz_submit", quizId: 0, answers: {} }), badId);
    assert.equal(badId.statusCode, 400);
    assert.equal(rpcCalls.length, 0);

    // 5. Valid quiz_submit uses verified p_user_id and returns server score/points/balance
    const okSub = createMockRes();
    await handler(makePost({ action: "quiz_submit", quizId: 1, userId: "u-attacker", answers: { "10": 100 } }), okSub);
    assert.equal(okSub.statusCode, 200);
    assert.equal(rpcCalls.length, 1);
    assert.equal(rpcCalls[0].p_user_id, "u-test");
    assert.equal(okSub.json().score, 2);
    assert.equal(okSub.json().points_awarded, 15);
    assert.equal(okSub.json().balance, 215);

    // 6. Duplicate attempt handled safely
    duplicateAttempt = true;
    const dupSub = createMockRes();
    await handler(makePost({ action: "quiz_submit", quizId: 1, answers: { "10": 100 } }), dupSub);
    assert.equal(dupSub.statusCode, 400);

    // 7. Frontend synchronization check in js/community.js
    const fs = require("node:fs");
    const path = require("node:path");
    const html = fs.readFileSync(path.join(__dirname, "..", "js", "community.js"), "utf8");
    assert.equal(html.includes("apiLoadQuizAttempts()"), true);
    assert.equal(html.includes("await apiLoadSession()"), true);
  } finally {
    global.fetch = prevFetch;
    if (prevUrl !== undefined) process.env.SUPABASE_URL = prevUrl; else delete process.env.SUPABASE_URL;
    if (prevKey !== undefined) process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey; else delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  }
});

test("Community UI: Quiz() renders loading, error, guest, and completed/unattempted states", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const vm = require("node:vm");
  const html = fs.readFileSync(path.join(__dirname, "..", "js", "community.js"), "utf8");
  const start = html.indexOf("function Quiz(){");
  const end = html.indexOf("const lvl=p=>", start);
  assert.ok(start !== -1 && end !== -1, "Quiz() function should exist in js/community.js");
  const quizFnSrc = html.slice(start, end);

  const runQuiz = (apiState) => {
    const ctx = {
      Z: null,
      API: {
        qzLoading: false,
        qzError: null,
        authState: "member",
        attLoading: false,
        attError: null,
        quizzes: [
          { id: 1, title: "CAD Basics", category: "CAD", difficulty: "easy", questionCount: 2 },
          { id: 2, title: "BIM Pro", category: "BIM", difficulty: "medium", questionCount: 3 },
        ],
        attempts: [],
        ...apiState,
      },
      esc: (s) => String(s ?? ""),
      fmt: (s) => String(s),
    };
    vm.runInNewContext(`${quizFnSrc}\nthis.__out = Quiz();`, ctx);
    return ctx.__out;
  };

  // 1. Member history loading: message shown, start buttons disabled
  const loadingOut = runQuiz({ authState: "member", attLoading: true });
  assert.equal(loadingOut.includes("Checking your quiz history"), true);
  assert.equal(loadingOut.includes("disabled onclick=\"zStartQuiz(1,true)\""), true);
  assert.equal(loadingOut.includes("disabled onclick=\"zStartQuiz(2,false)\""), true);

  // 2. Member history error: error + Retry shown, start buttons remain disabled
  const errOut = runQuiz({ authState: "member", attError: "HTTP 502" });
  assert.equal(errOut.includes("Could not load quiz history"), true);
  assert.equal(errOut.includes("apiLoadQuizAttempts()"), true);
  assert.equal(errOut.includes("disabled onclick=\"zStartQuiz(1,true)\""), true);

  // 3. Member history loaded: completed quiz shows score, unattempted quiz has enabled buttons
  const okOut = runQuiz({
    authState: "member",
    attempts: [{ quiz_id: 1, score: 2, total_questions: 2, points_awarded: 15 }],
  });
  assert.equal(okOut.includes("Completed: 2/2 (+15 pts)"), true);
  assert.equal(okOut.includes("disabled onclick=\"zStartQuiz(2,true)\""), false);
  assert.equal(okOut.includes("onclick=\"zStartQuiz(2,true)\""), true);

  // 4. Guest browsing: no history banner, buttons enabled
  const guestOut = runQuiz({ authState: "guest", attLoading: true });
  assert.equal(guestOut.includes("Checking your quiz history"), false);
  assert.equal(guestOut.includes("disabled onclick=\"zStartQuiz(1,true)\""), false);

  // 5. Session loading & session error: buttons disabled
  const sessLoadOut = runQuiz({ authState: "loading" });
  assert.equal(sessLoadOut.includes("disabled onclick=\"zStartQuiz(1,true)\""), true);
  assert.equal(sessLoadOut.includes("disabled onclick=\"zStartQuiz(2,false)\""), true);

  const sessErrOut = runQuiz({ authState: "error" });
  assert.equal(sessErrOut.includes("disabled onclick=\"zStartQuiz(1,true)\""), true);
  assert.equal(sessErrOut.includes("disabled onclick=\"zStartQuiz(2,false)\""), true);
});

test("Community API: leaderboard endpoint (mocked)", async () => {
  const prevUrl = process.env.SUPABASE_URL;
  const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const prevFetch = global.fetch;
  process.env.SUPABASE_URL = "https://example.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "sb_secret_test";

  let rpcFail = false;
  let rpcCalls = [];

  global.fetch = async (url, opts = {}) => {
    const u = String(url);
    if (u.includes("/rest/v1/rpc/community_get_leaderboard")) {
      const body = opts.body ? JSON.parse(opts.body) : {};
      rpcCalls.push(body);
      if (rpcFail) {
        return { status: 500, ok: false, json: async () => ({ message: "db error" }), text: async () => "db error" };
      }
      const payload = JSON.stringify([
        { rank: 1, user_id: "u-1", name: "Asha", points: 75, email: "asha@example.com", phone: "9999999999" },
      ]);
      return { status: 200, ok: true, json: async () => JSON.parse(payload), text: async () => payload };
    }
    return { status: 200, ok: true, json: async () => ({}), text: async () => "{}" };
  };

  try {
    // 1. Guest access + weekly/monthly/all periods
    for (const p of ["weekly", "monthly", "all"]) {
      const res = createMockRes();
      await handler({ method: "GET", url: `/api/community?resource=leaderboard&period=${p}`, headers: {} }, res);
      assert.equal(res.statusCode, 200);
      assert.equal(res.json().period, p);
      assert.equal(res.json().entries[0].name, "Asha");
      assert.equal(res.json().entries[0].email, undefined);
      assert.equal(res.json().entries[0].phone, undefined);
    }
    assert.deepEqual(rpcCalls.map((c) => c.p_period), ["weekly", "monthly", "all"]);

    // 2. Invalid period returns 400 without calling RPC
    const countBefore = rpcCalls.length;
    const badP = createMockRes();
    await handler({ method: "GET", url: "/api/community?resource=leaderboard&period=yearly", headers: {} }, badP);
    assert.equal(badP.statusCode, 400);
    assert.equal(rpcCalls.length, countBefore);

    // 3. Invalid limit is safely clamped/defaulted
    const limRes = createMockRes();
    await handler({ method: "GET", url: "/api/community?resource=leaderboard&limit=999", headers: {} }, limRes);
    assert.equal(limRes.statusCode, 200);
    assert.equal(rpcCalls[rpcCalls.length - 1].p_limit, 100);

    const negLimRes = createMockRes();
    await handler({ method: "GET", url: "/api/community?resource=leaderboard&limit=-5", headers: {} }, negLimRes);
    assert.equal(negLimRes.statusCode, 200);
    assert.equal(rpcCalls[rpcCalls.length - 1].p_limit, 50);

    // 4. RPC failure returns 502
    rpcFail = true;
    const failRes = createMockRes();
    await handler({ method: "GET", url: "/api/community?resource=leaderboard&period=all", headers: {} }, failRes);
    assert.equal(failRes.statusCode, 502);
  } finally {
    global.fetch = prevFetch;
    if (prevUrl !== undefined) process.env.SUPABASE_URL = prevUrl; else delete process.env.SUPABASE_URL;
    if (prevKey !== undefined) process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey; else delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  }
});

test("Community UI: Lb() states, member highlight, stale-response guard & no demo fallback", async () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const vm = require("node:vm");
  const html = fs.readFileSync(path.join(__dirname, "..", "js", "community.js"), "utf8");

  const lbStart = html.indexOf("function Lb(){");
  const lbEnd = html.indexOf("function Prof(", lbStart);
  assert.ok(lbStart !== -1 && lbEnd !== -1, "Lb() should exist");
  const lbSrc = html.slice(lbStart, lbEnd);
  assert.equal(lbSrc.includes("BASE"), false);
  assert.equal(lbSrc.includes("DB.mock"), false);
  assert.equal(lbSrc.includes("lbList"), false);

  const apiStart = html.indexOf("async function apiLoadLeaderboard(");
  const apiEnd = html.indexOf("async function apiLoadSession(", apiStart);
  assert.ok(apiStart !== -1 && apiEnd !== -1, "apiLoadLeaderboard() should exist");
  const apiLbSrc = html.slice(apiStart, apiEnd);

  const renderLb = (apiState, lbPeriod = "all") => {
    const ctx = {
      S: { lb: lbPeriod },
      API: {
        lbLoading: false,
        lbError: null,
        lbReqId: 0,
        authState: "guest",
        me: null,
        leaderboard: { period: lbPeriod, entries: [] },
        ...apiState,
      },
      chips: (arr, cur) => arr.join("|") + ":" + cur,
      esc: (s) => String(s ?? ""),
    };
    vm.runInNewContext(`${lbSrc}\nthis.__out = Lb();`, ctx);
    return ctx.__out;
  };

  assert.equal(renderLb({ lbLoading: true }).includes("Loading leaderboard"), true);
  assert.equal(renderLb({ lbError: "HTTP 502" }).includes("Could not load leaderboard"), true);
  assert.equal(renderLb({ lbError: "HTTP 502" }).includes("Retry"), true);
  assert.equal(renderLb({ leaderboard: { period: "all", entries: [] } }).includes("No qualifying contributions"), true);

  const memberOut = renderLb({
    authState: "member",
    me: { userId: "u-2" },
    leaderboard: { period: "weekly", entries: [{ rank: 1, userId: "u-2", name: "Rohan", points: 40 }] },
  }, "weekly");
  assert.equal(memberOut.includes("Rohan (you)"), true);

  // Stale-response protection test
  let resolvers = [];
  const ctx = {
    S: { lb: "all" },
    API: { lbLoading: false, lbError: null, lbReqId: 0, leaderboard: { period: "all", entries: [] } },
    go: () => {},
    fetch: () => new Promise((resolve) => resolvers.push(resolve)),
  };
  vm.runInNewContext(apiLbSrc, ctx);
  const p1 = ctx.apiLoadLeaderboard("weekly");
  const p2 = ctx.apiLoadLeaderboard("monthly");
  resolvers[1]({ ok: true, status: 200, json: async () => ({ period: "monthly", entries: [{ rank: 1, userId: "u-m", name: "MonthlyWinner", points: 90 }] }) });
  await p2;
  resolvers[0]({ ok: true, status: 200, json: async () => ({ period: "weekly", entries: [{ rank: 1, userId: "u-w", name: "StaleWeekly", points: 10 }] }) });
  await p1;
  assert.equal(ctx.API.leaderboard.period, "monthly");
  assert.equal(ctx.API.leaderboard.entries[0].name, "MonthlyWinner");
});

test("Community API: rewards catalog, redemptions history & redeem RPC (mocked)", async () => {
  const prevUrl = process.env.SUPABASE_URL;
  const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const prevFetch = global.fetch;
  process.env.SUPABASE_URL = "https://example.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "sb_secret_test";

  let rewardsMode = "ok";
  let redeemMode = "ok";
  let redemptionUrls = [];
  let rpcCalls = [];

  global.fetch = async (url, opts = {}) => {
    const u = String(url);
    if (u.includes("/rest/v1/community_rewards")) {
      if (rewardsMode === "fail") return { status: 500, ok: false, json: async () => ({ message: "db err" }), text: async () => "db err" };
      if (rewardsMode === "empty") return { status: 200, ok: true, json: async () => [] };
      return { status: 200, ok: true, json: async () => [{ id: 1, title: "10% Course Coupon", description: "Discount", point_cost: 100, stock: 5 }] };
    }
    if (u.includes("/rest/v1/community_reward_redemptions")) {
      redemptionUrls.push(u);
      return { status: 200, ok: true, json: async () => [{ id: 9, reward_id: 1, points_spent: 100, reference_code: "RWD-ABC", status: "issued", created_at: "2026-12-22T00:00:00Z", community_rewards: { title: "10% Course Coupon" } }] };
    }
    if (u.includes("/rest/v1/rpc/community_redeem_reward")) {
      const body = opts.body ? JSON.parse(opts.body) : {};
      rpcCalls.push(body);
      if (redeemMode === "insufficient") return { status: 400, ok: false, json: async () => ({ message: "Insufficient points" }), text: async () => "Insufficient points" };
      if (redeemMode === "fail") return { status: 500, ok: false, json: async () => ({ message: "pg internal" }), text: async () => "pg internal" };
      return { status: 200, ok: true, json: async () => ({ ok: true, reference_code: "RWD-XYZ", balance: 100 }), text: async () => JSON.stringify({ ok: true, reference_code: "RWD-XYZ", balance: 100 }) };
    }
    if (u.includes("/rest/v1/roshani_users")) {
      const payload = JSON.stringify([{ id: "u-test", role: "student", status: "Active", verified: true, token_version: 0 }]);
      return { status: 200, ok: true, json: async () => JSON.parse(payload), text: async () => payload };
    }
    if (u.includes("/rest/v1/roshani_store")) {
      const payload = JSON.stringify([{ data: { users: [{ id: "u-test", role: "student", status: "Active", verified: true, tokenVersion: 0 }] } }]);
      return { status: 200, ok: true, json: async () => JSON.parse(payload), text: async () => payload };
    }
    if (u.includes("/rest/v1/rpc/")) {
      const payload = JSON.stringify({ applied: true, new_version: "1" });
      return { status: 200, ok: true, json: async () => ({ applied: true, new_version: "1" }), text: async () => payload };
    }
    return { status: 200, ok: true, json: async () => ({}), text: async () => "{}" };
  };

  const { signToken, buildSessionClaims } = require("../api/_lib/auth");
  const token = signToken(buildSessionClaims({ id: "u-test", role: "student" }));
  const { Readable } = require("node:stream");
  const makePost = (payload, cookie = `rt_session=${token}`) => {
    const req = Readable.from([Buffer.from(JSON.stringify(payload))]);
    req.method = "POST";
    req.url = "/api/community";
    req.socket = { remoteAddress: "10.0.0.217" };
    req.headers = { host: "localhost:4000", origin: "http://localhost:4000" };
    if (cookie) req.headers.cookie = cookie;
    return req;
  };

  try {
    // Catalog: guest ok, empty ok, DB failure -> 502
    const gCat = createMockRes();
    await handler({ method: "GET", url: "/api/community?resource=rewards", headers: {} }, gCat);
    assert.equal(gCat.statusCode, 200);
    assert.equal(gCat.json().rewards.length, 1);

    rewardsMode = "empty";
    const eCat = createMockRes();
    await handler({ method: "GET", url: "/api/community?resource=rewards", headers: {} }, eCat);
    assert.equal(eCat.statusCode, 200);
    assert.deepEqual(eCat.json().rewards, []);

    rewardsMode = "fail";
    const fCat = createMockRes();
    await handler({ method: "GET", url: "/api/community?resource=rewards", headers: {} }, fCat);
    assert.equal(fCat.statusCode, 502);
    rewardsMode = "ok";

    // History: guest -> 401, member -> own userId only
    const gHist = createMockRes();
    await handler({ method: "GET", url: "/api/community?resource=redemptions", headers: {} }, gHist);
    assert.equal(gHist.statusCode, 401);

    const mHist = createMockRes();
    await handler({ method: "GET", url: "/api/community?resource=redemptions&userId=u-other", headers: { cookie: `rt_session=${token}` } }, mHist);
    assert.equal(mHist.statusCode, 200);
    assert.equal(redemptionUrls[0].includes("user_id=eq.u-test"), true);
    assert.equal(redemptionUrls[0].includes("u-other"), false);

    // Redeem: guest -> 401, invalid rewardId/clientRequestId -> 400 (no RPC), valid -> 200 with verified userId
    const gRed = createMockRes();
    await handler(makePost({ action: "redeem", rewardId: 1, clientRequestId: "rwd-test-req-0001" }, null), gRed);
    assert.equal(gRed.statusCode, 401);

    const badId = createMockRes();
    await handler(makePost({ action: "redeem", rewardId: 0, clientRequestId: "rwd-test-req-0001" }), badId);
    assert.equal(badId.statusCode, 400);
    assert.equal(rpcCalls.length, 0);

    const badReqId = createMockRes();
    await handler(makePost({ action: "redeem", rewardId: 1, clientRequestId: "bad" }), badReqId);
    assert.equal(badReqId.statusCode, 400);
    assert.equal(rpcCalls.length, 0);

    const okRed = createMockRes();
    await handler(makePost({ action: "redeem", rewardId: 1, userId: "u-spoof", clientRequestId: "rwd-test-req-0001" }), okRed);
    assert.equal(okRed.statusCode, 200);
    assert.equal(rpcCalls[0].p_user_id, "u-test");
    assert.equal(rpcCalls[0].p_client_request_id, "rwd-test-req-0001");
    assert.equal(okRed.json().reference_code, "RWD-XYZ");

    // Idempotent retry & conflict
    const retryRed = createMockRes();
    await handler(makePost({ action: "redeem", rewardId: 1, clientRequestId: "rwd-test-req-0001" }), retryRed);
    assert.equal(retryRed.statusCode, 200);
    assert.equal(retryRed.json().reference_code, "RWD-XYZ");

    redeemMode = "insufficient";
    const insRed = createMockRes();
    await handler(makePost({ action: "redeem", rewardId: 1, clientRequestId: "rwd-test-req-0002" }), insRed);
    assert.equal(insRed.statusCode, 400);

    redeemMode = "fail";
    const failRed = createMockRes();
    await handler(makePost({ action: "redeem", rewardId: 1, clientRequestId: "rwd-test-req-0003" }), failRed);
    assert.equal(failRed.statusCode, 502);
    assert.equal(JSON.stringify(failRed.json()).includes("pg internal"), false);
  } finally {
    global.fetch = prevFetch;
    if (prevUrl !== undefined) process.env.SUPABASE_URL = prevUrl; else delete process.env.SUPABASE_URL;
    if (prevKey !== undefined) process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey; else delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  }
});

test("Community UI: Rewards() states, no demo fallback & apiRedeemReward() sync", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const vm = require("node:vm");
  const html = fs.readFileSync(path.join(__dirname, "..", "js", "community.js"), "utf8");

  const rStart = html.indexOf("function Rewards(){");
  const rEnd = html.indexOf("function Lb(){", rStart);
  assert.ok(rStart !== -1 && rEnd !== -1, "Rewards() should exist");
  const rSrc = html.slice(rStart, rEnd);
  assert.equal(rSrc.includes("RW"), false);
  assert.equal(rSrc.includes("A.redeem"), false);
  assert.equal(rSrc.includes("S.red"), false);

  const renderRw = (apiState) => {
    const ctx = {
      API: {
        rwLoading: false,
        rwError: null,
        rewards: [{ id: 1, title: "Coupon", description: "10% off", point_cost: 100, stock: 2 }],
        redLoading: false,
        redError: null,
        redemptions: [],
        rwRedeemingId: null,
        rwLastResult: null,
        authState: "member",
        me: { userId: "u-1", balance: 150 },
        ...apiState,
      },
      esc: (s) => String(s ?? ""),
    };
    vm.runInNewContext(`${rSrc}\nthis.__out = Rewards();`, ctx);
    return ctx.__out;
  };

  assert.equal(renderRw({ rwLoading: true }).includes("Loading rewards"), true);
  assert.equal(renderRw({ rwError: "HTTP 502" }).includes("Could not load rewards"), true);
  assert.equal(renderRw({ rewards: [] }).includes("No rewards available"), true);
  assert.equal(renderRw({ rwRedeemingId: 1 }).includes("disabled onclick=\"apiRedeemReward(1)\""), true);
  assert.equal(renderRw({ redError: "HTTP 502" }).includes("Could not load redemption history"), true);
  assert.equal(renderRw({ authState: "guest", me: null }).includes("Sign in to redeem"), true);
  assert.equal(html.includes("await Promise.all([apiLoadSession(),apiLoadRewards()])"), true);
});

test("Community UI: apiRedeemReward() reuses clientRequestId on retry and holds lock until refresh completes", async () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const vm = require("node:vm");
  const html = fs.readFileSync(path.join(__dirname, "..", "js", "community.js"), "utf8");
  const fnStart = html.indexOf("async function apiRedeemReward(");
  const fnEnd = html.indexOf("async function apiLoadLeaderboard(", fnStart);
  assert.ok(fnStart !== -1 && fnEnd !== -1);
  const fnSrc = html.slice(fnStart, fnEnd);

  let sentBodies = [];
  let failNext = true;
  let releaseRefresh;
  const ctx = {
    API: { authState: "member", me: { userId: "u-1", balance: 200 }, rwRedeemingId: null, rwPendingReq: null, rwLastResult: null },
    esc: (s) => String(s ?? ""),
    toast: () => {},
    renderAcct: () => {},
    go: () => {},
    apiLoadSession: () => new Promise((r) => { releaseRefresh = r; }),
    apiLoadRewards: async () => {},
    fetch: async (_url, opts) => {
      sentBodies.push(JSON.parse(opts.body));
      if (failNext) { failNext = false; throw new Error("network"); }
      return { ok: true, status: 200, json: async () => ({ ok: true, reference_code: "RWD-123", balance: 100 }) };
    },
  };
  vm.runInNewContext(fnSrc, ctx);

  // 1. Network failure releases lock but preserves rwPendingReq
  await ctx.apiRedeemReward(1);
  assert.equal(ctx.API.rwRedeemingId, null);
  assert.ok(ctx.API.rwPendingReq && ctx.API.rwPendingReq.rewardId === 1);
  const firstReqId = ctx.API.rwPendingReq.clientRequestId;

  // 2. Retry same reward reuses clientRequestId and holds lock until refresh completes
  const p2 = ctx.apiRedeemReward(1);
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(sentBodies[1].clientRequestId, firstReqId);
  assert.equal(ctx.API.rwRedeemingId, 1);
  releaseRefresh();
  await p2;
  assert.equal(ctx.API.rwRedeemingId, null);
  assert.equal(ctx.API.rwPendingReq, null);
  assert.equal(ctx.API.rwLastResult.reference_code, "RWD-123");
});

test("Community migration: drops legacy 2-arg community_redeem_reward and preserves 3-arg signature", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const sql = fs.readFileSync(
    path.join(__dirname, "..", "supabase", "migrations", "20261222150000_community_redeem_drop_legacy_sig.sql"),
    "utf8"
  );
  assert.equal(sql.includes("drop function if exists public.community_redeem_reward(text, bigint);"), true);
  assert.equal(sql.includes("grant execute on function public.community_redeem_reward(text, bigint, text) to service_role;"), true);
});

test("Community API: filters development seed quizzes and rewards while preserving real records (mocked)", async () => {
  const prevUrl = process.env.SUPABASE_URL;
  const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const prevFetch = global.fetch;
  process.env.SUPABASE_URL = "https://example.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "sb_secret_test";

  global.fetch = async (url) => {
    const u = String(url);
    if (u.includes("/rest/v1/community_quizzes")) {
      return {
        status: 200,
        ok: true,
        json: async () => [
          { id: 3, title: "[DEV TEST] CAD Basics (DEV-SEED-2026-STEP5)", category: "CAD", difficulty: "easy", community_quiz_questions: [] },
          { id: 4, title: "AutoCAD Fundamentals", category: "CAD", difficulty: "easy", community_quiz_questions: [] },
        ],
      };
    }
    if (u.includes("/rest/v1/community_rewards")) {
      return {
        status: 200,
        ok: true,
        json: async () => [
          { id: 2, title: "[DEV TEST] Sample Study Voucher", description: "DEV-SEED-2026-STEP5", point_cost: 50, stock: 3 },
          { id: 5, title: "10% Course Discount", description: "Valid on CAD courses", point_cost: 200, stock: 10 },
        ],
      };
    }
    return { status: 200, ok: true, json: async () => ({}) };
  };

  try {
    const qzRes = createMockRes();
    await handler({ method: "GET", url: "/api/community?resource=quizzes", headers: {} }, qzRes);
    assert.equal(qzRes.statusCode, 200);
    assert.equal(qzRes.json().quizzes.length, 1);
    assert.equal(qzRes.json().quizzes[0].id, 4);

    const rwRes = createMockRes();
    await handler({ method: "GET", url: "/api/community?resource=rewards", headers: {} }, rwRes);
    assert.equal(rwRes.statusCode, 200);
    assert.equal(rwRes.json().rewards.length, 1);
    assert.equal(rwRes.json().rewards[0].id, 5);
  } finally {
    global.fetch = prevFetch;
    if (prevUrl !== undefined) process.env.SUPABASE_URL = prevUrl; else delete process.env.SUPABASE_URL;
    if (prevKey !== undefined) process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey; else delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  }
});
