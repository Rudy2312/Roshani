"use strict";

const { describe, it, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

// Isolate test environment BEFORE requiring server.js / store.js
const TEMP_DB = path.join(os.tmpdir(), `roshani-sec-test-${process.pid}.json`);
process.env.ROSHANI_LOCAL_ONLY = "1";
process.env.ROSHANI_DB_PATH = TEMP_DB;
process.env.AUTH_SECRET = "test-only-auth-secret-32-chars-minimum!!";
process.env.GOOGLE_CLIENT_ID = "test-google-client-id";
process.env.GOOGLE_CLIENT_SECRET = "test-google-client-secret";
delete process.env.SUPABASE_URL;
delete process.env.NEXT_PUBLIC_SUPABASE_URL;
delete process.env.SUPABASE_PUBLISHABLE_KEY;
delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
delete process.env.SUPABASE_ANON_KEY;
delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
delete process.env.SUPABASE_SECRET_KEY;
delete process.env.SUPABASE_SERVICE_ROLE_KEY;

const server = require("../server");
const crypto = require("node:crypto");
const { signToken, verifyToken } = require("../api/_lib/auth");
const { resetRateLimits } = require("../api/_lib/security");

let baseUrl = "";

async function request(urlPath, options = {}) {
  const res = await fetch(`${baseUrl}${urlPath}`, {
    redirect: "manual",
    ...options,
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // non-JSON response
  }
  return { status: res.status, headers: res.headers, text, json };
}

function extractCookie(headers, name) {
  const raw = headers.get("set-cookie") || "";
  const match = new RegExp(`${name}=([^;]+)`).exec(raw);
  return match ? `${name}=${match[1]}` : "";
}

async function signupVerifyAndLogin({ name, email, role = "student", password = "Password123!" }) {
  const res = await request("/api/auth", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "signup",
      name,
      email,
      role,
      password,
      confirmPassword: password,
      agreed: true,
    }),
  });
  assert.equal(res.status, 201);
  assert.equal(extractCookie(res.headers, "rt_session"), "");

  const prevUrl = process.env.SUPABASE_URL;
  const prevPub = process.env.SUPABASE_PUBLISHABLE_KEY;
  const origFetch = global.fetch;
  process.env.SUPABASE_URL = "https://mock.supabase.test";
  process.env.SUPABASE_PUBLISHABLE_KEY = "sb_publishable_sec_test_key";
  global.fetch = async (url, opts) => {
    if (String(url) === "https://mock.supabase.test/auth/v1/user") {
      return new Response(
        JSON.stringify({ id: "supa-sec-helper", email, email_confirmed_at: new Date().toISOString() }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }
    return origFetch(url, opts);
  };
  try {
    const vRes = await request("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "complete-email-verification", accessToken: "mock-verified-jwt" }),
    });
    assert.equal(vRes.status, 200);
  } finally {
    global.fetch = origFetch;
    if (prevUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = prevUrl;
    if (prevPub === undefined) delete process.env.SUPABASE_PUBLISHABLE_KEY;
    else process.env.SUPABASE_PUBLISHABLE_KEY = prevPub;
  }

  const loginRes = await request("/api/auth", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "login", email, password }),
  });
  assert.equal(loginRes.status, 200);
  const cookie = extractCookie(loginRes.headers, "rt_session");
  assert.ok(cookie);
  return cookie;
}

describe("Roshani Node.js Backend Security & API Suite", () => {
  before(async () => {
    await new Promise((resolve) => {
      server.listen(0, "127.0.0.1", () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    try { fs.unlinkSync(TEMP_DB); } catch {}
  });

  beforeEach(() => {
    resetRateLimits();
  });

  it("returns a retryable error without replacing an unreadable account store or clearing the session", async () => {
    const saved = fs.existsSync(TEMP_DB) ? fs.readFileSync(TEMP_DB) : null;
    const cookie = "rt_session=" + signToken({ uid: "sample", type: "session" });
    try {
      fs.writeFileSync(TEMP_DB, "{");
      const response = await request("/api/profile", { headers: { Cookie: cookie } });
      assert.equal(response.status, 503);
      assert.equal(response.headers.get("set-cookie"), null);
      assert.equal(fs.readFileSync(TEMP_DB, "utf8"), "{");
    } finally {
      if (saved) fs.writeFileSync(TEMP_DB, saved);
      else fs.unlinkSync(TEMP_DB);
    }
  });

  it("sets strict security headers on HTML and API responses", async () => {
    const htmlRes = await request("/");
    assert.equal(htmlRes.status, 200);
    assert.equal(htmlRes.headers.get("x-content-type-options"), "nosniff");
    assert.equal(htmlRes.headers.get("x-frame-options"), "DENY");
    assert.equal(htmlRes.headers.get("referrer-policy"), "strict-origin-when-cross-origin");
    assert.equal(htmlRes.headers.get("cross-origin-opener-policy"), "same-origin");
    assert.match(htmlRes.headers.get("content-security-policy") || "", /frame-ancestors 'none'/);

    const apiRes = await request("/api/health");
    assert.equal(apiRes.status, 200);
    assert.equal(apiRes.json.ok, true);
    assert.equal(apiRes.headers.get("cache-control"), "no-store");
    assert.equal(apiRes.headers.get("content-security-policy"), "default-src 'none'; frame-ancestors 'none'");
  });

  it("blocks access to sensitive files, dotfiles, internal directories, and path traversal", async () => {
    const blockedStaticPaths = [
      "/.env",
      "/.gitignore",
      "/.git/config",
      "/package.json",
      "/package-lock.json",
      "/server.js",
      "/vercel.json",
      "/data/db.json",
      "/scripts/build.js",
      "/supabase/schema.sql",
      "/..%2F..%2Fetc%2Fpasswd",
      "/assets/..%2F.env",
      "/data%5cdb.json",
      "/%5c.env",
      "/api%5c_lib%5cauth.js",
      "/./data/db.json",
      "/./package.json",
      "//package.json",
    ];
    for (const p of blockedStaticPaths) {
      const res = await request(p);
      assert.equal(res.status, 403, `Expected 403 for ${p}, got ${res.status}`);
    }

    assert.equal((await request("/profile-review.txt")).status, 404);
    assert.equal((await request("/missing-fixture.css")).status, 404);
    for (const route of ["/blogs/sample-article", "/courses/sample-course", "/dashboard/student/", "/verify/EXAMPLE", "/community.html"]) {
      assert.equal((await request(route)).status, 200, route);
    }

    const internalApi = await request("/api/_lib/auth.js");
    assert.equal(internalApi.status, 404);

    const malformed = await request("/%E0%A4%A");
    assert.equal(malformed.status, 400);

    const badMethod = await request("/index.html", { method: "POST" });
    assert.equal(badMethod.status, 405);
  });

  it("prevents privilege escalation on signup, omits secret tokens, and refuses sessions before verification", async () => {
    const res = await request("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "signup",
        name: "Test Student",
        email: "newstudent@example.com",
        role: "admin", // Attempt privilege escalation
        password: "StrongPassword123!",
        confirmPassword: "StrongPassword123!",
        agreed: true,
      }),
    });
    assert.equal(res.status, 201);
    assert.equal(res.json.user.role, "student");
    assert.equal(res.json.user.verified, false);
    assert.equal(res.json.requiresEmailVerification, true);
    assert.equal(res.json.verificationCode, undefined);
    const setCookie = res.headers.get("set-cookie") || "";
    assert.equal(setCookie.includes("rt_session="), false, "Must not issue rt_session prior to email verification");

    // Unverified login must be rejected
    const unverifiedLogin = await request("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "login",
        email: "newstudent@example.com",
        password: "StrongPassword123!",
      }),
    });
    assert.equal(unverifiedLogin.status, 403);
    assert.equal(unverifiedLogin.json.needsEmailVerification, true);

    // Crafted unverified session tokens must be rejected by all protected APIs
    const unverifiedToken = signToken(
      {
        uid: res.json.user.id,
        role: "student",
        email: "newstudent@example.com",
        name: "Test Student",
        verified: false,
        type: "session",
        tv: 0,
      },
      600
    );
    assert.equal((await request("/api/lms", { headers: { Cookie: `rt_session=${unverifiedToken}` } })).status, 401);
    assert.equal((await request("/api/profile", { headers: { Cookie: `rt_session=${unverifiedToken}` } })).status, 401);

    const facultySignupAttempt = await request("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "signup",
        name: "Attempted Faculty",
        email: "self.faculty@example.com",
        role: "faculty",
        password: "StrongPassword123!",
        confirmPassword: "StrongPassword123!",
        agreed: true,
      }),
    });
    assert.equal(facultySignupAttempt.status, 201);
    assert.equal(facultySignupAttempt.json.user.role, "student");
  });

  it("rejects pending2fa tokens on authenticated endpoints (prevents 2FA bypass)", async () => {
    const pendingToken = signToken(
      { uid: "usr-admin-1", role: "admin", type: "pending2fa", pending2fa: true },
      600
    );

    const authCheck = await request("/api/auth", {
      headers: { Authorization: `Bearer ${pendingToken}` },
    });
    assert.equal(authCheck.status, 200);
    assert.equal(authCheck.json.authenticated, false);

    const adminCheck = await request("/api/admin", {
      headers: { Cookie: `rt_session=${pendingToken}` },
    });
    assert.equal(adminCheck.status, 403);

    const profileCheck = await request("/api/profile", {
      headers: { Authorization: `Bearer ${pendingToken}` },
    });
    assert.equal(profileCheck.status, 401);

    // Token verification edge cases: extra dot segments and missing exp
    const validSession = signToken({ uid: "usr-admin-1", role: "admin", type: "session" }, 60);
    assert.equal(verifyToken(`${validSession}.extra`), null);

    const noExpPayload = Buffer.from(JSON.stringify({ uid: "usr-admin-1", type: "session" })).toString("base64url");
    const noExpSig = crypto.createHmac("sha256", process.env.AUTH_SECRET).update(noExpPayload).digest("base64url");
    assert.equal(verifyToken(`${noExpPayload}.${noExpSig}`), null);
  });

  it("does not leak resetCode in forgot-password response", async () => {
    const prevEnv = { ...process.env };
    try {
      delete process.env.SUPABASE_URL;
      delete process.env.NEXT_PUBLIC_SUPABASE_URL;
      delete process.env.SUPABASE_PUBLISHABLE_KEY;
      delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
      delete process.env.SUPABASE_ANON_KEY;
      delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      delete process.env.SUPABASE_SECRET_KEY;
      delete process.env.SUPABASE_SERVICE_ROLE_KEY;

      const res = await request("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "forgot-password",
          email: "admin@roshani.net",
        }),
      });
      assert.equal(res.status, 200);
      assert.equal(res.json.resetCode, undefined);
    } finally {
      process.env = prevEnv;
    }
  });

  it("enforces per-account lockout after 5 failed login attempts", async () => {
    for (let i = 0; i < 5; i++) {
      const fail = await request("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "login",
          email: "student@roshani.net",
          password: "WrongPassword!",
        }),
      });
      assert.equal(fail.status, 401);
    }

    const locked = await request("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "login",
        email: "student@roshani.net",
        password: "Student@2026",
      }),
    });
    assert.equal(locked.status, 429);
    assert.match(locked.json.error, /locked/i);
  });

  it("enforces IP rate limiting on sensitive endpoints", async () => {
    let lastStatus = 0;
    for (let i = 0; i < 12; i++) {
      const res = await request("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "general",
          data: { email: "visitor@example.com", name: "Visitor", message: "Hello" },
        }),
      });
      lastStatus = res.status;
    }
    assert.equal(lastStatus, 429);
  });

  it("blocks cross-origin CSRF requests via Origin and Sec-Fetch-Site checks", async () => {
    const csrfOrigin = await request("/api/enquiries", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "https://attacker.example",
      },
      body: JSON.stringify({
        type: "general",
        data: { email: "victim@example.com" },
      }),
    });
    assert.equal(csrfOrigin.status, 403);

    const csrfFetchSite = await request("/api/auth", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Sec-Fetch-Site": "cross-site",
      },
      body: JSON.stringify({ action: "logout" }),
    });
    assert.equal(csrfFetchSite.status, 403);
  });

  it("blocks prototype pollution, oversized payloads, and javascript: URL injection", async () => {
    // Prototype pollution attempt
    const protoRes = await request("/api/enquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: '{"__proto__":{"polluted":true},"constructor":{"prototype":{"pwned":true}},"type":"general","data":{"email":"safe@example.com","extraField":"ignored"}}',
    });
    assert.equal(protoRes.status, 201);
    assert.equal(({}).polluted, undefined);
    assert.equal(({}).pwned, undefined);
    assert.equal(protoRes.json.enquiry.data.extraField, undefined);

    // Oversized payload (>32KB on /api/enquiries)
    const bigRes = await request("/api/enquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "general",
        data: { email: "big@example.com", message: "A".repeat(40 * 1024) },
      }),
    });
    assert.equal(bigRes.status, 413);

    // Log in as faculty and test blog sourceLinks sanitization
    const loginRes = await request("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "login",
        email: "faculty@roshani.net",
        password: "Faculty@2026",
      }),
    });
    assert.equal(loginRes.status, 200);
    const cookie = extractCookie(loginRes.headers, "rt_session");

    const blogRes = await request("/api/blogs", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookie,
      },
      body: JSON.stringify({
        title: "Security Hardening Test Article",
        excerpt: "Testing URL sanitization and XSS prevention in blog submissions.",
        content: "This is a sufficiently long article body for testing security sanitization in the Roshani Technologies backend.",
        status: "Draft",
        sourceLinks: ["javascript:alert(1)", "data:text/html,<script>alert(1)</script>", "https://example.com/cad"],
      }),
    });
    assert.equal(blogRes.status, 201);
    assert.deepEqual(blogRes.json.article.sourceLinks, ["https://example.com/cad"]);
  });

  it("revokes old sessions immediately when password changes or admin suspends user", async () => {
    const loginRes = await request("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "login",
        email: "faculty@roshani.net",
        password: "Faculty@2026",
      }),
    });
    assert.equal(loginRes.status, 200);
    const oldCookie = extractCookie(loginRes.headers, "rt_session");

    const pwRes = await request("/api/profile", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: oldCookie,
      },
      body: JSON.stringify({
        action: "change-password",
        currentPassword: "Faculty@2026",
        newPassword: "FacultyNew@2026",
      }),
    });
    assert.equal(pwRes.status, 200);
    const newCookie = extractCookie(pwRes.headers, "rt_session");
    assert.ok(newCookie);

    // Old cookie must now be rejected
    const oldCheck = await request("/api/profile", {
      headers: { Cookie: oldCookie },
    });
    assert.equal(oldCheck.status, 401);

    // New cookie must still work
    const newCheck = await request("/api/profile", {
      headers: { Cookie: newCookie },
    });
    assert.equal(newCheck.status, 200);
  });

  it("enforces OAuth state validation, signs Google users in directly without OTP, and rejects sessions for missing users", async () => {
    const initRes = await request("/api/auth?provider=google");
    assert.equal(initRes.status, 302);
    const location = initRes.headers.get("location") || "";
    const stateMatch = /state=([a-f0-9]{64})/.exec(location);
    assert.ok(stateMatch, "Expected 64-hex state parameter on Google redirect");
    const oauthCookie = initRes.headers.get("set-cookie") || "";
    assert.match(oauthCookie, /rt_oauth_state=/);
    assert.match(oauthCookie, /Path=\//i);
    const stateCookie = extractCookie(initRes.headers, "rt_oauth_state");

    const deniedRes = await request("/api/auth/google/callback?error=access_denied");
    assert.equal(deniedRes.status, 302);
    assert.equal(deniedRes.headers.get("location"), "/login?oauth_error=access_denied");

    const badCallback = await request("/api/auth/google/callback?code=fake&state=wrongstate");
    assert.equal(badCallback.status, 302);
    assert.equal(badCallback.headers.get("location"), "/login?oauth_error=invalid_state");

    const profile = { sub: "test-google-subject", email_verified: true, email: "oauth.student@example.com", name: "OAuth Student" };
    const origFetch = global.fetch;
    global.fetch = async (url, opts) => {
      const target = String(url);
      if (target === "https://oauth2.googleapis.com/token") {
        return new Response(JSON.stringify({ access_token: "mock-google-token" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (target === "https://www.googleapis.com/oauth2/v3/userinfo") {
        return new Response(JSON.stringify(profile), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      return origFetch(url, opts);
    };

    try {
      const okCallback = await request(
        `/api/auth/google/callback?code=mock-auth-code&state=${encodeURIComponent(stateMatch[1])}`,
        { headers: { Cookie: stateCookie } }
      );
      assert.equal(okCallback.status, 302);
      assert.equal(okCallback.headers.get("location"), "/dashboard/student/");
      const sessionCookie = extractCookie(okCallback.headers, "rt_session");
      assert.ok(sessionCookie, "Expected rt_session cookie directly from Google OAuth callback");

      const meRes = await request("/api/auth", { headers: { Cookie: sessionCookie } });
      assert.equal(meRes.status, 200);
      assert.equal(meRes.json.authenticated, true);
      assert.equal(meRes.json.user.email, "oauth.student@example.com");

      // Student dashboard APIs allowed, admin APIs denied
      assert.equal((await request("/api/lms", { headers: { Cookie: sessionCookie } })).status, 200);
      assert.equal((await request("/api/admin", { headers: { Cookie: sessionCookie } })).status, 403);

      async function signInWithGoogle(cookie = "", link = false) {
        const start = await request("/api/auth?provider=google" + (link ? "&link=1" : ""), { headers: { Cookie: cookie } });
        assert.equal(start.status, 302);
        const state = new URL(start.headers.get("location")).searchParams.get("state");
        const intent = extractCookie(start.headers, "rt_oauth_state");
        return request("/api/auth/google/callback?code=mock&state=" + encodeURIComponent(state), {
          headers: { Cookie: [cookie, intent].filter(Boolean).join("; ") },
        });
      }
      profile.email = "changed@example.com";
      const returning = await signInWithGoogle();
      const returningSession = await request("/api/auth", { headers: { Cookie: extractCookie(returning.headers, "rt_session") } });
      assert.equal(returningSession.json.user.id, meRes.json.user.id);
      profile.email_verified = false;
      const unverifiedProfile = await signInWithGoogle();
      assert.equal(extractCookie(unverifiedProfile.headers, "rt_session"), "");
      profile.email_verified = true;
      profile.sub = "different-google-subject";
      profile.email = "admin@roshani.net";
      const collision = await signInWithGoogle();
      assert.equal(collision.headers.get("location"), "/dashboard/admin/");
      assert.ok(extractCookie(collision.headers, "rt_session"));
      profile.sub = "link-member-google-subject";
      profile.email = "link-member@example.com";
      const passwordSession = await signupVerifyAndLogin({ email: profile.email, name: "Link Member" });
      const linked = await signInWithGoogle(passwordSession, true);
      assert.equal(linked.headers.get("location"), "/dashboard/student/");
      const linkedUser = await request("/api/auth", { headers: { Cookie: passwordSession } });
      assert.equal(linkedUser.json.user.googleLinked, true);

      // Simulate a separate serverless lambda whose local DB copy doesn't have the OAuth user yet
      const hydratedCookie = `rt_session=${signToken(
        {
          uid: "usr-isolated-google",
          role: "student",
          email: "isolated.google@example.com",
          name: "Isolated Google User",
          verified: true,
          authProvider: "google",
          type: "session",
          tv: 0,
        },
        300
      )}`;
      const hydratedRes = await request("/api/auth", {
        headers: { Cookie: hydratedCookie },
      });
      assert.equal(hydratedRes.status, 200);
      assert.equal(hydratedRes.json.authenticated, false);
      assert.equal(hydratedRes.json.user, null);

      const hydratedLms = await request("/api/lms", {
        headers: { Cookie: hydratedCookie },
      });
      assert.equal(hydratedLms.status, 401);
    } finally {
      global.fetch = origFetch;
    }
  });

  it("enforces /api/lms RBAC, sanitizes meetUrl, syncs enquiries, and persists cross-role workflows", async () => {
    // Unauthenticated rejected
    const unauthLms = await request("/api/lms");
    assert.equal(unauthLms.status, 401);

    // Submit website enquiry with new main-branch fields
    const enqRes = await request("/api/enquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "course",
        data: {
          name: "Rohan Mehta",
          email: "rohan@example.com",
          phone: "9876543210",
          course: "Revit Architecture / Structure / MEP",
          courseSlug: "revit",
          courseCategory: "AEC",
          mode: "Online",
          msg: "Interested in weekend batch",
        },
      }),
    });
    assert.equal(enqRes.status, 201);
    assert.equal(enqRes.json.enquiry.data.courseSlug, "revit");
    assert.equal(enqRes.json.enquiry.data.msg, "Interested in weekend batch");

    // Sign up and verify a fresh student (since student@roshani.net was locked in an earlier test)
    const stuCookie = await signupVerifyAndLogin({
      name: "LMS Student",
      email: "lms.student@example.com",
      role: "student",
      password: "Password123!",
    });

    // Student reads /api/lms
    const stuGet = await request("/api/lms", { headers: { Cookie: stuCookie } });
    assert.equal(stuGet.status, 200);
    assert.ok(Array.isArray(stuGet.json.lms.courses) && stuGet.json.lms.courses.length > 0);
    assert.deepEqual(stuGet.json.enquiries, []); // Student cannot see all website enquiries

    // Student attempts to tamper with portalControls and submit an enrolment
    const stuPut = await request("/api/lms", {
      method: "PUT",
      headers: { "Content-Type": "application/json", Cookie: stuCookie },
      body: JSON.stringify({
        lms: {
          portalControls: { studentPortalEnabled: false }, // Must be ignored for student
          enrolments: [
            {
              id: "enr-test-1",
              studentName: "LMS Student",
              email: "lms.student@example.com",
              course: "Revit Architecture / Structure / MEP",
              requestedAt: "Today",
              status: "Pending",
            },
          ],
        },
      }),
    });
    assert.equal(stuPut.status, 200);
    assert.equal(stuPut.json.lms.portalControls.studentPortalEnabled, true);
    assert.equal(stuPut.json.lms.enrolments.length, 1);

    // Student cannot DELETE /api/lms
    const stuDel = await request("/api/lms", { method: "DELETE", headers: { Cookie: stuCookie } });
    assert.equal(stuDel.status, 403);

    // Admin logs in and sees both the website enquiry and the student's enrolment
    const admLogin = await request("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "login",
        email: "admin@roshani.net",
        password: process.env.ADMIN_PASSWORD || "Roshani@Admin2026",
      }),
    });
    assert.equal(admLogin.status, 200);
    const admCookie = extractCookie(admLogin.headers, "rt_session");

    const admGet = await request("/api/lms", { headers: { Cookie: admCookie } });
    assert.equal(admGet.status, 200);
    assert.ok(admGet.json.enquiries.some((e) => e.data && e.data.email === "rohan@example.com"));
    assert.ok(admGet.json.lms.enrolments.some((e) => e.id === "enr-test-1"));

    // Admin approves enrolment and tests meetUrl sanitization on lectures
    const admPut = await request("/api/lms", {
      method: "PUT",
      headers: { "Content-Type": "application/json", Cookie: admCookie },
      body: JSON.stringify({
        lms: {
          enrolments: [{ ...admGet.json.lms.enrolments[0], status: "Approved" }],
          lectures: [
            {
              id: "lec-1",
              title: "Revit Intro",
              mode: "Online",
              course: "Revit",
              instructor: "Faculty",
              date: "2026-12-10",
              time: "10:00",
              meetUrl: "javascript:alert(1)",
            },
          ],
        },
      }),
    });
    assert.equal(admPut.status, 200);
    assert.equal(admPut.json.lms.lectures[0].meetUrl, "");

    // Student sees approved enrolment
    const stuAfter = await request("/api/lms", { headers: { Cookie: stuCookie } });
    assert.equal(stuAfter.status, 200);
    assert.equal(stuAfter.json.lms.enrolments[0].status, "Approved");

    // Cross-student IDOR & tampering protections in /api/lms
    const stu2Cookie = await signupVerifyAndLogin({
      name: "Other Student",
      email: "lms.student2@example.com",
      role: "student",
      password: "Password123!",
    });

    const stu2Put = await request("/api/lms", {
      method: "PUT",
      headers: { "Content-Type": "application/json", Cookie: stu2Cookie },
      body: JSON.stringify({
        lms: {
          studentProfile: { name: "LMS Student", email: "lms.student@example.com" },
          auditEvents: [],
          quizzes: [],
          enrolments: [
            {
              id: "enr-spoof-1",
              ownerId: "usr-admin-1",
              studentName: "LMS Student",
              email: "lms.student@example.com",
              studentEmail: "lms.student@example.com",
              course: "Revit Architecture / Structure / MEP",
              status: "Approved",
            },
          ],
          submissions: [
            {
              id: "sub-spoof-1",
              student: "Other Student",
              assignment: "A1",
              fileName: "evil.pdf",
              fileDataUrl: "data:image/svg+xml;base64,PHN2Zy8+",
              score: 100,
            },
          ],
        },
      }),
    });
    assert.equal(stu2Put.status, 200);
    assert.equal(stu2Put.json.lms.enrolments.length, 1);
    assert.equal(stu2Put.json.lms.enrolments[0].id, "enr-spoof-1");
    assert.equal(stu2Put.json.lms.enrolments[0].status, "Pending");
    assert.equal(stu2Put.json.lms.enrolments[0].studentEmail, "lms.student2@example.com");
    assert.notEqual(stu2Put.json.lms.enrolments[0].ownerId, "usr-admin-1");
    assert.equal(stu2Put.json.lms.submissions[0].score, null);
    assert.equal(stu2Put.json.lms.submissions[0].fileDataUrl, "");
    assert.ok(stu2Put.json.lms.users.every((u) => u.email === "lms.student2@example.com"));

    // Verify Student 1's enrolment is intact
    const stu1Check = await request("/api/lms", { headers: { Cookie: stuCookie } });
    assert.equal(stu1Check.status, 200);
    assert.equal(stu1Check.json.lms.enrolments.length, 1);
    assert.equal(stu1Check.json.lms.enrolments[0].id, "enr-test-1");

    // Verify blog authorRole spoofing and reverting Published articles are blocked
    const spoofBlog = await request("/api/blogs", {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: stuCookie },
      body: JSON.stringify({
        title: "Role Spoof Attempt Article",
        excerpt: "Testing that non-admin cannot claim Admin authorRole.",
        content: "Sufficiently long engineering content body for testing blog authorization rules and transitions.",
        authorRole: "Admin",
        ownershipConfirmed: true,
      }),
    });
    assert.equal(spoofBlog.status, 201);
    assert.notEqual(spoofBlog.json.article.authorRole, "Admin");

    const pubBlog = await request("/api/blogs", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: admCookie },
      body: JSON.stringify({ id: spoofBlog.json.article.id, status: "Published" }),
    });
    assert.equal(pubBlog.status, 200);

    const revertAttempt = await request("/api/blogs", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: stuCookie },
      body: JSON.stringify({ id: spoofBlog.json.article.id, status: "Draft" }),
    });
    assert.equal(revertAttempt.status, 403);
  });
});
