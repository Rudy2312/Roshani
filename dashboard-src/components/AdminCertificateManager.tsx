"use client";

import React, { useEffect, useState } from "react";

interface EnrolledCourseInfo {
  courseId: string;
  courseName: string;
  batch: string;
  completionStatus: string;
  completed: boolean;
  finalGrade: string;
}

interface FetchedStudent {
  id: string;
  studentCode: string;
  name: string;
  email: string;
  phone: string;
  profilePhoto: string;
  batch: string;
  enrolledCourses: EnrolledCourseInfo[];
}

interface CertRecord {
  id: string;
  certificateNumber: string;
  studentId: string;
  studentCode: string;
  studentName: string;
  courseId: string;
  courseName: string;
  batch: string;
  finalGrade: string;
  issueDate: string;
  status: "VALID" | "REVOKED";
  issuedBy: string;
  reissuedFrom?: string;
  templateSnapshot?: CertTemplate | null;
}

interface CertTemplate {
  title: string;
  subtitle: string;
  dipakName: string;
  dipakDesignation: string;
  dipakSignatureUrl: string;
  jagrutiName: string;
  jagrutiDesignation: string;
  jagrutiSignatureUrl: string;
  logoUrl: string;
}

const DEFAULT_TEMPLATE: CertTemplate = {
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

function escHtml(v: string): string {
  return String(v || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildCertificateHtml(cert: CertRecord, tpl: CertTemplate, studentPhoto?: string): string {
  const t = cert.templateSnapshot || tpl || DEFAULT_TEMPLATE;
  const verifyUrl = `https://roshani.net/verify/${encodeURIComponent(cert.certificateNumber)}`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=130x130&data=${encodeURIComponent(verifyUrl)}`;
  const logoSrc = t.logoUrl.startsWith("http") || t.logoUrl.startsWith("data:")
    ? t.logoUrl
    : `${window.location.origin}${t.logoUrl.startsWith("/") ? "" : "/"}${t.logoUrl}`;

  const photoHtml = studentPhoto
    ? `<img src="${escHtml(studentPhoto)}" alt="${escHtml(cert.studentName)}" class="stu-photo" />`
    : `<div class="stu-photo stu-initials">${escHtml((cert.studentName || "S").slice(0, 2).toUpperCase())}</div>`;

  const dipakSig = t.dipakSignatureUrl
    ? `<img src="${escHtml(t.dipakSignatureUrl)}" alt="Signature" class="sig-img" />`
    : `<div class="sig-space"></div>`;
  const jagrutiSig = t.jagrutiSignatureUrl
    ? `<img src="${escHtml(t.jagrutiSignatureUrl)}" alt="Signature" class="sig-img" />`
    : `<div class="sig-space"></div>`;

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<title>${escHtml(cert.certificateNumber)} - ${escHtml(cert.studentName)}</title>
<style>
  @page { size: A4 landscape; margin: 0; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    background: #F6F0E4;
    font-family: "Georgia", "Times New Roman", serif;
    color: #18382B;
    display: flex;
    justify-content: center;
    align-items: center;
    min-height: 100vh;
    padding: 20px;
  }
  .sheet {
    width: 297mm;
    height: 210mm;
    background: #FFFDF7;
    border: 10px solid #18382B;
    outline: 2px solid #C5A059;
    outline-offset: -18px;
    padding: 28px 36px;
    display: grid;
    grid-template-rows: auto 1fr auto;
    position: relative;
  }
  .top-row {
    display: grid;
    grid-template-columns: 150px 1fr 150px;
    align-items: start;
    gap: 16px;
  }
  .stu-photo {
    width: 112px;
    height: 132px;
    border-radius: 10px;
    object-fit: cover;
    border: 2.5px solid #C5A059;
    background: #F6F0E4;
  }
  .stu-initials {
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: sans-serif;
    font-size: 30px;
    font-weight: 700;
    color: #18382B;
  }
  .heading {
    text-align: center;
    padding-top: 8px;
  }
  .heading h1 {
    margin: 0;
    font-size: 46px;
    letter-spacing: 0.16em;
    color: #18382B;
    text-transform: uppercase;
  }
  .heading .sub {
    margin-top: 6px;
    font-family: sans-serif;
    font-size: 13px;
    font-weight: 700;
    letter-spacing: 0.24em;
    color: #C5A059;
    text-transform: uppercase;
  }
  .qr-box {
    text-align: right;
    font-family: sans-serif;
  }
  .qr-box img {
    width: 88px;
    height: 88px;
    border: 1px solid #C5A059;
    padding: 3px;
    background: #FFFFFF;
  }
  .qr-box small {
    display: block;
    margin-top: 4px;
    font-size: 9px;
    color: #5B584F;
  }
  .body {
    text-align: center;
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: 8px 32px;
  }
  .body p {
    margin: 6px 0;
    font-family: sans-serif;
    font-size: 15px;
    color: #244C3A;
  }
  .body h2 {
    margin: 8px 0 10px;
    font-size: 36px;
    color: #18382B;
    border-bottom: 1.5px solid #C5A059;
    display: inline-block;
    padding: 0 28px 6px;
    align-self: center;
  }
  .body .course {
    margin: 6px 0 10px;
    font-size: 24px;
    font-weight: 700;
    color: #18382B;
  }
  .body .grade {
    font-size: 18px;
    font-weight: 700;
    color: #C96B50;
  }
  .body .note {
    margin-top: 10px;
    font-size: 13px;
    font-style: italic;
    color: #5B584F;
  }
  .bottom-row {
    display: grid;
    grid-template-columns: 180px 1fr 180px 180px;
    align-items: end;
    gap: 20px;
    padding-top: 10px;
  }
  .logo-box img {
    width: 118px;
    height: auto;
    object-fit: contain;
    display: block;
  }
  .cert-meta {
    font-family: sans-serif;
    font-size: 11px;
    color: #244C3A;
    line-height: 1.6;
  }
  .cert-meta strong {
    color: #18382B;
    font-size: 12px;
  }
  .sig {
    text-align: center;
  }
  .sig-space { height: 40px; }
  .sig-img { height: 40px; width: auto; object-fit: contain; margin: 0 auto; display: block; }
  .sig-line { height: 1.5px; background: #18382B; margin: 4px 0 6px; }
  .sig-name { font-size: 14px; font-weight: 700; color: #18382B; }
  .sig-role { font-family: sans-serif; font-size: 10px; font-weight: 700; color: #C5A059; letter-spacing: 0.1em; text-transform: uppercase; }
  @media print {
    body { background: #FFFFFF; padding: 0; }
    .sheet { border-width: 10px; }
  }
</style>
</head>
<body>
  <div class="sheet">
    <div class="top-row">
      <div>${photoHtml}</div>
      <div class="heading">
        <h1>${escHtml(t.title)}</h1>
        <div class="sub">${escHtml(t.subtitle)}</div>
      </div>
      <div class="qr-box">
        <img src="${escHtml(qrUrl)}" alt="Verify QR" />
        <small>Scan to Verify</small>
      </div>
    </div>

    <div class="body">
      <p>This is to certify that</p>
      <h2>${escHtml(cert.studentName)}</h2>
      <p>has successfully completed the course</p>
      <div class="course">${escHtml(cert.courseName)}</div>
      <p>and has secured a Final Grade of <span class="grade">${escHtml(cert.finalGrade)}</span></p>
      <p class="note">We appreciate their dedication and commitment to learning with Roshani Technologies.</p>
    </div>

    <div class="bottom-row">
      <div class="logo-box">
        <img src="${escHtml(logoSrc)}" alt="Roshani Technologies" />
      </div>
      <div class="cert-meta">
        <div>Certificate No.: <strong>${escHtml(cert.certificateNumber)}</strong></div>
        <div>Student ID: <strong>${escHtml(cert.studentCode)}</strong> &bull; Issued: <strong>${escHtml(cert.issueDate)}</strong></div>
      </div>
      <div class="sig">
        ${dipakSig}
        <div class="sig-line"></div>
        <div class="sig-name">${escHtml(t.dipakName)}</div>
        <div class="sig-role">${escHtml(t.dipakDesignation)}</div>
      </div>
      <div class="sig">
        ${jagrutiSig}
        <div class="sig-line"></div>
        <div class="sig-name">${escHtml(t.jagrutiName)}</div>
        <div class="sig-role">${escHtml(t.jagrutiDesignation)}</div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

export default function AdminCertificateManager() {
  const [certs, setCerts] = useState<CertRecord[]>([]);
  const [template, setTemplate] = useState<CertTemplate>(DEFAULT_TEMPLATE);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);

  // Issue modal
  const [issueOpen, setIssueOpen] = useState(false);
  const [studentIdInput, setStudentIdInput] = useState("");
  const [fetchingStudent, setFetchingStudent] = useState(false);
  const [fetchError, setFetchError] = useState("");
  const [fetchedStudent, setFetchedStudent] = useState<FetchedStudent | null>(null);
  const [selectedCourse, setSelectedCourse] = useState("");
  const [allowReissue, setAllowReissue] = useState(false);
  const [issueMsg, setIssueMsg] = useState("");

  // Template settings modal
  const [tplOpen, setTplOpen] = useState(false);
  const [tplDraft, setTplDraft] = useState<CertTemplate>(DEFAULT_TEMPLATE);
  const [tplSavedMsg, setTplSavedMsg] = useState("");

  const loadCertificates = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/certificates", { credentials: "include" });
      if (res.ok) {
        const data = await res.json();
        setCerts(Array.isArray(data.certificates) ? data.certificates : []);
        if (data.template) {
          setTemplate(data.template);
          setTplDraft(data.template);
        }
      }
    } catch {
      // Ignore offline error
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCertificates();
  }, []);

  const handleFetchStudent = async () => {
    const code = studentIdInput.trim().toUpperCase();
    setFetchError("");
    setIssueMsg("");
    setFetchedStudent(null);
    setSelectedCourse("");
    if (!code) {
      setFetchError("Please enter a Student ID (e.g., ROS-STU-000001).");
      return;
    }
    setFetchingStudent(true);
    try {
      const res = await fetch(`/api/certificates?studentCode=${encodeURIComponent(code)}`, {
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) {
        setFetchError(data.error || "Student not found");
        return;
      }
      setFetchedStudent(data.student);
      const completed = (data.student?.enrolledCourses || []).find((c: EnrolledCourseInfo) => c.completed);
      if (completed) setSelectedCourse(completed.courseName);
    } catch {
      setFetchError("Network error while fetching student details.");
    } finally {
      setFetchingStudent(false);
    }
  };

  const activeCourseObj = fetchedStudent?.enrolledCourses.find((c) => c.courseName === selectedCourse) || null;

  const handleIssueCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fetchedStudent || !activeCourseObj || !activeCourseObj.completed) return;
    setIssueMsg("");
    try {
      const res = await fetch("/api/certificates", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "issue",
          studentCode: fetchedStudent.studentCode,
          courseId: activeCourseObj.courseId,
          courseName: activeCourseObj.courseName,
          batch: activeCourseObj.batch,
          finalGrade: activeCourseObj.finalGrade,
          allowReissue,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFetchError(data.error || "Unable to issue certificate.");
        return;
      }
      setCerts((prev) => [data.certificate, ...prev]);
      setIssueMsg(`Issued ${data.certificate.certificateNumber} successfully!`);
      setAllowReissue(false);
    } catch {
      setFetchError("Network error while issuing certificate.");
    }
  };

  const handleRevoke = async (certNumber: string) => {
    try {
      const res = await fetch("/api/certificates", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "revoke", certificateNumber: certNumber }),
      });
      if (res.ok) {
        const data = await res.json();
        setCerts((prev) =>
          prev.map((c) => (c.certificateNumber === certNumber ? data.certificate : c))
        );
      }
    } catch {
      // Ignore
    }
  };

  const handlePreviewOrDownload = (cert: CertRecord, autoPrint: boolean) => {
    const html = buildCertificateHtml(cert, template, fetchedStudent?.profilePhoto);
    const win = window.open("", "_blank");
    if (!win) return;
    win.document.open();
    win.document.write(html);
    win.document.close();
    if (autoPrint) {
      win.onload = () => {
        win.focus();
        win.print();
      };
    }
  };

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    setTplSavedMsg("");
    try {
      const res = await fetch("/api/certificates", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save-template", ...tplDraft }),
      });
      if (res.ok) {
        const data = await res.json();
        setTemplate(data.template);
        setTplSavedMsg("Template settings saved.");
      }
    } catch {
      // Ignore
    }
  };

  const filteredCerts = certs.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      c.certificateNumber.toLowerCase().includes(q) ||
      c.studentCode.toLowerCase().includes(q) ||
      c.studentName.toLowerCase().includes(q) ||
      c.courseName.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#C9C4BA]/50 pb-4">
          <div>
            <h1 className="text-lg font-bold text-[#003B3B]">
              Verified Certificates ({certs.length})
            </h1>
            <p className="text-xs text-[#244C3A]/75">
              Issue, preview, download PDF, and revoke QR-verified student certificates
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setTplSavedMsg("");
                setTplOpen(true);
              }}
              className="rounded-full border border-[#C9C4BA] bg-[#FFFFFF] px-4 py-1.5 text-xs font-semibold text-[#003B3B] hover:bg-[#F6F0E4]"
            >
              Template Settings
            </button>
            <button
              type="button"
              onClick={() => {
                setFetchError("");
                setIssueMsg("");
                setIssueOpen(true);
              }}
              className="rounded-full bg-[#244C3A] px-4 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
            >
              + Issue Verified Certificate
            </button>
          </div>
        </div>

        <div className="mt-4">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Student ID, Student Name, Certificate No., or Course..."
            className="w-full max-w-md rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3.5 py-2 text-xs text-[#003B3B]"
          />
        </div>

        {loading ? (
          <div className="mt-4 text-xs text-[#244C3A]/75">Loading certificates...</div>
        ) : filteredCerts.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-[#C9C4BA] bg-[#F6F0E4]/50 p-6 text-center text-xs text-[#244C3A]/75">
            No certificate records found.
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {filteredCerts.map((c) => (
              <div
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/75 p-4"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#003B3B]">
                    <span>{c.certificateNumber}</span>
                    <span className="rounded-full bg-[#FFFFFF] px-2 py-0.5 text-[10px] font-semibold text-[#244C3A]">
                      {c.studentCode}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        c.status === "REVOKED"
                          ? "bg-[#C96B50]/20 text-[#B42318]"
                          : "bg-[#244C3A]/15 text-[#244C3A]"
                      }`}
                    >
                      {c.status}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-[#244C3A]/85">
                    {c.studentName} &middot; {c.courseName} &middot; Grade: {c.finalGrade} &middot; Issued: {c.issueDate}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handlePreviewOrDownload(c, false)}
                    className="rounded-full border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-1 text-[11px] font-semibold text-[#003B3B] hover:bg-[#F6F0E4]"
                  >
                    View Certificate
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePreviewOrDownload(c, true)}
                    className="rounded-full bg-[#244C3A] px-3 py-1 text-[11px] font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
                  >
                    Download PDF
                  </button>
                  {c.status !== "REVOKED" && (
                    <button
                      type="button"
                      onClick={() => handleRevoke(c.certificateNumber)}
                      className="rounded-full border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-1 text-[11px] font-semibold text-[#C96B50] hover:bg-[#F6F0E4]"
                    >
                      Revoke
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Issue Verified Certificate Modal */}
      {issueOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#003B3B]/45 p-4 backdrop-blur-xs"
          onClick={() => setIssueOpen(false)}
        >
          <form
            onSubmit={handleIssueCertificate}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-[#C9C4BA] bg-[#FFFFFF] p-6 shadow-2xl"
          >
            <h3 className="text-base font-bold text-[#003B3B]">Issue Verified Certificate</h3>
            <p className="mt-0.5 text-xs text-[#244C3A]/75">
              Enter a Student ID to fetch verified student &amp; course completion details.
            </p>

            <div className="mt-4 flex gap-2">
              <input
                value={studentIdInput}
                onChange={(e) => setStudentIdInput(e.target.value)}
                placeholder="Enter Student ID (e.g. ROS-STU-000001)"
                className="flex-1 rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-xs text-[#003B3B]"
              />
              <button
                type="button"
                onClick={handleFetchStudent}
                disabled={fetchingStudent}
                className="rounded-full bg-[#244C3A] px-4 py-2 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
              >
                {fetchingStudent ? "Fetching..." : "Fetch Student Details"}
              </button>
            </div>

            {fetchError && (
              <div className="mt-3 rounded-xl bg-[#C96B50]/10 px-3 py-2 text-xs font-semibold text-[#B42318]">
                {fetchError}
              </div>
            )}
            {issueMsg && (
              <div className="mt-3 rounded-xl bg-[#244C3A]/10 px-3 py-2 text-xs font-semibold text-[#18382B]">
                {issueMsg}
              </div>
            )}

            {fetchedStudent && (
              <div className="mt-4 space-y-3 rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/60 p-4 text-xs">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#C9C4BA] bg-[#244C3A] font-bold text-[#FFFFFF]">
                    {fetchedStudent.profilePhoto ? (
                      <img src={fetchedStudent.profilePhoto} alt={fetchedStudent.name} className="h-full w-full object-cover" />
                    ) : (
                      fetchedStudent.name.slice(0, 2).toUpperCase()
                    )}
                  </div>
                  <div>
                    <div className="font-bold text-[#003B3B]">
                      {fetchedStudent.name} ({fetchedStudent.studentCode})
                    </div>
                    <div className="text-[11px] text-[#244C3A]/80">
                      {fetchedStudent.email} {fetchedStudent.phone ? `• ${fetchedStudent.phone}` : ""}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-[#003B3B]">Select Completed Course</label>
                  <select
                    value={selectedCourse}
                    onChange={(e) => setSelectedCourse(e.target.value)}
                    className="w-full rounded-xl border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-2 text-[#003B3B]"
                  >
                    <option value="">Select course...</option>
                    {fetchedStudent.enrolledCourses.map((c) => (
                      <option key={c.courseId} value={c.courseName}>
                        {c.courseName} ({c.completionStatus} • Grade: {c.finalGrade})
                      </option>
                    ))}
                  </select>
                </div>

                {activeCourseObj && !activeCourseObj.completed && (
                  <div className="text-[11px] font-semibold text-[#B42318]">
                    This course is not marked completed yet. Certificate generation is disabled.
                  </div>
                )}

                <label className="flex items-center gap-2 text-[11px] text-[#244C3A]">
                  <input
                    type="checkbox"
                    checked={allowReissue}
                    onChange={(e) => setAllowReissue(e.target.checked)}
                  />
                  Allow reissue if a certificate already exists for this course
                </label>
              </div>
            )}

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIssueOpen(false)}
                className="rounded-full border border-[#C9C4BA] px-4 py-1.5 text-xs font-semibold text-[#244C3A]"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={!fetchedStudent || !activeCourseObj || !activeCourseObj.completed}
                className="rounded-full bg-[#244C3A] px-5 py-1.5 text-xs font-semibold text-[#FFFFFF] disabled:opacity-45"
              >
                Generate Certificate
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Template Settings Modal */}
      {tplOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#003B3B]/45 p-4 backdrop-blur-xs"
          onClick={() => setTplOpen(false)}
        >
          <form
            onSubmit={handleSaveTemplate}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-[#C9C4BA] bg-[#FFFFFF] p-6 shadow-2xl"
          >
            <h3 className="text-base font-bold text-[#003B3B]">Certificate Template Settings</h3>
            <div className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">Title</label>
                <input
                  value={tplDraft.title}
                  onChange={(e) => setTplDraft((p) => ({ ...p, title: e.target.value }))}
                  className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">Subtitle</label>
                <input
                  value={tplDraft.subtitle}
                  onChange={(e) => setTplDraft((p) => ({ ...p, subtitle: e.target.value }))}
                  className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">Dipak Sir Designation</label>
                <input
                  value={tplDraft.dipakDesignation}
                  onChange={(e) => setTplDraft((p) => ({ ...p, dipakDesignation: e.target.value }))}
                  className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">Jagruti Ma&apos;am Designation</label>
                <input
                  value={tplDraft.jagrutiDesignation}
                  onChange={(e) => setTplDraft((p) => ({ ...p, jagrutiDesignation: e.target.value }))}
                  className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block font-semibold text-[#003B3B]">Official Logo URL</label>
                <input
                  value={tplDraft.logoUrl}
                  onChange={(e) => setTplDraft((p) => ({ ...p, logoUrl: e.target.value }))}
                  className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                />
              </div>
            </div>
            {tplSavedMsg && (
              <div className="mt-3 text-xs font-semibold text-[#244C3A]">{tplSavedMsg}</div>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setTplOpen(false)}
                className="rounded-full border border-[#C9C4BA] px-4 py-1.5 text-xs font-semibold text-[#244C3A]"
              >
                Close
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#244C3A] px-5 py-1.5 text-xs font-semibold text-[#FFFFFF]"
              >
                Save Settings
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
