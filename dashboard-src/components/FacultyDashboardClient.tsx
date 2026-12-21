"use client";

import { useEffect, useState } from "react";
import DashboardShell, { NavSection } from "@/components/DashboardShell";
import KpiCard from "@/components/KpiCard";
import {
  BookIcon,
  CalendarIcon,
  CheckCircleIcon,
  DocIcon,
  GridIcon,
  LayersIcon,
  MegaphoneIcon,
  TrendIcon,
  UserIcon,
  VideoIcon,
} from "@/components/Icons";
import { normalizeCourseCategory, QuizQuestion, SubmissionItem } from "@/lib/lms-data";
import { useLmsStore } from "@/lib/lms-store";
import useDashboardTab from "@/lib/use-dashboard-tab";
import HelpSupportPanel from "@/components/HelpSupportPanel";
import { FilePreviewModal } from "@/components/FilePreviewModal";

function getInitials(fullName: string) {
  const cleaned = fullName.replace(/^(Mr\.|Ms\.|Mrs\.|Prof\.|Dr\.)\s+/i, "");
  const parts = cleaned.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "FA";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function FacultyDashboardClient() {
  const { state, hydrated, setState, logAudit, pushNotification } = useLmsStore();
  const [activeTab, setActiveTab] = useDashboardTab("dashboard");
  const [searchQuery, setSearchQuery] = useState("");
  const [startedLectureId, setStartedLectureId] = useState<string | null>(null);
  const [copiedMeetLink, setCopiedMeetLink] = useState(false);

  // Grading & viewing submission modals
  const [gradingItem, setGradingItem] = useState<SubmissionItem | null>(null);
  const [viewingSubmission, setViewingSubmission] = useState<SubmissionItem | null>(null);
  const [previewSubmissionFile, setPreviewSubmissionFile] = useState<{ name: string; dataUrl: string } | null>(null);
  const [gradeValue, setGradeValue] = useState("");
  const [gradeFeedback, setGradeFeedback] = useState("");

  // Manual submission modal
  const [addSubOpen, setAddSubOpen] = useState(false);
  const [subStudent, setSubStudent] = useState("");
  const [subAsgTitle, setSubAsgTitle] = useState("");
  const [subFileName, setSubFileName] = useState("");

  // Add Course modal (Faculty)
  const [addCourseOpen, setAddCourseOpen] = useState(false);
  const [courseTitle, setCourseTitle] = useState("");
  const [courseCategory, setCourseCategory] = useState("");
  const [courseBatch, setCourseBatch] = useState("");
  const [courseDuration, setCourseDuration] = useState("");
  const [courseSubtitle, setCourseSubtitle] = useState("");

  // Schedule Lecture modal (Faculty)
  const [addLectureOpen, setAddLectureOpen] = useState(false);
  const [liveCourse, setLiveCourse] = useState("");
  const [liveTitle, setLiveTitle] = useState("");
  const [liveMeetUrl, setLiveMeetUrl] = useState("");
  const [lecTitle, setLecTitle] = useState("");
  const [lecCourse, setLecCourse] = useState("");
  const [lecDate, setLecDate] = useState("");
  const [lecTime, setLecTime] = useState("");
  const [lecMode, setLecMode] = useState<"Hybrid" | "Online" | "Offline" | "">("");
  const [lecLocation, setLecLocation] = useState("");
  const [lecMeetUrl, setLecMeetUrl] = useState("");

  // Upload Study Material modal
  const [uploadMatOpen, setUploadMatOpen] = useState(false);
  const [matTitle, setMatTitle] = useState("");
  const [matCourse, setMatCourse] = useState("");
  const [matFileName, setMatFileName] = useState("");
  const [matFileSize, setMatFileSize] = useState("");

  // Create Assignment modal
  const [createAsgOpen, setCreateAsgOpen] = useState(false);
  const [editingAsgId, setEditingAsgId] = useState<string | null>(null);
  const [asgTitle, setAsgTitle] = useState("");
  const [asgCourse, setAsgCourse] = useState("");
  const [asgDueDate, setAsgDueDate] = useState("");
  const [asgDueTime, setAsgDueTime] = useState("");
  const [asgDueMeridiem, setAsgDueMeridiem] = useState<"AM" | "PM">("PM");
  const [asgStatus, setAsgStatus] = useState<"Pending" | "Urgent" | "">("");
  const [asgFileName, setAsgFileName] = useState("");
  const [asgFileDataUrl, setAsgFileDataUrl] = useState("");

  // Create Quiz modal (with user-entered questions)
  const [createQuizOpen, setCreateQuizOpen] = useState(false);
  const [quizTitle, setQuizTitle] = useState("");
  const [quizCourse, setQuizCourse] = useState("");
  const [quizDuration, setQuizDuration] = useState("");
  const [qPrompt, setQPrompt] = useState("");
  const [qOpt0, setQOpt0] = useState("");
  const [qOpt1, setQOpt1] = useState("");
  const [qOpt2, setQOpt2] = useState("");
  const [qOpt3, setQOpt3] = useState("");
  const [qCorrectIdx, setQCorrectIdx] = useState(0);
  const [draftQuestions, setDraftQuestions] = useState<QuizQuestion[]>([]);

  // Announcements
  const [newAnnAudience, setNewAnnAudience] = useState("");
  const [newAnnTitle, setNewAnnTitle] = useState("");
  const [newAnnBody, setNewAnnBody] = useState("");

  // Faculty Profile draft state
  const [draftName, setDraftName] = useState("");
  const [draftEmail, setDraftEmail] = useState("");
  const [draftPhone, setDraftPhone] = useState("");
  const [draftDesignation, setDraftDesignation] = useState("");
  const [draftSpecializations, setDraftSpecializations] = useState("");
  const [draftOfficeHours, setDraftOfficeHours] = useState("");
  const [draftCampusLab, setDraftCampusLab] = useState("");
  const [profileSavedAt, setProfileSavedAt] = useState<string | null>(null);

  useEffect(() => {
    if (!hydrated) return;
    setDraftName(state.facultyProfile.name);
    setDraftEmail(state.facultyProfile.email);
    setDraftPhone(state.facultyProfile.phone);
    setDraftDesignation(state.facultyProfile.designation);
    setDraftSpecializations(state.facultyProfile.specializations);
    setDraftOfficeHours(state.facultyProfile.officeHours);
    setDraftCampusLab(state.facultyProfile.campusLab);
  }, [
    hydrated,
    state.facultyProfile.name,
    state.facultyProfile.email,
    state.facultyProfile.phone,
    state.facultyProfile.designation,
    state.facultyProfile.specializations,
    state.facultyProfile.officeHours,
    state.facultyProfile.campusLab,
  ]);

  const facultyProfile = state.facultyProfile;
  const facultyDisplayName = facultyProfile.name.trim() || "Faculty User";
  const firstName =
    facultyProfile.name.replace(/^(Mr\.|Ms\.|Mrs\.|Prof\.|Dr\.)\s+/i, "").trim().split(/\s+/)[0] || "";

  const controls = state.portalControls;
  const currentFacultyUser = state.users.find(
    (u) =>
      u.role === "Faculty" &&
      ((facultyProfile.email.trim() &&
        u.email.toLowerCase() === facultyProfile.email.trim().toLowerCase()) ||
        (facultyProfile.name.trim() &&
          u.name.toLowerCase() === facultyProfile.name.trim().toLowerCase()))
  );
  const isCurrentFacultyBlocked = currentFacultyUser?.status === "Blocked";
  const portalRestricted = !controls.facultyPortalEnabled || isCurrentFacultyBlocked;

  const hasExplicitAssignments = Array.isArray(currentFacultyUser?.assignedCourseIds);
  const assignedCourseIdSet = new Set(currentFacultyUser?.assignedCourseIds ?? []);
  const assignedCourseTitleSet = new Set(
    (currentFacultyUser?.assignedCourses ?? []).map((t) => t.trim().toLowerCase())
  );
  const normalizedFacultyName = facultyProfile.name.trim().toLowerCase();
  const facultyCourses = hasExplicitAssignments
    ? state.courses.filter(
        (c) =>
          assignedCourseIdSet.has(c.id) ||
          assignedCourseTitleSet.has(c.title.trim().toLowerCase()) ||
          (Boolean(normalizedFacultyName) &&
            c.instructor.trim().toLowerCase() === normalizedFacultyName)
      )
    : state.courses;

  const totalLearners = facultyCourses.reduce((sum, c) => sum + c.learners, 0);
  const pendingCount = state.submissions.filter((s) => s.score === null).length;

  const facultyNotifs = state.notifications.filter(
    (n) => n.role === "faculty" || n.role === "all"
  );

  const sections: NavSection[] = [
    {
      title: "Faculty Menu",
      items: [
        { id: "dashboard", label: "Dashboard", icon: <GridIcon /> },
        { id: "my-batches", label: "My Batches", icon: <LayersIcon /> },
        { id: "live-classes", label: "Live Classes", icon: <VideoIcon /> },
        { id: "study-materials", label: "Study Materials", icon: <DocIcon /> },
        { id: "assignments", label: "Assignments", icon: <DocIcon /> },
        {
          id: "submissions",
          label: "Student Submissions",
          icon: <DocIcon />,
          badge: pendingCount,
        },
        { id: "quizzes", label: "Quizzes", icon: <CheckCircleIcon /> },
        { id: "announcements", label: "Announcements", icon: <MegaphoneIcon /> },
        { id: "progress", label: "Student Progress", icon: <TrendIcon /> },
        { id: "profile", label: "Faculty Profile", icon: <UserIcon /> },
      ],
    },
  ];

  const activeLiveLecture = state.lectures.find((l) => l.id === startedLectureId) ?? null;

  const q = searchQuery.trim().toLowerCase();
  const filteredQueue = state.submissions.filter(
    (s) =>
      !q ||
      s.student.toLowerCase().includes(q) ||
      s.assignment.toLowerCase().includes(q) ||
      s.fileName.toLowerCase().includes(q)
  );
  const filteredLectures = state.lectures.filter(
    (l) =>
      !q ||
      l.title.toLowerCase().includes(q) ||
      l.course.toLowerCase().includes(q)
  );

  const studentDirectory = state.users.filter((u) => u.role === "Student");

  const hasSubmissionOrGrade = (item: SubmissionItem) =>
    Boolean(item.fileName?.trim() || item.submittedAt?.trim()) || item.score !== null;

  const openGradingModal = (item: SubmissionItem) => {
    setGradingItem(item);
    setGradeValue(item.score !== null ? String(item.score) : "");
    setGradeFeedback(item.feedback ?? "");
  };

  const handleSaveGrade = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gradingItem || gradeValue.trim() === "") return;
    const numeric = Math.max(0, Math.min(100, Number(gradeValue)));
    if (!Number.isFinite(numeric)) return;
    setState((prev) => ({
      ...prev,
      submissions: prev.submissions.map((item) =>
        item.id === gradingItem.id
          ? { ...item, score: numeric, feedback: gradeFeedback.trim() || undefined }
          : item
      ),
    }));
    const studentTarget = state.users.find(
      (u) =>
        u.role === "Student" &&
        ((gradingItem.studentEmail &&
          u.email.toLowerCase() === gradingItem.studentEmail.toLowerCase()) ||
          u.name.trim().toLowerCase() === gradingItem.student.trim().toLowerCase())
    );
    pushNotification(
      "student",
      `Assignment graded: ${gradingItem.assignment}`,
      `${gradingItem.student} scored ${numeric}/100`,
      {
        recipientId: gradingItem.ownerId || studentTarget?.id,
        recipientEmail: gradingItem.studentEmail || studentTarget?.email,
        recipientName: gradingItem.student.trim(),
      }
    );
    logAudit(
      "SUBMISSION_GRADED",
      `${gradingItem.student} • ${gradingItem.assignment} (${numeric}%)`,
      facultyDisplayName
    );
    setGradingItem(null);
    setGradeValue("");
    setGradeFeedback("");
  };

  const handleAddManualSubmission = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subStudent.trim() || !subAsgTitle.trim() || !subFileName.trim()) return;
    const nowTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    setState((prev) => ({
      ...prev,
      submissions: [
        {
          id: `sub-${Date.now()}`,
          student: subStudent.trim(),
          assignment: subAsgTitle.trim(),
          fileName: subFileName.trim(),
          submittedAt: nowTime,
          score: null,
        },
        ...prev.submissions,
      ],
    }));
    logAudit("SUBMISSION_LOGGED", `${subStudent.trim()} • ${subFileName.trim()}`, facultyDisplayName);
    setSubStudent("");
    setSubAsgTitle("");
    setSubFileName("");
    setAddSubOpen(false);
  };

  const handleAddCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseTitle.trim() || !courseCategory.trim() || !courseBatch.trim() || !courseDuration.trim()) {
      return;
    }
    const title = courseTitle.trim();
    const batch = courseBatch.trim();
    setState((prev) => ({
      ...prev,
      courses: [
        {
          id: `crs-${Date.now()}`,
          title,
          category: courseCategory.trim(),
          subtitle: courseSubtitle.trim(),
          batch,
          instructor: facultyProfile.name.trim() || "Faculty",
          duration: courseDuration.trim(),
          learners: 0,
          progress: 0,
          status: "In Progress",
        },
        ...prev.courses,
      ],
    }));
    logAudit("COURSE_CREATED", `${title} • ${batch}`, facultyDisplayName);
    setCourseTitle("");
    setCourseCategory("");
    setCourseBatch("");
    setCourseDuration("");
    setCourseSubtitle("");
    setAddCourseOpen(false);
  };

  const handleScheduleLecture = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lecTitle.trim() || !lecCourse.trim() || !lecDate.trim() || !lecTime.trim() || !lecMode) {
      return;
    }
    const title = lecTitle.trim();
    setState((prev) => ({
      ...prev,
      lectures: [
        {
          id: `lec-${Date.now()}`,
          title,
          course: lecCourse.trim(),
          instructor: facultyProfile.name.trim() || "Faculty",
          date: lecDate.trim(),
          time: lecTime.trim(),
          mode: lecMode,
          ...(lecMode === "Offline" && lecLocation.trim() ? { location: lecLocation.trim() } : {}),
          ...(lecMeetUrl.trim() ? { meetUrl: lecMeetUrl.trim() } : {}),
        },
        ...prev.lectures,
      ],
    }));
    pushNotification("student", `New lecture scheduled: ${title}`, `${lecDate.trim()} (${lecTime.trim()})`);
    logAudit("LECTURE_SCHEDULED", `${title} • ${lecDate.trim()}`, facultyDisplayName);
    setLecTitle("");
    setLecCourse("");
    setLecDate("");
    setLecTime("");
    setLecMode("");
    setLecLocation("");
    setLecMeetUrl("");
    setAddLectureOpen(false);
  };

  const handleUploadMaterial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!matTitle.trim() || !matCourse.trim() || !matFileName.trim()) return;
    const ext = matFileName.split(".").pop()?.toUpperCase() || "FILE";
    setState((prev) => ({
      ...prev,
      materials: [
        {
          id: `mat-${Date.now()}`,
          title: matTitle.trim(),
          course: matCourse.trim(),
          format: ext,
          size: matFileSize,
          updated: new Date().toLocaleDateString("en-IN", { month: "short", day: "2-digit", year: "numeric" }),
        },
        ...prev.materials,
      ],
    }));
    logAudit("MATERIAL_UPLOADED", `${matTitle.trim()} • ${matFileName.trim()}`, facultyDisplayName);
    setMatTitle("");
    setMatCourse("");
    setMatFileName("");
    setMatFileSize("");
    setUploadMatOpen(false);
  };

  const to24HourTime = (time12: string, meridiem: "AM" | "PM") => {
    const m = /^(\d{1,2}):(\d{2})$/.exec(time12.trim());
    if (!m) return "";
    let h = Number(m[1]);
    const min = m[2];
    if (!Number.isFinite(h) || h < 1 || h > 12) return "";
    if (meridiem === "AM") {
      h = h === 12 ? 0 : h;
    } else {
      h = h === 12 ? 12 : h + 12;
    }
    return `${String(h).padStart(2, "0")}:${min}`;
  };

  const from24HourTime = (time24?: string): { time12: string; meridiem: "AM" | "PM" } => {
    const m = /^(\d{2}):(\d{2})$/.exec((time24 || "").trim());
    if (!m) return { time12: "", meridiem: "PM" };
    const h24 = Number(m[1]);
    const min = m[2];
    const meridiem: "AM" | "PM" = h24 >= 12 ? "PM" : "AM";
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return { time12: `${String(h12).padStart(2, "0")}:${min}`, meridiem };
  };

  const handleCreateAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!asgTitle.trim() || !asgCourse.trim() || !asgDueDate.trim()) return;
    const normalizedDueTime = to24HourTime(asgDueTime, asgDueMeridiem);
    if (editingAsgId) {
      setState((prev) => ({
        ...prev,
        assignments: prev.assignments.map((item) =>
          item.id === editingAsgId
            ? {
                ...item,
                title: asgTitle.trim(),
                course: asgCourse.trim(),
                dueDate: asgDueDate.trim(),
                dueTime: normalizedDueTime || undefined,
                attachmentName: asgFileName.trim() || undefined,
                attachmentDataUrl: asgFileDataUrl || undefined,
              }
            : item
        ),
      }));
      logAudit("ASSIGNMENT_UPDATED", `${asgTitle.trim()} • ${asgCourse.trim()}`, facultyDisplayName);
    } else {
      setState((prev) => ({
        ...prev,
        assignments: [
          {
            id: `asg-${Date.now()}`,
            title: asgTitle.trim(),
            course: asgCourse.trim(),
            dueDate: asgDueDate.trim(),
            ...(normalizedDueTime ? { dueTime: normalizedDueTime } : {}),
            status: "Pending",
            ...(asgFileName.trim() ? { attachmentName: asgFileName.trim() } : {}),
            ...(asgFileDataUrl ? { attachmentDataUrl: asgFileDataUrl } : {}),
          },
          ...prev.assignments,
        ],
      }));
      pushNotification("student", `New assignment posted: ${asgTitle.trim()}`, `Due ${asgDueDate.trim()}`);
      logAudit("ASSIGNMENT_CREATED", `${asgTitle.trim()} • ${asgCourse.trim()}`, facultyDisplayName);
    }
    setEditingAsgId(null);
    setAsgTitle("");
    setAsgCourse("");
    setAsgDueDate("");
    setAsgDueTime("");
    setAsgDueMeridiem("PM");
    setAsgStatus("");
    setAsgFileName("");
    setAsgFileDataUrl("");
    setCreateAsgOpen(false);
  };

  const handleAddQuizQuestion = () => {
    if (!qPrompt.trim() || !qOpt0.trim() || !qOpt1.trim()) return;
    const options = [qOpt0, qOpt1, qOpt2, qOpt3].map((o) => o.trim()).filter(Boolean);
    const boundedCorrect = Math.min(qCorrectIdx, options.length - 1);
    setDraftQuestions((prev) => [
      ...prev,
      { prompt: qPrompt.trim(), options, correctIndex: Math.max(0, boundedCorrect) },
    ]);
    setQPrompt("");
    setQOpt0("");
    setQOpt1("");
    setQOpt2("");
    setQOpt3("");
    setQCorrectIdx(0);
  };

  const handleCreateQuiz = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quizTitle.trim() || !quizCourse.trim() || !quizDuration.trim()) return;
    const finalQuestions = [...draftQuestions];
    if (finalQuestions.length === 0 && qPrompt.trim() && qOpt0.trim() && qOpt1.trim()) {
      const options = [qOpt0, qOpt1, qOpt2, qOpt3].map((o) => o.trim()).filter(Boolean);
      finalQuestions.push({
        prompt: qPrompt.trim(),
        options,
        correctIndex: Math.min(qCorrectIdx, options.length - 1),
      });
    }
    if (finalQuestions.length === 0) return;

    setState((prev) => ({
      ...prev,
      quizzes: [
        {
          id: `qz-${Date.now()}`,
          title: quizTitle.trim(),
          course: quizCourse.trim(),
          questions: finalQuestions.length,
          duration: quizDuration.trim(),
          score: null,
          status: "Available",
          questionsList: finalQuestions,
        },
        ...prev.quizzes,
      ],
    }));
    pushNotification("student", `New quiz published: ${quizTitle.trim()}`, `${finalQuestions.length} Questions`);
    logAudit("QUIZ_CREATED", `${quizTitle.trim()} (${finalQuestions.length} Qs)`, facultyDisplayName);
    setQuizTitle("");
    setQuizCourse("");
    setQuizDuration("");
    setQPrompt("");
    setQOpt0("");
    setQOpt1("");
    setQOpt2("");
    setQOpt3("");
    setQCorrectIdx(0);
    setDraftQuestions([]);
    setCreateQuizOpen(false);
  };

  const handleCopyMeetLink = () => {
    const link = activeLiveLecture?.meetUrl || "https://meet.google.com/";
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(link).catch(() => {});
    }
    setCopiedMeetLink(true);
  };

  return (
    <DashboardShell
      role="faculty"
      userName={facultyDisplayName}
      userInitials={getInitials(facultyProfile.name)}
      userSubtitle={facultyProfile.designation.trim() || "Faculty Portal"}
      sections={sections}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      notifications={facultyNotifs.slice(0, 5).map((n) => n.title)}
    >
      {portalRestricted ? (
        <div className="rounded-2xl border border-[#C96B50] bg-[#FFFFFF] p-8 text-center shadow-sm">
          <div className="inline-block rounded-full bg-[#C96B50]/15 px-3 py-1 text-xs font-bold text-[#C96B50]">
            Access Controlled by Admin
          </div>
          <h1 className="mt-3 text-xl font-bold text-[#003B3B]">
            Faculty Portal Access Restricted
          </h1>
          <p className="mx-auto mt-2 max-w-md text-xs text-[#244C3A]/80">
            {isCurrentFacultyBlocked
              ? "This faculty account has been marked Blocked in the Admin Portal."
              : "The Faculty Portal is currently paused in Admin Portal Controls."}
          </p>
        </div>
      ) : (
        <>
          {activeLiveLecture && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#C96B50]/40 bg-[#FFFFFF] px-4 py-3 shadow-xs">
          <div>
            <div className="text-[11px] font-bold tracking-wide text-[#C96B50] uppercase">
              Live Classroom Active
            </div>
            <div className="text-xs font-bold text-[#003B3B]">{activeLiveLecture.title}</div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyMeetLink}
              className="rounded-full border border-[#C9C4BA] bg-[#F6F0E4] px-3 py-1 text-[11px] font-semibold text-[#003B3B]"
            >
              {copiedMeetLink ? "Meet Link Copied" : "Copy Meet Link"}
            </button>
            <a
              href={activeLiveLecture.meetUrl || "https://meet.google.com/"}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-[#244C3A] px-3 py-1 text-[11px] font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
            >
              Open Meet Window
            </a>
            <button
              type="button"
              onClick={() => {
                setStartedLectureId(null);
                setCopiedMeetLink(false);
              }}
              className="rounded-full bg-[#C96B50] px-3 py-1 text-[11px] font-semibold text-[#FFFFFF] hover:opacity-90"
            >
              End Session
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
                  {firstName ? `Welcome, ${firstName}` : "Welcome to Faculty Portal"}
                </div>
                <h1 className="mt-1.5 text-3xl leading-tight font-extrabold tracking-tight text-[#FFFFFF] sm:text-4xl">
                  Lead your batches with
                  <br />
                  precision.
                </h1>
                <p className="mt-2.5 text-xs leading-relaxed text-[#F6F0E4]/90 sm:text-[13px]">
                  You have {state.lectures.length} scheduled lectures and {pendingCount} student
                  submissions awaiting evaluation.
                </p>
              </div>

              <div className="w-full max-w-[290px] rounded-2xl border border-[#FFFFFF]/20 bg-[#FFFFFF]/10 p-4 backdrop-blur-md">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#F6F0E4]">Active Learners</span>
                  <span className="font-bold text-[#FFFFFF]">{totalLearners} Learners</span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("live-classes")}
                  className="mt-3 text-xs font-semibold text-[#C9C4BA] transition hover:text-[#FFFFFF]"
                >
                  Open Live Classes console &rarr;
                </button>
              </div>
            </div>
          </div>

          {/* 4 KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              icon={<BookIcon className="h-4 w-4 text-[#244C3A]" />}
              iconBg="bg-[#F6F0E4]"
              badgeText={facultyCourses.length > 0 ? "Active" : "None yet"}
              badgeColor="green"
              value={facultyCourses.length}
              label="Assigned Courses"
            />
            <KpiCard
              icon={<LayersIcon className="h-4 w-4 text-[#003B3B]" />}
              iconBg="bg-[#C9C4BA]/35"
              badgeText={`${totalLearners} learners`}
              badgeColor="teal"
              value={facultyCourses.length}
              label="Active Batches"
            />
            <KpiCard
              icon={<VideoIcon className="h-4 w-4 text-[#244C3A]" />}
              iconBg="bg-[#F6F0E4]"
              badgeText="Scheduled"
              badgeColor="green"
              value={state.lectures.length}
              label="Scheduled Lectures"
            />
            <KpiCard
              icon={<DocIcon className="h-4 w-4 text-[#C96B50]" />}
              iconBg="bg-[#C96B50]/15"
              badgeText={pendingCount > 0 ? "Needs review" : "No pending items"}
              badgeColor={pendingCount > 0 ? "indigo" : "teal"}
              value={pendingCount}
              label="Pending Submissions"
            />
          </div>

          {/* 2-Column Teaching Schedule + Submission Review Queue */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Left: Teaching Schedule */}
            <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-5 shadow-[0_2px_10px_rgba(0,59,59,0.03)] lg:col-span-7">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-[#003B3B]">Teaching Schedule</h2>
                  <p className="text-xs text-[#244C3A]/75">View assigned sessions and start live streams</p>
                </div>
              </div>

              {filteredLectures.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#C9C4BA] bg-[#F6F0E4]/50 p-5 text-center text-xs text-[#244C3A]/75">
                  No lectures scheduled yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredLectures.slice(0, 4).map((lec) => {
                    const isLive = startedLectureId === lec.id;
                    return (
                      <div
                        key={lec.id}
                        className="flex flex-col justify-between gap-3 rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/75 px-4 py-3 sm:flex-row sm:items-center"
                      >
                        <div>
                          <div className="text-xs font-bold text-[#003B3B]">{lec.title}</div>
                          <div className="mt-0.5 text-[11px] text-[#244C3A]/80">
                            {lec.course} &middot; {lec.date} ({lec.time}) &middot; {lec.mode}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setStartedLectureId(isLive ? null : lec.id);
                            setCopiedMeetLink(false);
                          }}
                          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-1.5 text-[11.5px] font-semibold text-[#FFFFFF] transition ${
                            isLive ? "bg-[#C96B50] hover:opacity-90" : "bg-[#244C3A] hover:bg-[#003B3B]"
                          }`}
                        >
                          <VideoIcon className="h-3.5 w-3.5" />
                          {isLive ? "End Lecture" : "Start Lecture"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right: Submission Review Queue */}
            <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-5 shadow-[0_2px_10px_rgba(0,59,59,0.03)] lg:col-span-5">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-[#003B3B]">Submission Review Queue</h2>
                  <p className="text-xs text-[#244C3A]/75">Grade student uploads and leave feedback</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("submissions")}
                  className="text-xs font-semibold text-[#C96B50] hover:underline"
                >
                  Open queue &rarr;
                </button>
              </div>

              {filteredQueue.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#C9C4BA] bg-[#F6F0E4]/50 p-5 text-center text-xs text-[#244C3A]/75">
                  No student submissions yet. Student assignment uploads appear here for grading.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredQueue.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/75 px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#003B3B]">{item.student}</div>
                        <div className="truncate text-[11px] text-[#244C3A]/80">
                          {item.assignment} &middot; {item.fileName}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {hasSubmissionOrGrade(item) && (
                          <button
                            type="button"
                            onClick={() => setViewingSubmission(item)}
                            className="rounded-full border border-[#244C3A]/30 bg-[#FFFFFF] px-3 py-1 text-[11px] font-semibold text-[#003B3B] transition hover:bg-[#F6F0E4]"
                          >
                            View
                          </button>
                        )}
                        {item.score !== null ? (
                          <button
                            type="button"
                            onClick={() => openGradingModal(item)}
                            className="rounded-full border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-1 text-[11px] font-semibold text-[#244C3A] hover:bg-[#F6F0E4]"
                          >
                            Score: {item.score}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openGradingModal(item)}
                            className="rounded-full border border-[#C96B50] bg-[#FFFFFF] px-3.5 py-1 text-[11px] font-semibold text-[#C96B50] transition hover:bg-[#C96B50] hover:text-[#FFFFFF]"
                          >
                            Grade
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === "my-batches" && (
        <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-6">
          <div className="border-b border-[#C9C4BA]/50 pb-4">
            <h1 className="text-lg font-bold text-[#003B3B]">My Active Batches ({totalLearners} Learners)</h1>
            <p className="text-xs text-[#244C3A]/75">
              {hasExplicitAssignments
                ? "Courses and batch cohorts assigned to your faculty profile"
                : "Cohorts created across courses"}
            </p>
          </div>
          {facultyCourses.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-[#C9C4BA] bg-[#F6F0E4]/50 p-6 text-center text-xs text-[#244C3A]/75">
              {hasExplicitAssignments
                ? "No courses or batches assigned to you yet. Ask an administrator to assign courses to your faculty account."
                : "No active batches yet. Add a course first to see its batch cohort."}
            </div>
          ) : (
            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              {facultyCourses.map((c) => (
                <div key={c.id} className="rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/75 p-4">
                  {c.coverImage && (
                    <div className="mb-3 overflow-hidden rounded-lg border border-[#C9C4BA]/50 bg-[#FFFFFF]">
                      <img
                        src={c.coverImage}
                        alt={c.title}
                        className="h-24 w-full object-cover"
                      />
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm font-bold text-[#003B3B]">{c.batch}</div>
                    <span className="rounded-full bg-[#FFFFFF] px-2 py-0.5 text-[10px] font-semibold text-[#244C3A]">
                      {normalizeCourseCategory(c.category)}
                    </span>
                  </div>
                  <div className="mt-1 text-xs font-medium text-[#244C3A]/85">{c.title}</div>
                  <div className="mt-3 flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-[#244C3A]">{c.learners} enrolled</span>
                    {c.duration && (
                      <span className="rounded-full bg-[#C96B50]/15 px-2 py-0.5 font-semibold text-[#C96B50]">
                        {c.duration}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "live-classes" && (
        <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C9C4BA]/50 pb-4">
            <div>
              <h1 className="text-lg font-bold text-[#003B3B]">Live Classes Console</h1>
              <p className="text-xs text-[#244C3A]/75">Add a Google Meet link for a course or launch scheduled classes</p>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const course = liveCourse.trim();
              const meetUrl = liveMeetUrl.trim();
              if (!course || !meetUrl) return;
              const title = liveTitle.trim() || `${course} Live Class`;
              const today = new Date().toLocaleDateString("en-CA");
              setState((prev) => ({
                ...prev,
                lectures: [
                  {
                    id: `lec-${Date.now()}`,
                    title,
                    course,
                    date: today,
                    time: "Live",
                    instructor: facultyDisplayName,
                    mode: "Online",
                    meetUrl,
                  },
                  ...prev.lectures,
                ],
              }));
              pushNotification("student", `Live class link added: ${title}`, `${course} • Google Meet`);
              logAudit("LIVE_MEET_ADDED", `${title} (${course})`, facultyDisplayName);
              setLiveCourse("");
              setLiveTitle("");
              setLiveMeetUrl("");
            }}
            className="mt-4 grid gap-3 rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/60 p-4 text-xs sm:grid-cols-4"
          >
            <div>
              <label className="mb-1 block font-semibold text-[#003B3B]">Course</label>
              {state.courses.length > 0 ? (
                <select
                  required
                  value={liveCourse}
                  onChange={(e) => setLiveCourse(e.target.value)}
                  className="w-full rounded-xl border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-2 text-[#003B3B]"
                >
                  <option value="">Select course...</option>
                  {state.courses.map((c) => (
                    <option key={c.id} value={c.title}>
                      {c.title}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  required
                  value={liveCourse}
                  onChange={(e) => setLiveCourse(e.target.value)}
                  placeholder="Enter course name"
                  className="w-full rounded-xl border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-2 text-[#003B3B]"
                />
              )}
            </div>
            <div>
              <label className="mb-1 block font-semibold text-[#003B3B]">Session Title (optional)</label>
              <input
                value={liveTitle}
                onChange={(e) => setLiveTitle(e.target.value)}
                placeholder="e.g. Doubt Solving"
                className="w-full rounded-xl border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-2 text-[#003B3B]"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-[#003B3B]">Google Meet Link</label>
              <input
                type="url"
                required
                value={liveMeetUrl}
                onChange={(e) => setLiveMeetUrl(e.target.value)}
                placeholder="https://meet.google.com/..."
                className="w-full rounded-xl border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-2 text-[#003B3B]"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                className="w-full rounded-full bg-[#244C3A] px-4 py-2 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
              >
                + Add Meet Link
              </button>
            </div>
          </form>
          {filteredLectures.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-[#C9C4BA] bg-[#F6F0E4]/50 p-6 text-center text-xs text-[#244C3A]/75">
              No live classes scheduled yet.
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {filteredLectures.map((lec) => {
                const isLive = startedLectureId === lec.id;
                return (
                  <div
                    key={lec.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/75 px-4 py-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[#003B3B]">{lec.title}</span>
                        <span className="rounded-md bg-[#C9C4BA]/45 px-2 py-0.5 text-[10px] font-semibold text-[#003B3B]">
                          {lec.mode}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#244C3A]/80">
                        {lec.course} &middot; {lec.date} ({lec.time})
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setStartedLectureId(isLive ? null : lec.id);
                          setCopiedMeetLink(false);
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[11.5px] font-semibold text-[#FFFFFF] transition ${
                          isLive ? "bg-[#C96B50]" : "bg-[#244C3A] hover:bg-[#003B3B]"
                        }`}
                      >
                        <VideoIcon className="h-3.5 w-3.5" />
                        {isLive ? "End Lecture" : "Start Lecture"}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setState((prev) => ({
                            ...prev,
                            lectures: prev.lectures.filter((item) => item.id !== lec.id),
                          }))
                        }
                        className="rounded-full border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-1.5 text-[11px] font-semibold text-[#C96B50]"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === "study-materials" && (
        <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C9C4BA]/50 pb-4">
            <div>
              <h1 className="text-lg font-bold text-[#003B3B]">Study Materials</h1>
              <p className="text-xs text-[#244C3A]/75">Upload documents and learning packs for batches</p>
            </div>
            <button
              type="button"
              onClick={() => setUploadMatOpen(true)}
              className="rounded-full bg-[#244C3A] px-3.5 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
            >
              + Upload Resource
            </button>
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
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          materials: prev.materials.filter((item) => item.id !== m.id),
                        }))
                      }
                      className="rounded-full border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-1 text-[11px] font-semibold text-[#C96B50] hover:bg-[#F6F0E4]"
                    >
                      Delete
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
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C9C4BA]/50 pb-4">
            <div>
              <h1 className="text-lg font-bold text-[#003B3B]">Batch Assignments</h1>
              <p className="text-xs text-[#244C3A]/75">Create and manage student project deliverables</p>
            </div>
            <button
              type="button"
              onClick={() => setCreateAsgOpen(true)}
              className="rounded-full bg-[#244C3A] px-3.5 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
            >
              + Create Assignment
            </button>
          </div>
          {state.assignments.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-[#C9C4BA] bg-[#F6F0E4]/50 p-6 text-center text-xs text-[#244C3A]/75">
              No assignments created yet. Click &ldquo;+ Create Assignment&rdquo; to publish one to students.
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {state.assignments.map((a) => (
                <div
                  key={a.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/75 p-4"
                >
                  <div>
                    <div className="text-xs font-bold text-[#003B3B]">{a.title}</div>
                    <div className="mt-0.5 text-[11px] text-[#244C3A]/80">
                      {a.course} &middot; Due {a.dueDate}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab("submissions")}
                      className="rounded-full bg-[#244C3A] px-3.5 py-1.5 text-[11px] font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
                    >
                      Review Uploads
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingAsgId(a.id);
                        setAsgTitle(a.title);
                        setAsgCourse(a.course);
                        setAsgDueDate(a.dueDate);
                        const parsed = from24HourTime(a.dueTime);
                        setAsgDueTime(parsed.time12);
                        setAsgDueMeridiem(parsed.meridiem);
                        setAsgFileName(a.attachmentName ?? "");
                        setAsgFileDataUrl(a.attachmentDataUrl ?? "");
                        setCreateAsgOpen(true);
                      }}
                      className="rounded-full border border-[#244C3A]/30 bg-[#FFFFFF] px-3 py-1.5 text-[11px] font-semibold text-[#003B3B] hover:bg-[#F6F0E4]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          assignments: prev.assignments.filter((item) => item.id !== a.id),
                          submissions: prev.submissions.filter((s) =>
                            s.assignmentId ? s.assignmentId !== a.id : s.assignment !== a.title
                          ),
                        }))
                      }
                      className="rounded-full border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-1.5 text-[11px] font-semibold text-[#C96B50]"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "submissions" && (
        <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C9C4BA]/50 pb-4">
            <div>
              <h1 className="text-lg font-bold text-[#003B3B]">
                Student Submissions ({pendingCount} Pending)
              </h1>
              <p className="text-xs text-[#244C3A]/75">Evaluate uploaded deliverables and enter grades</p>
            </div>
          </div>
          {filteredQueue.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-[#C9C4BA] bg-[#F6F0E4]/50 p-6 text-center text-xs text-[#244C3A]/75">
              No student submissions recorded yet.
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {filteredQueue.map((item) => (
                <div
                  key={item.id}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-[#F6F0E4]/75 px-4 py-3 ${
                    item.isLate ? "border-red-500" : "border-[#C9C4BA]/60"
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-[#003B3B]">{item.student}</span>
                      {item.isLate && (
                        <span className="rounded-full border border-red-500 bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-600">
                          Submitted Late
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-[#244C3A]/80">
                      {item.assignment} &middot; {item.fileName} &middot; {item.submittedAt}
                    </div>
                    {item.feedback && (
                      <div className="mt-1 text-[11px] font-medium text-[#244C3A]">
                        Feedback: {item.feedback}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {hasSubmissionOrGrade(item) && (
                      <button
                        type="button"
                        onClick={() => setViewingSubmission(item)}
                        className="rounded-full border border-[#244C3A]/30 bg-[#FFFFFF] px-3.5 py-1 text-[11px] font-semibold text-[#003B3B] transition hover:bg-[#F6F0E4]"
                      >
                        View
                      </button>
                    )}
                    {item.score !== null ? (
                      <button
                        type="button"
                        onClick={() => openGradingModal(item)}
                        className="rounded-full border border-[#C9C4BA] bg-[#FFFFFF] px-3.5 py-1 text-[11px] font-semibold text-[#244C3A] hover:bg-[#F6F0E4]"
                      >
                        Score: {item.score} (Edit)
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openGradingModal(item)}
                        className="rounded-full bg-[#C96B50] px-4 py-1 text-[11px] font-semibold text-[#FFFFFF] hover:opacity-90"
                      >
                        Grade Now
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "quizzes" && (
        <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C9C4BA]/50 pb-4">
            <div>
              <h1 className="text-lg font-bold text-[#003B3B]">Batch Quizzes</h1>
              <p className="text-xs text-[#244C3A]/75">Author quizzes with custom questions and publish</p>
            </div>
            <button
              type="button"
              onClick={() => setCreateQuizOpen(true)}
              className="rounded-full bg-[#244C3A] px-3.5 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
            >
              + Create Quiz
            </button>
          </div>
          {state.quizzes.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-[#C9C4BA] bg-[#F6F0E4]/50 p-6 text-center text-xs text-[#244C3A]/75">
              No quizzes created yet.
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
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          quizzes: prev.quizzes.map((item) =>
                            item.id === qz.id
                              ? {
                                  ...item,
                                  status: item.status === "Available" ? "Scheduled" : "Available",
                                }
                              : item
                          ),
                        }))
                      }
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                        qz.status === "Available"
                          ? "bg-[#244C3A] text-[#FFFFFF]"
                          : "border border-[#C9C4BA] bg-[#FFFFFF] text-[#244C3A]"
                      }`}
                    >
                      {qz.status}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          quizzes: prev.quizzes.filter((item) => item.id !== qz.id),
                        }))
                      }
                      className="rounded-full border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-1 text-[11px] font-semibold text-[#C96B50]"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "announcements" && (
        <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-6">
          <div className="border-b border-[#C9C4BA]/50 pb-4">
            <h1 className="text-lg font-bold text-[#003B3B]">Announcements</h1>
            <p className="text-xs text-[#244C3A]/75">Send updates to your assigned batches</p>
          </div>
          <div className="mt-5 grid gap-5 lg:grid-cols-12">
            <form
              className="space-y-3 rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/75 p-4 lg:col-span-5"
              onSubmit={(e) => {
                e.preventDefault();
                if (!newAnnTitle.trim() || !newAnnBody.trim() || !newAnnAudience.trim()) return;
                const title = newAnnTitle.trim();
                const audience = newAnnAudience.trim();
                const body = newAnnBody.trim();
                setState((prev) => ({
                  ...prev,
                  announcements: [
                    {
                      id: `ann-${Date.now()}`,
                      title,
                      audience,
                      body,
                      postedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                    },
                    ...prev.announcements,
                  ],
                }));
                pushNotification("student", title, `${audience} • ${body}`);
                logAudit("ANNOUNCEMENT_POSTED", `${title} • ${audience}`, facultyDisplayName);
                setNewAnnAudience("");
                setNewAnnTitle("");
                setNewAnnBody("");
              }}
            >
              <div className="text-xs font-bold text-[#003B3B]">Post New Notice</div>
              <input
                required
                value={newAnnAudience}
                onChange={(e) => setNewAnnAudience(e.target.value)}
                placeholder="Target batch or audience"
                className="w-full rounded-lg border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-2 text-xs text-[#003B3B]"
              />
              <input
                required
                value={newAnnTitle}
                onChange={(e) => setNewAnnTitle(e.target.value)}
                placeholder="Announcement headline"
                className="w-full rounded-lg border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-2 text-xs text-[#003B3B]"
              />
              <textarea
                required
                rows={3}
                value={newAnnBody}
                onChange={(e) => setNewAnnBody(e.target.value)}
                placeholder="Write message for students..."
                className="w-full rounded-lg border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-2 text-xs text-[#003B3B]"
              />
              <button
                type="submit"
                className="rounded-full bg-[#244C3A] px-4 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
              >
                Publish Notice
              </button>
            </form>
            <div className="space-y-3 lg:col-span-7">
              {state.announcements.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#C9C4BA] bg-[#F6F0E4]/50 p-6 text-center text-xs text-[#244C3A]/75">
                  No announcements published yet.
                </div>
              ) : (
                state.announcements.map((a) => (
                  <div key={a.id} className="rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/75 p-4">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-[#C96B50]">{a.audience}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-[#244C3A]/70">{a.postedAt}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setState((prev) => ({
                              ...prev,
                              announcements: prev.announcements.filter((item) => item.id !== a.id),
                            }))
                          }
                          className="font-semibold text-[#C96B50] hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                    <div className="mt-1 text-xs font-bold text-[#003B3B]">{a.title}</div>
                    <p className="mt-1 text-xs text-[#244C3A]/85">{a.body}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === "progress" && (
        <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-6">
          <div className="border-b border-[#C9C4BA]/50 pb-4">
            <h1 className="text-lg font-bold text-[#003B3B]">Student Progress Overview</h1>
            <p className="text-xs text-[#244C3A]/75">Calculated from enrolled students and graded submissions</p>
          </div>
          {studentDirectory.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-[#C9C4BA] bg-[#F6F0E4]/50 p-6 text-center text-xs text-[#244C3A]/75">
              No students added yet. Students added or approved in Admin will appear here.
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {studentDirectory.map((stu) => {
                const graded = state.submissions.filter(
                  (s) =>
                    s.score !== null &&
                    s.student.toLowerCase() === stu.name.toLowerCase()
                );
                const avg =
                  graded.length > 0
                    ? Math.round(
                        graded.reduce((sum, s) => sum + (s.score || 0), 0) / graded.length
                      )
                    : 0;
                const submittedRatio =
                  state.assignments.length > 0
                    ? Math.min(
                        100,
                        Math.round(
                          (state.submissions.filter(
                            (s) => s.student.toLowerCase() === stu.name.toLowerCase()
                          ).length /
                            state.assignments.length) *
                            100
                        )
                      )
                    : 0;
                return (
                  <div key={stu.id} className="rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/75 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-[#003B3B]">{stu.name}</div>
                        <div className="text-[11px] text-[#244C3A]/80">{stu.batch}</div>
                      </div>
                      <div className="flex items-center gap-3 text-[11px] font-semibold">
                        <span className="text-[#244C3A]">Submissions: {submittedRatio}%</span>
                        <span className="rounded-full bg-[#C96B50]/15 px-2.5 py-0.5 text-[#C96B50]">
                          Avg Grade: {graded.length > 0 ? `${avg}%` : "N/A"}
                        </span>
                      </div>
                    </div>
                    <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-[#C9C4BA]/50">
                      <div className="h-full rounded-full bg-[#244C3A]" style={{ width: `${submittedRatio}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === "profile" && (
        <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#C9C4BA]/50 pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#244C3A] text-sm font-bold text-[#FFFFFF]">
                {getInitials(facultyProfile.name)}
              </div>
              <div>
                <h1 className="text-lg font-bold text-[#003B3B]">
                  {facultyProfile.name || "Faculty Profile"}
                </h1>
                <p className="text-xs text-[#244C3A]/75">
                  {[facultyProfile.designation, facultyProfile.campusLab].filter(Boolean).join(" • ") ||
                    "Enter your faculty profile details below"}
                </p>
              </div>
            </div>
            {facultyProfile.officeHours && (
              <span className="rounded-full bg-[#244C3A]/15 px-3 py-1 text-[11px] font-semibold text-[#244C3A]">
                Consultation: {facultyProfile.officeHours}
              </span>
            )}
          </div>

          <form
            className="mt-5 grid max-w-2xl gap-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (draftPhone && !/^\d{10}$/.test(draftPhone)) return;
              setState((prev) => ({
                ...prev,
                facultyProfile: {
                  name: draftName.trim(),
                  email: draftEmail.trim(),
                  phone: draftPhone.trim(),
                  designation: draftDesignation.trim(),
                  specializations: draftSpecializations.trim(),
                  officeHours: draftOfficeHours.trim(),
                  campusLab: draftCampusLab.trim(),
                },
              }));
              setProfileSavedAt(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
            }}
          >
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#003B3B]">Faculty Name</label>
              <input
                required
                value={draftName}
                placeholder="Enter faculty name"
                onChange={(e) => {
                  setDraftName(e.target.value);
                  setProfileSavedAt(null);
                }}
                className="w-full rounded-xl border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-2 text-xs font-medium text-[#003B3B] focus:border-[#244C3A] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#003B3B]">Designation</label>
              <input
                value={draftDesignation}
                placeholder="Enter designation"
                onChange={(e) => {
                  setDraftDesignation(e.target.value);
                  setProfileSavedAt(null);
                }}
                className="w-full rounded-xl border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-2 text-xs text-[#003B3B] focus:border-[#244C3A] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#003B3B]">Email Address</label>
              <input
                type="email"
                required
                value={draftEmail}
                placeholder="Enter email address"
                onChange={(e) => {
                  setDraftEmail(e.target.value);
                  setProfileSavedAt(null);
                }}
                className="w-full rounded-xl border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-2 text-xs text-[#003B3B] focus:border-[#244C3A] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#003B3B]">Phone Number</label>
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
                    ? "faculty-phone-error"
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
                <p id="faculty-phone-error" className="mt-1 text-xs font-semibold text-red-600">
                  number invalid
                </p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#003B3B]">
                Student Consultation Hours
              </label>
              <input
                value={draftOfficeHours}
                placeholder="Enter consultation schedule"
                onChange={(e) => {
                  setDraftOfficeHours(e.target.value);
                  setProfileSavedAt(null);
                }}
                className="w-full rounded-xl border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-2 text-xs text-[#003B3B] focus:border-[#244C3A] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#003B3B]">Campus Lab / Room</label>
              <input
                value={draftCampusLab}
                placeholder="Enter lab or room name"
                onChange={(e) => {
                  setDraftCampusLab(e.target.value);
                  setProfileSavedAt(null);
                }}
                className="w-full rounded-xl border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-2 text-xs text-[#003B3B] focus:border-[#244C3A] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#003B3B]">Specializations</label>
              <input
                value={draftSpecializations}
                placeholder="Enter areas of specialization"
                onChange={(e) => {
                  setDraftSpecializations(e.target.value);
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
                Save Faculty Profile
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

      {activeTab === "help" && <HelpSupportPanel role="faculty" />}

      {/* Interactive Grading Modal */}
      {viewingSubmission && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#003B3B]/45 p-4 backdrop-blur-xs"
          onClick={() => setViewingSubmission(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[#C9C4BA] bg-[#FFFFFF] p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#C9C4BA]/50 pb-3">
              <div>
                <h3 className="text-base font-bold text-[#003B3B]">Submission &amp; Grade</h3>
                <p className="mt-0.5 text-xs text-[#244C3A]/75">{viewingSubmission.student}</p>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  viewingSubmission.score !== null
                    ? "bg-[#244C3A]/15 text-[#244C3A]"
                    : "bg-[#C96B50]/15 text-[#C96B50]"
                }`}
              >
                {viewingSubmission.score !== null ? "Graded" : "Pending Review"}
              </span>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/65 p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#244C3A]/75">Assignment</span>
                  <span className="font-bold text-[#003B3B] text-right">{viewingSubmission.assignment}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#244C3A]/75">Submitted File</span>
                  <div className="flex items-center gap-2 text-right">
                    <span className="font-medium text-[#003B3B]">
                      {viewingSubmission.fileName?.trim() || "No file uploaded"}
                    </span>
                    {(viewingSubmission.fileDataUrl || viewingSubmission.fileName?.trim()) && (
                      <button
                        type="button"
                        onClick={() => {
                          if (viewingSubmission.fileDataUrl) {
                            setPreviewSubmissionFile({
                              name: viewingSubmission.fileName || "Submission",
                              dataUrl: viewingSubmission.fileDataUrl,
                            });
                          } else {
                            const summary = `Student: ${viewingSubmission.student}\nAssignment: ${viewingSubmission.assignment}\nFile: ${viewingSubmission.fileName}\nSubmitted At: ${viewingSubmission.submittedAt}\n\nFile preview is unavailable because the file data was not stored (for example, file exceeded 2 MB).`;
                            setPreviewSubmissionFile({
                              name: viewingSubmission.fileName || "Submission",
                              dataUrl: `data:text/plain;charset=utf-8,${encodeURIComponent(summary)}`,
                            });
                          }
                        }}
                        className="rounded-full border border-[#244C3A]/30 bg-[#FFFFFF] px-2.5 py-0.5 text-[11px] font-semibold text-[#003B3B] hover:bg-[#F6F0E4]"
                      >
                        View
                      </button>
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#244C3A]/75">Submitted At</span>
                  <span className="font-medium text-[#003B3B]">
                    {viewingSubmission.submittedAt?.trim() || "—"}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/40 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#003B3B]">Grade / Score</span>
                  <span className="text-sm font-bold text-[#003B3B]">
                    {viewingSubmission.score !== null
                      ? `${viewingSubmission.score} / 100 (${viewingSubmission.score}%)`
                      : "Not graded yet"}
                  </span>
                </div>
                <div className="mt-2.5 border-t border-[#C9C4BA]/40 pt-2.5">
                  <div className="font-semibold text-[#003B3B]">Evaluation Feedback</div>
                  <p className="mt-1 text-[#244C3A]/85">
                    {viewingSubmission.feedback?.trim() || "No feedback provided yet."}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setViewingSubmission(null)}
                className="rounded-full border border-[#C9C4BA] px-4 py-1.5 text-xs font-semibold text-[#244C3A] hover:bg-[#F6F0E4]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = viewingSubmission;
                  setViewingSubmission(null);
                  openGradingModal(target);
                }}
                className="rounded-full bg-[#244C3A] px-4 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
              >
                {viewingSubmission.score !== null ? "Edit Grade" : "Grade Now"}
              </button>
            </div>
          </div>
        </div>
      )}

      <FilePreviewModal
        file={previewSubmissionFile}
        onClose={() => setPreviewSubmissionFile(null)}
      />

      {gradingItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#003B3B]/45 p-4 backdrop-blur-xs"
          onClick={() => setGradingItem(null)}
        >
          <form
            onSubmit={handleSaveGrade}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-[#C9C4BA] bg-[#FFFFFF] p-5 shadow-2xl"
          >
            <h3 className="text-sm font-bold text-[#003B3B]">
              Grade Submission &ndash; {gradingItem.student}
            </h3>
            <p className="mt-1 text-xs text-[#244C3A]/75">
              {gradingItem.assignment} ({gradingItem.fileName})
            </p>
            <label className="mt-4 mb-1 block text-xs font-semibold text-[#003B3B]">
              Score (0 &ndash; 100)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              required
              value={gradeValue}
              onChange={(e) => setGradeValue(e.target.value)}
              placeholder="Enter numeric score"
              className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-sm font-semibold text-[#003B3B] focus:border-[#244C3A] focus:bg-[#FFFFFF] focus:outline-none"
            />
            <label className="mt-3 mb-1 block text-xs font-semibold text-[#003B3B]">
              Evaluation Feedback
            </label>
            <textarea
              rows={2}
              value={gradeFeedback}
              onChange={(e) => setGradeFeedback(e.target.value)}
              placeholder="Write review remarks"
              className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-xs text-[#003B3B] focus:border-[#244C3A] focus:bg-[#FFFFFF] focus:outline-none"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setGradingItem(null)}
                className="rounded-full border border-[#C9C4BA] px-4 py-1.5 text-xs font-semibold text-[#244C3A]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#244C3A] px-4 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
              >
                Save Score
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Log Manual Submission Modal */}
      {addSubOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#003B3B]/45 p-4 backdrop-blur-xs"
          onClick={() => setAddSubOpen(false)}
        >
          <form
            onSubmit={handleAddManualSubmission}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[#C9C4BA] bg-[#FFFFFF] p-6 shadow-2xl"
          >
            <h3 className="text-base font-bold text-[#003B3B]">Log Student Submission</h3>
            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">Student Name</label>
                <input
                  required
                  value={subStudent}
                  onChange={(e) => setSubStudent(e.target.value)}
                  placeholder="Enter student name"
                  className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">Assignment Title</label>
                <input
                  required
                  value={subAsgTitle}
                  onChange={(e) => setSubAsgTitle(e.target.value)}
                  placeholder="Enter assignment title"
                  className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">Deliverable File</label>
                <input
                  type="file"
                  required
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    setSubFileName(file ? file.name : "");
                  }}
                  className="block w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 p-2 text-[#003B3B]"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddSubOpen(false)}
                className="rounded-full border border-[#C9C4BA] px-4 py-1.5 text-xs font-semibold text-[#244C3A]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#244C3A] px-5 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
              >
                Save Submission
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Course Modal */}
      {addCourseOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#003B3B]/45 p-4 backdrop-blur-xs"
          onClick={() => setAddCourseOpen(false)}
        >
          <form
            onSubmit={handleAddCourse}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[#C9C4BA] bg-[#FFFFFF] p-6 shadow-2xl"
          >
            <h3 className="text-base font-bold text-[#003B3B]">Add Course</h3>
            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">Course Title</label>
                <input
                  required
                  value={courseTitle}
                  onChange={(e) => setCourseTitle(e.target.value)}
                  placeholder="Enter course title"
                  className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-[#003B3B]">Category</label>
                  <input
                    required
                    value={courseCategory}
                    onChange={(e) => setCourseCategory(e.target.value)}
                    placeholder="Enter category"
                    className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-[#003B3B]">Duration</label>
                  <input
                    required
                    value={courseDuration}
                    onChange={(e) => setCourseDuration(e.target.value)}
                    placeholder="Enter duration"
                    className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">Batch Name</label>
                <input
                  required
                  value={courseBatch}
                  onChange={(e) => setCourseBatch(e.target.value)}
                  placeholder="Enter batch name"
                  className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">Description</label>
                <textarea
                  rows={2}
                  value={courseSubtitle}
                  onChange={(e) => setCourseSubtitle(e.target.value)}
                  placeholder="Enter course description"
                  className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddCourseOpen(false)}
                className="rounded-full border border-[#C9C4BA] px-4 py-1.5 text-xs font-semibold text-[#244C3A]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#244C3A] px-5 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
              >
                Create Course
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Schedule Lecture Modal */}
      {addLectureOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#003B3B]/45 p-4 backdrop-blur-xs"
          onClick={() => setAddLectureOpen(false)}
        >
          <form
            onSubmit={handleScheduleLecture}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[#C9C4BA] bg-[#FFFFFF] p-6 shadow-2xl"
          >
            <h3 className="text-base font-bold text-[#003B3B]">Schedule Lecture</h3>
            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">Lecture Topic</label>
                <input
                  required
                  value={lecTitle}
                  onChange={(e) => setLecTitle(e.target.value)}
                  placeholder="Enter lecture title"
                  className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">Course</label>
                {facultyCourses.length > 0 ? (
                  <select
                    required
                    value={lecCourse}
                    onChange={(e) => setLecCourse(e.target.value)}
                    className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                  >
                    <option value="">Select course...</option>
                    {facultyCourses.map((c) => (
                      <option key={c.id} value={c.title}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    required
                    value={lecCourse}
                    onChange={(e) => setLecCourse(e.target.value)}
                    placeholder="Enter course name"
                    className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                  />
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-[#003B3B]">Date</label>
                  <input
                    type="date"
                    required
                    min={new Date().toLocaleDateString("en-CA")}
                    value={lecDate}
                    onChange={(e) => setLecDate(e.target.value)}
                    className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-[#003B3B]">Time Slot</label>
                  <input
                    required
                    value={lecTime}
                    onChange={(e) => setLecTime(e.target.value)}
                    placeholder="Enter time range"
                    className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-[#003B3B]">Delivery Mode</label>
                  <select
                    required
                    value={lecMode}
                    onChange={(e) => setLecMode(e.target.value as "Hybrid" | "Online" | "Offline" | "")}
                    className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                  >
                    <option value="">Select mode...</option>
                    <option value="Hybrid">Hybrid</option>
                    <option value="Online">Online</option>
                    <option value="Offline">Offline</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-[#003B3B]">
                    {lecMode === "Offline" ? "Room / Lab" : "Meet URL (optional)"}
                  </label>
                  {lecMode === "Offline" ? (
                    <input
                      required
                      value={lecLocation}
                      onChange={(e) => setLecLocation(e.target.value)}
                      placeholder="Enter classroom or lab"
                      className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                    />
                  ) : (
                    <input
                      value={lecMeetUrl}
                      onChange={(e) => setLecMeetUrl(e.target.value)}
                      placeholder="Enter Meet link"
                      className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                    />
                  )}
                </div>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddLectureOpen(false)}
                className="rounded-full border border-[#C9C4BA] px-4 py-1.5 text-xs font-semibold text-[#244C3A]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#244C3A] px-5 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
              >
                Schedule Lecture
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Upload Study Material Modal */}
      {uploadMatOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#003B3B]/45 p-4 backdrop-blur-xs"
          onClick={() => setUploadMatOpen(false)}
        >
          <form
            onSubmit={handleUploadMaterial}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[#C9C4BA] bg-[#FFFFFF] p-6 shadow-2xl"
          >
            <h3 className="text-base font-bold text-[#003B3B]">Upload Study Resource</h3>
            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">Resource Title</label>
                <input
                  required
                  value={matTitle}
                  onChange={(e) => setMatTitle(e.target.value)}
                  placeholder="Enter workbook or resource title"
                  className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">Course</label>
                {facultyCourses.length > 0 ? (
                  <select
                    required
                    value={matCourse}
                    onChange={(e) => setMatCourse(e.target.value)}
                    className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                  >
                    <option value="">Select course...</option>
                    {facultyCourses.map((c) => (
                      <option key={c.id} value={c.title}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    required
                    value={matCourse}
                    onChange={(e) => setMatCourse(e.target.value)}
                    placeholder="Enter course name"
                    className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                  />
                )}
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">Select File</label>
                <input
                  type="file"
                  required
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setMatFileName(file.name);
                      setMatFileSize(
                        file.size < 1024 * 1024
                          ? `${Math.max(1, Math.round(file.size / 1024))} KB`
                          : `${(file.size / (1024 * 1024)).toFixed(1)} MB`
                      );
                    }
                  }}
                  className="block w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 p-2 text-[#003B3B]"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setUploadMatOpen(false)}
                className="rounded-full border border-[#C9C4BA] px-4 py-1.5 text-xs font-semibold text-[#244C3A]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#244C3A] px-5 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
              >
                Upload Resource
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Create Assignment Modal */}
      {createAsgOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#003B3B]/45 p-4 backdrop-blur-xs"
          onClick={() => setCreateAsgOpen(false)}
        >
          <form
            onSubmit={handleCreateAssignment}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[#C9C4BA] bg-[#FFFFFF] p-6 shadow-2xl"
          >
            <h3 className="text-base font-bold text-[#003B3B]">
              {editingAsgId ? "Edit Batch Assignment" : "Create Batch Assignment"}
            </h3>
            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">Assignment Title</label>
                <input
                  required
                  value={asgTitle}
                  onChange={(e) => setAsgTitle(e.target.value)}
                  placeholder="Enter assignment title"
                  className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">Course</label>
                {facultyCourses.length > 0 ? (
                  <select
                    required
                    value={asgCourse}
                    onChange={(e) => setAsgCourse(e.target.value)}
                    className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                  >
                    <option value="">Select course...</option>
                    {facultyCourses.map((c) => (
                      <option key={c.id} value={c.title}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    required
                    value={asgCourse}
                    onChange={(e) => setAsgCourse(e.target.value)}
                    placeholder="Enter course name"
                    className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                  />
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-[#003B3B]">Due Date</label>
                  <input
                    type="date"
                    required
                    min={new Date().toLocaleDateString("en-CA")}
                    value={asgDueDate}
                    onChange={(e) => setAsgDueDate(e.target.value)}
                    className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-[#003B3B]">Due Time</label>
                  <div className="flex gap-1.5">
                    <input
                      type="time"
                      value={asgDueTime}
                      onChange={(e) => setAsgDueTime(e.target.value)}
                      className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                    />
                    <select
                      aria-label="AM or PM"
                      value={asgDueMeridiem}
                      onChange={(e) => setAsgDueMeridiem(e.target.value as "AM" | "PM")}
                      className="rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-2.5 py-2 font-semibold text-[#003B3B]"
                    >
                      <option value="AM">AM</option>
                      <option value="PM">PM</option>
                    </select>
                  </div>
                </div>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">
                  Attachment (PDF, Photo, or File)
                </label>
                <input
                  type="file"
                  accept=".pdf,image/*,.doc,.docx,.dwg,.dxf,.step,.stp,.zip"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) {
                      setAsgFileName("");
                      setAsgFileDataUrl("");
                      return;
                    }
                    setAsgFileName(file.name);
                    if (file.size <= 2 * 1024 * 1024) {
                      const reader = new FileReader();
                      reader.onload = () => {
                        setAsgFileDataUrl(typeof reader.result === "string" ? reader.result : "");
                      };
                      reader.readAsDataURL(file);
                    } else {
                      setAsgFileDataUrl("");
                    }
                  }}
                  className="block w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 p-2 text-[#003B3B]"
                />
                {asgFileName && (
                  <p className="mt-1 text-[11px] font-medium text-[#244C3A]">
                    Selected: {asgFileName}
                  </p>
                )}
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateAsgOpen(false)}
                className="rounded-full border border-[#C9C4BA] px-4 py-1.5 text-xs font-semibold text-[#244C3A]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#244C3A] px-5 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
              >
                {editingAsgId ? "Save Changes" : "Create Assignment"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Create Quiz Modal */}
      {createQuizOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#003B3B]/45 p-4 backdrop-blur-xs"
          onClick={() => setCreateQuizOpen(false)}
        >
          <form
            onSubmit={handleCreateQuiz}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#C9C4BA] bg-[#FFFFFF] p-6 shadow-2xl"
          >
            <h3 className="text-base font-bold text-[#003B3B]">Create Assessment Quiz</h3>
            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">Quiz Title</label>
                <input
                  required
                  value={quizTitle}
                  onChange={(e) => setQuizTitle(e.target.value)}
                  placeholder="Enter quiz title"
                  className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-[#003B3B]">Course</label>
                  {facultyCourses.length > 0 ? (
                    <select
                      required
                      value={quizCourse}
                      onChange={(e) => setQuizCourse(e.target.value)}
                      className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                    >
                      <option value="">Select course...</option>
                      {facultyCourses.map((c) => (
                        <option key={c.id} value={c.title}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      required
                      value={quizCourse}
                      onChange={(e) => setQuizCourse(e.target.value)}
                      placeholder="Enter course name"
                      className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                    />
                  )}
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-[#003B3B]">Duration</label>
                  <input
                    required
                    value={quizDuration}
                    onChange={(e) => setQuizDuration(e.target.value)}
                    placeholder="Enter duration"
                    className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-[#C9C4BA]/70 bg-[#F6F0E4]/65 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#003B3B]">
                    Quiz Questions ({draftQuestions.length} added)
                  </span>
                  <button
                    type="button"
                    onClick={handleAddQuizQuestion}
                    className="rounded-full bg-[#C96B50] px-3 py-1 text-[11px] font-semibold text-[#FFFFFF]"
                  >
                    + Add Question
                  </button>
                </div>
                <input
                  required={draftQuestions.length === 0}
                  value={qPrompt}
                  onChange={(e) => setQPrompt(e.target.value)}
                  placeholder="Question prompt"
                  className="mt-2.5 w-full rounded-lg border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-1.5 text-[#003B3B]"
                />
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <input
                    required={draftQuestions.length === 0}
                    value={qOpt0}
                    onChange={(e) => setQOpt0(e.target.value)}
                    placeholder="Option 1"
                    className="rounded-lg border border-[#C9C4BA] bg-[#FFFFFF] px-2.5 py-1.5 text-[#003B3B]"
                  />
                  <input
                    required={draftQuestions.length === 0}
                    value={qOpt1}
                    onChange={(e) => setQOpt1(e.target.value)}
                    placeholder="Option 2"
                    className="rounded-lg border border-[#C9C4BA] bg-[#FFFFFF] px-2.5 py-1.5 text-[#003B3B]"
                  />
                  <input
                    value={qOpt2}
                    onChange={(e) => setQOpt2(e.target.value)}
                    placeholder="Option 3 (optional)"
                    className="rounded-lg border border-[#C9C4BA] bg-[#FFFFFF] px-2.5 py-1.5 text-[#003B3B]"
                  />
                  <input
                    value={qOpt3}
                    onChange={(e) => setQOpt3(e.target.value)}
                    placeholder="Option 4 (optional)"
                    className="rounded-lg border border-[#C9C4BA] bg-[#FFFFFF] px-2.5 py-1.5 text-[#003B3B]"
                  />
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <label className="font-semibold text-[#003B3B]">Correct Option:</label>
                  <select
                    value={qCorrectIdx}
                    onChange={(e) => setQCorrectIdx(Number(e.target.value))}
                    className="rounded-lg border border-[#C9C4BA] bg-[#FFFFFF] px-2 py-1 text-[#003B3B]"
                  >
                    <option value={0}>Option 1</option>
                    <option value={1}>Option 2</option>
                    <option value={2}>Option 3</option>
                    <option value={3}>Option 4</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">
                  Attachment (PDF, Photo, or File)
                </label>
                <input
                  type="file"
                  accept=".pdf,image/*,.doc,.docx,.dwg,.dxf,.step,.stp,.zip"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) {
                      setAsgFileName("");
                      setAsgFileDataUrl("");
                      return;
                    }
                    setAsgFileName(file.name);
                    if (file.size <= 2 * 1024 * 1024) {
                      const reader = new FileReader();
                      reader.onload = () => {
                        setAsgFileDataUrl(typeof reader.result === "string" ? reader.result : "");
                      };
                      reader.readAsDataURL(file);
                    } else {
                      setAsgFileDataUrl("");
                    }
                  }}
                  className="block w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 p-2 text-[#003B3B]"
                />
                {asgFileName && (
                  <p className="mt-1 text-[11px] font-medium text-[#244C3A]">
                    Selected: {asgFileName}
                  </p>
                )}
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateQuizOpen(false)}
                className="rounded-full border border-[#C9C4BA] px-4 py-1.5 text-xs font-semibold text-[#244C3A]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#244C3A] px-5 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
              >
                Publish Quiz
              </button>
            </div>
          </form>
        </div>
      )}
        </>
      )}
    </DashboardShell>
  );
}
