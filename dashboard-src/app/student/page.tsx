"use client";

import { useEffect, useState } from "react";
import DashboardShell, { NavSection } from "@/components/DashboardShell";
import KpiCard from "@/components/KpiCard";
import {
  AwardIcon,
  BellIcon,
  BookIcon,
  CalendarIcon,
  CardIcon,
  CheckCircleIcon,
  DocIcon,
  GridIcon,
  LayersIcon,
  TrendIcon,
  UserIcon,
  VideoIcon,
} from "@/components/Icons";
import {
  CertificateItem,
  isStudentNotificationVisible,
  normalizeCourseCategory,
} from "@/lib/lms-data";
import { useLmsStore } from "@/lib/lms-store";
import useDashboardTab from "@/lib/use-dashboard-tab";
import HelpSupportPanel from "@/components/HelpSupportPanel";
import { FilePreviewModal } from "@/components/FilePreviewModal";

function getInitials(fullName: string) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "ST";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function StudentDashboardPage() {
  const { state, hydrated, setState, logAudit, pushNotification } = useLmsStore();
  const [activeTab, setActiveTab] = useDashboardTab("dashboard");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedNotifId, setSelectedNotifId] = useState<string | null>(null);
  const [joinedLectureId, setJoinedLectureId] = useState<string | null>(null);
  const [micMuted, setMicMuted] = useState(false);

  const [uploadingAssignmentId, setUploadingAssignmentId] = useState<string | null>(null);
  const [selectedFileName, setSelectedFileName] = useState("");
  const [selectedFileDataUrl, setSelectedFileDataUrl] = useState("");
  const [readingFile, setReadingFile] = useState(false);
  const [previewAttachment, setPreviewAttachment] = useState<{ name: string; dataUrl: string } | null>(null);
  const [gradeModal, setGradeModal] = useState<{
    title: string;
    course: string;
    fileName?: string;
    submittedAt: string;
    score?: number | null;
    feedback?: string;
  } | null>(null);

  const [requestModalCourse, setRequestModalCourse] = useState<{
    id?: string;
    title: string;
  } | null>(null);
  const [reqStudentName, setReqStudentName] = useState("");
  const [reqStudentEmail, setReqStudentEmail] = useState("");
  const [reqCourseName, setReqCourseName] = useState("");

  const [activeQuizId, setActiveQuizId] = useState<string | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});

  const [payModalOpen, setPayModalOpen] = useState(false);
  const [payDesc, setPayDesc] = useState("");
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState("");

  const [draftName, setDraftName] = useState("");
  const [draftEmail, setDraftEmail] = useState("");
  const [draftPhone, setDraftPhone] = useState("");
  const [draftCity, setDraftCity] = useState("");
  const [draftBatch, setDraftBatch] = useState("");
  const [profileSavedAt, setProfileSavedAt] = useState<string | null>(null);

  useEffect(() => {
    if (!hydrated) return;
    setDraftName(state.studentProfile.name);
    setDraftEmail(state.studentProfile.email);
    setDraftPhone(state.studentProfile.phone);
    setDraftCity(state.studentProfile.city);
    setDraftBatch(state.studentProfile.batch);
  }, [
    hydrated,
    state.studentProfile.name,
    state.studentProfile.email,
    state.studentProfile.phone,
    state.studentProfile.city,
    state.studentProfile.batch,
  ]);

  const studentProfile = state.studentProfile;
  const studentDisplayName = studentProfile.name.trim() || "Student User";
  const firstName = studentProfile.name.trim().split(/\s+/)[0] || "";

  const filledProfileFields = [
    studentProfile.name,
    studentProfile.email,
    studentProfile.phone,
    studentProfile.city,
    studentProfile.batch,
  ].filter((v) => v.trim().length > 0).length;
  const profileCompletionPct = Math.round((filledProfileFields / 5) * 100);

  const myDirectoryUser = state.users.find(
    (u) =>
      Boolean(studentProfile.email.trim()) &&
      u.email.toLowerCase() === studentProfile.email.trim().toLowerCase()
  );
  const currentStudentTarget = {
    id: myDirectoryUser?.id,
    email: studentProfile.email.trim(),
    name: studentProfile.name.trim(),
  };

  const studentNotifs = state.notifications.filter((n) =>
    isStudentNotificationVisible(n, currentStudentTarget)
  );
  const unreadCount = studentNotifs.filter((n) => n.unread).length;

  const approvedCourseTitles = new Set(
    state.enrolments
      .filter(
        (e) =>
          e.status === "Approved" &&
          Boolean(studentProfile.email.trim()) &&
          e.email.toLowerCase() === studentProfile.email.trim().toLowerCase()
      )
      .map((e) => e.course.toLowerCase())
  );

  const enrolledCourses = state.courses.filter((c) =>
    approvedCourseTitles.has(c.title.toLowerCase())
  );
  const activeCoursesCount = enrolledCourses.filter((c) => c.status === "In Progress").length;
  const completedCoursesCount = enrolledCourses.filter((c) => c.status === "Completed").length;
  const overallProgress =
    enrolledCourses.length > 0
      ? Math.round(
          enrolledCourses.reduce((acc, c) => acc + c.progress, 0) / enrolledCourses.length
        )
      : 0;

  const myEnrolmentRequests = state.enrolments.filter(
    (e) =>
      Boolean(studentProfile.email.trim()) &&
      e.email.toLowerCase() === studentProfile.email.trim().toLowerCase()
  );
  const pendingRequestsCount = myEnrolmentRequests.filter((e) => e.status === "Pending").length;

  const mySubmissionsByAsg = new Map(
    state.submissions
      .filter(
        (s) =>
          Boolean(studentProfile.name.trim()) &&
          s.student.toLowerCase() === studentProfile.name.trim().toLowerCase()
      )
      .map((s) => [s.assignmentId || s.assignment, s])
  );

  const pendingAssignmentsCount = state.assignments.filter(
    (a) => !mySubmissionsByAsg.has(a.id) && !mySubmissionsByAsg.has(a.title)
  ).length;

  const myCertificates = state.certificates.filter(
    (cert) =>
      Boolean(studentProfile.name.trim()) &&
      cert.studentName.toLowerCase() === studentProfile.name.trim().toLowerCase()
  );

  const myPayments = state.payments.filter(
    (pay) =>
      Boolean(studentProfile.name.trim()) &&
      pay.studentName.toLowerCase() === studentProfile.name.trim().toLowerCase()
  );

  const controls = state.portalControls;
  const isCurrentStudentBlocked = state.users.some(
    (u) =>
      u.role === "Student" &&
      u.status === "Blocked" &&
      ((studentProfile.email.trim() &&
        u.email.toLowerCase() === studentProfile.email.trim().toLowerCase()) ||
        (studentProfile.name.trim() &&
          u.name.toLowerCase() === studentProfile.name.trim().toLowerCase()))
  );
  const portalRestricted = !controls.studentPortalEnabled || isCurrentStudentBlocked;

  const joinedLecture = state.lectures.find((l) => l.id === joinedLectureId) ?? null;

  const sections: NavSection[] = [
    {
      title: "Student Menu",
      items: [
        { id: "dashboard", label: "Dashboard", icon: <GridIcon /> },
        { id: "my-courses", label: "My Courses", icon: <BookIcon /> },
        { id: "browse", label: "Browse Courses", icon: <LayersIcon /> },
        {
          id: "lectures",
          label: "Live Lectures",
          icon: <VideoIcon />,
          badge: state.lectures.length,
        },
        { id: "materials", label: "Study Materials", icon: <DocIcon /> },
        {
          id: "assignments",
          label: "Assignments",
          icon: <DocIcon />,
          badge: pendingAssignmentsCount,
        },
        { id: "quizzes", label: "Quizzes", icon: <CheckCircleIcon /> },
        { id: "certificates", label: "Certificates", icon: <AwardIcon /> },
        { id: "payments", label: "Payments", icon: <CardIcon /> },
        { id: "notifications", label: "Notifications", icon: <BellIcon />, badge: unreadCount },
        { id: "profile", label: "My Profile", icon: <UserIcon /> },
      ],
    },
  ];

  const q = searchQuery.trim().toLowerCase();
  const filteredLectures = state.lectures.filter(
    (l) =>
      !q ||
      l.title.toLowerCase().includes(q) ||
      l.course.toLowerCase().includes(q) ||
      l.instructor.toLowerCase().includes(q)
  );
  const filteredCatalog = state.courses.filter(
    (c) =>
      !q ||
      c.title.toLowerCase().includes(q) ||
      c.subtitle.toLowerCase().includes(q) ||
      c.category.toLowerCase().includes(q)
  );
  const filteredEnrolled = enrolledCourses.filter(
    (c) =>
      !q ||
      c.title.toLowerCase().includes(q) ||
      c.subtitle.toLowerCase().includes(q)
  );

  const isSubmissionGraded = (sub?: { score?: number | null }) =>
    Boolean(sub && sub.score !== null && sub.score !== undefined);

  const handleAssignmentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadingAssignmentId || !selectedFileName.trim()) return;
    const asg = state.assignments.find((a) => a.id === uploadingAssignmentId);
    if (!asg) return;
    const existingSub = mySubmissionsByAsg.get(asg.id) ?? mySubmissionsByAsg.get(asg.title);
    if (isSubmissionGraded(existingSub)) {
      setUploadingAssignmentId(null);
      setSelectedFileName("");
      setSelectedFileDataUrl("");
      return;
    }
    const now = new Date();
    const nowTime = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const nowHm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    const isLate = Boolean(
      asg.dueDate &&
        /^\d{4}-\d{2}-\d{2}$/.test(asg.dueDate) &&
        (todayIso > asg.dueDate || (todayIso === asg.dueDate && asg.dueTime && nowHm > asg.dueTime))
    );
    const submitter = studentProfile.name.trim() || "Student";

    setState((prev) => {
      const alreadyGraded = prev.submissions.some(
        (s) =>
          (s.assignmentId === asg.id || s.assignment === asg.title) &&
          s.student.toLowerCase() === submitter.toLowerCase() &&
          isSubmissionGraded(s)
      );
      if (alreadyGraded) return prev;
      return {
        ...prev,
        submissions: [
          {
            id: `sub-${Date.now()}`,
            assignmentId: asg.id,
            student: submitter,
            assignment: asg.title,
            fileName: selectedFileName.trim(),
            ...(selectedFileDataUrl ? { fileDataUrl: selectedFileDataUrl } : {}),
            submittedAt: nowTime,
            isLate,
            score: null,
          },
          ...prev.submissions.filter(
            (s) =>
              !(
                (s.assignmentId === asg.id || s.assignment === asg.title) &&
                s.student.toLowerCase() === submitter.toLowerCase()
              )
          ),
        ],
      };
    });
    pushNotification("faculty", `Submission received: ${asg.title}`, `${submitter} uploaded ${selectedFileName.trim()}`);
    logAudit("ASSIGNMENT_SUBMITTED", `${asg.title} • ${selectedFileName.trim()}`, submitter);
    setUploadingAssignmentId(null);
    setSelectedFileName("");
    setSelectedFileDataUrl("");
  };

  const handleRemoveSubmission = (asgId: string, asgTitle: string) => {
    const submitter = studentProfile.name.trim() || "Student";
    setState((prev) => ({
      ...prev,
      submissions: prev.submissions.filter((s) => {
        const matchesAssignment =
          (s.assignmentId === asgId || s.assignment === asgTitle) &&
          (!studentProfile.name.trim() ||
            s.student.toLowerCase() === submitter.toLowerCase());
        if (!matchesAssignment) return true;
        // Graded submissions cannot be deleted by students
        return isSubmissionGraded(s);
      }),
    }));
  };

  const openSeatRequest = (course: { id?: string; title: string }) => {
    const hasIdentity = Boolean(studentProfile.name.trim() && studentProfile.email.trim());
    if (hasIdentity && course.title.trim()) {
      const existing = state.enrolments.find(
        (e) =>
          e.course.toLowerCase() === course.title.toLowerCase() &&
          e.email.toLowerCase() === studentProfile.email.trim().toLowerCase()
      );
      if (existing) {
        if (existing.status === "Pending") {
          setState((prev) => ({
            ...prev,
            enrolments: prev.enrolments.filter((e) => e.id !== existing.id),
          }));
          logAudit("ENROLMENT_REQUEST_CANCELLED", `${studentProfile.name} • ${course.title}`, studentProfile.name);
        }
        return;
      }

      const nowTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      setState((prev) => ({
        ...prev,
        enrolments: [
          {
            id: `enr-${Date.now()}`,
            courseId: course.id,
            studentName: studentProfile.name.trim(),
            email: studentProfile.email.trim(),
            phone: studentProfile.phone.trim(),
            course: course.title,
            requestedAt: nowTime,
            status: "Pending",
          },
          ...prev.enrolments,
        ],
      }));
      pushNotification("admin", "New enrolment request", `${studentProfile.name} requested ${course.title}`);
      logAudit("ENROLMENT_REQUESTED", `${studentProfile.name} • ${course.title}`, studentProfile.name);
      return;
    }

    setReqStudentName(studentProfile.name);
    setReqStudentEmail(studentProfile.email);
    setReqCourseName(course.title);
    setRequestModalCourse(course);
  };

  const handleConfirmSeatRequest = (e: React.FormEvent) => {
    e.preventDefault();
    const sName = reqStudentName.trim();
    const sEmail = reqStudentEmail.trim();
    const cTitle = (requestModalCourse?.title || reqCourseName).trim();
    if (!sName || !sEmail || !cTitle) return;

    const nowTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    setState((prev) => ({
      ...prev,
      studentProfile: {
        ...prev.studentProfile,
        name: prev.studentProfile.name || sName,
        email: prev.studentProfile.email || sEmail,
      },
      enrolments: [
        {
          id: `enr-${Date.now()}`,
          courseId: requestModalCourse?.id,
          studentName: sName,
          email: sEmail,
          phone: prev.studentProfile.phone,
          course: cTitle,
          requestedAt: nowTime,
          status: "Pending",
        },
        ...prev.enrolments,
      ],
    }));
    pushNotification("admin", "New enrolment request", `${sName} requested ${cTitle}`);
    logAudit("ENROLMENT_REQUESTED", `${sName} • ${cTitle}`, sName);
    setRequestModalCourse(null);
    setReqCourseName("");
  };

  const activeQuiz = state.quizzes.find((qz) => qz.id === activeQuizId) ?? null;
  const activeQuestions = activeQuiz?.questionsList ?? [];

  const handleQuizSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeQuiz || activeQuestions.length === 0) return;
    let correct = 0;
    activeQuestions.forEach((question, idx) => {
      if (quizAnswers[idx] === question.correctIndex) correct += 1;
    });
    const pct = Math.round((correct / activeQuestions.length) * 100);
    setState((prev) => ({
      ...prev,
      quizzes: prev.quizzes.map((qz) =>
        qz.id === activeQuiz.id ? { ...qz, score: `${pct}%`, status: "Completed" } : qz
      ),
    }));
    logAudit("QUIZ_COMPLETED", `${activeQuiz.title} • Score ${pct}%`, studentDisplayName);
    setActiveQuizId(null);
    setQuizAnswers({});
  };

  const handleRecordStudentPayment = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(payAmount);
    if (!payDesc.trim() || !Number.isFinite(numeric) || numeric <= 0 || !payMethod.trim()) return;
    const invoiceNo = `INV-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;
    const todayStr = new Date().toLocaleDateString("en-IN", {
      month: "short",
      day: "2-digit",
      year: "numeric",
    });
    const payer = studentProfile.name.trim() || "Student";
    setState((prev) => ({
      ...prev,
      payments: [
        {
          id: `pay-${Date.now()}`,
          invoiceNo,
          studentName: payer,
          description: payDesc.trim(),
          amount: `₹${numeric.toLocaleString("en-IN")}`,
          amountValue: numeric,
          date: todayStr,
          method: payMethod.trim(),
          status: "Pending",
        },
        ...prev.payments,
      ],
    }));
    pushNotification("admin", `Payment submitted: ${invoiceNo}`, `${payer} • ₹${numeric.toLocaleString("en-IN")}`);
    logAudit("PAYMENT_SUBMITTED", `${invoiceNo} • ₹${numeric.toLocaleString("en-IN")}`, payer);
    setPayDesc("");
    setPayAmount("");
    setPayMethod("");
    setPayModalOpen(false);
  };

  const handleDownloadCertificate = (cert: CertificateItem) => {
    const esc = (v: string) =>
      String(v || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    const photoHtml = studentProfile.avatarDataUrl
      ? `<img src="${esc(studentProfile.avatarDataUrl)}" alt="${esc(cert.studentName)}" class="stu-photo" />`
      : `<div class="stu-photo stu-initials">${esc((cert.studentName || "S").slice(0, 2).toUpperCase())}</div>`;
    const html = `<!doctype html>
<html>
<head><meta charset="utf-8"><title>${esc(cert.certCode)} - ${esc(cert.course)}</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; font-family: Georgia, serif; background: #F6F0E4; color: #003B3B; display: flex; justify-content: center; padding: 36px; }
  .cert { max-width: 920px; width: 100%; min-height: 540px; background: #FFFFFF; border: 6px solid #244C3A; outline: 2px solid #C96B50; outline-offset: -14px; padding: 36px; display: grid; grid-template-columns: 185px 1fr; gap: 36px; }
  .left-col { display: flex; flex-direction: column; justify-content: space-between; align-items: center; border-right: 1px solid #C9C4BA; padding-right: 28px; text-align: center; }
  .stu-photo { width: 124px; height: 148px; border-radius: 12px; object-fit: cover; border: 2px solid #244C3A; background: #F6F0E4; }
  .stu-initials { display: flex; align-items: center; justify-content: center; font-family: sans-serif; font-size: 32px; font-weight: 700; color: #244C3A; }
  .cert-no { font-family: sans-serif; font-size: 11px; color: #244C3A; letter-spacing: 0.08em; text-transform: uppercase; line-height: 1.6; }
  .cert-no strong { display: block; margin-top: 4px; font-size: 13px; color: #003B3B; letter-spacing: 0.04em; }
  .roshani-logo { width: 120px; height: auto; object-fit: contain; display: block; }
  .main-col { display: flex; flex-direction: column; justify-content: space-between; padding: 6px 8px; }
  .cert-top { border-bottom: 2px solid #C96B50; padding-bottom: 14px; }
  .cert-top .org { font-family: sans-serif; font-size: 11px; font-weight: 700; letter-spacing: 0.2em; color: #C96B50; text-transform: uppercase; }
  .cert-top h1 { margin: 8px 0 0; font-size: 40px; letter-spacing: 0.14em; color: #003B3B; text-transform: uppercase; }
  .cert-body { padding: 24px 0; }
  .cert-body p { font-family: sans-serif; font-size: 14px; color: #244C3A; margin: 8px 0; line-height: 1.6; }
  .cert-body h2 { margin: 10px 0 12px; font-size: 30px; color: #003B3B; }
  .cert-body .course { font-size: 20px; font-weight: 700; color: #244C3A; margin: 8px 0 14px; }
  .sigs { display: grid; grid-template-columns: 1fr 1fr; gap: 36px; padding-top: 20px; border-top: 1px solid #C9C4BA; }
  .sig { text-align: left; }
  .sig-line { height: 1px; background: #244C3A; margin-bottom: 8px; width: 85%; }
  .sig-name { font-size: 15px; font-weight: 700; color: #003B3B; }
  .sig-role { font-family: sans-serif; font-size: 11px; font-weight: 600; color: #C96B50; letter-spacing: 0.08em; text-transform: uppercase; margin-top: 2px; }
</style>
</head>
<body>
  <div class="cert">
    <div class="left-col">
      ${photoHtml}
      <div class="cert-no">Certificate No.<strong>${esc(cert.certCode)}</strong></div>
      <img src="${esc(window.location.origin)}/dashboard/roshani-logo.jpg" alt="Roshani Technologies Pvt. Ltd." class="roshani-logo" />
    </div>
    <div class="main-col">
      <div class="cert-top">
        <div class="org">Roshani Technologies Pvt. Ltd.</div>
        <h1>Certificate</h1>
      </div>
      <div class="cert-body">
        <p>This is to certify that</p>
        <h2>${esc(cert.studentName)}</h2>
        <p>has successfully completed the training programme in</p>
        <div class="course">${esc(cert.course)}</div>
        <p>Grade: <strong>${esc(cert.grade)}</strong> &nbsp;&bull;&nbsp; Issued On: <strong>${esc(cert.issuedOn)}</strong></p>
      </div>
      <div class="sigs">
        <div class="sig">
          <div class="sig-line"></div>
          <div class="sig-name">Dipak O. Shah</div>
          <div class="sig-role">Founder</div>
        </div>
        <div class="sig">
          <div class="sig-line"></div>
          <div class="sig-name">Jagruti D. Shah</div>
          <div class="sig-role">Director</div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${cert.certCode}.html`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardShell
      role="student"
      userName={studentDisplayName}
      userInitials={getInitials(studentProfile.name)}
      userSubtitle={studentProfile.batch.trim() || "Student Portal"}
      sections={sections}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      notifications={studentNotifs.slice(0, 5).map((n) => n.title)}
    >
      {portalRestricted ? (
        <div className="rounded-2xl border border-[#C96B50] bg-[#FFFFFF] p-8 text-center shadow-sm">
          <div className="inline-block rounded-full bg-[#C96B50]/15 px-3 py-1 text-xs font-bold text-[#C96B50]">
            Access Controlled by Admin
          </div>
          <h1 className="mt-3 text-xl font-bold text-[#003B3B]">
            Student Portal Access Restricted
          </h1>
          <p className="mx-auto mt-2 max-w-md text-xs text-[#244C3A]/80">
            {isCurrentStudentBlocked
              ? "This student account has been marked Blocked in the Admin Portal."
              : "The Student Portal is currently paused in Admin Portal Controls."}
          </p>
        </div>
      ) : (
        <>
          {joinedLecture && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#C96B50]/40 bg-[#FFFFFF] px-4 py-3 shadow-xs">
          <div>
            <div className="text-[11px] font-bold tracking-wide text-[#C96B50] uppercase">
              Live Google Meet Connected
            </div>
            <div className="text-xs font-bold text-[#003B3B]">
              {joinedLecture.title} &middot; {joinedLecture.instructor}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setMicMuted((m) => !m)}
              className="rounded-full border border-[#C9C4BA] bg-[#F6F0E4] px-3 py-1 text-[11px] font-semibold text-[#003B3B]"
            >
              {micMuted ? "Unmute Mic" : "Mute Mic"}
            </button>
            <a
              href={joinedLecture.meetUrl || "https://meet.google.com/"}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-[#244C3A] px-3 py-1 text-[11px] font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
            >
              Open Meet Window
            </a>
            <button
              type="button"
              onClick={() => {
                setJoinedLectureId(null);
                setMicMuted(false);
              }}
              className="rounded-full bg-[#C96B50] px-3 py-1 text-[11px] font-semibold text-[#FFFFFF] hover:opacity-90"
            >
              Leave Session
            </button>
          </div>
        </div>
      )}

      {activeTab === "dashboard" && (
        <div className="space-y-5">
          {/* Welcome Hero */}
          <div className="hero-banner-gradient rounded-2xl p-6 text-[#FFFFFF] shadow-sm sm:p-7">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-xl">
                <div className="text-xs font-medium text-[#C9C4BA]">
                  {firstName ? `Welcome, ${firstName}` : "Welcome to Student Portal"}
                </div>
                <h1 className="mt-1.5 text-3xl leading-tight font-extrabold tracking-tight text-[#FFFFFF] sm:text-4xl">
                  Keep building your
                  <br />
                  future.
                </h1>
                <p className="mt-2.5 text-xs leading-relaxed text-[#F6F0E4]/90 sm:text-[13px]">
                  You have {state.lectures.length} scheduled lectures and {pendingAssignmentsCount}{" "}
                  pending assignments across your active tracks.
                </p>
              </div>

              <div className="w-full max-w-[290px] rounded-2xl border border-[#FFFFFF]/20 bg-[#FFFFFF]/10 p-4 backdrop-blur-md">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#F6F0E4]">Profile completion</span>
                  <span className="font-bold text-[#FFFFFF]">{profileCompletionPct}%</span>
                </div>
                <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#FFFFFF]/20">
                  <div
                    className="h-full rounded-full bg-[#C96B50] transition-all"
                    style={{ width: `${profileCompletionPct}%` }}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("profile")}
                  className="mt-3 text-xs font-semibold text-[#C9C4BA] transition hover:text-[#FFFFFF]"
                >
                  {profileCompletionPct === 100 ? "Edit Profile" : "Complete Profile"} &rarr;
                </button>
              </div>
            </div>
          </div>

          {/* 8 KPI Cards (2 rows of 4) */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              icon={<BookIcon className="h-4 w-4 text-[#244C3A]" />}
              iconBg="bg-[#F6F0E4]"
              badgeText={enrolledCourses.length > 0 ? "Active" : "None yet"}
              badgeColor={enrolledCourses.length > 0 ? "green" : "teal"}
              value={enrolledCourses.length}
              label="Total Enrolled"
            />
            <KpiCard
              icon={<VideoIcon className="h-4 w-4 text-[#003B3B]" />}
              iconBg="bg-[#C9C4BA]/35"
              badgeText="In progress"
              badgeColor="teal"
              value={activeCoursesCount}
              label="Active Courses"
            />
            <KpiCard
              icon={<CheckCircleIcon className="h-4 w-4 text-[#244C3A]" />}
              iconBg="bg-[#F6F0E4]"
              badgeText="Finished"
              badgeColor="green"
              value={completedCoursesCount}
              label="Completed Courses"
            />
            <KpiCard
              icon={<CalendarIcon className="h-4 w-4 text-[#C96B50]" />}
              iconBg="bg-[#C96B50]/15"
              badgeText={pendingRequestsCount > 0 ? "Under review" : "No requests"}
              badgeColor="indigo"
              value={pendingRequestsCount}
              label="Pending Requests"
            />
            <KpiCard
              icon={<VideoIcon className="h-4 w-4 text-[#244C3A]" />}
              iconBg="bg-[#F6F0E4]"
              badgeText="Scheduled"
              badgeColor="green"
              value={state.lectures.length}
              label="Upcoming Lectures"
            />
            <KpiCard
              icon={<DocIcon className="h-4 w-4 text-[#C96B50]" />}
              iconBg="bg-[#C96B50]/15"
              badgeText={pendingAssignmentsCount > 0 ? "Action needed" : "Up to date"}
              badgeColor={pendingAssignmentsCount > 0 ? "red" : "green"}
              value={pendingAssignmentsCount}
              label="Pending Assignments"
            />
            <KpiCard
              icon={<TrendIcon className="h-4 w-4 text-[#003B3B]" />}
              iconBg="bg-[#C9C4BA]/35"
              badgeText="Average"
              badgeColor="teal"
              value={`${overallProgress}%`}
              label="Overall Progress"
            />
            <KpiCard
              icon={<AwardIcon className="h-4 w-4 text-[#244C3A]" />}
              iconBg="bg-[#F6F0E4]"
              badgeText="Issued"
              badgeColor="green"
              value={myCertificates.length}
              label="Certificates Earned"
            />
          </div>

          {/* Upcoming Lectures Panel */}
          <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-5 shadow-[0_2px_10px_rgba(0,59,59,0.03)]">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#003B3B]">Upcoming lectures</h2>
                <p className="text-xs text-[#244C3A]/75">Your scheduled live sessions</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("lectures")}
                className="text-xs font-semibold text-[#C96B50] hover:underline"
              >
                View schedule
              </button>
            </div>

            {filteredLectures.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#C9C4BA] bg-[#F6F0E4]/50 p-5 text-center text-xs text-[#244C3A]/75">
                No lectures scheduled yet. Lectures added in Faculty or Admin portals will appear here.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredLectures.slice(0, 3).map((lec) => {
                  const isJoined = joinedLectureId === lec.id;
                  return (
                    <div
                      key={lec.id}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/75 px-4 py-3 sm:flex-row sm:items-center"
                    >
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFFFFF] text-[#244C3A] shadow-xs">
                          <VideoIcon className="h-4 w-4" />
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-bold text-[#003B3B]">{lec.title}</span>
                            <span className="rounded-md bg-[#C9C4BA]/45 px-2 py-0.5 text-[10px] font-semibold text-[#003B3B]">
                              {lec.mode}
                            </span>
                          </div>
                          <div className="mt-0.5 text-[11px] text-[#244C3A]/80">
                            {lec.course} &middot; {lec.instructor} &middot; {lec.date} ({lec.time})
                          </div>
                        </div>
                      </div>

                      {lec.mode === "Offline" ? (
                        <span className="inline-flex shrink-0 items-center rounded-full border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-1.5 text-[11px] font-medium text-[#244C3A]">
                          {lec.location || "Campus Classroom"}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setJoinedLectureId(isJoined ? null : lec.id)}
                          className={`shrink-0 rounded-full px-4 py-1.5 text-[11.5px] font-semibold text-[#FFFFFF] transition ${
                            isJoined ? "bg-[#C96B50] hover:opacity-90" : "bg-[#244C3A] hover:bg-[#003B3B]"
                          }`}
                        >
                          {isJoined ? "Leave Meet" : "Join Meet"}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {state.announcements.length > 0 && (
            <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-5 shadow-[0_2px_10px_rgba(0,59,59,0.03)]">
              <h2 className="text-base font-bold text-[#003B3B]">Announcements</h2>
              <p className="text-xs text-[#244C3A]/75">Broadcasts from Admin &amp; Faculty</p>
              <div className="mt-4 space-y-2.5">
                {state.announcements.slice(0, 4).map((a) => (
                  <div
                    key={a.id}
                    className="rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/75 px-4 py-3"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-[#C96B50]">{a.audience}</span>
                      <span className="text-[#244C3A]/70">{a.postedAt}</span>
                    </div>
                    <div className="mt-1 text-xs font-bold text-[#003B3B]">{a.title}</div>
                    <p className="mt-0.5 text-xs text-[#244C3A]/85">{a.body}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === "my-courses" && (
        <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C9C4BA]/50 pb-4">
            <div>
              <h1 className="text-lg font-bold text-[#003B3B]">My Enrolled Courses</h1>
              <p className="mt-0.5 text-xs text-[#244C3A]/75">
                Courses appear here once your enrolment request is approved by Admin
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab("browse")}
              className="rounded-full bg-[#244C3A] px-4 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
            >
              Browse Courses
            </button>
          </div>

          {filteredEnrolled.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-[#C9C4BA] bg-[#F6F0E4]/50 p-6 text-center text-xs text-[#244C3A]/75">
              No approved course enrolments yet. Request a course seat in{" "}
              <button
                type="button"
                onClick={() => setActiveTab("browse")}
                className="font-bold text-[#C96B50] underline"
              >
                Browse Courses
              </button>{" "}
              and approve it from the Admin portal.
            </div>
          ) : (
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredEnrolled.map((c) => (
                <div
                  key={c.id}
                  className="flex flex-col justify-between rounded-xl border border-[#C9C4BA]/70 bg-[#F6F0E4]/65 p-5"
                >
                  <div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="rounded-full bg-[#FFFFFF] px-2.5 py-0.5 font-semibold text-[#244C3A]">
                        {normalizeCourseCategory(c.category)}
                      </span>
                      <span
                        className={`font-semibold ${
                          c.status === "Completed" ? "text-[#244C3A]" : "text-[#C96B50]"
                        }`}
                      >
                        {c.status}
                      </span>
                    </div>
                    <h3 className="mt-3 text-sm font-bold text-[#003B3B]">{c.title}</h3>
                    <p className="mt-1 text-xs text-[#244C3A]/75">{c.subtitle}</p>
                  </div>
                  <div className="mt-4">
                    <div className="flex justify-between text-[11px] font-medium text-[#244C3A]/80">
                      <span>{c.instructor}</span>
                      <span>{c.progress}%</span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#C9C4BA]/45">
                      <div className="h-full rounded-full bg-[#244C3A]" style={{ width: `${c.progress}%` }} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "browse" && (
        <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C9C4BA]/50 pb-4">
            <div>
              <h1 className="text-lg font-bold text-[#003B3B]">Browse Courses</h1>
              <p className="mt-0.5 text-xs text-[#244C3A]/75">
                Explore published courses or submit a seat request directly
              </p>
            </div>
          </div>

          {filteredCatalog.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-[#C9C4BA] bg-[#F6F0E4]/50 p-6 text-center text-xs text-[#244C3A]/75">
              No courses published yet. Add courses in Admin or Faculty, or click &ldquo;+ Request Course Seat&rdquo; above to enter a course name.
            </div>
          ) : (
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredCatalog.map((c) => {
                const req = myEnrolmentRequests.find(
                  (e) => e.course.toLowerCase() === c.title.toLowerCase()
                );
                const isApproved = req?.status === "Approved";
                const isPending = req?.status === "Pending";
                return (
                  <div
                    key={c.id}
                    className="flex flex-col justify-between rounded-xl border border-[#C9C4BA]/70 bg-[#F6F0E4]/65 p-5"
                  >
                    <div>
                      {c.coverImage && (
                        <div className="mb-3 overflow-hidden rounded-lg border border-[#C9C4BA]/50 bg-[#FFFFFF]">
                          <img
                            src={c.coverImage}
                            alt={c.title}
                            className="h-28 w-full object-cover"
                          />
                        </div>
                      )}
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="rounded-full bg-[#FFFFFF] px-2.5 py-0.5 font-semibold text-[#244C3A]">
                          {normalizeCourseCategory(c.category)}
                        </span>
                        {c.duration && (
                          <span className="font-medium text-[#244C3A]/75">{c.duration}</span>
                        )}
                      </div>
                      <h3 className="mt-3 text-sm font-bold text-[#003B3B]">{c.title}</h3>
                      <p className="mt-1 text-xs text-[#244C3A]/75">{c.subtitle}</p>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-[#C9C4BA]/45 pt-3">
                      <span className="text-[11px] font-medium text-[#244C3A]/80">{c.batch}</span>
                      {isApproved ? (
                        <span className="rounded-full bg-[#244C3A]/15 px-3 py-1 text-[11px] font-semibold text-[#244C3A]">
                          Enrolled
                        </span>
                      ) : controls.allowStudentSeatRequests ? (
                        <button
                          type="button"
                          onClick={() => openSeatRequest({ id: c.id, title: c.title })}
                          className={`rounded-full px-3.5 py-1 text-[11px] font-semibold transition ${
                            isPending
                              ? "border border-[#C96B50] bg-[#FFFFFF] text-[#C96B50] hover:bg-[#C96B50]/10"
                              : "bg-[#244C3A] text-[#FFFFFF] hover:bg-[#003B3B]"
                          }`}
                        >
                          {isPending ? "Cancel Request" : "Request Seat"}
                        </button>
                      ) : (
                        <span className="text-[11px] font-semibold text-[#244C3A]/60">
                          Paused
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === "lectures" && (
        <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-6">
          <div className="border-b border-[#C9C4BA]/50 pb-4">
            <h1 className="text-lg font-bold text-[#003B3B]">Live Lectures Schedule</h1>
            <p className="text-xs text-[#244C3A]/75">Online, Hybrid &amp; Campus sessions</p>
          </div>
          {filteredLectures.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-[#C9C4BA] bg-[#F6F0E4]/50 p-6 text-center text-xs text-[#244C3A]/75">
              No lectures scheduled yet.
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {filteredLectures.map((lec) => {
                const isJoined = joinedLectureId === lec.id;
                return (
                  <div
                    key={lec.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/75 px-4 py-3 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-[#003B3B]">{lec.title}</span>
                        <span className="rounded-md bg-[#C9C4BA]/45 px-2 py-0.5 text-[10px] font-semibold text-[#003B3B]">
                          {lec.mode}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#244C3A]/80">
                        {lec.course} &middot; {lec.instructor} &middot; {lec.date} ({lec.time})
                      </div>
                    </div>
                    {lec.mode === "Offline" ? (
                      <span className="inline-flex shrink-0 items-center rounded-full border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-1.5 text-[11px] font-medium text-[#244C3A]">
                        {lec.location || "Campus Classroom"}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setJoinedLectureId(isJoined ? null : lec.id)}
                        className={`shrink-0 rounded-full px-4 py-1.5 text-[11.5px] font-semibold text-[#FFFFFF] transition ${
                          isJoined ? "bg-[#C96B50] hover:opacity-90" : "bg-[#244C3A] hover:bg-[#003B3B]"
                        }`}
                      >
                        {isJoined ? "Leave Meet" : "Join Meet"}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === "materials" && (
        <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-6">
          <div className="border-b border-[#C9C4BA]/50 pb-4">
            <h1 className="text-lg font-bold text-[#003B3B]">Study Materials</h1>
            <p className="text-xs text-[#244C3A]/75">Shared workbooks, templates, and reference packs</p>
          </div>
          {state.materials.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-[#C9C4BA] bg-[#F6F0E4]/50 p-6 text-center text-xs text-[#244C3A]/75">
              No study materials uploaded yet.
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {state.materials.map((m) => (
                <div
                  key={m.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/75 p-4"
                >
                  <div>
                    <div className="text-xs font-bold text-[#003B3B]">{m.title}</div>
                    <div className="mt-0.5 text-[11px] text-[#244C3A]/80">
                      {m.course} &middot; Updated {m.updated}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-1 text-[11px] font-semibold text-[#244C3A]">
                      {m.format} &middot; {m.size}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const item = m as typeof m & { fileDataUrl?: string; fileName?: string };
                        if (item.fileDataUrl) {
                          setPreviewAttachment({
                            name: item.fileName || item.title,
                            dataUrl: item.fileDataUrl,
                          });
                        } else {
                          const summary = `${m.title}\nCourse: ${m.course}\nFormat: ${m.format}\nSize: ${m.size}\nUpdated: ${m.updated}`;
                          setPreviewAttachment({
                            name: m.title,
                            dataUrl: `data:text/plain;charset=utf-8,${encodeURIComponent(summary)}`,
                          });
                        }
                      }}
                      className="rounded-full bg-[#244C3A] px-3.5 py-1 text-[11px] font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
                    >
                      View
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "assignments" && (
        <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-6">
          <div className="border-b border-[#C9C4BA]/50 pb-4">
            <h1 className="text-lg font-bold text-[#003B3B]">Assignments</h1>
            <p className="text-xs text-[#244C3A]/75">Upload deliverables for faculty grading</p>
          </div>
          {state.assignments.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-[#C9C4BA] bg-[#F6F0E4]/50 p-6 text-center text-xs text-[#244C3A]/75">
              No assignments published yet. Faculty can create assignments in the Faculty portal.
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {state.assignments.map((a) => {
                const sub = mySubmissionsByAsg.get(a.id) ?? mySubmissionsByAsg.get(a.title);
                return (
                  <div
                    key={a.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/75 p-4"
                  >
                    <div>
                      <div className="text-sm font-bold text-[#003B3B]">{a.title}</div>
                      <div className="mt-0.5 text-xs text-[#244C3A]/75">
                        {a.course} &middot; Due {a.dueDate}
                        {a.dueTime ? ` at ${a.dueTime}` : ""}
                      </div>
                      {a.attachmentName && (
                        <div className="mt-1 text-[11px] font-semibold text-[#003B3B]">
                          {a.attachmentDataUrl ? (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewAttachment({
                                  name: a.attachmentName || "Attachment",
                                  dataUrl: a.attachmentDataUrl || "",
                                })
                              }
                              className="inline-flex items-center gap-1 text-[#C96B50] underline hover:opacity-80"
                            >
                              Attachment: {a.attachmentName} (Open)
                            </button>
                          ) : (
                            <span>Attachment: {a.attachmentName}</span>
                          )}
                        </div>
                      )}
                      {sub && (
                        <div className="mt-1 text-[11px] font-semibold text-[#244C3A]">
                          Uploaded: {sub.fileName} ({sub.submittedAt})
                          {sub.score !== null && ` • Score: ${sub.score}/100`}
                          {sub.feedback && ` • Feedback: ${sub.feedback}`}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          sub
                            ? sub.isLate
                              ? "border border-red-500 bg-red-50 text-red-600"
                              : "bg-[#244C3A]/15 text-[#244C3A]"
                            : a.status === "Urgent"
                              ? "bg-[#C96B50]/15 text-[#C96B50]"
                              : "border border-[#C9C4BA] bg-[#FFFFFF] text-[#003B3B]"
                        }`}
                      >
                        {sub
                          ? sub.score !== null
                            ? sub.isLate
                              ? `Submitted Late (${sub.score}%)`
                              : `Graded (${sub.score}%)`
                            : sub.isLate
                              ? "Submitted Late"
                              : "Submitted"
                          : a.status}
                      </span>
                      {sub ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              if (sub.fileDataUrl) {
                                setPreviewAttachment({
                                  name: sub.fileName || a.title,
                                  dataUrl: sub.fileDataUrl,
                                });
                              } else {
                                const summary = `Assignment: ${a.title}\nFile: ${sub.fileName}\nSubmitted At: ${sub.submittedAt}\n\nFile preview is unavailable because the file data was not stored (for example, file exceeded 2 MB).`;
                                setPreviewAttachment({
                                  name: sub.fileName || a.title,
                                  dataUrl: `data:text/plain;charset=utf-8,${encodeURIComponent(summary)}`,
                                });
                              }
                            }}
                            className="rounded-full border border-[#244C3A]/30 bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#003B3B] hover:bg-[#F6F0E4]"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setGradeModal({
                                title: a.title,
                                course: a.course,
                                fileName: sub.fileName,
                                submittedAt: sub.submittedAt,
                                score: sub.score,
                                feedback: sub.feedback,
                              })
                            }
                            className="rounded-full bg-[#244C3A] px-3 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
                          >
                            Grade
                          </button>
                          {!isSubmissionGraded(sub) && (
                            <button
                              type="button"
                              onClick={() => handleRemoveSubmission(a.id, a.title)}
                              className="rounded-full border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#C96B50] hover:bg-[#F6F0E4]"
                            >
                              Remove File
                            </button>
                          )}
                        </>
                      ) : controls.allowStudentUploads ? (
                        <button
                          type="button"
                          onClick={() => {
                            setUploadingAssignmentId(a.id);
                            setSelectedFileName("");
                          }}
                          className="rounded-full bg-[#244C3A] px-3.5 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
                        >
                          Upload File
                        </button>
                      ) : (
                        <span className="rounded-full border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-1 text-[11px] font-semibold text-[#244C3A]/65">
                          Uploads Paused
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === "quizzes" && (
        <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-6">
          <div className="border-b border-[#C9C4BA]/50 pb-4">
            <h1 className="text-lg font-bold text-[#003B3B]">Quizzes &amp; Assessments</h1>
            <p className="text-xs text-[#244C3A]/75">Complete assessments published by faculty</p>
          </div>
          {state.quizzes.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-[#C9C4BA] bg-[#F6F0E4]/50 p-6 text-center text-xs text-[#244C3A]/75">
              No quizzes available yet. Faculty can create quizzes with custom questions in the Faculty portal.
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {state.quizzes.map((qz) => (
                <div
                  key={qz.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/75 p-4"
                >
                  <div>
                    <div className="text-xs font-bold text-[#003B3B]">{qz.title}</div>
                    <div className="mt-0.5 text-[11px] text-[#244C3A]/80">
                      {qz.course} &middot; {qz.questions} Questions &middot; {qz.duration}
                    </div>
                  </div>
                  {qz.score ? (
                    <span className="rounded-full bg-[#244C3A]/15 px-3 py-1 text-[11px] font-semibold text-[#244C3A]">
                      Score: {qz.score}
                    </span>
                  ) : qz.status === "Available" ? (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveQuizId(qz.id);
                        setQuizAnswers({});
                      }}
                      className="rounded-full bg-[#C96B50] px-4 py-1.5 text-[11px] font-semibold text-[#FFFFFF] hover:opacity-90"
                    >
                      Start Quiz
                    </button>
                  ) : (
                    <span className="rounded-full border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-1 text-[11px] font-semibold text-[#244C3A]">
                      {qz.status}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "certificates" && (
        <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-6">
          <div className="border-b border-[#C9C4BA]/50 pb-4">
            <h1 className="text-lg font-bold text-[#003B3B]">Verified Certificates</h1>
            <p className="text-xs text-[#244C3A]/75">Completion credentials issued by Admin</p>
          </div>
          {myCertificates.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-[#C9C4BA] bg-[#F6F0E4]/50 p-6 text-center text-xs text-[#244C3A]/75">
              No certificates issued yet.
            </div>
          ) : (
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {myCertificates.map((cert) => (
                <div
                  key={cert.id}
                  className="flex flex-col justify-between rounded-xl border border-[#C9C4BA]/70 bg-[#F6F0E4]/75 p-4"
                >
                  <div>
                    <span className="rounded-full bg-[#244C3A]/15 px-2.5 py-0.5 text-[10.5px] font-bold text-[#244C3A]">
                      {cert.certCode}
                    </span>
                    <div className="mt-3 text-sm font-bold text-[#003B3B]">{cert.course}</div>
                    <div className="mt-1 text-xs text-[#244C3A]/80">
                      {cert.studentName} &middot; {cert.issuedOn} &middot; {cert.grade}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDownloadCertificate(cert)}
                    className="mt-4 w-full rounded-full bg-[#244C3A] py-1.5 text-xs font-semibold text-[#FFFFFF] transition hover:bg-[#003B3B]"
                  >
                    Download Certificate
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "payments" && (
        <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C9C4BA]/50 pb-4">
            <div>
              <h1 className="text-lg font-bold text-[#003B3B]">Payments &amp; Fee Receipts</h1>
              <p className="text-xs text-[#244C3A]/75">Track your fee transactions</p>
            </div>
          </div>
          {myPayments.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-[#C9C4BA] bg-[#F6F0E4]/50 p-6 text-center text-xs text-[#244C3A]/75">
              No payment records yet.
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {myPayments.map((pay) => (
                <div
                  key={pay.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/75 p-4"
                >
                  <div>
                    <div className="text-xs font-bold text-[#003B3B]">
                      {pay.invoiceNo} &middot; {pay.description}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#244C3A]/80">
                      {pay.studentName} &middot; {pay.date} &middot; Method: {pay.method}
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="text-sm font-bold text-[#003B3B]">{pay.amount}</span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        pay.status === "Paid"
                          ? "bg-[#244C3A]/15 text-[#244C3A]"
                          : "bg-[#C96B50]/15 text-[#C96B50]"
                      }`}
                    >
                      {pay.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "notifications" && (
        <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C9C4BA]/50 pb-4">
            <div>
              <h1 className="text-lg font-bold text-[#003B3B]">Notifications</h1>
              <p className="text-xs text-[#244C3A]/75">{unreadCount} unread updates</p>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() =>
                  setState((prev) => ({
                    ...prev,
                    notifications: prev.notifications.map((n) =>
                      isStudentNotificationVisible(n, currentStudentTarget)
                        ? { ...n, unread: false }
                        : n
                    ),
                  }))
                }
                className="rounded-full bg-[#244C3A] px-3.5 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
              >
                Mark all read
              </button>
            )}
          </div>
          {studentNotifs.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-[#C9C4BA] bg-[#F6F0E4]/50 p-6 text-center text-xs text-[#244C3A]/75">
              No notifications yet. Activity updates from courses, lectures, and grading appear here.
            </div>
          ) : (
            <div className="mt-5 space-y-2.5">
              {studentNotifs.map((n) => (
                <div
                  key={n.id}
                  onClick={() => setSelectedNotifId((prev) => (prev === n.id ? null : n.id))}
                  className="flex cursor-pointer flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/75 px-4 py-3 transition hover:border-[#244C3A]/40"
                >
                  <div>
                    <div className="text-xs font-bold text-[#003B3B]">{n.title}</div>
                    <div className="mt-0.5 text-[11px] text-[#244C3A]/80">{n.meta}</div>
                  </div>
                  {selectedNotifId === n.id && (
                    <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() =>
                          setState((prev) => ({
                            ...prev,
                            notifications: prev.notifications.map((item) =>
                              item.id === n.id ? { ...item, unread: !item.unread } : item
                            ),
                          }))
                        }
                        className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                          n.unread
                            ? "bg-[#C96B50] text-[#FFFFFF]"
                            : "border border-[#C9C4BA] bg-[#FFFFFF] text-[#244C3A]"
                        }`}
                      >
                        {n.unread ? "Read" : "Unread"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setState((prev) => ({
                            ...prev,
                            notifications: prev.notifications.filter((item) => item.id !== n.id),
                          }));
                          setSelectedNotifId(null);
                        }}
                        className="rounded-full border border-[#C96B50]/50 bg-[#FFFFFF] px-3 py-1 text-[11px] font-semibold text-[#C96B50] hover:bg-[#C96B50] hover:text-[#FFFFFF]"
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "profile" && (
        <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-6">
          <div className="border-b border-[#C9C4BA]/50 pb-4">
            <h1 className="text-lg font-bold text-[#003B3B]">My Student Profile</h1>
            <p className="text-xs text-[#244C3A]/75">
              {studentProfile.name || "Enter your details below"}
              {studentProfile.batch ? ` • ${studentProfile.batch}` : ""}
            </p>
            <div className="mt-2 inline-flex items-center gap-2 rounded-full border border-[#244C3A]/20 bg-[#F6F0E4] px-3 py-1 text-[11px] font-semibold text-[#003B3B]">
              <span>Student ID:</span>
              <span className="font-mono font-bold text-[#244C3A]">
                {studentProfile.studentCode || "ROS-STU-PENDING"}
              </span>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-4 rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/55 p-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#C9C4BA] bg-[#244C3A] text-base font-bold text-[#FFFFFF]">
              {studentProfile.avatarDataUrl ? (
                <img
                  src={studentProfile.avatarDataUrl}
                  alt={studentProfile.name || "Student photo"}
                  className="h-full w-full object-cover"
                />
              ) : (
                (studentProfile.name || "S").slice(0, 2).toUpperCase()
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-[#003B3B]">Profile Picture (for Certificate)</div>
              <p className="mt-0.5 text-[11px] text-[#244C3A]/75">
                Upload a clear passport-style photo (JPG or PNG, max 2 MB).
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <label className="cursor-pointer rounded-full bg-[#244C3A] px-3.5 py-1 text-[11px] font-semibold text-[#FFFFFF] hover:bg-[#003B3B]">
                  Upload Photo
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file || file.size > 2 * 1024 * 1024) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        const result = typeof reader.result === "string" ? reader.result : "";
                        if (!result) return;
                        setState((prev) => ({
                          ...prev,
                          studentProfile: {
                            ...prev.studentProfile,
                            avatarDataUrl: result,
                          },
                        }));
                      };
                      reader.readAsDataURL(file);
                    }}
                  />
                </label>
                {studentProfile.avatarDataUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      setState((prev) => ({
                        ...prev,
                        studentProfile: {
                          ...prev.studentProfile,
                          avatarDataUrl: undefined,
                        },
                      }))
                    }
                    className="rounded-full border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-1 text-[11px] font-semibold text-[#C96B50] hover:bg-[#F6F0E4]"
                  >
                    Remove Photo
                  </button>
                )}
              </div>
            </div>
          </div>
          <form
            className="mt-5 grid max-w-2xl gap-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (draftPhone && !/^\d{10}$/.test(draftPhone)) return;
              setState((prev) => ({
                ...prev,
                studentProfile: {
                  name: draftName.trim(),
                  email: draftEmail.trim(),
                  phone: draftPhone.trim(),
                  city: draftCity.trim(),
                  batch: draftBatch.trim(),
                },
              }));
              setProfileSavedAt(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
            }}
          >
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#003B3B]">Student Name</label>
              <input
                required
                value={draftName}
                placeholder="Enter full name"
                onChange={(e) => {
                  setDraftName(e.target.value);
                  setProfileSavedAt(null);
                }}
                className="w-full rounded-xl border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-2 text-xs font-medium text-[#003B3B] focus:border-[#244C3A] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#003B3B]">Email</label>
              <input
                type="email"
                required
                value={draftEmail}
                placeholder="Enter email address"
                onChange={(e) => {
                  setDraftEmail(e.target.value);
                  setProfileSavedAt(null);
                }}
                className="w-full rounded-xl border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-2 text-xs font-medium text-[#003B3B] focus:border-[#244C3A] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#003B3B]">Phone</label>
              <input
                type="tel"
                inputMode="numeric"
                pattern="[0-9]{10}"
                title="number invalid"
                value={draftPhone}
                placeholder="10-digit phone number"
                aria-invalid={draftPhone.length > 0 && draftPhone.length !== 10}
                aria-describedby={
                  draftPhone.length > 0 && draftPhone.length !== 10
                    ? "student-phone-error"
                    : undefined
                }
                onChange={(e) => {
                  const digitsOnly = e.target.value.replace(/\D/g, "");
                  setDraftPhone(digitsOnly);
                  setProfileSavedAt(null);
                }}
                className="w-full rounded-xl border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-2 text-xs text-[#003B3B] focus:border-[#244C3A] focus:outline-none"
              />
              {draftPhone.length > 0 && draftPhone.length !== 10 && (
                <p id="student-phone-error" className="mt-1 text-xs font-semibold text-red-600">
                  number invalid
                </p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#003B3B]">City</label>
              <input
                value={draftCity}
                placeholder="Enter city"
                onChange={(e) => {
                  setDraftCity(e.target.value);
                  setProfileSavedAt(null);
                }}
                className="w-full rounded-xl border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-2 text-xs text-[#003B3B] focus:border-[#244C3A] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#003B3B]">Primary Batch</label>
              <input
                value={draftBatch}
                placeholder="Enter batch name"
                onChange={(e) => {
                  setDraftBatch(e.target.value);
                  setProfileSavedAt(null);
                }}
                className="w-full rounded-xl border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-2 text-xs text-[#003B3B] focus:border-[#244C3A] focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-3 sm:col-span-2">
              <button
                type="submit"
                className="rounded-full bg-[#244C3A] px-5 py-2 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
              >
                Save Profile Changes
              </button>
              {profileSavedAt && (
                <span className="text-xs font-semibold text-[#244C3A]">
                  Updated at {profileSavedAt}
                </span>
              )}
            </div>
          </form>
        </div>
      )}

      {activeTab === "help" && <HelpSupportPanel role="student" />}

      {/* Assignment Upload Modal */}
      <FilePreviewModal
        file={previewAttachment}
        onClose={() => setPreviewAttachment(null)}
      />

      {uploadingAssignmentId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#003B3B]/45 p-4 backdrop-blur-xs"
          onClick={() => setUploadingAssignmentId(null)}
        >
          <form
            onSubmit={handleAssignmentSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[#C9C4BA] bg-[#FFFFFF] p-6 shadow-2xl"
          >
            <h3 className="text-sm font-bold text-[#003B3B]">Upload Assignment Deliverable</h3>
            <p className="mt-1 text-xs text-[#244C3A]/75">Select a file from your device.</p>
            <div className="mt-4">
              <input
                type="file"
                required
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) {
                    setSelectedFileName("");
                    setSelectedFileDataUrl("");
                    setReadingFile(false);
                    return;
                  }
                  setSelectedFileName(file.name);
                  if (file.size <= 2 * 1024 * 1024) {
                    setReadingFile(true);
                    const reader = new FileReader();
                    reader.onload = () => {
                      setSelectedFileDataUrl(typeof reader.result === "string" ? reader.result : "");
                      setReadingFile(false);
                    };
                    reader.onerror = () => {
                      setSelectedFileDataUrl("");
                      setReadingFile(false);
                    };
                    reader.readAsDataURL(file);
                  } else {
                    setSelectedFileDataUrl("");
                    setReadingFile(false);
                  }
                }}
                className="block w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 p-2 text-xs text-[#003B3B]"
              />
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setUploadingAssignmentId(null)}
                className="rounded-full border border-[#C9C4BA] px-4 py-1.5 text-xs font-semibold text-[#244C3A]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={readingFile}
                className="rounded-full bg-[#244C3A] px-4 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B] disabled:opacity-60"
              >
                {readingFile ? "Reading..." : "Submit File"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Course Seat Request Modal */}
      {requestModalCourse && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#003B3B]/45 p-4 backdrop-blur-xs"
          onClick={() => setRequestModalCourse(null)}
        >
          <form
            onSubmit={handleConfirmSeatRequest}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[#C9C4BA] bg-[#FFFFFF] p-6 shadow-2xl"
          >
            <h3 className="text-base font-bold text-[#003B3B]">Request Course Enrolment</h3>
            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">Course Title</label>
                <input
                  required
                  value={requestModalCourse.title || reqCourseName}
                  readOnly={Boolean(requestModalCourse.title)}
                  onChange={(e) => setReqCourseName(e.target.value)}
                  placeholder="Enter course name"
                  className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">Student Name</label>
                <input
                  required
                  value={reqStudentName}
                  onChange={(e) => setReqStudentName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">Email Address</label>
                <input
                  type="email"
                  required
                  value={reqStudentEmail}
                  onChange={(e) => setReqStudentEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRequestModalCourse(null)}
                className="rounded-full border border-[#C9C4BA] px-4 py-1.5 text-xs font-semibold text-[#244C3A]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#244C3A] px-5 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
              >
                Submit Request
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Record Fee Payment Modal */}
      {payModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#003B3B]/45 p-4 backdrop-blur-xs"
          onClick={() => setPayModalOpen(false)}
        >
          <form
            onSubmit={handleRecordStudentPayment}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[#C9C4BA] bg-[#FFFFFF] p-6 shadow-2xl"
          >
            <h3 className="text-base font-bold text-[#003B3B]">Record Fee Payment</h3>
            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">Description</label>
                <input
                  required
                  value={payDesc}
                  onChange={(e) => setPayDesc(e.target.value)}
                  placeholder="Enter fee or installment description"
                  className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-[#003B3B]">Amount (INR)</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    placeholder="Enter amount"
                    className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-[#003B3B]">Payment Method</label>
                  <input
                    required
                    value={payMethod}
                    onChange={(e) => setPayMethod(e.target.value)}
                    placeholder="Enter payment method"
                    className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                  />
                </div>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPayModalOpen(false)}
                className="rounded-full border border-[#C9C4BA] px-4 py-1.5 text-xs font-semibold text-[#244C3A]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#244C3A] px-5 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
              >
                Submit Payment
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Interactive Quiz Runner Modal */}
      {activeQuiz && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#003B3B]/45 p-4 backdrop-blur-xs"
          onClick={() => setActiveQuizId(null)}
        >
          <form
            onSubmit={handleQuizSubmit}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#C9C4BA] bg-[#FFFFFF] p-6 shadow-2xl"
          >
            <div className="border-b border-[#C9C4BA]/50 pb-3">
              <span className="rounded-full bg-[#C96B50]/15 px-2.5 py-0.5 text-[10px] font-bold text-[#C96B50]">
                {activeQuiz.course}
              </span>
              <h3 className="mt-1.5 text-base font-bold text-[#003B3B]">{activeQuiz.title}</h3>
            </div>
            {activeQuestions.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-[#C9C4BA] bg-[#F6F0E4]/50 p-4 text-xs text-[#244C3A]/80">
                This quiz has no questions yet. Add questions when creating the quiz in the Faculty portal.
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                {activeQuestions.map((question, qIdx) => (
                  <div key={qIdx} className="rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/65 p-3.5">
                    <div className="text-xs font-bold text-[#003B3B]">
                      {qIdx + 1}. {question.prompt}
                    </div>
                    <div className="mt-2.5 space-y-1.5">
                      {question.options.map((opt, optIdx) => (
                        <label
                          key={optIdx}
                          className="flex cursor-pointer items-center gap-2 rounded-lg bg-[#FFFFFF] px-3 py-1.5 text-xs text-[#244C3A]"
                        >
                          <input
                            type="radio"
                            name={`q-${qIdx}`}
                            required
                            checked={quizAnswers[qIdx] === optIdx}
                            onChange={() =>
                              setQuizAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))
                            }
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActiveQuizId(null)}
                className="rounded-full border border-[#C9C4BA] px-4 py-1.5 text-xs font-semibold text-[#244C3A]"
              >
                Cancel
              </button>
              {activeQuestions.length > 0 && (
                <button
                  type="submit"
                  className="rounded-full bg-[#244C3A] px-5 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
                >
                  Submit Quiz
                </button>
              )}
            </div>
          </form>
        </div>
      )}
      {gradeModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#003B3B]/45 p-4 backdrop-blur-xs"
          onClick={() => setGradeModal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[#C9C4BA] bg-[#FFFFFF] p-6 shadow-2xl"
          >
            <div className="border-b border-[#C9C4BA]/50 pb-3">
              <div className="text-[11px] font-semibold text-[#244C3A]/75">
                {gradeModal.course} &middot; Submitted {gradeModal.submittedAt}
              </div>
              <h3 className="mt-0.5 text-base font-bold text-[#003B3B]">{gradeModal.title}</h3>
            </div>

            <div className="mt-4 space-y-3 text-xs text-[#003B3B]">
              <div className="rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/75 p-3">
                <div className="text-[11px] font-semibold text-[#244C3A]/75">Faculty Grade</div>
                <div className="mt-1 text-base font-bold text-[#003B3B]">
                  {typeof gradeModal.score === "number"
                    ? `${gradeModal.score}%`
                    : "Pending Faculty Review"}
                </div>
              </div>

              <div className="rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/40 p-3">
                <div className="text-[11px] font-semibold text-[#244C3A]/75">Faculty Feedback</div>
                <p className="mt-1 leading-relaxed text-[#003B3B]">
                  {gradeModal.feedback || "No faculty feedback yet."}
                </p>
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setGradeModal(null)}
                className="rounded-full bg-[#244C3A] px-4 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
        </>
      )}
    </DashboardShell>
  );
}
