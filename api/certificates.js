const crypto = require("crypto");
const {
  loadDb,
  saveDb,
  addNotification,
  addActivity,
  ensureStudentCodes,
  assignNextCertCode,
} = require("./_lib/store");
const { getSessionUser, readBody, sendJson } = require("./_lib/auth");

const DEFAULT_CERT_TEMPLATE = {
  title: "CERTIFICATE",
  subtitle: "OF COURSE COMPLETION",
  dipakName: "Dipak Sir",
  dipakDesignation: "Founder",
  dipakSignatureUrl: "",
  jagrutiName: "Jagruti Ma'am",
  jagrutiDesignation: "Director",
  jagrutiSignatureUrl: "",
  logoUrl: "/dashboard/roshani-logo.jpg",
};

function getTemplate(db) {
  const saved = (db.lms && db.lms.certificateTemplate) || {};
  return { ...DEFAULT_CERT_TEMPLATE, ...saved };
}

function normalizeCertRecord(c) {
  return {
    id: c.id,
    certificateNumber: c.certificateNumber || c.certCode || "",
    studentId: c.studentId || "",
    studentCode: c.studentCode || "",
    studentName: c.studentName || "",
    courseId: c.courseId || "",
    courseName: c.courseName || c.course || "",
    batch: c.batch || "",
    finalGrade: c.finalGrade || c.grade || "",
    issueDate: c.issueDate || c.issuedOn || "",
    status: c.status === "REVOKED" ? "REVOKED" : "VALID",
    issuedBy: c.issuedBy || "",
    reissuedFrom: c.reissuedFrom || "",
    templateSnapshot: c.templateSnapshot || null,
    createdAt: c.createdAt || "",
  };
}

module.exports = async function handler(req, res) {
  let db;
  try {
    db = await loadDb();
  } catch {
    return sendJson(res, 503, { error: "Account store temporarily unavailable." }, req);
  }
  if (ensureStudentCodes(db)) {
    await saveDb(db);
  }
  db.certificates = Array.isArray(db.certificates) ? db.certificates : [];

  const urlObj = new URL(req.url || "/api/certificates", "http://localhost");
  const verifyCode = (urlObj.searchParams.get("verify") || "").trim().toUpperCase();

  // Public verification endpoint (no private student data exposed)
  if (req.method === "GET" && verifyCode) {
    const found = db.certificates.find(
      (c) => String(c.certificateNumber || c.certCode || "").trim().toUpperCase() === verifyCode
    );
    if (!found) {
      return sendJson(res, 404, { error: "Certificate not found or invalid." }, req);
    }
    const norm = normalizeCertRecord(found);
    return sendJson(
      res,
      200,
      {
        certificate: {
          certificateNumber: norm.certificateNumber,
          studentName: norm.studentName,
          studentCode: norm.studentCode,
          courseName: norm.courseName,
          finalGrade: norm.finalGrade,
          issueDate: norm.issueDate,
          status: norm.status,
        },
      },
      req
    );
  }

  // All other endpoints require authenticated Admin
  const sessionUser = getSessionUser(req, db);
  if (!sessionUser) {
    return sendJson(res, 401, { error: "Authentication required." }, req);
  }
  if (String(sessionUser.role || "").toLowerCase() !== "admin") {
    return sendJson(res, 403, { error: "Only authorized administrators can access certificate management." }, req);
  }

  if (req.method === "GET") {
    const lookupCode = (urlObj.searchParams.get("studentCode") || "").trim().toUpperCase();
    if (lookupCode) {
      const student = (db.users || []).find(
        (u) => String(u.studentCode || "").trim().toUpperCase() === lookupCode
      );
      if (!student) {
        return sendJson(res, 404, { error: "Student not found" }, req);
      }

      const lms = db.lms || {};
      const lmsCourses = Array.isArray(lms.courses) ? lms.courses : [];
      const enrollments = Array.isArray(lms.enrolments)
        ? lms.enrolments
        : Array.isArray(lms.enrollments)
          ? lms.enrollments
          : [];
      const submissions = Array.isArray(lms.submissions) ? lms.submissions : [];
      const studentProfile = lms.studentProfile || {};

      const matchingEnrollments = enrollments.filter(
        (e) =>
          String(e.studentEmail || "").toLowerCase() === String(student.email || "").toLowerCase() ||
          String(e.studentName || "").toLowerCase() === String(student.name || "").toLowerCase()
      );

      const enrolledCourses = matchingEnrollments.map((enr) => {
        const courseObj = lmsCourses.find((c) => c.title === enr.course || c.id === enr.course);
        const gradedSub = submissions.find(
          (s) =>
            (String(s.studentName || "").toLowerCase() === String(student.name || "").toLowerCase() ||
              String(s.studentEmail || "").toLowerCase() === String(student.email || "").toLowerCase()) &&
            typeof s.score === "number"
        );
        const completed =
          enr.status === "Approved" ||
          enr.completionStatus === "Completed" ||
          typeof enr.progress === "number" && enr.progress >= 100;
        const finalGrade =
          enr.finalGrade ||
          (gradedSub && typeof gradedSub.score === "number" ? `${gradedSub.score}%` : "A");

        return {
          courseId: (courseObj && courseObj.id) || enr.course,
          courseName: enr.course,
          batch: enr.batch || (courseObj && courseObj.batch) || studentProfile.batch || "Main Batch",
          completionStatus: completed ? "Completed" : enr.status || "In Progress",
          completed,
          finalGrade,
        };
      });

      const profilePhoto =
        student.profilePhoto ||
        (String(studentProfile.email || "").toLowerCase() === String(student.email || "").toLowerCase()
          ? studentProfile.avatarDataUrl || ""
          : "");

      return sendJson(
        res,
        200,
        {
          student: {
            id: student.id,
            studentCode: student.studentCode,
            name: student.name,
            email: student.email,
            phone: student.phone || studentProfile.phone || "",
            profilePhoto,
            batch: studentProfile.batch || (enrolledCourses[0] && enrolledCourses[0].batch) || "",
            enrolledCourses,
          },
        },
        req
      );
    }

    return sendJson(
      res,
      200,
      {
        certificates: db.certificates.map(normalizeCertRecord),
        template: getTemplate(db),
      },
      req
    );
  }

  if (req.method !== "POST") {
    return sendJson(res, 405, { error: "Method not allowed" }, req);
  }

  const body = await readBody(req);
  const action = String(body.action || "").trim();

  if (action === "save-template") {
    db.lms = db.lms || {};
    db.lms.certificateTemplate = {
      ...getTemplate(db),
      title: String(body.title || DEFAULT_CERT_TEMPLATE.title).trim(),
      subtitle: String(body.subtitle || DEFAULT_CERT_TEMPLATE.subtitle).trim(),
      dipakName: String(body.dipakName || DEFAULT_CERT_TEMPLATE.dipakName).trim(),
      dipakDesignation: String(body.dipakDesignation || DEFAULT_CERT_TEMPLATE.dipakDesignation).trim(),
      dipakSignatureUrl: String(body.dipakSignatureUrl || "").trim(),
      jagrutiName: String(body.jagrutiName || DEFAULT_CERT_TEMPLATE.jagrutiName).trim(),
      jagrutiDesignation: String(body.jagrutiDesignation || DEFAULT_CERT_TEMPLATE.jagrutiDesignation).trim(),
      jagrutiSignatureUrl: String(body.jagrutiSignatureUrl || "").trim(),
      logoUrl: String(body.logoUrl || DEFAULT_CERT_TEMPLATE.logoUrl).trim(),
    };
    await saveDb(db);
    return sendJson(res, 200, { template: db.lms.certificateTemplate }, req);
  }

  if (action === "issue") {
    const studentCode = String(body.studentCode || "").trim().toUpperCase();
    const courseName = String(body.courseName || "").trim();
    const courseId = String(body.courseId || "").trim();
    const batch = String(body.batch || "").trim();
    const finalGrade = String(body.finalGrade || "A").trim();
    const allowReissue = Boolean(body.allowReissue);

    if (!studentCode) {
      return sendJson(res, 400, { error: "Student ID is required." }, req);
    }
    if (!courseName) {
      return sendJson(res, 400, { error: "Completed course is required." }, req);
    }

    const student = (db.users || []).find(
      (u) => String(u.studentCode || "").trim().toUpperCase() === studentCode
    );
    if (!student) {
      return sendJson(res, 404, { error: "Student not found" }, req);
    }

    const existing = db.certificates.find(
      (c) =>
        String(c.studentCode || "").trim().toUpperCase() === studentCode &&
        String(c.courseName || c.course || "").trim().toLowerCase() === courseName.toLowerCase() &&
        c.status !== "REVOKED"
    );
    if (existing && !allowReissue) {
      return sendJson(
        res,
        409,
        {
          error: `Certificate ${existing.certificateNumber} is already issued for ${student.name} in ${courseName}. Enable reissue to issue a new certificate.`,
          existingCertificate: normalizeCertRecord(existing),
        },
        req
      );
    }

    const certificateNumber = assignNextCertCode(db);
    const issueDate = new Date().toLocaleDateString("en-CA");
    const templateSnapshot = getTemplate(db);

    const record = {
      id: "cert-" + crypto.randomBytes(6).toString("hex"),
      certificateNumber,
      studentId: student.id,
      studentCode: student.studentCode,
      studentName: student.name,
      courseId,
      courseName,
      batch,
      finalGrade,
      issueDate,
      status: "VALID",
      issuedBy: sessionUser.email || sessionUser.name,
      reissuedFrom: existing ? existing.certificateNumber : "",
      templateSnapshot,
      createdAt: new Date().toISOString(),
    };

    db.certificates.unshift(record);
    addNotification(
      db,
      student.id,
      `Certificate Issued: ${certificateNumber}`,
      `${courseName} • Grade: ${finalGrade}`
    );
    addActivity(db, sessionUser, "Issued certificate", `${certificateNumber} for ${student.studentCode}`);
    await saveDb(db);

    return sendJson(res, 201, { certificate: normalizeCertRecord(record) }, req);
  }

  if (action === "revoke") {
    const certificateNumber = String(body.certificateNumber || "").trim().toUpperCase();
    const found = db.certificates.find(
      (c) => String(c.certificateNumber || c.certCode || "").trim().toUpperCase() === certificateNumber
    );
    if (!found) {
      return sendJson(res, 404, { error: "Certificate not found." }, req);
    }
    found.status = "REVOKED";
    found.revokedAt = new Date().toISOString();
    found.revokedBy = sessionUser.email || sessionUser.name;
    addActivity(db, sessionUser, "Revoked certificate", certificateNumber);
    await saveDb(db);
    return sendJson(res, 200, { certificate: normalizeCertRecord(found) }, req);
  }

  return sendJson(res, 400, { error: "Unknown action." }, req);
};
