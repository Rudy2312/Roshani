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
delete process.env.EMAIL_USER;
delete process.env.EMAIL_PASS;

const server = require("../server");
const nodemailer = require("nodemailer");
const { sendResetEmail, isMailerConfigured } = require("../api/_lib/mailer");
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

describe("Nodemailer Password Reset Mailer Tests (api/_lib/mailer.js)", () => {
  it("reports configuration status cleanly without logging reset codes", async () => {
    const prevUser = process.env.EMAIL_USER;
    const prevPass = process.env.EMAIL_PASS;
    const origLog = console.log;
    const logged = [];
    console.log = (...args) => logged.push(args.join(" "));

    try {
      delete process.env.EMAIL_USER;
      delete process.env.EMAIL_PASS;
      assert.equal(isMailerConfigured(), false);

      const devRes = await sendResetEmail("user@example.com", "Test User", "ABC123");
      assert.equal(devRes.ok, true);
      assert.equal(logged.some((line) => line.includes("ABC123")), false, "Reset code must never be printed to terminal logs");

      // Outside isolated test mode, unconfigured SMTP must fail safely instead of logging/faking delivery
      const prevLocalOnly = process.env.ROSHANI_LOCAL_ONLY;
      try {
        delete process.env.ROSHANI_LOCAL_ONLY;
        await assert.rejects(() => sendResetEmail("user@example.com", "Test User", "ABC123"), /not configured/i);
      } finally {
        process.env.ROSHANI_LOCAL_ONLY = prevLocalOnly;
      }

      process.env.EMAIL_USER = "sender@gmail.com";
      process.env.EMAIL_PASS = "apppass1234567890";
      assert.equal(isMailerConfigured(), true);
    } finally {
      console.log = origLog;
      if (prevUser === undefined) delete process.env.EMAIL_USER;
      else process.env.EMAIL_USER = prevUser;
      if (prevPass === undefined) delete process.env.EMAIL_PASS;
      else process.env.EMAIL_PASS = prevPass;
    }
  });

  it("delivers password reset email via Nodemailer transport when configured", async () => {
    const prevUser = process.env.EMAIL_USER;
    const prevPass = process.env.EMAIL_PASS;
    const origCreateTransport = nodemailer.createTransport;
    const sent = [];

    process.env.EMAIL_USER = "sender@gmail.com";
    process.env.EMAIL_PASS = "apppass1234567890";
    nodemailer.createTransport = () => ({
      sendMail: async (msg) => {
        sent.push(msg);
        return { messageId: "mock-reset-msg" };
      },
    });

    try {
      const res = await sendResetEmail("student@example.com", "Roshani Student", "9F4A2C");
      assert.equal(res.ok, true);
      assert.equal(sent.length, 1);
      assert.equal(sent[0].to, "student@example.com");
      assert.match(sent[0].subject, /9F4A2C/);
      assert.match(sent[0].text, /9F4A2C/);
    } finally {
      nodemailer.createTransport = origCreateTransport;
      if (prevUser === undefined) delete process.env.EMAIL_USER;
      else process.env.EMAIL_USER = prevUser;
      if (prevPass === undefined) delete process.env.EMAIL_PASS;
      else process.env.EMAIL_PASS = prevPass;
    }
  });
});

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

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    try { fs.unlinkSync(TEMP_DB); } catch {}
  });

  beforeEach(() => {
    resetRateLimits();
  });

  it("handles email verification temporary lock, resend-verification, and forgot/reset password", async () => {
    const signup = await request("/api/auth", {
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
    assert.equal(signup.status, 201);
    const cookie = extractCookie(signup.headers, "rt_session");

    // 5 failed guesses should lock temporarily without wiping verifyToken
    for (let i = 0; i < 4; i++) {
      const bad = await request("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verify-email", email: "verify@example.com", code: "WRONG1" }),
      });
      assert.equal(bad.status, 400);
    }
    const locked = await request("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "verify-email", email: "verify@example.com", code: "WRONG1" }),
    });
    assert.equal(locked.status, 429);

    const dbAfterLock = readDbFile();
    const userInDb = dbAfterLock.users.find((u) => u.email === "verify@example.com");
    assert.ok(userInDb.verifyToken);

    // Resend verification clears lock and allows verification
    const resend = await request("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ action: "resend-verification" }),
    });
    assert.equal(resend.status, 200);

    const freshCode = readDbFile().users.find((u) => u.email === "verify@example.com").verifyToken;
    const verified = await request("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ action: "verify-email", code: freshCode }),
    });
    assert.equal(verified.status, 200);
    assert.equal(verified.json.user.verified, true);

    // Forgot & reset password revokes existing session cookie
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

    // Production forgot-password without Nodemailer SMTP configured returns 503
    const prevNodeEnv = process.env.NODE_ENV;
    const prevEmailUser = process.env.EMAIL_USER;
    const prevEmailPass = process.env.EMAIL_PASS;
    const storeMod = require("../api/_lib/store");
    const origLoadDb = storeMod.loadDb;
    const { Readable } = require("stream");
    try {
      process.env.NODE_ENV = "production";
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
      const res = {
        headersSent: false,
        statusCode: 200,
        setHeader() {},
        end() { status = this.statusCode; },
      };
      await authHandler(req, res);
      assert.equal(status, 503);
    } finally {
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

  it("logs in directly without OTP (regular, demo, and Nodemailer forgot-password delivery)", async () => {
    const prevUser = process.env.EMAIL_USER;
    const prevPass = process.env.EMAIL_PASS;
    const origCreateTransport = nodemailer.createTransport;
    const deliveredResetEmails = [];

    process.env.EMAIL_USER = "sender@gmail.com";
    process.env.EMAIL_PASS = "apppass1234567890";
    nodemailer.createTransport = () => ({
      sendMail: async (msg) => {
        deliveredResetEmails.push(msg);
        return { messageId: "mock-reset-api-id" };
      },
    });

    try {
      // 1. Even with Nodemailer configured, password login signs in directly without OTP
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

      // 2. Demo login works directly for Admin and Faculty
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

      // 3. OTP endpoints are disabled
      const otpDisabled = await request("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verify-otp", pendingToken: "x", otp: "123456" }),
      });
      assert.equal(otpDisabled.status, 410);

      // 4. Forgot password sends reset code exclusively via Nodemailer and reset-password works
      const forgotRes = await request("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "forgot-password", email: "verify@example.com" }),
      });
      assert.equal(forgotRes.status, 200);
      assert.equal(deliveredResetEmails.length, 1);
      assert.equal(deliveredResetEmails[0].to, "verify@example.com");

      const resetCode = readDbFile().users.find((u) => u.email === "verify@example.com").resetToken;
      assert.match(deliveredResetEmails[0].text, new RegExp(resetCode));

      const resetRes = await request("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reset-password",
          email: "verify@example.com",
          code: resetCode,
          newPassword: "RecoveredPassword3!",
        }),
      });
      assert.equal(resetRes.status, 200);
      assert.equal((await request("/api/profile", { headers: { Cookie: userCookie } })).status, 401);
    } finally {
      nodemailer.createTransport = origCreateTransport;
      if (prevUser === undefined) delete process.env.EMAIL_USER;
      else process.env.EMAIL_USER = prevUser;
      if (prevPass === undefined) delete process.env.EMAIL_PASS;
      else process.env.EMAIL_PASS = prevPass;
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
    const stuSignup = await request("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "signup",
        name: "Blog Author",
        email: "author@example.com",
        role: "student",
        password: "Password123!",
        confirmPassword: "Password123!",
        agreed: true,
      }),
    });
    const authorCookie = extractCookie(stuSignup.headers, "rt_session");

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
});
