"use strict";

const { describe, it, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");

const TEMP_DB = path.join(os.tmpdir(), `roshani-support-test-${process.pid}.json`);
process.env.ROSHANI_LOCAL_ONLY = "1";
process.env.ROSHANI_DB_PATH = TEMP_DB;
process.env.NODE_ENV = "test";
process.env.AUTH_SECRET = "test-only-support-auth-secret-32-chars!!";

const { loadDb, saveDb } = require("../api/_lib/store");
const { signToken, buildSessionClaims } = require("../api/_lib/auth");
const { resetRateLimits } = require("../api/_lib/security");
const supportHandler = require("../api/support");
const lmsHandler = require("../api/lms");

function createMockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: "",
    setHeader(k, v) {
      this.headers[k] = v;
    },
    getHeader(k) {
      return this.headers[k];
    },
    end(chunk) {
      if (chunk) this.body += chunk;
    },
  };
}

async function callHandler(handler, method, url, user, bodyObj) {
  const headers = { host: "localhost:3000" };
  if (user) {
    const token = signToken(buildSessionClaims(user));
    headers.authorization = `Bearer ${token}`;
    headers.cookie = `roshani_token=${token}`;
  }
  const req = { method, url, headers };
  if (bodyObj !== undefined) {
    req.body = bodyObj;
  }
  const res = createMockRes();
  await handler(req, res);
  return { status: res.statusCode, json: JSON.parse(res.body || "{}") };
}

describe("Dedicated /api/support Backend", () => {
  const studentA = { id: "stu-a", email: "stua@test.com", name: "Same Name", role: "student", status: "Active", verified: true, tokenVersion: 1 };
  const studentB = { id: "stu-b", email: "stub@test.com", name: "Same Name", role: "student", status: "Active", verified: true, tokenVersion: 1 };
  const facultyA = { id: "fac-a", email: "faca@test.com", name: "Faculty A", role: "faculty", status: "Active", verified: true, tokenVersion: 1 };
  const facultyB = { id: "fac-b", email: "facb@test.com", name: "Faculty B", role: "faculty", status: "Active", verified: true, tokenVersion: 1 };
  const admin = { id: "adm-1", email: "admin@test.com", name: "Admin User", role: "admin", status: "Active", verified: true, tokenVersion: 1 };

  before(async () => {
    const db = await loadDb();
    db.users = [studentA, studentB, facultyA, facultyB, admin];
    db.notifications = [];
    db.lms = db.lms || {};
    db.lms.users = [];
    db.lms.supportTickets = [
      {
        id: "TKT-LEGACY-1",
        role: "student",
        submittedBy: "Same Name",
        subject: "Legacy Unassigned",
        message: "Old ticket without ownerId",
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
        status: "Open",
        internalNotes: "Legacy admin-only note",
      },
    ];
    await saveDb(db);
  });

  beforeEach(() => {
    resetRateLimits();
  });

  after(() => {
    if (fs.existsSync(TEMP_DB)) fs.unlinkSync(TEMP_DB);
  });

  it("rejects unauthenticated requests and unsupported HTTP methods", async () => {
    const unauth = await callHandler(supportHandler, "GET", "/api/support", null);
    assert.equal(unauth.status, 401);

    const badMethod = await callHandler(supportHandler, "DELETE", "/api/support", admin);
    assert.equal(badMethod.status, 405);
  });

  it("creates tickets with server-assigned ownerId, ignores spoofed fields, and notifies admins individually", async () => {
    const created = await callHandler(supportHandler, "POST", "/api/support", studentA, {
      subject: "CAD Lab Access",
      message: "Need license activation",
      ownerId: "stu-b",
      role: "admin",
      status: "Closed",
      submittedBy: "Spoofed",
    });
    assert.equal(created.status, 201);
    const t = created.json.ticket;
    assert.equal(t.ownerId, studentA.id);
    assert.equal(t.role, "student");
    assert.equal(t.status, "Open");
    assert.equal(t.submittedBy, studentA.name);
    assert.equal(t.messages.length, 1);
    assert.equal(t.messages[0].senderId, studentA.id);

    const db = await loadDb();
    const adminNotifs = (db.notifications || []).filter((n) => n.userId === admin.id);
    assert.ok(adminNotifs.length >= 1);
    assert.equal((db.notifications || []).some((n) => !n.userId), false);
  });

  it("enforces strict role & ownerId isolation (same-name users, faculty, and unassigned legacy tickets)", async () => {
    await callHandler(supportHandler, "POST", "/api/support", studentB, {
      subject: "Student B Private",
      message: "Private B",
    });
    await callHandler(supportHandler, "POST", "/api/support", facultyA, {
      subject: "Faculty A Private",
      message: "Private Fac A",
    });
    await callHandler(supportHandler, "POST", "/api/support", facultyB, {
      subject: "Faculty B Private",
      message: "Private Fac B",
    });

    const getStuA = await callHandler(supportHandler, "GET", "/api/support", studentA);
    assert.equal(getStuA.status, 200);
    assert.ok(getStuA.json.tickets.every((t) => t.ownerId === studentA.id));
    assert.equal(getStuA.json.tickets.some((t) => t.id === "TKT-LEGACY-1"), false);
    assert.equal(getStuA.json.tickets.some((t) => t.subject === "Student B Private"), false);

    const getFacA = await callHandler(supportHandler, "GET", "/api/support", facultyA);
    assert.equal(getFacA.status, 200);
    assert.deepEqual(
      getFacA.json.tickets.map((t) => t.subject),
      ["Faculty A Private"]
    );

    const getAdmin = await callHandler(supportHandler, "GET", "/api/support", admin);
    assert.equal(getAdmin.status, 200);
    const legacy = getAdmin.json.tickets.find((t) => t.id === "TKT-LEGACY-1");
    assert.ok(legacy);
    assert.equal(legacy.internalNotes, "Legacy admin-only note");
  });

  it("handles requester replies, blocks cross-user replies, and reopens Resolved/Closed tickets", async () => {
    const getStuA = await callHandler(supportHandler, "GET", "/api/support", studentA);
    const ticketId = getStuA.json.tickets[0].id;

    // Student B cannot reply to Student A's ticket
    const forbidden = await callHandler(supportHandler, "PATCH", "/api/support", studentB, {
      ticketId,
      message: "Hijack",
    });
    assert.equal(forbidden.status, 403);

    // Admin updates status to Closed, adds reply & internalNotes
    const adminUpd = await callHandler(supportHandler, "PATCH", "/api/support", admin, {
      ticketId,
      status: "Closed",
      message: "Resolved and closed",
      internalNotes: "Secret admin note",
    });
    assert.equal(adminUpd.status, 200);
    assert.equal(adminUpd.json.ticket.status, "Closed");
    assert.equal(adminUpd.json.ticket.internalNotes, "Secret admin note");

    // Student A does not see internalNotes
    const stuAfterAdmin = await callHandler(supportHandler, "GET", "/api/support", studentA);
    assert.equal(stuAfterAdmin.json.tickets[0].internalNotes, undefined);

    // Student A receives individual notification
    const dbAfterAdmin = await loadDb();
    assert.ok((dbAfterAdmin.notifications || []).some((n) => n.userId === studentA.id));

    // Student A replies to Closed ticket -> reopens to Open
    const reopened = await callHandler(supportHandler, "PATCH", "/api/support", studentA, {
      ticketId,
      message: "Still having an issue",
    });
    assert.equal(reopened.status, 200);
    assert.equal(reopened.json.ticket.status, "Open");
    assert.equal(reopened.json.ticket.messages.length, 3);
    assert.equal(reopened.json.ticket.internalNotes, undefined);

    // Persists after reload
    const reloaded = await loadDb();
    const persisted = reloaded.lms.supportTickets.find((t) => t.id === ticketId);
    assert.equal(persisted.status, "Open");
    assert.equal(persisted.messages.length, 3);
    assert.equal(persisted.internalNotes, "Secret admin note");
  });

  it("rejects invalid statuses and empty messages", async () => {
    const getStuA = await callHandler(supportHandler, "GET", "/api/support", studentA);
    const ticketId = getStuA.json.tickets[0].id;

    const badPost = await callHandler(supportHandler, "POST", "/api/support", studentA, {
      subject: "   ",
      message: "",
    });
    assert.equal(badPost.status, 400);

    const badStatus = await callHandler(supportHandler, "PATCH", "/api/support", admin, {
      ticketId,
      status: "Deleted",
    });
    assert.equal(badStatus.status, 400);

    const emptyReply = await callHandler(supportHandler, "PATCH", "/api/support", studentA, {
      ticketId,
      message: "   ",
    });
    assert.equal(emptyReply.status, 400);
  });

  it("prevents generic /api/lms PUT from modifying supportTickets while keeping other LMS updates working", async () => {
    const beforeDb = await loadDb();
    const beforeCount = beforeDb.lms.supportTickets.length;

    const lmsPut = await callHandler(lmsHandler, "PUT", "/api/lms", admin, {
      supportTickets: [],
      announcements: [{ id: "ann-1", title: "Test Announcement", body: "Hello", date: "Today" }],
    });
    assert.equal(lmsPut.status, 200);

    const afterDb = await loadDb();
    assert.equal(afterDb.lms.supportTickets.length, beforeCount);
    assert.equal(afterDb.lms.announcements.length, 1);
  });

  it("enforces strict ownerId-only supportTickets filtering in GET /api/lms", async () => {
    const db = await loadDb();
    const stuSameEmail = {
      id: "stu-c",
      email: studentA.email,
      name: studentA.name,
      role: "student",
      status: "Active",
      verified: true,
      tokenVersion: 1,
    };
    db.users.push(stuSameEmail);
    await saveDb(db);

    const lmsStuC = await callHandler(lmsHandler, "GET", "/api/lms", stuSameEmail);
    assert.equal(lmsStuC.status, 200);
    assert.deepEqual(lmsStuC.json.lms.supportTickets, []);

    const lmsFacA = await callHandler(lmsHandler, "GET", "/api/lms", facultyA);
    assert.equal(lmsFacA.status, 200);
    assert.ok(lmsFacA.json.lms.supportTickets.every((t) => t.ownerId === facultyA.id));
    assert.equal(lmsFacA.json.lms.supportTickets.some((t) => t.id === "TKT-LEGACY-1"), false);

    const lmsAdmin = await callHandler(lmsHandler, "GET", "/api/lms", admin);
    assert.equal(lmsAdmin.status, 200);
    const legacy = lmsAdmin.json.lms.supportTickets.find((t) => t.id === "TKT-LEGACY-1");
    assert.ok(legacy);
    assert.equal(legacy.internalNotes, "Legacy admin-only note");
  });
});
