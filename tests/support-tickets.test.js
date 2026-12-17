const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "roshani-support-test-"));
process.env.ROSHANI_LOCAL_ONLY = "1";
process.env.ROSHANI_DB_FILE = path.join(tmpDir, "db.json");
process.env.NODE_ENV = "test";

const { loadDb, saveDb } = require("../api/_lib/store");
const { signToken, buildSessionClaims } = require("../api/_lib/auth");
const lmsHandler = require("../api/lms");

function createMockRes() {
  const res = {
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
  return res;
}

async function callLms(method, user, bodyObj) {
  const token = signToken(buildSessionClaims(user));
  const req = {
    method,
    url: "/api/lms",
    headers: {
      host: "localhost:3000",
      authorization: `Bearer ${token}`,
      cookie: `roshani_token=${token}`,
    },
  };
  if (bodyObj !== undefined) {
    req.body = bodyObj;
  }
  const res = createMockRes();
  await lmsHandler(req, res);
  return { status: res.statusCode, json: JSON.parse(res.body || "{}") };
}

test("Help & Support: role-based visibility, internalNotes stripping, and reopen on reply", async () => {
  const db = await loadDb();
  const studentA = { id: "stu-a", email: "stua@test.com", name: "Student A", role: "student", status: "Active", tokenVersion: 1 };
  const studentB = { id: "stu-b", email: "stub@test.com", name: "Student B", role: "student", status: "Active", tokenVersion: 1 };
  const facultyA = { id: "fac-a", email: "faca@test.com", name: "Faculty A", role: "faculty", status: "Active", tokenVersion: 1 };
  const facultyB = { id: "fac-b", email: "facb@test.com", name: "Faculty B", role: "faculty", status: "Active", tokenVersion: 1 };
  const admin = { id: "adm-1", email: "admin@test.com", name: "Admin", role: "admin", status: "Active", tokenVersion: 1 };

  db.users = [studentA, studentB, facultyA, facultyB, admin];
  db.lms = db.lms || {};
  db.lms.users = db.lms.users || [];
  db.lms.supportTickets = [
    {
      id: "TKT-STU-A",
      ownerId: "stu-a",
      studentEmail: "stua@test.com",
      role: "student",
      submittedBy: "Student A",
      subject: "Student A Issue",
      message: "Help A",
      createdAt: "10:00 AM",
      status: "Closed",
      internalNotes: "Admin secret note A",
      messages: [
        { id: "m1", senderId: "stu-a", senderName: "Student A", senderRole: "student", message: "Help A", timestamp: "10:00 AM" },
      ],
    },
    {
      id: "TKT-STU-B",
      ownerId: "stu-b",
      studentEmail: "stub@test.com",
      role: "student",
      submittedBy: "Student B",
      subject: "Student B Issue",
      message: "Help B",
      createdAt: "10:05 AM",
      status: "Open",
      internalNotes: "Admin secret note B",
    },
    {
      id: "TKT-FAC-A",
      ownerId: "fac-a",
      studentEmail: "faca@test.com",
      role: "faculty",
      submittedBy: "Faculty A",
      subject: "Faculty A Issue",
      message: "Help Fac A",
      createdAt: "10:10 AM",
      status: "Open",
      internalNotes: "Admin secret note Fac A",
    },
    {
      id: "TKT-FAC-B",
      ownerId: "fac-b",
      studentEmail: "facb@test.com",
      role: "faculty",
      submittedBy: "Faculty B",
      subject: "Faculty B Issue",
      message: "Help Fac B",
      createdAt: "10:15 AM",
      status: "Open",
    },
  ];
  await saveDb(db);

  // 1. Student A sees only TKT-STU-A and no internalNotes
  const resStuA = await callLms("GET", studentA);
  assert.equal(resStuA.status, 200);
  assert.deepEqual(resStuA.json.lms.supportTickets.map((t) => t.id), ["TKT-STU-A"]);
  assert.equal(resStuA.json.lms.supportTickets[0].internalNotes, undefined);

  // 2. Faculty A sees only TKT-FAC-A (never student tickets or Faculty B's tickets) and no internalNotes
  const resFacA = await callLms("GET", facultyA);
  assert.equal(resFacA.status, 200);
  assert.deepEqual(resFacA.json.lms.supportTickets.map((t) => t.id), ["TKT-FAC-A"]);
  assert.equal(resFacA.json.lms.supportTickets[0].internalNotes, undefined);

  // 3. Admin sees all 4 tickets including internalNotes
  const resAdmin = await callLms("GET", admin);
  assert.equal(resAdmin.status, 200);
  assert.equal(resAdmin.json.lms.supportTickets.length, 4);
  assert.equal(
    resAdmin.json.lms.supportTickets.find((t) => t.id === "TKT-STU-A").internalNotes,
    "Admin secret note A"
  );

  // 4. Student A replying to Closed ticket TKT-STU-A reopens it to Open
  const updatedTicketA = {
    ...resStuA.json.lms.supportTickets[0],
    messages: [
      ...resStuA.json.lms.supportTickets[0].messages,
      { id: "m2", senderId: "stu-a", senderName: "Student A", senderRole: "student", message: "Reopening please", timestamp: "10:20 AM" },
    ],
  };
  const putStuA = await callLms("PUT", studentA, { supportTickets: [updatedTicketA] });
  assert.equal(putStuA.status, 200);
  assert.equal(putStuA.json.lms.supportTickets[0].status, "Open");
  assert.equal(putStuA.json.lms.supportTickets[0].messages.length, 2);

  // Cleanup
  fs.rmSync(tmpDir, { recursive: true, force: true });
});
