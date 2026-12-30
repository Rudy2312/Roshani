"use strict";

const { describe, it, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const TEMP_DB = path.join(os.tmpdir(), `roshani-api-test-${process.pid}.json`);
process.env.ROSHANI_LOCAL_ONLY = "1";
process.env.ROSHANI_DB_PATH = TEMP_DB;
process.env.AUTH_SECRET = "test-only-api-auth-secret-32-chars!!";
delete process.env.SUPABASE_URL;
delete process.env.NEXT_PUBLIC_SUPABASE_URL;
delete process.env.SUPABASE_PUBLISHABLE_KEY;
delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
delete process.env.SUPABASE_ANON_KEY;
delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
delete process.env.SUPABASE_SECRET_KEY;
delete process.env.SUPABASE_SERVICE_ROLE_KEY;

const server = require("../server");
const {
  isSupabaseAuthConfigured,
  buildSupabaseAuthHeaders,
  sendPasswordResetOtp,
  verifyPasswordResetOtp,
  sendSignupConfirmationLink,
  resendSignupConfirmationLink,
  verifySignupAccessToken,
  verifySignupTokenHash,
} = require("../api/_lib/supabase-auth");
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

function readDbFile() {
  return JSON.parse(fs.readFileSync(TEMP_DB, "utf8"));
}

describe("Supabase Auth Password Reset Helper Tests (api/_lib/supabase-auth.js)", () => {
  it("detects configuration cleanly and omits non-JWT sb_* keys from Authorization header", () => {
    const prevUrl = process.env.SUPABASE_URL;
    const prevPub = process.env.SUPABASE_PUBLISHABLE_KEY;
    const prevNextAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    try {
      delete process.env.SUPABASE_URL;
      delete process.env.SUPABASE_PUBLISHABLE_KEY;
      delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      assert.equal(isSupabaseAuthConfigured(), false);

      process.env.SUPABASE_URL = "https://mock.supabase.co/";
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiJ9.payload.sig";
      assert.equal(isSupabaseAuthConfigured(), true);

      const pubHeaders = buildSupabaseAuthHeaders("sb_publishable_demo_key");
      assert.equal(pubHeaders.apikey, "sb_publishable_demo_key");
      assert.equal(pubHeaders.Authorization, undefined);

      const jwtHeaders = buildSupabaseAuthHeaders("eyJhbGciOiJIUzI1NiJ9.payload.sig");
      assert.equal(jwtHeaders.apikey, "eyJhbGciOiJIUzI1NiJ9.payload.sig");
      assert.equal(jwtHeaders.Authorization, "Bearer eyJhbGciOiJIUzI1NiJ9.payload.sig");
    } finally {
      if (prevUrl === undefined) delete process.env.SUPABASE_URL;
      else process.env.SUPABASE_URL = prevUrl;
      if (prevPub === undefined) delete process.env.SUPABASE_PUBLISHABLE_KEY;
      else process.env.SUPABASE_PUBLISHABLE_KEY = prevPub;
      if (prevNextAnon === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      else process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = prevNextAnon;
    }
  });

  it("sends reset codes via /auth/v1/recover (when secret present) or /auth/v1/otp and verifies cleanly without logging secrets", async () => {
    const prevUrl = process.env.SUPABASE_URL;
    const prevPub = process.env.SUPABASE_PUBLISHABLE_KEY;
    const prevSec = process.env.SUPABASE_SECRET_KEY;
    const origFetch = global.fetch;
    const origLog = console.log;
    const calls = [];
    const logged = [];

    console.log = (...args) => logged.push(args.join(" "));
    process.env.SUPABASE_URL = "https://mock.supabase.test";
    process.env.SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test_key";
    process.env.SUPABASE_SECRET_KEY = "sb_secret_test_key";

    global.fetch = async (url, opts) => {
      calls.push({ url: String(url), opts });
      if (String(url).endsWith("/auth/v1/verify")) {
        const body = JSON.parse(opts.body);
        if (body.token === "739201" && (body.type === "recovery" || body.type === "email")) {
          return new Response(JSON.stringify({ access_token: "sb-access-jwt" }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        }
        return new Response(JSON.stringify({ error_code: "otp_expired", msg: "Token has expired or is invalid" }), {
          status: 403,
          headers: { "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify({}), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    };

    try {
      // With secretKey: ensures auth user then invokes /auth/v1/recover
      const recRes = await sendPasswordResetOtp("user@example.com", { name: "Test User", role: "student" });
      assert.equal(recRes.ok, true);
      assert.equal(recRes.verifyType, "recovery");
      assert.equal(calls.length, 2);
      assert.equal(calls[0].url, "https://mock.supabase.test/auth/v1/admin/users");
      assert.equal(calls[0].opts.headers.Authorization, undefined);
      assert.equal(calls[1].url, "https://mock.supabase.test/auth/v1/recover");

      const okVerify = await verifyPasswordResetOtp("user@example.com", "739201", "recovery");
      assert.equal(okVerify.ok, true);

      // Without secretKey: falls back to /auth/v1/otp (create_user: true) using publishable/anon key only
      delete process.env.SUPABASE_SECRET_KEY;
      calls.length = 0;
      const otpRes = await sendPasswordResetOtp("user2@example.com", { name: "User 2", role: "student" });
      assert.equal(otpRes.ok, true);
      assert.equal(otpRes.verifyType, "email");
      assert.equal(calls.length, 1);
      assert.equal(calls[0].url, "https://mock.supabase.test/auth/v1/otp");
      assert.equal(JSON.parse(calls[0].opts.body).create_user, true);

      const okEmailVerify = await verifyPasswordResetOtp("user2@example.com", "739201", "email");
      assert.equal(okEmailVerify.ok, true);
      assert.equal(logged.some((l) => l.includes("739201")), false, "Reset code must never appear in console logs");
    } finally {
      global.fetch = origFetch;
      console.log = origLog;
      if (prevUrl === undefined) delete process.env.SUPABASE_URL;
      else process.env.SUPABASE_URL = prevUrl;
      if (prevPub === undefined) delete process.env.SUPABASE_PUBLISHABLE_KEY;
      else process.env.SUPABASE_PUBLISHABLE_KEY = prevPub;
      if (prevSec === undefined) delete process.env.SUPABASE_SECRET_KEY;
      else process.env.SUPABASE_SECRET_KEY = prevSec;
    }
  });
});

async function signupVerifyAndLogin({ name, email, role = "student", password = "Password123!" }) {
  const signup = await request("/api/auth", {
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
  assert.equal(signup.status, 201);
  assert.equal(signup.json.requiresEmailVerification, true);
  assert.equal(signup.json.user.verified, false);
  assert.equal(extractCookie(signup.headers, "rt_session"), "", "Signup must not set session before email confirmation");

  // Unverified user cannot sign in
  const blockedLogin = await request("/api/auth", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "login", email, password }),
  });
  assert.equal(blockedLogin.status, 403);
  assert.equal(blockedLogin.json.needsEmailVerification, true);

  // Verify email link via mocked Supabase Auth GET /auth/v1/user
  const prevUrl = process.env.SUPABASE_URL;
  const prevPub = process.env.SUPABASE_PUBLISHABLE_KEY;
  const origFetch = global.fetch;
  process.env.SUPABASE_URL = "https://mock.supabase.test";
  process.env.SUPABASE_PUBLISHABLE_KEY = "sb_publishable_helper_key";
  global.fetch = async (url, opts) => {
    if (String(url) === "https://mock.supabase.test/auth/v1/user") {
      return new Response(
        JSON.stringify({ id: "supa-helper", email, email_confirmed_at: new Date().toISOString() }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }
    return origFetch(url, opts);
  };
  try {
    const verifyRes = await request("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "complete-email-verification", accessToken: "mock-verified-jwt" }),
    });
    assert.equal(verifyRes.status, 200);
    assert.equal(verifyRes.json.verified, true);
    assert.equal(verifyRes.json.user.verified, true);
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
  return { signup: signup.json, login: loginRes.json, cookie };
}

describe("Auth, Profile, Blogs, Admin & Content API Coverage", () => {
  before(async () => {
    await new Promise((resolve) => {
      server.listen(0, "127.0.0.1", () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  beforeEach(() => {
    delete process.env.SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.SUPABASE_PUBLISHABLE_KEY;
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    delete process.env.SUPABASE_ANON_KEY;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    delete process.env.SUPABASE_SECRET_KEY;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    try { fs.unlinkSync(TEMP_DB); } catch { }
  });

  beforeEach(() => {
    resetRateLimits();
  });

  it("enforces mandatory email confirmation link on signup, blocks unverified access, preserves forgot-password OTP", async () => {
    const prevUrl = process.env.SUPABASE_URL;
    const prevPub = process.env.SUPABASE_PUBLISHABLE_KEY;
    const origFetch = global.fetch;
    const supaCalls = [];

    process.env.SUPABASE_URL = "https://mock.supabase.test";
    process.env.SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test_signup_key";

    global.fetch = async (url, opts) => {
      const target = String(url);
      if (target.startsWith("https://mock.supabase.test/auth/v1/")) {
        const body = opts && opts.body ? JSON.parse(opts.body) : {};
        supaCalls.push({ url: target, method: (opts && opts.method) || "GET", body, headers: opts && opts.headers });

        if (target.startsWith("https://mock.supabase.test/auth/v1/signup")) {
          return new Response(
            JSON.stringify({
              id: "supa-uid-1",
              email: body.email,
              confirmation_sent_at: new Date().toISOString(),
            }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }
        if (target.startsWith("https://mock.supabase.test/auth/v1/resend")) {
          return new Response(JSON.stringify({}), { status: 200, headers: { "Content-Type": "application/json" } });
        }
        if (target === "https://mock.supabase.test/auth/v1/user") {
          const authHeader = (opts && opts.headers && opts.headers.Authorization) || "";
          if (authHeader === "Bearer valid-confirm-jwt") {
            return new Response(
              JSON.stringify({
                id: "supa-uid-1",
                email: "verify@example.com",
                email_confirmed_at: new Date().toISOString(),
              }),
              { status: 200, headers: { "Content-Type": "application/json" } }
            );
          }
          return new Response(JSON.stringify({ error_code: "bad_jwt", msg: "Email link is invalid or has expired" }), {
            status: 401,
            headers: { "Content-Type": "application/json" },
          });
        }
        if (target === "https://mock.supabase.test/auth/v1/verify") {
          if (body.token_hash === "valid-hash-123" && body.type === "signup") {
            return new Response(
              JSON.stringify({
                access_token: "hash-session-jwt",
                user: { id: "supa-uid-hash", email: "verify.hash@example.com", email_confirmed_at: new Date().toISOString() },
              }),
              { status: 200, headers: { "Content-Type": "application/json" } }
            );
          }
          return new Response(JSON.stringify({ error_code: "otp_expired", msg: "Token has expired or is invalid" }), {
            status: 403,
            headers: { "Content-Type": "application/json" },
          });
        }
      }
      return origFetch(url, opts);
    };

    try {
      // 1. Register using Supabase email confirmation link (no OTP, no premature session)
      const signup = await request("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "signup",
          name: "Verify User",
          email: "verify@example.com",
          role: "trainer",
          password: "InitialPassword1!",
          confirmPassword: "InitialPassword1!",
          agreed: true,
        }),
      });
      assert.equal(signup.status, 201);
      assert.equal(signup.json.requiresEmailVerification, true);
      assert.equal(signup.json.user.verified, false);
      assert.equal(signup.json.user.role, "student");
      assert.match(signup.json.message, /almost complete/i);
      assert.equal(extractCookie(signup.headers, "rt_session"), "");

      const signupCall = supaCalls.find((c) => c.url.includes("/auth/v1/signup"));
      assert.ok(signupCall);
      assert.match(signupCall.url, /redirect_to=.*%2Fauth%2Fcallback/);

      // 2. Duplicate signup rejected cleanly (409)
      const dupSignup = await request("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "signup",
          name: "Verify User",
          email: "verify@example.com",
          role: "student",
          password: "InitialPassword1!",
          confirmPassword: "InitialPassword1!",
          agreed: true,
        }),
      });
      assert.equal(dupSignup.status, 409);

      // 3. Unverified user cannot log in or use OTP code verification
      const unverifiedLogin = await request("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "login", email: "verify@example.com", password: "InitialPassword1!" }),
      });
      assert.equal(unverifiedLogin.status, 403);
      assert.equal(unverifiedLogin.json.needsEmailVerification, true);
      assert.equal(extractCookie(unverifiedLogin.headers, "rt_session"), "");

      const codeDisabled = await request("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verify-email", email: "verify@example.com", code: "123456" }),
      });
      assert.equal(codeDisabled.status, 400);

      // 4. Resend confirmation email uses Supabase /auth/v1/resend
      const resend = await request("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "resend-verification", email: "verify@example.com" }),
      });
      assert.equal(resend.status, 200);
      assert.ok(supaCalls.some((c) => c.url.includes("/auth/v1/resend") && c.body.type === "signup"));

      // 5. Expired/invalid confirmation link is rejected gracefully
      const expiredTokenRes = await request("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "complete-email-verification", accessToken: "expired-jwt" }),
      });
      assert.equal(expiredTokenRes.status, 400);

      const expiredHashRes = await request("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "complete-email-verification", tokenHash: "expired-hash", type: "signup" }),
      });
      assert.equal(expiredHashRes.status, 400);

      // 6. Valid confirmation link activates account, preserves role, syncs LMS, and redirects user to sign in
      const verified = await request("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "complete-email-verification", accessToken: "valid-confirm-jwt" }),
      });
      assert.equal(verified.status, 200);
      assert.equal(verified.json.verified, true);
      assert.equal(verified.json.user.verified, true);
      assert.equal(verified.json.user.role, "student");
      assert.equal(verified.json.message, "Email verified successfully! You can now sign in to your Roshani Technologies account.");
      assert.equal(extractCookie(verified.headers, "rt_session"), "");

      const dbAfterVerify = readDbFile();
      const lmsDirUser = dbAfterVerify.lms && dbAfterVerify.lms.users.find((u) => u.email === "verify@example.com");
      if (lmsDirUser) {
        assert.equal(lmsDirUser.role, "Student");
        assert.equal(lmsDirUser.status, "Verified");
      }

      // 7. Token hash confirmation path also works cleanly
      const signup2 = await request("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "signup",
          name: "Hash Verify User",
          email: "verify.hash@example.com",
          role: "guest",
          password: "InitialPassword1!",
          confirmPassword: "InitialPassword1!",
          agreed: true,
        }),
      });
      assert.equal(signup2.status, 201);
      const verified2 = await request("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "complete-email-verification", tokenHash: "valid-hash-123", type: "signup" }),
      });
      assert.equal(verified2.status, 200);
      assert.equal(verified2.json.user.role, "student");
      assert.equal(verified2.json.user.verified, true);
    } finally {
      global.fetch = origFetch;
      if (prevUrl === undefined) delete process.env.SUPABASE_URL;
      else process.env.SUPABASE_URL = prevUrl;
      if (prevPub === undefined) delete process.env.SUPABASE_PUBLISHABLE_KEY;
      else process.env.SUPABASE_PUBLISHABLE_KEY = prevPub;
    }

    // 8. Verified user can sign in and Forgot/Reset password OTP remains intact
    const okLogin = await request("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "login",
        email: "verify@example.com",
        password: "InitialPassword1!",
      }),
    });
    assert.equal(okLogin.status, 200);
    const cookie = extractCookie(okLogin.headers, "rt_session");
    assert.ok(cookie);

    const forgot = await request("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "forgot-password", email: "verify@example.com" }),
    });
    assert.equal(forgot.status, 200);

    const resetCode = readDbFile().users.find((u) => u.email === "verify@example.com").resetToken;
    const reset = await request("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "reset-password",
        email: "verify@example.com",
        code: resetCode,
        newPassword: "UpdatedPassword2!",
      }),
    });
    assert.equal(reset.status, 200);

    const oldSessionCheck = await request("/api/profile", { headers: { Cookie: cookie } });
    assert.equal(oldSessionCheck.status, 401);

    // Production forgot-password without Supabase Auth configured returns 503
    const previousLimiterUrl = process.env.RATE_LIMIT_REDIS_URL;
    const previousLimiterToken = process.env.RATE_LIMIT_REDIS_TOKEN;
    const previousFetch = global.fetch;
    const prevNodeEnv = process.env.NODE_ENV;
    const prevEmailUser = process.env.EMAIL_USER;
    const prevEmailPass = process.env.EMAIL_PASS;
    const storeMod = require("../api/_lib/store");
    const origLoadDb = storeMod.loadDb;
    const { Readable } = require("stream");
    try {
      process.env.NODE_ENV = "production";
      process.env.RATE_LIMIT_REDIS_URL = "https://limiter.example.test";
      process.env.RATE_LIMIT_REDIS_TOKEN = "test";
      global.fetch = async (url) => {
        assert.equal(String(url), "https://limiter.example.test/");
        return Response.json({ result: [1, 60000] });
      };
      delete process.env.EMAIL_USER;
      delete process.env.EMAIL_PASS;
      storeMod.loadDb = async () => ({ users: [], notifications: [], activity: [] });
      delete require.cache[require.resolve("../api/auth")];
      const authHandler = require("../api/auth");
      const req = Readable.from([JSON.stringify({ action: "forgot-password", email: "verify@example.com" })]);
      req.method = "POST";
      req.headers = { "content-type": "application/json", host: "localhost:4000" };
      req.socket = { remoteAddress: "127.0.0.1" };
      let status = 200;
      let responseBody;
      const res = {
        headersSent: false,
        statusCode: 200,
        setHeader() { },
        end(body) { status = this.statusCode; responseBody = JSON.parse(body); },
      };
      await authHandler(req, res);
      assert.equal(status, 503);
      assert.match(responseBody.error, /Password reset email is not configured/);
    } finally {
      global.fetch = previousFetch;
      if (previousLimiterUrl === undefined) delete process.env.RATE_LIMIT_REDIS_URL;
      else process.env.RATE_LIMIT_REDIS_URL = previousLimiterUrl;
      if (previousLimiterToken === undefined) delete process.env.RATE_LIMIT_REDIS_TOKEN;
      else process.env.RATE_LIMIT_REDIS_TOKEN = previousLimiterToken;
      storeMod.loadDb = origLoadDb;
      delete require.cache[require.resolve("../api/auth")];
      if (prevNodeEnv === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = prevNodeEnv;
      if (prevEmailUser === undefined) delete process.env.EMAIL_USER;
      else process.env.EMAIL_USER = prevEmailUser;
      if (prevEmailPass === undefined) delete process.env.EMAIL_PASS;
      else process.env.EMAIL_PASS = prevEmailPass;
    }
  });

  it("logs in directly without OTP and delivers/verifies forgot-password via Supabase Auth", async () => {
    const prevUrl = process.env.SUPABASE_URL;
    const prevPub = process.env.SUPABASE_PUBLISHABLE_KEY;
    const origFetch = global.fetch;
    const supaCalls = [];

    process.env.SUPABASE_URL = "https://mock.supabase.test";
    process.env.SUPABASE_PUBLISHABLE_KEY = "sb_publishable_integration_key";

    global.fetch = async (url, opts) => {
      const target = String(url);
      if (target.startsWith("https://mock.supabase.test/auth/v1/")) {
        const body = opts && opts.body ? JSON.parse(opts.body) : {};
        supaCalls.push({ url: target, body });
        if (target.endsWith("/otp") || target.endsWith("/recover")) {
          return new Response(JSON.stringify({}), { status: 200, headers: { "Content-Type": "application/json" } });
        }
        if (target.endsWith("/verify")) {
          if (body.token === "847291" && body.type === "email") {
            return new Response(JSON.stringify({ access_token: "sb-ok-jwt" }), {
              status: 200,
              headers: { "Content-Type": "application/json" },
            });
          }
          return new Response(JSON.stringify({ error_code: "otp_expired", msg: "Token has expired or is invalid" }), {
            status: 403,
            headers: { "Content-Type": "application/json" },
          });
        }
      }
      return origFetch(url, opts);
    };

    try {
      // 1. Even with Supabase Auth configured, password login signs in directly without OTP
      const userLogin = await request("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "login",
          email: "verify@example.com",
          password: "UpdatedPassword2!",
        }),
      });
      assert.equal(userLogin.status, 200);
      assert.equal(userLogin.json.otpPending, undefined);
      const userCookie = extractCookie(userLogin.headers, "rt_session");
      assert.ok(userCookie);
      assert.equal((await request("/api/lms", { headers: { Cookie: userCookie } })).status, 200);

      // 2. Demo login works directly for Admin
      const admDemo = await request("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "login",
          email: "admin@roshani.net",
          password: process.env.ADMIN_PASSWORD || "Roshani@Admin2026",
        }),
      });
      assert.equal(admDemo.status, 200);
      assert.equal(admDemo.json.otpPending, undefined);
      const admCookie = extractCookie(admDemo.headers, "rt_session");
      assert.equal((await request("/api/admin", { headers: { Cookie: admCookie } })).status, 200);

      // 3. Login OTP endpoints remain disabled
      const otpDisabled = await request("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verify-otp", pendingToken: "x", otp: "123456" }),
      });
      assert.equal(otpDisabled.status, 410);

      // 4. Forgot password triggers Supabase Auth email delivery without storing plaintext resetToken
      const forgotRes = await request("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "forgot-password", email: "verify@example.com" }),
      });
      assert.equal(forgotRes.status, 200);
      assert.equal(supaCalls.length, 1);
      assert.equal(supaCalls[0].url, "https://mock.supabase.test/auth/v1/otp");
      assert.equal(supaCalls[0].body.email, "verify@example.com");

      const userRecord = readDbFile().users.find((u) => u.email === "verify@example.com");
      assert.equal(userRecord.resetDeliveryMethod, "supabase");
      assert.equal(userRecord.resetToken, undefined);

      // Wrong reset code is rejected by Supabase verify check
      const wrongReset = await request("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reset-password",
          email: "verify@example.com",
          code: "000000",
          newPassword: "RecoveredPassword3!",
        }),
      });
      assert.equal(wrongReset.status, 400);

      // Valid Supabase code updates password and revokes existing session
      const resetRes = await request("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reset-password",
          email: "verify@example.com",
          code: "847291",
          newPassword: "RecoveredPassword3!",
        }),
      });
      assert.equal(resetRes.status, 200);
      assert.equal((await request("/api/profile", { headers: { Cookie: userCookie } })).status, 401);

      const newLogin = await request("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "login",
          email: "verify@example.com",
          password: "RecoveredPassword3!",
        }),
      });
      assert.equal(newLogin.status, 200);
    } finally {
      global.fetch = origFetch;
      if (prevUrl === undefined) delete process.env.SUPABASE_URL;
      else process.env.SUPABASE_URL = prevUrl;
      if (prevPub === undefined) delete process.env.SUPABASE_PUBLISHABLE_KEY;
      else process.env.SUPABASE_PUBLISHABLE_KEY = prevPub;
    }
  });

  it("validates profile updates and syncs to LMS directory", async () => {
    const login = await request("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "login",
        email: "faculty@roshani.net",
        password: process.env.FACULTY_PASSWORD || "Faculty@2026",
      }),
    });
    assert.equal(login.status, 200);
    const cookie = extractCookie(login.headers, "rt_session");

    const badName = await request("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ name: "A" }),
    });
    assert.equal(badName.status, 400);

    // Ensure db.lms is persisted before updating profile so directory sync executes
    await request("/api/lms", {
      method: "PUT",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ lms: { facultyProfile: { name: "Roshani Technical Faculty" } } }),
    });

    const goodUpdate = await request("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ name: "Faculty Updated Name", phone: "+91 99999 00000" }),
    });
    assert.equal(goodUpdate.status, 200);
    assert.equal(goodUpdate.json.user.name, "Faculty Updated Name");

    const lmsRes = await request("/api/lms", { headers: { Cookie: cookie } });
    const dirEntry = lmsRes.json.lms.users.find((u) => u.email === "faculty@roshani.net");
    assert.equal(dirEntry.name, "Faculty Updated Name");
    assert.equal(dirEntry.phone, "+91 99999 00000");
  });

  it("enforces blog visibility, PATCH sourceLinks, and DELETE error handling", async () => {
    const { cookie: authorCookie } = await signupVerifyAndLogin({
      name: "Blog Author",
      email: "author@example.com",
      role: "student",
      password: "Password123!",
    });

    const draftRes = await request("/api/blogs", {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: authorCookie },
      body: JSON.stringify({
        title: "Private Draft Engineering Post",
        excerpt: "Draft excerpt for testing visibility.",
        content: "Long enough content body for draft blog testing and sourceLinks patching.",
        status: "Draft",
      }),
    });
    assert.equal(draftRes.status, 201);
    const slug = draftRes.json.article.slug;
    const id = draftRes.json.article.id;

    // Public cannot view Draft by slug or ?all=1
    assert.equal((await request(`/api/blogs?slug=${encodeURIComponent(slug)}`)).status, 404);
    assert.equal((await request("/api/blogs?all=1", { headers: { Cookie: authorCookie } })).status, 403);

    // Author can view Draft via ?slug= and ?mine=1, and update sourceLinks
    assert.equal((await request(`/api/blogs?slug=${encodeURIComponent(slug)}`, { headers: { Cookie: authorCookie } })).status, 200);
    const mine = await request("/api/blogs?mine=1", { headers: { Cookie: authorCookie } });
    assert.equal(mine.status, 200);
    assert.ok(mine.json.blogs.some((b) => b.id === id));

    const patchLinks = await request("/api/blogs", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: authorCookie },
      body: JSON.stringify({
        id,
        sourceLinks: ["javascript:alert(1)", "https://roshani.net/courses/revit"],
      }),
    });
    assert.equal(patchLinks.status, 200);
    assert.deepEqual(patchLinks.json.article.sourceLinks, ["https://roshani.net/courses/revit"]);

    // Malformed DELETE body returns 400
    const badDel = await request("/api/blogs", {
      method: "DELETE",
      headers: { "Content-Type": "application/json", Cookie: authorCookie },
      body: "{bad-json",
    });
    assert.equal(badDel.status, 400);

    const goodDel = await request(`/api/blogs?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: { Cookie: authorCookie },
    });
    assert.equal(goodDel.status, 200);
  });

  it("enforces admin user/content APIs and avoids resurrecting deleted demo users", async () => {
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

    // Content API: 404 on unknown slug/id, 200 on valid update
    const missingCourse = await request("/api/content", {
      method: "PUT",
      headers: { "Content-Type": "application/json", Cookie: admCookie },
      body: JSON.stringify({ type: "course", course: { slug: "does-not-exist", name: "X" } }),
    });
    assert.equal(missingCourse.status, 404);

    const validCourse = await request("/api/content", {
      method: "PUT",
      headers: { "Content-Type": "application/json", Cookie: admCookie },
      body: JSON.stringify({ type: "course", course: { slug: "autocad", description: "Updated AutoCAD description" } }),
    });
    assert.equal(validCourse.status, 200);

    // Admin creates a new course with AEC/PDM/Professional category and cover image (no duration required)
    const badCatCourse = await request("/api/content", {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: admCookie },
      body: JSON.stringify({
        name: "Invalid Cat Course",
        category: "RandomCategory",
        description: "Should fail",
      }),
    });
    assert.equal(badCatCourse.status, 400);

    const tinyPng = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
    const createdCourseRes = await request("/api/content", {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: admCookie },
      body: JSON.stringify({
        name: "Parametric BIM Studio",
        category: "AEC",
        description: "Landing-synced BIM workflow course.",
        coverImage: tinyPng,
        topics: ["BIM", "Parametric"],
        batch: "Batch 2026-B",
        instructor: "Roshani Faculty",
      }),
    });
    assert.equal(createdCourseRes.status, 201);
    assert.equal(createdCourseRes.json.course.category, "AEC");
    assert.equal(createdCourseRes.json.course.coverImage, tinyPng);

    // Public GET /api/content and authenticated GET /api/lms include all existing 58 catalog courses plus the newly created course
    const publicContent = await request("/api/content");
    assert.equal(publicContent.status, 200);
    assert.ok(publicContent.json.courses.length >= 59, `Expected >= 59 courses with new course, got ${publicContent.json.courses.length}`);
    assert.ok(publicContent.json.courses.some((c) => c.slug === "autocad"));
    assert.ok(publicContent.json.courses.some((c) => c.slug === "catia"));
    assert.ok(publicContent.json.courses.some((c) => c.slug === "prayojanarthak-nirman"));
    assert.ok(publicContent.json.courses.some((c) => c.slug === createdCourseRes.json.course.slug && c.coverImage === tinyPng));

    const lmsWithCourse = await request("/api/lms", { headers: { Cookie: admCookie } });
    assert.ok(lmsWithCourse.json.lms.courses.length >= 59);
    assert.ok(lmsWithCourse.json.lms.courses.some((c) => c.title === "Parametric BIM Studio" && c.category === "AEC" && c.coverImage === tinyPng));

    const delCourseRes = await request(`/api/content?slug=${encodeURIComponent(createdCourseRes.json.course.slug)}`, {
      method: "DELETE",
      headers: { Cookie: admCookie },
    });
    assert.equal(delCourseRes.status, 200);
    const publicAfterDel = await request("/api/content");
    assert.equal(publicAfterDel.json.courses.some((c) => c.slug === createdCourseRes.json.course.slug), false);
    assert.ok(publicAfterDel.json.courses.length >= 58);
    assert.ok(publicAfterDel.json.deletedCourseSlugs.includes(createdCourseRes.json.course.slug));
    const lmsAfterDel = await request("/api/lms", { headers: { Cookie: admCookie } });
    assert.equal(lmsAfterDel.json.lms.courses.some((c) => c.slug === createdCourseRes.json.course.slug), false);

    // Ensure db.lms is persisted so admin role/status/delete syncs to db.lms.users
    await request("/api/lms", {
      method: "PUT",
      headers: { "Content-Type": "application/json", Cookie: admCookie },
      body: JSON.stringify({ lms: { adminProfile: { name: "Roshani Editorial Admin", title: "Admin" } } }),
    });

    // Admin PATCH rejects empty/invalid update
    const stuLogin = await request("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "login",
        email: "student@roshani.net",
        password: process.env.STUDENT_PASSWORD || "Student@2026",
      }),
    });
    assert.equal(stuLogin.status, 200);
    const stuCookie = extractCookie(stuLogin.headers, "rt_session");
    const stuId = stuLogin.json.user.id;

    const badAdmPatch = await request("/api/admin", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: admCookie },
      body: JSON.stringify({ userId: stuId, role: "superadmin" }),
    });
    assert.equal(badAdmPatch.status, 400);

    // Suspending student revokes their session and syncs Blocked status to LMS
    const suspendRes = await request("/api/admin", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: admCookie },
      body: JSON.stringify({ userId: stuId, status: "suspended" }),
    });
    assert.equal(suspendRes.status, 200);
    assert.equal((await request("/api/profile", { headers: { Cookie: stuCookie } })).status, 401);

    const admLms = await request("/api/lms", { headers: { Cookie: admCookie } });
    const lmsStu = admLms.json.lms.users.find((u) => u.id === stuId);
    assert.equal(lmsStu.status, "Blocked");

    // Deleting demo student removes from both db.users and db.lms.users and does not auto-resurrect
    const delRes = await request(`/api/admin?userId=${encodeURIComponent(stuId)}`, {
      method: "DELETE",
      headers: { Cookie: admCookie },
    });
    assert.equal(delRes.status, 200);
    assert.equal((await request("/api/profile", { headers: { Cookie: stuCookie } })).status, 401);

    const admListAfter = await request("/api/admin", { headers: { Cookie: admCookie } });
    assert.equal(admListAfter.status, 200);
    assert.equal(admListAfter.json.users.some((u) => u.email === "student@roshani.net"), false);
  });

  it("blocks faculty self-signup and lets admin create faculty credentials with email, phone, and password", async () => {
    // Public signup must not grant faculty role
    const { signup: facSignup, cookie: nonAdminCookie } = await signupVerifyAndLogin({
      name: "Public User",
      email: "public.faculty.attempt@example.com",
      role: "faculty",
      password: "Password123!",
    });
    assert.equal(facSignup.user.role, "student");

    // Non-admin cannot create accounts via POST /api/admin
    const forbiddenCreate = await request("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: nonAdminCookie },
      body: JSON.stringify({
        role: "faculty",
        name: "Unauth Faculty",
        email: "unauth.fac@example.com",
        phone: "9876543210",
        password: "FacultyPass!2026",
      }),
    });
    assert.equal(forbiddenCreate.status, 403);

    // Log in as admin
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

    // Admin validation: requires valid phone and password >= 6 chars, blocks admin role creation
    assert.equal(
      (
        await request("/api/admin", {
          method: "POST",
          headers: { "Content-Type": "application/json", Cookie: admCookie },
          body: JSON.stringify({
            role: "faculty",
            name: "Bad Phone Faculty",
            email: "badphone@roshani.net",
            phone: "123",
            password: "FacultyPass!2026",
          }),
        })
      ).status,
      400
    );
    assert.equal(
      (
        await request("/api/admin", {
          method: "POST",
          headers: { "Content-Type": "application/json", Cookie: admCookie },
          body: JSON.stringify({
            role: "admin",
            name: "Escalated Admin",
            email: "esc@roshani.net",
            phone: "9876543210",
            password: "AdminPass!2026",
          }),
        })
      ).status,
      400
    );

    const admLmsBefore = await request("/api/lms", { headers: { Cookie: admCookie } });
    assert.equal(admLmsBefore.status, 200);
    const allCourses = admLmsBefore.json.lms.courses || [];
    assert.ok(allCourses.length >= 58, `Expected full catalog of 58 courses, got ${allCourses.length}`);
    const aecCourse = allCourses.find((c) => c.id === "crs-autocad" && c.category === "AEC");
    const pdmCourse = allCourses.find((c) => c.id === "crs-catia" && c.category === "PDM");
    const proCourse = allCourses.find((c) => c.id === "crs-prayojanarthak-nirman" && c.category === "Professional");
    assert.ok(aecCourse && pdmCourse && proCourse);
    const seedCourses = [aecCourse, pdmCourse, proCourse];
    const assignedCourseIds = seedCourses.map((c) => c.id);
    const assignedCourseTitles = seedCourses.map((c) => c.title);

    // Admin creates faculty credentials with assigned courses
    const createFac = await request("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: admCookie },
      body: JSON.stringify({
        role: "faculty",
        name: "Prof. Aarav Shah",
        email: "aarav.faculty@roshani.net",
        phone: "9876543210",
        password: "FacultyCreds#2026",
        specialization: "BIM & Revit Architecture",
        assignedCourseIds,
        assignedCourses: assignedCourseTitles,
      }),
    });
    assert.equal(createFac.status, 201);
    assert.equal(createFac.json.user.role, "faculty");
    assert.equal(createFac.json.user.phone, "9876543210");
    assert.equal(createFac.json.user.verified, true);
    assert.equal(createFac.json.user.passwordHash, undefined);
    assert.equal(createFac.json.lmsUser.role, "Faculty");
    assert.equal(createFac.json.lmsUser.batch, "BIM & Revit Architecture");
    assert.deepEqual(createFac.json.lmsUser.assignedCourseIds, assignedCourseIds);
    assert.deepEqual(createFac.json.lmsUser.assignedCourses, assignedCourseTitles);

    // Duplicate email rejected cleanly
    assert.equal(
      (
        await request("/api/admin", {
          method: "POST",
          headers: { "Content-Type": "application/json", Cookie: admCookie },
          body: JSON.stringify({
            role: "faculty",
            name: "Duplicate",
            email: "aarav.faculty@roshani.net",
            phone: "9876543210",
            password: "AnotherPass#2026",
          }),
        })
      ).status,
      409
    );

    // Newly created faculty signs in using provided credentials and sees assigned courses
    const facLogin = await request("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "login",
        email: "aarav.faculty@roshani.net",
        password: "FacultyCreds#2026",
      }),
    });
    assert.equal(facLogin.status, 200);
    assert.equal(facLogin.json.user.role, "faculty");
    assert.equal(facLogin.json.user.phone, "9876543210");
    const facCookie = extractCookie(facLogin.headers, "rt_session");
    assert.ok(facCookie);

    const facLms = await request("/api/lms", { headers: { Cookie: facCookie } });
    assert.equal(facLms.status, 200);
    const lmsFacEntry = facLms.json.lms.users.find(
      (u) => u.email === "aarav.faculty@roshani.net" && u.phone === "9876543210"
    );
    assert.ok(lmsFacEntry);
    assert.deepEqual(lmsFacEntry.assignedCourseIds, assignedCourseIds);

    // Admin updates assigned courses via PATCH /api/admin
    const patchCourses = await request("/api/admin", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: admCookie },
      body: JSON.stringify({
        userId: createFac.json.user.id,
        assignedCourseIds: assignedCourseIds.slice(0, 1),
      }),
    });
    assert.equal(patchCourses.status, 200);
    const facLmsAfter = await request("/api/lms", { headers: { Cookie: facCookie } });
    const lmsFacAfter = facLmsAfter.json.lms.users.find((u) => u.id === createFac.json.user.id);
    assert.deepEqual(lmsFacAfter.assignedCourseIds, assignedCourseIds.slice(0, 1));
  });

  it("allows students to remove ungraded submissions but blocks deleting or modifying graded submissions", async () => {
    const { cookie: stuCookie } = await signupVerifyAndLogin({
      name: "Graded Lock Student",
      email: "graded.lock.student@example.com",
      role: "student",
      password: "Password123!",
    });

    const facLogin = await request("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "login",
        email: "faculty@roshani.net",
        password: process.env.FACULTY_PASSWORD || "Faculty@2026",
      }),
    });
    assert.equal(facLogin.status, 200);
    const facCookie = extractCookie(facLogin.headers, "rt_session");

    // Student submits an ungraded deliverable and removes it successfully before grading
    const firstSubmit = await request("/api/lms", {
      method: "PUT",
      headers: { "Content-Type": "application/json", Cookie: stuCookie },
      body: JSON.stringify({
        lms: {
          submissions: [
            {
              id: "sub-temp-1",
              assignmentId: "asg-lock-1",
              student: "Graded Lock Student",
              assignment: "BIM Sheet Set",
              fileName: "draft-v1.pdf",
              submittedAt: "10:00 AM",
              score: null,
            },
          ],
        },
      }),
    });
    assert.equal(firstSubmit.status, 200);
    assert.equal(firstSubmit.json.lms.submissions.length, 1);

    const removeUngraded = await request("/api/lms", {
      method: "PUT",
      headers: { "Content-Type": "application/json", Cookie: stuCookie },
      body: JSON.stringify({ lms: { submissions: [] } }),
    });
    assert.equal(removeUngraded.status, 200);
    assert.equal(removeUngraded.json.lms.submissions.length, 0);

    // Student re-submits final deliverable
    const finalSubmit = await request("/api/lms", {
      method: "PUT",
      headers: { "Content-Type": "application/json", Cookie: stuCookie },
      body: JSON.stringify({
        lms: {
          submissions: [
            {
              id: "sub-final-1",
              assignmentId: "asg-lock-1",
              student: "Graded Lock Student",
              assignment: "BIM Sheet Set",
              fileName: "final-deliverable.pdf",
              submittedAt: "11:10 AM",
              score: null,
            },
          ],
        },
      }),
    });
    assert.equal(finalSubmit.status, 200);

    // Faculty grades the submission
    const facState = await request("/api/lms", { headers: { Cookie: facCookie } });
    assert.equal(facState.status, 200);
    const updatedSubs = facState.json.lms.submissions.map((s) =>
      s.id === "sub-final-1" ? { ...s, score: 66, feedback: "Good work" } : s
    );
    const facGrade = await request("/api/lms", {
      method: "PUT",
      headers: { "Content-Type": "application/json", Cookie: facCookie },
      body: JSON.stringify({ lms: { submissions: updatedSubs } }),
    });
    assert.equal(facGrade.status, 200);

    // Student attempts to delete the graded submission -> must remain preserved
    const deleteGradedAttempt = await request("/api/lms", {
      method: "PUT",
      headers: { "Content-Type": "application/json", Cookie: stuCookie },
      body: JSON.stringify({ lms: { submissions: [] } }),
    });
    assert.equal(deleteGradedAttempt.status, 200);
    const preserved = deleteGradedAttempt.json.lms.submissions.find((s) => s.id === "sub-final-1");
    assert.ok(preserved, "Graded submission must not be deleted by student");
    assert.equal(preserved.score, 66);
    assert.equal(preserved.fileName, "final-deliverable.pdf");
    assert.equal(preserved.feedback, "Good work");

    // Student attempts to overwrite or replace the graded submission -> must stay unchanged
    const overwriteAttempt = await request("/api/lms", {
      method: "PUT",
      headers: { "Content-Type": "application/json", Cookie: stuCookie },
      body: JSON.stringify({
        lms: {
          submissions: [
            {
              id: "sub-final-1",
              assignmentId: "asg-lock-1",
              student: "Graded Lock Student",
              assignment: "BIM Sheet Set",
              fileName: "replaced.pdf",
              submittedAt: "12:00 PM",
              score: null,
            },
            {
              id: "sub-dup-1",
              assignmentId: "asg-lock-1",
              student: "Graded Lock Student",
              assignment: "BIM Sheet Set",
              fileName: "second-file.pdf",
              submittedAt: "12:05 PM",
              score: null,
            },
          ],
        },
      }),
    });
    assert.equal(overwriteAttempt.status, 200);
    assert.equal(
      overwriteAttempt.json.lms.submissions.filter((s) => s.assignmentId === "asg-lock-1").length,
      1
    );
    const afterOverwrite = overwriteAttempt.json.lms.submissions.find((s) => s.id === "sub-final-1");
    assert.equal(afterOverwrite.fileName, "final-deliverable.pdf");
    assert.equal(afterOverwrite.score, 66);
  });

  it("scopes student notifications so graded assignment and enrolment updates are visible only to the target student", async () => {
    const { login: stuALogin, cookie: stuACookie } = await signupVerifyAndLogin({
      name: "Student Alpha",
      email: "student.alpha@example.com",
      role: "student",
      password: "Password123!",
    });
    const { cookie: stuBCookie } = await signupVerifyAndLogin({
      name: "Student Beta",
      email: "student.beta@example.com",
      role: "student",
      password: "Password123!",
    });

    const facLogin = await request("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "login",
        email: "faculty@roshani.net",
        password: process.env.FACULTY_PASSWORD || "Faculty@2026",
      }),
    });
    assert.equal(facLogin.status, 200);
    const facCookie = extractCookie(facLogin.headers, "rt_session");

    const facBefore = await request("/api/lms", { headers: { Cookie: facCookie } });
    assert.equal(facBefore.status, 200);
    const existingNotifs = facBefore.json.lms.notifications || [];

    const saveNotifs = await request("/api/lms", {
      method: "PUT",
      headers: { "Content-Type": "application/json", Cookie: facCookie },
      body: JSON.stringify({
        lms: {
          notifications: [
            {
              id: "notif-targeted-grade",
              role: "student",
              title: "Assignment graded: BIM Sheet Set",
              meta: "Student Alpha scored 88/100",
              unread: true,
              recipientId: stuALogin.user.id,
              recipientEmail: stuALogin.user.email,
              recipientName: "Student Alpha",
            },
            {
              id: "notif-legacy-grade",
              role: "student",
              title: "Assignment graded: Legacy Task",
              meta: "Student Alpha scored 75/100",
              unread: true,
            },
            {
              id: "notif-legacy-seat",
              role: "student",
              title: "Seat approved: Autodesk AutoCAD",
              meta: "Student Alpha enrolled",
              unread: true,
            },
            {
              id: "notif-broadcast-lec",
              role: "student",
              title: "New lecture scheduled: Revit Intro",
              meta: "2026-12-20 (10:00 AM)",
              unread: true,
            },
            ...existingNotifs,
          ],
        },
      }),
    });
    assert.equal(saveNotifs.status, 200);

    // Student Alpha sees their own notifications + broadcast
    const alphaLms = await request("/api/lms", { headers: { Cookie: stuACookie } });
    assert.equal(alphaLms.status, 200);
    const alphaIds = new Set(alphaLms.json.lms.notifications.map((n) => n.id));
    assert.equal(alphaIds.has("notif-targeted-grade"), true);
    assert.equal(alphaIds.has("notif-legacy-grade"), true);
    assert.equal(alphaIds.has("notif-legacy-seat"), true);
    assert.equal(alphaIds.has("notif-broadcast-lec"), true);

    // Student Beta sees ONLY the broadcast notification, NOT Alpha's grade or seat approval
    const betaLms = await request("/api/lms", { headers: { Cookie: stuBCookie } });
    assert.equal(betaLms.status, 200);
    const betaIds = new Set(betaLms.json.lms.notifications.map((n) => n.id));
    assert.equal(betaIds.has("notif-targeted-grade"), false);
    assert.equal(betaIds.has("notif-legacy-grade"), false);
    assert.equal(betaIds.has("notif-legacy-seat"), false);
    assert.equal(betaIds.has("notif-broadcast-lec"), true);
  });

  it("subscribes valid emails to blog newsletter via /api/enquiries and deduplicates repeats", async () => {
    const invalid = await request("/api/enquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "newsletter",
        data: { email: "not-an-email", name: "Tester", source: "blogs" },
      }),
    });
    assert.equal(invalid.status, 400);

    const email = `reader.${Date.now()}@example.com`;
    const created = await request("/api/enquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "newsletter",
        data: { email, name: "Blog Reader", source: "blogs" },
      }),
    });
    assert.equal(created.status, 201);
    assert.equal(created.json.subscriber.email, email.toLowerCase());
    assert.equal(created.json.subscriber.source, "blogs");
    assert.equal(created.json.enquiry.type, "newsletter");
    assert.equal(created.json.enquiry.data.service, "Newsletter");

    const duplicate = await request("/api/enquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "newsletter",
        data: { email: email.toUpperCase(), source: "blogs" },
      }),
    });
    assert.equal(duplicate.status, 200);
    assert.equal(duplicate.json.alreadySubscribed, true);
  });
});
