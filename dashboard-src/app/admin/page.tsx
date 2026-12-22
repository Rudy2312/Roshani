"use client";

import React, { useEffect, useState } from "react";
import DashboardShell, { NavSection } from "@/components/DashboardShell";
import AdminCertificateManager from "@/components/AdminCertificateManager";
import KpiCard from "@/components/KpiCard";
import {
  AwardIcon,
  BookIcon,
  CalendarIcon,
  CardIcon,
  CheckCircleIcon,
  DocIcon,
  GlobeIcon,
  GridIcon,
  HelpIcon,
  LayersIcon,
  MegaphoneIcon,
  ShieldIcon,
  TrendIcon,
  UserIcon,
  UsersIcon,
  VideoIcon,
} from "@/components/Icons";
import {
  CertificateItem,
  CmsSectionItem,
  CourseItem,
  DirectoryUser,
  LANDING_COURSE_CATALOG,
  normalizeCourseCategory,
  PaymentItem,
  QuizQuestion,
  SubmissionItem,
  SupportTicketItem,
  SupportTicketMessage,
  SupportTicketStatus,
} from "@/lib/lms-data";
import { useLmsStore } from "@/lib/lms-store";
import useDashboardTab from "@/lib/use-dashboard-tab";
import { FilePreviewModal, PreviewFileItem } from "@/components/FilePreviewModal";
import HelpSupportPanel from "@/components/HelpSupportPanel";

function compressCoverImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.onload = () => {
      const rawUrl = typeof reader.result === "string" ? reader.result : "";
      if (!rawUrl) {
        reject(new Error("Empty image file."));
        return;
      }
      if (file.size <= 180 * 1024 && /^data:image\/(png|jpeg|jpg|webp);base64,/i.test(rawUrl)) {
        resolve(rawUrl);
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(rawUrl);
      img.onload = () => {
        const maxWidth = 960;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(rawUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL("image/jpeg", 0.84);
        resolve(compressed || rawUrl);
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

function getInitials(fullName: string) {
  const cleaned = fullName.replace(/^(Mr\.|Ms\.|Mrs\.|Prof\.|Dr\.)\s+/i, "");
  const parts = cleaned.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "AD";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function generateFacultyPassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789@#$!";
  const arr = new Uint32Array(10);
  if (typeof window !== "undefined" && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < arr.length; i++) arr[i] = Math.floor(Math.random() * 100000);
  }
  return "RT@" + Array.from(arr, (v) => chars[v % chars.length]).join("");
}

export default function AdminDashboardPage() {
  const { state, hydrated, setState, logAudit, pushNotification, resetAllData } = useLmsStore();
  const [activeTab, setActiveTab] = useDashboardTab("overview");
  const [searchQuery, setSearchQuery] = useState("");

  // Add / Edit Student & Faculty Modal
  const [userModalRole, setUserModalRole] = useState<"Student" | "Faculty" | null>(null);
  const [editingUser, setEditingUser] = useState<DirectoryUser | null>(null);
  const [userNameDraft, setUserNameDraft] = useState("");
  const [userEmailDraft, setUserEmailDraft] = useState("");
  const [userPhoneDraft, setUserPhoneDraft] = useState("");
  const [userTrackDraft, setUserTrackDraft] = useState("");
  const [userPasswordDraft, setUserPasswordDraft] = useState("");
  const [showUserPassword, setShowUserPassword] = useState(false);
  const [userAssignedCourseIds, setUserAssignedCourseIds] = useState<string[]>([]);
  const [courseAssignSearch, setCourseAssignSearch] = useState("");
  const [courseAssignCategory, setCourseAssignCategory] = useState<
    "All" | "AEC" | "PDM" | "Professional"
  >("All");
  const [userModalError, setUserModalError] = useState("");
  const [userModalSaving, setUserModalSaving] = useState(false);
  const [createdFacultyCreds, setCreatedFacultyCreds] = useState<{
    name: string;
    email: string;
    phone: string;
    password: string;
    assignedCourses?: string[];
  } | null>(null);
  const [credsCopied, setCredsCopied] = useState(false);

  // Add Enrolment Request Modal
  const [addEnrolOpen, setAddEnrolOpen] = useState(false);
  const [enrolName, setEnrolName] = useState("");
  const [enrolEmail, setEnrolEmail] = useState("");
  const [enrolPhone, setEnrolPhone] = useState("");
  const [enrolCourse, setEnrolCourse] = useState("");

  // Add / Edit Course Modal
  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<CourseItem | null>(null);
  const [courseTitle, setCourseTitle] = useState("");
  const [courseCategory, setCourseCategory] = useState("");
  const [courseBatch, setCourseBatch] = useState("");
  const [courseInstructor, setCourseInstructor] = useState("");
  const [courseSubtitle, setCourseSubtitle] = useState("");
  const [courseCoverImage, setCourseCoverImage] = useState("");
  const [courseTopics, setCourseTopics] = useState("");
  const [courseProgress, setCourseProgress] = useState("0");
  const [courseLearners, setCourseLearners] = useState("0");
  const [courseStatus, setCourseStatus] = useState<"In Progress" | "Completed">("In Progress");
  const [courseModalError, setCourseModalError] = useState("");
  const [courseModalSaving, setCourseModalSaving] = useState(false);

  // Upload Study Material Modal
  const [uploadMatOpen, setUploadMatOpen] = useState(false);
  const [matTitle, setMatTitle] = useState("");
  const [matCourse, setMatCourse] = useState("");
  const [matFileName, setMatFileName] = useState("");
  const [matFileSize, setMatFileSize] = useState("");

  // Create Assignment Modal
  const [createAsgOpen, setCreateAsgOpen] = useState(false);
  const [asgTitle, setAsgTitle] = useState("");
  const [asgCourse, setAsgCourse] = useState("");
  const [asgDueDate, setAsgDueDate] = useState("");
  const [asgStatus, setAsgStatus] = useState<"Pending" | "Urgent" | "">("");

  // Manual Submission & Grading Modals
  const [addSubOpen, setAddSubOpen] = useState(false);
  const [subStudent, setSubStudent] = useState("");
  const [subAsgTitle, setSubAsgTitle] = useState("");
  const [subFileName, setSubFileName] = useState("");
  const [gradingItem, setGradingItem] = useState<SubmissionItem | null>(null);
  const [previewFile, setPreviewFile] = useState<PreviewFileItem | null>(null);
  const [gradeValue, setGradeValue] = useState("");
  const [gradeFeedback, setGradeFeedback] = useState("");

  // Create Quiz Modal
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

  // Issue Certificate Modal
  const [issueCertOpen, setIssueCertOpen] = useState(false);
  const [certStudent, setCertStudent] = useState("");
  const [certCourse, setCertCourse] = useState("");
  const [certGrade, setCertGrade] = useState("");

  // Schedule Lecture Modal & Live Session
  const [addLectureOpen, setAddLectureOpen] = useState(false);
  const [lecTitle, setLecTitle] = useState("");
  const [lecCourse, setLecCourse] = useState("");
  const [lecInstructor, setLecInstructor] = useState("");
  const [lecDate, setLecDate] = useState("");
  const [lecTime, setLecTime] = useState("");
  const [lecMode, setLecMode] = useState<"Hybrid" | "Online" | "Offline" | "">("");
  const [lecLocation, setLecLocation] = useState("");
  const [lecMeetUrl, setLecMeetUrl] = useState("");
  const [liveLectureId, setLiveLectureId] = useState<string | null>(null);

  // Record Payment Modal
  const [addPaymentOpen, setAddPaymentOpen] = useState(false);
  const [payStudent, setPayStudent] = useState("");
  const [payDesc, setPayDesc] = useState("");
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState("");
  const [payStatus, setPayStatus] = useState<"Paid" | "Pending" | "Refund Review" | "">("");

  // Broadcast Notice
  const [newNoticeAudience, setNewNoticeAudience] = useState("");
  const [newNoticeTitle, setNewNoticeTitle] = useState("");
  const [newNoticeBody, setNewNoticeBody] = useState("");

  // Support Ticket Reply Modal
  const [adminTickets, setAdminTickets] = useState<SupportTicketItem[]>([]);
  const [ticketsLoading, setTicketsLoading] = useState(true);
  const [ticketsError, setTicketsError] = useState<string | null>(null);
  const [ticketSaving, setTicketSaving] = useState(false);
  const [replyTicket, setReplyTicket] = useState<SupportTicketItem | null>(null);
  const [ticketReplyDraft, setTicketReplyDraft] = useState("");
  const [ticketInternalNoteDraft, setTicketInternalNoteDraft] = useState("");
  const [ticketStatusDraft, setTicketStatusDraft] = useState<SupportTicketStatus>("In Progress");
  const [ticketTab, setTicketTab] = useState<"active" | "history">("active");
  const [ticketRoleFilter, setTicketRoleFilter] = useState<"all" | "student" | "faculty">("all");
  const [ticketStatusFilter, setTicketStatusFilter] = useState<"all" | SupportTicketStatus>("all");
  const [ticketSearch, setTicketSearch] = useState("");

  // Website CMS Modal (Add or Edit)
  const [cmsModalOpen, setCmsModalOpen] = useState(false);
  const [editingCms, setEditingCms] = useState<CmsSectionItem | null>(null);
  const [cmsTitleDraft, setCmsTitleDraft] = useState("");
  const [cmsSummaryDraft, setCmsSummaryDraft] = useState("");

  // Portal Controls Settings Draft
  const [ctrlTagline, setCtrlTagline] = useState("");
  const [ctrlWebsiteUrl, setCtrlWebsiteUrl] = useState("");
  const [ctrlSupportEmail, setCtrlSupportEmail] = useState("");
  const [ctrlSupportPhone, setCtrlSupportPhone] = useState("");
  const [ctrlCampusAddr, setCtrlCampusAddr] = useState("");
  const [ctrlSavedAt, setCtrlSavedAt] = useState<string | null>(null);

  // Admin Profile Draft
  const [draftAdminName, setDraftAdminName] = useState("");
  const [draftAdminTitle, setDraftAdminTitle] = useState("");
  const [adminSavedAt, setAdminSavedAt] = useState<string | null>(null);

  useEffect(() => {
    if (!hydrated) return;
    setDraftAdminName(state.adminProfile.name);
    setDraftAdminTitle(state.adminProfile.title);
    setCtrlTagline(state.portalControls.brandSubtitle);
    setCtrlWebsiteUrl(state.portalControls.publicWebsiteUrl);
    setCtrlSupportEmail(state.portalControls.supportEmail);
    setCtrlSupportPhone(state.portalControls.supportPhone);
    setCtrlCampusAddr(state.portalControls.campusAddress);
  }, [
    hydrated,
    state.adminProfile.name,
    state.adminProfile.title,
    state.portalControls.brandSubtitle,
    state.portalControls.publicWebsiteUrl,
    state.portalControls.supportEmail,
    state.portalControls.supportPhone,
    state.portalControls.campusAddress,
  ]);

  useEffect(() => {
    if (!hydrated) return;
    let active = true;
    setTicketsLoading(true);
    setTicketsError(null);
    fetch("/api/support", { credentials: "include", cache: "no-store" })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || "Unable to load support tickets.");
        }
        if (active && Array.isArray(data.tickets)) {
          setAdminTickets(data.tickets);
        }
      })
      .catch((err) => {
        if (active) {
          setTicketsError(err instanceof Error ? err.message : "Unable to load support tickets.");
        }
      })
      .finally(() => {
        if (active) setTicketsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [hydrated]);

  const adminDisplayName = state.adminProfile.name.trim() || "Admin User";
  const adminFirstName = state.adminProfile.name.trim().split(/\s+/)[0] || "";
  const controls = state.portalControls;

  const studentRows = state.users.filter((u) => u.role === "Student");
  const facultyRows = state.users.filter((u) => u.role === "Faculty");
  const blockedUsersCount = state.users.filter((u) => u.status === "Blocked").length;
  const pendingEnrolments = state.enrolments.filter((e) => e.status === "Pending").length;
  const approvedEnrolments = state.enrolments.filter((e) => e.status === "Approved");
  const openTicketsCount = adminTickets.filter((t) => t.status !== "Closed" && t.status !== "Resolved").length;
  const pendingSubCount = state.submissions.filter((s) => s.score === null).length;
  const uniqueBatchCount = new Set(state.courses.map((c) => c.batch.trim()).filter(Boolean)).size;

  const paidRevenue = state.payments
    .filter((p) => p.status === "Paid")
    .reduce((sum, p) => sum + (p.amountValue || 0), 0);

  const avgCompletionRate =
    state.courses.length > 0
      ? Math.round(state.courses.reduce((sum, c) => sum + c.progress, 0) / state.courses.length)
      : 0;

  const revenueMap = new Map<string, number>();
  state.payments
    .filter((p) => p.status !== "Refunded")
    .forEach((p) => {
      const key = p.date.split(" ")[0] || p.date;
      revenueMap.set(key, (revenueMap.get(key) || 0) + (p.amountValue || 0));
    });
  const revenueBars = Array.from(revenueMap.entries()).map(([month, total]) => ({
    month,
    total,
    label: `₹${total.toLocaleString("en-IN")}`,
  }));
  const maxRevenueBar = Math.max(1, ...revenueBars.map((b) => b.total));

  const enrolmentByCourseMap = new Map<string, number>();
  approvedEnrolments.forEach((e) => {
    enrolmentByCourseMap.set(e.course, (enrolmentByCourseMap.get(e.course) || 0) + 1);
  });
  const enrolmentBars = Array.from(enrolmentByCourseMap.entries()).map(([course, seats]) => ({
    course,
    seats,
  }));
  const maxEnrolSeats = Math.max(1, ...enrolmentBars.map((b) => b.seats));

  const adminNotifs = state.notifications.filter(
    (n) => n.role === "admin" || n.role === "all"
  );

  const sections: NavSection[] = [
    {
      title: "Overview",
      items: [{ id: "overview", label: "Dashboard Overview", icon: <GridIcon /> }],
    },
    {
      title: "User Management",
      items: [
        { id: "students", label: "Students", icon: <UsersIcon /> },
        { id: "faculty", label: "Faculty", icon: <UserIcon /> },
      ],
    },
    {
      title: "Academics",
      items: [
        { id: "courses", label: "Courses & Batches", icon: <BookIcon /> },
        {
          id: "enrolments",
          label: "Enrolment Requests",
          icon: <DocIcon />,
          badge: pendingEnrolments,
        },
        { id: "materials", label: "Study Materials", icon: <LayersIcon /> },
        {
          id: "assignments",
          label: "Assignments & Grades",
          icon: <DocIcon />,
          badge: pendingSubCount,
        },
        { id: "quizzes", label: "Quizzes", icon: <CheckCircleIcon /> },
        { id: "certificates", label: "Certificates", icon: <AwardIcon /> },
      ],
    },
    {
      title: "Operations",
      items: [
        { id: "lectures", label: "All Lectures", icon: <CalendarIcon /> },
        { id: "payments", label: "Payments & Refunds", icon: <CardIcon /> },
        { id: "announcements", label: "Announcements", icon: <MegaphoneIcon /> },
        {
          id: "tickets",
          label: "Support Tickets",
          icon: <HelpIcon />,
          badge: openTicketsCount,
        },
      ],
    },
    {
      title: "System & Control",
      items: [
        { id: "controls", label: "Portal Controls", icon: <ShieldIcon /> },
        { id: "cms", label: "Website CMS", icon: <GlobeIcon /> },
        { id: "audit", label: "Audit Logs", icon: <ShieldIcon /> },
        { id: "profile", label: "Admin Profile", icon: <UserIcon /> },
      ],
    },
  ];

  const assignableCourses: CourseItem[] = (() => {
    const merged: CourseItem[] = [];
    const seenIds = new Set<string>();
    const seenTitles = new Set<string>();
    for (const c of state.courses) {
      const normalizedCat = normalizeCourseCategory(c.category);
      const item = normalizedCat === c.category ? c : { ...c, category: normalizedCat };
      merged.push(item);
      if (c.id) seenIds.add(c.id);
      if (c.title) seenTitles.add(c.title.trim().toLowerCase());
    }
    for (const catCourse of LANDING_COURSE_CATALOG) {
      const titleKey = catCourse.title.trim().toLowerCase();
      if (seenIds.has(catCourse.id) || seenTitles.has(titleKey)) continue;
      merged.push(catCourse);
      seenIds.add(catCourse.id);
      seenTitles.add(titleKey);
    }
    return merged;
  })();

  const courseSearchNorm = courseAssignSearch.trim().toLowerCase();
  const filteredAssignableCourses = assignableCourses.filter((c) => {
    const matchesCat =
      courseAssignCategory === "All" ||
      normalizeCourseCategory(c.category) === courseAssignCategory;
    if (!matchesCat) return false;
    if (!courseSearchNorm) return true;
    return (
      c.title.toLowerCase().includes(courseSearchNorm) ||
      c.category.toLowerCase().includes(courseSearchNorm) ||
      c.batch.toLowerCase().includes(courseSearchNorm) ||
      (c.subtitle || "").toLowerCase().includes(courseSearchNorm)
    );
  });

  const getFacultyAssignedCourses = (u: DirectoryUser) => {
    const idSet = new Set(u.assignedCourseIds ?? []);
    const titleSet = new Set((u.assignedCourses ?? []).map((t) => t.trim().toLowerCase()));
    const matched = assignableCourses.filter(
      (c) => idSet.has(c.id) || titleSet.has(c.title.trim().toLowerCase())
    );
    return matched.length > 0 ? matched.map((c) => c.title) : u.assignedCourses ?? [];
  };

  const toggleCourseAssignment = (courseId: string) => {
    setUserAssignedCourseIds((prev) =>
      prev.includes(courseId) ? prev.filter((id) => id !== courseId) : [...prev, courseId]
    );
  };

  const openUserModal = (role: "Student" | "Faculty", existing?: DirectoryUser) => {
    setUserModalRole(role);
    setEditingUser(existing ?? null);
    setUserNameDraft(existing?.name ?? "");
    setUserEmailDraft(existing?.email ?? "");
    setUserPhoneDraft(existing?.phone === "Not provided" ? "" : existing?.phone ?? "");
    setUserTrackDraft(existing?.batch ?? "");
    setUserPasswordDraft("");
    setShowUserPassword(false);
    setCourseAssignSearch("");
    setCourseAssignCategory("All");
    const initialCourseIds = Array.isArray(existing?.assignedCourseIds)
      ? existing.assignedCourseIds.filter((id) => assignableCourses.some((c) => c.id === id))
      : Array.isArray(existing?.assignedCourses)
        ? assignableCourses
            .filter((c) =>
              existing.assignedCourses!.some(
                (t) => t.trim().toLowerCase() === c.title.trim().toLowerCase()
              )
            )
            .map((c) => c.id)
        : [];
    setUserAssignedCourseIds(role === "Faculty" ? initialCourseIds : []);
    setUserModalError("");
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userModalRole || !userNameDraft.trim() || !userEmailDraft.trim() || !userTrackDraft.trim()) {
      setUserModalError("Please fill in all required fields.");
      return;
    }
    const cleanName = userNameDraft.trim();
    const cleanEmail = userEmailDraft.trim().toLowerCase();
    const cleanPhoneRaw = userPhoneDraft.trim();
    const cleanPhone = cleanPhoneRaw || "Not provided";
    const cleanTrack = userTrackDraft.trim();
    const cleanPassword = userPasswordDraft;

    setUserModalError("");

    if (userModalRole === "Faculty") {
      if (cleanPhoneRaw.replace(/\D/g, "").length < 10) {
        setUserModalError("Please enter a valid 10-digit phone number for faculty credentials.");
        return;
      }
      if (!editingUser && (cleanPassword.length < 6 || cleanPassword.length > 128)) {
        setUserModalError("Login password must be between 6 and 128 characters.");
        return;
      }
      if (editingUser && cleanPassword && (cleanPassword.length < 6 || cleanPassword.length > 128)) {
        setUserModalError("New password must be between 6 and 128 characters.");
        return;
      }

      const selectedCourses = assignableCourses.filter((c) => userAssignedCourseIds.includes(c.id));
      const selectedCourseIds = selectedCourses.map((c) => c.id);
      const selectedCourseTitles = selectedCourses.map((c) => c.title);
      const ensureSelectedCoursesInState = (existingCourses: CourseItem[]) => {
        const existingIds = new Set(existingCourses.map((c) => c.id));
        const additions = selectedCourses.filter((c) => !existingIds.has(c.id));
        return additions.length > 0 ? [...existingCourses, ...additions] : existingCourses;
      };

      setUserModalSaving(true);
      try {
        if (editingUser) {
          const patchRes = await fetch("/api/admin", {
            method: "PATCH",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              userId: editingUser.id,
              name: cleanName,
              email: cleanEmail,
              phone: cleanPhoneRaw,
              batch: cleanTrack,
              assignedCourseIds: selectedCourseIds,
              assignedCourses: selectedCourseTitles,
              ...(cleanPassword ? { password: cleanPassword } : {}),
            }),
          });

          if (patchRes.status === 404 && cleanPassword) {
            const createRes = await fetch("/api/admin", {
              method: "POST",
              credentials: "include",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                role: "faculty",
                name: cleanName,
                email: cleanEmail,
                phone: cleanPhoneRaw,
                password: cleanPassword,
                specialization: cleanTrack,
                assignedCourseIds: selectedCourseIds,
                assignedCourses: selectedCourseTitles,
              }),
            });
            const createOut = await createRes.json().catch(() => null);
            if (!createRes.ok) {
              setUserModalError((createOut && createOut.error) || "Could not save faculty credentials.");
              return;
            }
            const provisioned: DirectoryUser = {
              ...(createOut?.lmsUser || {
                id: createOut?.user?.id || editingUser.id,
                name: cleanName,
                role: "Faculty",
                batch: cleanTrack,
                email: cleanEmail,
                phone: cleanPhoneRaw,
                status: "Verified",
              }),
              assignedCourseIds: selectedCourseIds,
              assignedCourses: selectedCourseTitles,
            };
            setState((prev) => ({
              ...prev,
              courses: ensureSelectedCoursesInState(prev.courses),
              users: prev.users.map((u) => (u.id === editingUser.id ? provisioned : u)),
            }));
            logAudit("FACULTY_CREDENTIALS_CREATED", `${cleanName} (${cleanEmail})`, adminDisplayName);
            setCreatedFacultyCreds({
              name: cleanName,
              email: cleanEmail,
              phone: cleanPhoneRaw,
              password: cleanPassword,
              assignedCourses: selectedCourseTitles,
            });
            setCredsCopied(false);
          } else {
            if (!patchRes.ok && patchRes.status !== 404) {
              const patchOut = await patchRes.json().catch(() => null);
              setUserModalError((patchOut && patchOut.error) || "Could not update faculty details.");
              return;
            }
            setState((prev) => ({
              ...prev,
              courses: ensureSelectedCoursesInState(prev.courses),
              users: prev.users.map((u) =>
                u.id === editingUser.id
                  ? {
                      ...u,
                      name: cleanName,
                      email: cleanEmail,
                      phone: cleanPhoneRaw,
                      batch: cleanTrack,
                      assignedCourseIds: selectedCourseIds,
                      assignedCourses: selectedCourseTitles,
                    }
                  : u
              ),
            }));
            logAudit("USER_UPDATED", `${cleanName} (${editingUser.id})`, adminDisplayName);
            if (cleanPassword) {
              setCreatedFacultyCreds({
                name: cleanName,
                email: cleanEmail,
                phone: cleanPhoneRaw,
                password: cleanPassword,
                assignedCourses: selectedCourseTitles,
              });
              setCredsCopied(false);
            }
          }
        } else {
          const res = await fetch("/api/admin", {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              role: "faculty",
              name: cleanName,
              email: cleanEmail,
              phone: cleanPhoneRaw,
              password: cleanPassword,
              specialization: cleanTrack,
              assignedCourseIds: selectedCourseIds,
              assignedCourses: selectedCourseTitles,
            }),
          });
          const out = await res.json().catch(() => null);
          if (!res.ok) {
            setUserModalError((out && out.error) || "Could not create faculty credentials.");
            return;
          }
          const createdUser: DirectoryUser = {
            ...(out?.lmsUser || {
              id: out?.user?.id || `FAC-${Math.floor(100 + Math.random() * 899)}`,
              name: cleanName,
              role: "Faculty",
              batch: cleanTrack,
              email: cleanEmail,
              phone: cleanPhoneRaw,
              status: "Verified",
            }),
            assignedCourseIds: selectedCourseIds,
            assignedCourses: selectedCourseTitles,
          };
          setState((prev) => ({
            ...prev,
            courses: ensureSelectedCoursesInState(prev.courses),
            users: [createdUser, ...prev.users.filter((u) => u.email.toLowerCase() !== cleanEmail)],
          }));
          logAudit(
            "FACULTY_ADDED",
            `${createdUser.name} (${createdUser.id}) • ${createdUser.batch}`,
            adminDisplayName
          );
          setCreatedFacultyCreds({
            name: cleanName,
            email: cleanEmail,
            phone: cleanPhoneRaw,
            password: cleanPassword,
            assignedCourses: selectedCourseTitles,
          });
          setCredsCopied(false);
        }
        setUserModalRole(null);
        setEditingUser(null);
        setUserPasswordDraft("");
        setUserAssignedCourseIds([]);
        setCourseAssignSearch("");
        setCourseAssignCategory("All");
      } catch {
        setUserModalError("Network error while saving faculty credentials.");
      } finally {
        setUserModalSaving(false);
      }
      return;
    }

    if (editingUser) {
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === editingUser.id
            ? { ...u, name: cleanName, email: cleanEmail, phone: cleanPhone, batch: cleanTrack }
            : u
        ),
      }));
      logAudit("USER_UPDATED", `${cleanName} (${editingUser.id})`, adminDisplayName);
    } else {
      const newId = `STU-${Math.floor(100 + Math.random() * 899)}`;
      const user: DirectoryUser = {
        id: newId,
        name: cleanName,
        role: "Student",
        batch: cleanTrack,
        email: cleanEmail,
        phone: cleanPhone,
        status: "Active",
      };
      setState((prev) => ({ ...prev, users: [user, ...prev.users] }));
      logAudit(
        "STUDENT_ADDED",
        `${user.name} (${user.id}) • ${user.batch}`,
        adminDisplayName
      );
    }
    setUserModalRole(null);
    setEditingUser(null);
  };

  const handleToggleBlockUser = (user: DirectoryUser) => {
    const willBlock = user.status !== "Blocked";
    const restoredStatus: DirectoryUser["status"] =
      user.role === "Student" ? "Active" : "Verified";
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === user.id ? { ...u, status: willBlock ? "Blocked" : restoredStatus } : u
      ),
    }));
    fetch("/api/admin", {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: user.id,
        status: willBlock ? "suspended" : "active",
      }),
    }).catch(() => {});
    logAudit(
      willBlock ? "USER_BLOCKED" : "USER_UNBLOCKED",
      `${user.name} (${user.id}) • ${user.role}`,
      adminDisplayName
    );
  };

  const handleDeleteUser = (user: DirectoryUser) => {
    setState((prev) => ({
      ...prev,
      users: prev.users.filter((u) => u.id !== user.id),
    }));
    fetch(`/api/admin?userId=${encodeURIComponent(user.id)}`, {
      method: "DELETE",
      credentials: "include",
    }).catch(() => {});
    logAudit("USER_REMOVED", `${user.name} (${user.id}) • ${user.role}`, adminDisplayName);
  };

  const handleEnrolmentDecision = (
    id: string,
    decision: "Approved" | "Declined" | "Pending"
  ) => {
    const target = state.enrolments.find((e) => e.id === id);
    if (!target) return;

    setState((prev) => {
      const updatedEnrolments = prev.enrolments.map((e) =>
        e.id === id ? { ...e, status: decision } : e
      );
      let updatedUsers = prev.users;
      let updatedCourses = prev.courses;

      if (decision === "Approved" && target.status !== "Approved") {
        const exists = prev.users.some(
          (u) => u.email.toLowerCase() === target.email.toLowerCase()
        );
        if (!exists) {
          updatedUsers = [
            {
              id: `STU-${100 + prev.users.length + 1}`,
              name: target.studentName,
              role: "Student",
              batch: target.course,
              email: target.email,
              phone: target.phone || "Not provided",
              status: "Active",
            },
            ...prev.users,
          ];
        }
        updatedCourses = prev.courses.map((c) =>
          c.title.toLowerCase() === target.course.toLowerCase()
            ? { ...c, learners: c.learners + 1 }
            : c
        );
      } else if (target.status === "Approved" && decision !== "Approved") {
        updatedCourses = prev.courses.map((c) =>
          c.title.toLowerCase() === target.course.toLowerCase()
            ? { ...c, learners: Math.max(0, c.learners - 1) }
            : c
        );
      }

      return {
        ...prev,
        enrolments: updatedEnrolments,
        users: updatedUsers,
        courses: updatedCourses,
      };
    });

    if (decision === "Approved") {
      const studentTarget = state.users.find(
        (u) =>
          u.role === "Student" &&
          u.email.toLowerCase() === target.email.toLowerCase()
      );
      pushNotification(
        "student",
        `Seat approved: ${target.course}`,
        `${target.studentName} enrolled`,
        {
          recipientId: target.ownerId || studentTarget?.id,
          recipientEmail: target.email || target.studentEmail,
          recipientName: target.studentName.trim(),
        }
      );
      logAudit("ENROLMENT_APPROVED", `${target.studentName} • ${target.course}`, adminDisplayName);
    } else if (decision === "Declined") {
      const studentTarget = state.users.find(
        (u) =>
          u.role === "Student" &&
          u.email.toLowerCase() === target.email.toLowerCase()
      );
      pushNotification(
        "student",
        `Enrolment declined: ${target.course}`,
        target.studentName,
        {
          recipientId: target.ownerId || studentTarget?.id,
          recipientEmail: target.email || target.studentEmail,
          recipientName: target.studentName.trim(),
        }
      );
      logAudit("ENROLMENT_DECLINED", `${target.studentName} • ${target.course}`, adminDisplayName);
    } else {
      logAudit("ENROLMENT_REOPENED", `${target.studentName} • ${target.course}`, adminDisplayName);
    }
  };

  const handleAddEnrolmentRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!enrolName.trim() || !enrolEmail.trim() || !enrolCourse.trim()) return;
    const nowTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    setState((prev) => ({
      ...prev,
      enrolments: [
        {
          id: `enr-${Date.now()}`,
          studentName: enrolName.trim(),
          email: enrolEmail.trim(),
          phone: enrolPhone.trim(),
          course: enrolCourse.trim(),
          requestedAt: nowTime,
          status: "Pending",
        },
        ...prev.enrolments,
      ],
    }));
    logAudit("ENROLMENT_ADDED", `${enrolName.trim()} • ${enrolCourse.trim()}`, adminDisplayName);
    setEnrolName("");
    setEnrolEmail("");
    setEnrolPhone("");
    setEnrolCourse("");
    setAddEnrolOpen(false);
  };

  const openCourseModal = (existing?: CourseItem) => {
    setEditingCourse(existing ?? null);
    setCourseTitle(existing?.title ?? "");
    const normalizedCat = existing?.category ? normalizeCourseCategory(existing.category) : "";
    setCourseCategory(
      normalizedCat === "AEC" || normalizedCat === "PDM" || normalizedCat === "Professional"
        ? normalizedCat
        : ""
    );
    setCourseBatch(existing?.batch ?? "");
    setCourseInstructor(existing?.instructor ?? "");
    setCourseSubtitle(existing?.subtitle ?? "");
    setCourseCoverImage(existing?.coverImage ?? "");
    setCourseTopics(Array.isArray(existing?.topics) ? existing.topics.join(", ") : "");
    setCourseProgress(existing ? String(existing.progress) : "0");
    setCourseLearners(existing ? String(existing.learners) : "0");
    setCourseStatus(existing?.status ?? "In Progress");
    setCourseModalError("");
    setCourseModalOpen(true);
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    const category = normalizeCourseCategory(courseCategory);
    if (
      !courseTitle.trim() ||
      (category !== "AEC" && category !== "PDM" && category !== "Professional") ||
      !courseBatch.trim() ||
      !courseInstructor.trim()
    ) {
      setCourseModalError("Please enter course title, category (AEC, PDM, or Professional), batch, and instructor.");
      return;
    }
    const title = courseTitle.trim();
    const batch = courseBatch.trim();
    const instructor = courseInstructor.trim();
    const subtitle = courseSubtitle.trim();
    const topicsList = courseTopics
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 8);
    const progress = Math.max(0, Math.min(100, Number(courseProgress) || 0));
    const learners = Math.max(0, Number(courseLearners) || 0);

    setCourseModalError("");
    setCourseModalSaving(true);
    try {
      if (editingCourse) {
        const existingSlug =
          editingCourse.slug ||
          (editingCourse.id.startsWith("crs-") ? editingCourse.id.slice(4) : "");

        let syncedSlug = existingSlug;
        if (existingSlug) {
          const putRes = await fetch("/api/content", {
            method: "PUT",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              type: "course",
              course: {
                id: editingCourse.id,
                slug: existingSlug,
                name: title,
                category,
                description: subtitle,
                coverImage: courseCoverImage,
                topics: topicsList,
                batch,
                instructor,
              },
            }),
          });
          if (putRes.status === 404) {
            const postRes = await fetch("/api/content", {
              method: "POST",
              credentials: "include",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                id: editingCourse.id,
                slug: existingSlug,
                name: title,
                category,
                description: subtitle,
                coverImage: courseCoverImage,
                topics: topicsList,
                batch,
                instructor,
              }),
            });
            const postOut = await postRes.json().catch(() => null);
            if (!postRes.ok) {
              setCourseModalError((postOut && postOut.error) || "Could not update course.");
              return;
            }
            syncedSlug = postOut?.course?.slug || existingSlug;
          } else if (!putRes.ok) {
            const putOut = await putRes.json().catch(() => null);
            setCourseModalError((putOut && putOut.error) || "Could not update course.");
            return;
          }
        } else {
          const postRes = await fetch("/api/content", {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              id: editingCourse.id,
              name: title,
              category,
              description: subtitle,
              coverImage: courseCoverImage,
              topics: topicsList,
              batch,
              instructor,
            }),
          });
          const postOut = await postRes.json().catch(() => null);
          if (postRes.ok && postOut?.course?.slug) {
            syncedSlug = postOut.course.slug;
          }
        }

        setState((prev) => ({
          ...prev,
          courses: prev.courses.map((c) =>
            c.id === editingCourse.id
              ? {
                  ...c,
                  ...(syncedSlug ? { slug: syncedSlug } : {}),
                  title,
                  category,
                  subtitle,
                  batch,
                  instructor,
                  duration: "",
                  coverImage: courseCoverImage || "",
                  topics: topicsList,
                  progress,
                  learners,
                  status: courseStatus,
                }
              : c
          ),
        }));
        logAudit("COURSE_UPDATED", `${title} • ${progress}%`, adminDisplayName);
      } else {
        const res = await fetch("/api/content", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: title,
            category,
            description: subtitle,
            coverImage: courseCoverImage,
            topics: topicsList,
            batch,
            instructor,
          }),
        });
        const out = await res.json().catch(() => null);
        if (!res.ok) {
          setCourseModalError((out && out.error) || "Could not create course.");
          return;
        }
        const createdSlug = out?.course?.slug;
        const newCourse: CourseItem = {
          id: out?.lmsCourse?.id || (createdSlug ? `crs-${createdSlug}` : `crs-${Date.now()}`),
          ...(createdSlug ? { slug: createdSlug } : {}),
          title,
          category,
          subtitle,
          batch,
          instructor,
          duration: "",
          ...(courseCoverImage ? { coverImage: courseCoverImage } : {}),
          ...(topicsList.length ? { topics: topicsList } : {}),
          learners,
          progress,
          status: courseStatus,
        };
        setState((prev) => ({
          ...prev,
          courses: [newCourse, ...prev.courses.filter((item) => item.id !== newCourse.id)],
        }));
        logAudit("COURSE_CREATED", `${title} (${category}) • ${batch}`, adminDisplayName);
      }
      setCourseModalOpen(false);
      setEditingCourse(null);
      setCourseCoverImage("");
      setCourseTopics("");
    } catch {
      setCourseModalError("Network error while saving course.");
    } finally {
      setCourseModalSaving(false);
    }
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
    logAudit("MATERIAL_UPLOADED", `${matTitle.trim()} • ${matFileName.trim()}`, adminDisplayName);
    setMatTitle("");
    setMatCourse("");
    setMatFileName("");
    setMatFileSize("");
    setUploadMatOpen(false);
  };

  const handleCreateAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!asgTitle.trim() || !asgCourse.trim() || !asgDueDate.trim() || !asgStatus) return;
    setState((prev) => ({
      ...prev,
      assignments: [
        {
          id: `asg-${Date.now()}`,
          title: asgTitle.trim(),
          course: asgCourse.trim(),
          dueDate: asgDueDate.trim(),
          status: asgStatus,
        },
        ...prev.assignments,
      ],
    }));
    pushNotification("student", `New assignment posted: ${asgTitle.trim()}`, `Due ${asgDueDate.trim()}`);
    logAudit("ASSIGNMENT_CREATED", `${asgTitle.trim()} • ${asgCourse.trim()}`, adminDisplayName);
    setAsgTitle("");
    setAsgCourse("");
    setAsgDueDate("");
    setAsgStatus("");
    setCreateAsgOpen(false);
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
    logAudit("SUBMISSION_LOGGED", `${subStudent.trim()} • ${subFileName.trim()}`, adminDisplayName);
    setSubStudent("");
    setSubAsgTitle("");
    setSubFileName("");
    setAddSubOpen(false);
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
      adminDisplayName
    );
    setGradingItem(null);
    setGradeValue("");
    setGradeFeedback("");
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
    logAudit("QUIZ_CREATED", `${quizTitle.trim()} (${finalQuestions.length} Qs)`, adminDisplayName);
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

  const handleIssueCertificate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!certStudent.trim() || !certCourse.trim() || !certGrade.trim()) return;
    const certCode = `RT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const todayStr = new Date().toLocaleDateString("en-IN", {
      month: "short",
      day: "2-digit",
      year: "numeric",
    });
    const cert: CertificateItem = {
      id: `cert-${Date.now()}`,
      certCode,
      studentName: certStudent.trim(),
      course: certCourse.trim(),
      issuedOn: todayStr,
      grade: certGrade.trim(),
    };
    setState((prev) => ({ ...prev, certificates: [cert, ...prev.certificates] }));
    const studentTarget = state.users.find(
      (u) =>
        u.role === "Student" &&
        u.name.trim().toLowerCase() === cert.studentName.trim().toLowerCase()
    );
    pushNotification(
      "student",
      `Certificate issued: ${cert.course}`,
      `${certCode} • ${cert.studentName}`,
      {
        recipientId: studentTarget?.id,
        recipientEmail: studentTarget?.email,
        recipientName: cert.studentName.trim(),
      }
    );
    logAudit("CERTIFICATE_ISSUED", `${certCode} • ${cert.studentName}`, adminDisplayName);
    setCertStudent("");
    setCertCourse("");
    setCertGrade("");
    setIssueCertOpen(false);
  };

  const handleScheduleLecture = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !lecTitle.trim() ||
      !lecCourse.trim() ||
      !lecInstructor.trim() ||
      !lecDate.trim() ||
      !lecTime.trim() ||
      !lecMode
    ) {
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
          instructor: lecInstructor.trim(),
          date: lecDate.trim(),
          time: lecTime.trim(),
          mode: lecMode,
          ...(lecMode === "Offline" && lecLocation.trim() ? { location: lecLocation.trim() } : {}),
          ...(lecMeetUrl.trim() ? { meetUrl: lecMeetUrl.trim() } : {}),
        },
        ...prev.lectures,
      ],
    }));
    pushNotification("student", `Lecture scheduled: ${title}`, `${lecDate.trim()} (${lecTime.trim()})`);
    logAudit("LECTURE_SCHEDULED", `${title} • ${lecDate.trim()}`, adminDisplayName);
    setLecTitle("");
    setLecCourse("");
    setLecInstructor("");
    setLecDate("");
    setLecTime("");
    setLecMode("");
    setLecLocation("");
    setLecMeetUrl("");
    setAddLectureOpen(false);
  };

  const handleAddPayment = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(payAmount);
    if (
      !payStudent.trim() ||
      !payDesc.trim() ||
      !Number.isFinite(numeric) ||
      numeric <= 0 ||
      !payMethod.trim() ||
      !payStatus
    ) {
      return;
    }
    const invoiceNo = `INV-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;
    const todayStr = new Date().toLocaleDateString("en-IN", {
      month: "short",
      day: "2-digit",
      year: "numeric",
    });
    const newPay: PaymentItem = {
      id: `pay-${Date.now()}`,
      invoiceNo,
      studentName: payStudent.trim(),
      description: payDesc.trim(),
      amount: `₹${numeric.toLocaleString("en-IN")}`,
      amountValue: numeric,
      date: todayStr,
      method: payMethod.trim(),
      status: payStatus,
    };
    setState((prev) => ({ ...prev, payments: [newPay, ...prev.payments] }));
    logAudit("PAYMENT_RECORDED", `${invoiceNo} • ${newPay.studentName} (${newPay.amount})`, adminDisplayName);
    setPayStudent("");
    setPayDesc("");
    setPayAmount("");
    setPayMethod("");
    setPayStatus("");
    setAddPaymentOpen(false);
  };

  const handleSaveTicketReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyTicket || ticketSaving) return;
    const replyText = ticketReplyDraft.trim();
    const internalText = ticketInternalNoteDraft.trim();
    const payload: Record<string, string> = {
      ticketId: replyTicket.id,
      status: ticketStatusDraft,
    };
    if (replyText) payload.message = replyText;
    if (internalText !== (replyTicket.internalNotes || "")) {
      payload.internalNotes = internalText;
    }

    setTicketSaving(true);
    setTicketsError(null);
    try {
      const res = await fetch("/api/support", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ticket) {
        throw new Error(data.error || "Unable to update support ticket.");
      }
      setAdminTickets((prev) =>
        prev.map((t) => (t.id === replyTicket.id ? data.ticket : t))
      );
      logAudit("TICKET_UPDATED", `${replyTicket.id} → ${data.ticket.status}`, adminDisplayName);
      setReplyTicket(null);
      setTicketReplyDraft("");
      setTicketInternalNoteDraft("");
    } catch (err) {
      setTicketsError(err instanceof Error ? err.message : "Unable to update support ticket.");
    } finally {
      setTicketSaving(false);
    }
  };

  const handleSaveCms = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cmsTitleDraft.trim() || !cmsSummaryDraft.trim()) return;
    const section = cmsTitleDraft.trim();
    const summary = cmsSummaryDraft.trim();

    if (editingCms) {
      setState((prev) => ({
        ...prev,
        cmsSections: prev.cmsSections.map((sec) =>
          sec.id === editingCms.id ? { ...sec, section, summary } : sec
        ),
      }));
      logAudit("CMS_UPDATED", section, adminDisplayName);
    } else {
      setState((prev) => ({
        ...prev,
        cmsSections: [
          {
            id: `cms-${Date.now()}`,
            section,
            summary,
            published: true,
          },
          ...prev.cmsSections,
        ],
      }));
      logAudit("CMS_SECTION_ADDED", section, adminDisplayName);
    }
    setEditingCms(null);
    setCmsTitleDraft("");
    setCmsSummaryDraft("");
    setCmsModalOpen(false);
  };

  const togglePortalControl = (
    key:
      | "studentPortalEnabled"
      | "facultyPortalEnabled"
      | "allowStudentSeatRequests"
      | "allowStudentUploads"
      | "allowFacultyCourseCreation"
      | "showPublicWebsiteLink",
    label: string
  ) => {
    const nextValue = !controls[key];
    setState((prev) => ({
      ...prev,
      portalControls: {
        ...prev.portalControls,
        [key]: nextValue,
      },
    }));
    logAudit("PORTAL_CONTROL_CHANGED", `${label}: ${nextValue ? "Enabled" : "Paused"}`, adminDisplayName);
  };

  const q = searchQuery.trim().toLowerCase();
  const visibleStudents = studentRows.filter(
    (u) =>
      !q ||
      u.name.toLowerCase().includes(q) ||
      u.id.toLowerCase().includes(q) ||
      u.batch.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q)
  );
  const visibleFaculty = facultyRows.filter(
    (u) =>
      !q ||
      u.name.toLowerCase().includes(q) ||
      u.id.toLowerCase().includes(q) ||
      u.batch.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q)
  );
  const visibleEnrolments = state.enrolments.filter(
    (e) =>
      !q ||
      e.studentName.toLowerCase().includes(q) ||
      e.course.toLowerCase().includes(q)
  );
  const visibleAudit = state.auditEvents.filter(
    (a) =>
      !q ||
      a.action.toLowerCase().includes(q) ||
      a.detail.toLowerCase().includes(q)
  );
  const visibleCourses = state.courses.filter(
    (c) =>
      !q ||
      c.title.toLowerCase().includes(q) ||
      c.category.toLowerCase().includes(q) ||
      c.batch.toLowerCase().includes(q) ||
      c.instructor.toLowerCase().includes(q)
  );

  return (
    <DashboardShell
      role="admin"
      userName={adminDisplayName}
      userInitials={getInitials(state.adminProfile.name)}
      userSubtitle={state.adminProfile.title.trim() || "Admin Portal"}
      sections={sections}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      notifications={adminNotifs.slice(0, 5).map((n) => n.title)}
    >
      {activeTab === "overview" && (
        <div className="space-y-5">
          {/* Welcome Hero */}
          <div className="hero-banner-gradient rounded-2xl p-6 text-[#FFFFFF] shadow-sm sm:p-7">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-xl">
                <div className="text-xs font-medium text-[#C9C4BA]">
                  {adminFirstName
                    ? `Welcome, ${adminFirstName} · Master Control`
                    : "Admin Workspace · Master Control"}
                </div>
                <h1 className="mt-1.5 text-3xl leading-tight font-extrabold tracking-tight text-[#FFFFFF] sm:text-4xl">
                  Operations &amp; Control
                </h1>
                <p className="mt-2.5 text-xs leading-relaxed text-[#F6F0E4]/90 sm:text-[13px]">
                  Full authority over Student and Faculty portals, courses, assignments, grading,
                  quizzes, lectures, fee settlements, support tickets, and feature access.
                </p>
              </div>

              <div className="w-full max-w-[310px] rounded-2xl border border-[#FFFFFF]/20 bg-[#FFFFFF]/10 p-4 backdrop-blur-md">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#F6F0E4]">Portal Status</span>
                  <span className="font-bold text-[#FFFFFF]">
                    {controls.studentPortalEnabled && controls.facultyPortalEnabled
                      ? "All Active"
                      : "Restricted"}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab("controls")}
                    className="text-xs font-semibold text-[#C9C4BA] transition hover:text-[#FFFFFF]"
                  >
                    Portal Controls &rarr;
                  </button>
                  <button
                    type="button"
                    onClick={() => openCourseModal()}
                    className="rounded-full bg-[#C96B50] px-3 py-1 text-[11px] font-semibold text-[#FFFFFF] transition hover:opacity-90"
                  >
                    + Add Course
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 8 KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              icon={<UsersIcon className="h-4 w-4 text-[#244C3A]" />}
              iconBg="bg-[#F6F0E4]"
              badgeText={blockedUsersCount > 0 ? `${blockedUsersCount} blocked` : "Enrolled"}
              badgeColor={blockedUsersCount > 0 ? "red" : "green"}
              value={studentRows.length}
              label="Students"
            />
            <KpiCard
              icon={<UserIcon className="h-4 w-4 text-[#003B3B]" />}
              iconBg="bg-[#C9C4BA]/35"
              badgeText="Instructors"
              badgeColor="teal"
              value={facultyRows.length}
              label="Faculty"
            />
            <KpiCard
              icon={<BookIcon className="h-4 w-4 text-[#244C3A]" />}
              iconBg="bg-[#F6F0E4]"
              badgeText="Active"
              badgeColor="green"
              value={state.courses.length}
              label="Courses"
            />
            <KpiCard
              icon={<LayersIcon className="h-4 w-4 text-[#003B3B]" />}
              iconBg="bg-[#C9C4BA]/35"
              badgeText="Cohorts"
              badgeColor="teal"
              value={uniqueBatchCount}
              label="Batches"
            />
            <KpiCard
              icon={<DocIcon className="h-4 w-4 text-[#C96B50]" />}
              iconBg="bg-[#C96B50]/15"
              badgeText={pendingEnrolments > 0 ? "Action required" : "Up to date"}
              badgeColor={pendingEnrolments > 0 ? "indigo" : "green"}
              value={pendingEnrolments}
              label="Pending Enrolments"
            />
            <KpiCard
              icon={<CardIcon className="h-4 w-4 text-[#244C3A]" />}
              iconBg="bg-[#F6F0E4]"
              badgeText={`${state.payments.length} invoices`}
              badgeColor="green"
              value={`₹${paidRevenue.toLocaleString("en-IN")}`}
              label="Total Revenue"
            />
            <KpiCard
              icon={<TrendIcon className="h-4 w-4 text-[#003B3B]" />}
              iconBg="bg-[#C9C4BA]/35"
              badgeText="Course avg"
              badgeColor="teal"
              value={`${avgCompletionRate}%`}
              label="Completion Rate"
            />
            <KpiCard
              icon={<CheckCircleIcon className="h-4 w-4 text-[#244C3A]" />}
              iconBg="bg-[#F6F0E4]"
              badgeText="Issued"
              badgeColor="green"
              value={state.certificates.length}
              label="Issued Certificates"
            />
          </div>

          {/* Dynamic Charts Row */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-5 shadow-[0_2px_10px_rgba(0,59,59,0.03)] lg:col-span-7">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-[#003B3B]">Revenue Trend</h2>
                  <p className="text-xs text-[#244C3A]/75">
                    Calculated dynamically from entered fee invoices
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAddPaymentOpen(true)}
                  className="rounded-full bg-[#C96B50]/15 px-3 py-1 text-[11px] font-bold text-[#C96B50] hover:bg-[#C96B50] hover:text-[#FFFFFF]"
                >
                  + Record Payment
                </button>
              </div>

              {revenueBars.length === 0 ? (
                <div className="mt-6 flex h-36 items-center justify-center rounded-xl border border-dashed border-[#C9C4BA] bg-[#F6F0E4]/50 p-4 text-center text-xs text-[#244C3A]/75">
                  No payments recorded yet. Click &ldquo;+ Record Payment&rdquo; to track revenue here.
                </div>
              ) : (
                <div className="mt-6 flex items-end gap-4 overflow-x-auto pt-4">
                  {revenueBars.map((bar) => (
                    <div key={bar.month} className="flex min-w-[56px] flex-1 flex-col items-center">
                      <span className="mb-2 text-[10.5px] font-semibold text-[#244C3A]/75">
                        {bar.label}
                      </span>
                      <div className="flex h-36 w-full max-w-[48px] items-end justify-center">
                        <div
                          className="w-full rounded-t-xl bg-gradient-to-b from-[#C96B50] to-[#C96B50]/75 transition-all"
                          style={{ height: `${Math.max(12, Math.round((bar.total / maxRevenueBar) * 100))}%` }}
                        />
                      </div>
                      <span className="mt-2.5 text-[11px] font-medium text-[#244C3A]/80">
                        {bar.month}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-5 shadow-[0_2px_10px_rgba(0,59,59,0.03)] lg:col-span-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-[#003B3B]">Confirmed Enrolments</h2>
                  <p className="text-xs text-[#244C3A]/75">Approved seats per course</p>
                </div>
                <span className="rounded-full bg-[#F6F0E4] px-2.5 py-0.5 text-xs font-bold text-[#244C3A]">
                  {approvedEnrolments.length} total
                </span>
              </div>

              {enrolmentBars.length === 0 ? (
                <div className="mt-6 flex h-36 items-center justify-center rounded-xl border border-dashed border-[#C9C4BA] bg-[#F6F0E4]/50 p-4 text-center text-xs text-[#244C3A]/75">
                  No approved seats yet. Approve an enrolment request to see distribution.
                </div>
              ) : (
                <div className="mt-5 space-y-3.5">
                  {enrolmentBars.map((row) => (
                    <div key={row.course} className="flex items-center gap-3">
                      <span className="w-28 truncate text-xs font-medium text-[#244C3A]/85" title={row.course}>
                        {row.course}
                      </span>
                      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#C9C4BA]/40">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#003B3B] to-[#244C3A]"
                          style={{ width: `${Math.round((row.seats / maxEnrolSeats) * 100)}%` }}
                        />
                      </div>
                      <span className="w-6 text-right text-xs font-bold text-[#003B3B]">
                        {row.seats}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Bottom Row: Enrolment Requests + Audit Events */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-5 shadow-[0_2px_10px_rgba(0,59,59,0.03)] lg:col-span-6">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-[#003B3B]">Recent Enrolment Requests</h2>
                <button
                  type="button"
                  onClick={() => setAddEnrolOpen(true)}
                  className="rounded-full bg-[#244C3A] px-3 py-1 text-[11px] font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
                >
                  + Add Request
                </button>
              </div>
              {visibleEnrolments.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#C9C4BA] bg-[#F6F0E4]/50 p-5 text-center text-xs text-[#244C3A]/75">
                  No enrolment requests yet.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {visibleEnrolments.map((req) => (
                    <div
                      key={req.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/75 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#003B3B]">{req.studentName}</div>
                        <div className="truncate text-[11px] text-[#244C3A]/80">{req.course}</div>
                      </div>
                      {req.status === "Pending" ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleEnrolmentDecision(req.id, "Approved")}
                            className="rounded-full bg-[#244C3A] px-3 py-1 text-[11px] font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
                          >
                            Approve Seat
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEnrolmentDecision(req.id, "Declined")}
                            className="rounded-full border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-1 text-[11px] font-semibold text-[#C96B50] hover:bg-[#C96B50] hover:text-[#FFFFFF]"
                          >
                            Decline
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                              req.status === "Approved"
                                ? "bg-[#244C3A]/15 text-[#244C3A]"
                                : "bg-[#C96B50]/15 text-[#C96B50]"
                            }`}
                          >
                            {req.status}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleEnrolmentDecision(req.id, "Pending")}
                            className="rounded-full border border-[#C9C4BA] bg-[#FFFFFF] px-2.5 py-1 text-[11px] font-semibold text-[#003B3B] hover:bg-[#F6F0E4]"
                          >
                            Reopen
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-5 shadow-[0_2px_10px_rgba(0,59,59,0.03)] lg:col-span-6">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-[#003B3B]">Recent System Audit Events</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab("audit")}
                  className="text-xs font-semibold text-[#C96B50] hover:underline"
                >
                  Audit logs &rarr;
                </button>
              </div>
              {visibleAudit.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#C9C4BA] bg-[#F6F0E4]/50 p-5 text-center text-xs text-[#244C3A]/75">
                  No audit events logged yet.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {visibleAudit.slice(0, 4).map((ev) => (
                    <div
                      key={ev.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/75 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold tracking-wide text-[#244C3A]">
                          {ev.action}
                        </div>
                        <div className="truncate text-xs text-[#003B3B]">{ev.detail}</div>
                      </div>
                      <div className="text-[11px] font-medium text-[#244C3A]/70">{ev.timestamp}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === "students" && (
        <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C9C4BA]/50 pb-4">
            <div>
              <h1 className="text-lg font-bold text-[#003B3B]">Students Management</h1>
              <p className="text-xs text-[#244C3A]/75">
                Add, edit, activate, block/unblock, or delete student accounts
              </p>
            </div>
            <button
              type="button"
              onClick={() => openUserModal("Student")}
              className="rounded-full bg-[#244C3A] px-4 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
            >
              + Add Student
            </button>
          </div>
          {visibleStudents.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-[#C9C4BA] bg-[#F6F0E4]/50 p-6 text-center text-xs text-[#244C3A]/75">
              No students added yet. Click &ldquo;+ Add Student&rdquo; or approve an enrolment request.
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#C9C4BA]/70 text-[#244C3A]/80">
                    <th className="py-2 pr-4 font-semibold">ID</th>
                    <th className="py-2 pr-4 font-semibold">Student Name</th>
                    <th className="py-2 pr-4 font-semibold">Contact</th>
                    <th className="py-2 pr-4 font-semibold">Batch Track</th>
                    <th className="py-2 pr-4 font-semibold">Status</th>
                    <th className="py-2 text-right font-semibold">Controls</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleStudents.map((u) => {
                    const isBlocked = u.status === "Blocked";
                    const isCurrentActive =
                      state.studentProfile.email.toLowerCase() === u.email.toLowerCase();
                    return (
                      <tr key={u.id} className="border-b border-[#C9C4BA]/40">
                        <td className="py-3 pr-4 font-mono text-[11px] font-semibold text-[#003B3B]">{u.studentCode || u.id}</td>
                        <td className="py-3 pr-4 font-bold text-[#003B3B]">{u.name}</td>
                        <td className="py-3 pr-4 text-[11px] text-[#244C3A]/85">
                          <div>{u.email}</div>
                          <div>{u.phone}</div>
                        </td>
                        <td className="py-3 pr-4 text-[#244C3A]/85">{u.batch}</td>
                        <td className="py-3 pr-4">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              isBlocked
                                ? "bg-[#C96B50]/15 text-[#C96B50]"
                                : "bg-[#244C3A]/15 text-[#244C3A]"
                            }`}
                          >
                            {u.status}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setState((prev) => ({
                                  ...prev,
                                  studentProfile: {
                                    ...prev.studentProfile,
                                    name: u.name,
                                    email: u.email,
                                    phone: u.phone === "Not provided" ? "" : u.phone,
                                    batch: u.batch,
                                  },
                                }));
                                logAudit("ACTIVE_STUDENT_SET", `${u.name} (${u.id})`, adminDisplayName);
                              }}
                              className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                                isCurrentActive
                                  ? "border-[#244C3A] bg-[#244C3A]/15 text-[#244C3A]"
                                  : "border-[#C9C4BA] bg-[#FFFFFF] text-[#003B3B] hover:bg-[#F6F0E4]"
                              }`}
                            >
                              {isCurrentActive ? "Active Profile" : "Set Portal User"}
                            </button>
                            <button
                              type="button"
                              onClick={() => openUserModal("Student", u)}
                              className="rounded-full border border-[#C9C4BA] bg-[#FFFFFF] px-2.5 py-1 text-[11px] font-semibold text-[#003B3B] hover:bg-[#F6F0E4]"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleBlockUser(u)}
                              className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                                isBlocked
                                  ? "bg-[#244C3A] text-[#FFFFFF] hover:bg-[#003B3B]"
                                  : "border border-[#C96B50] bg-[#FFFFFF] text-[#C96B50] hover:bg-[#C96B50] hover:text-[#FFFFFF]"
                              }`}
                            >
                              {isBlocked ? "Unblock" : "Block"}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteUser(u)}
                              className="rounded-full border border-[#C9C4BA] bg-[#FFFFFF] px-2.5 py-1 text-[11px] font-semibold text-[#C96B50]"
                            >
                              Remove
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === "faculty" && (
        <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C9C4BA]/50 pb-4">
            <div>
              <h1 className="text-lg font-bold text-[#003B3B]">Faculty Management</h1>
              <p className="text-xs text-[#244C3A]/75">
                Add, edit, assign active faculty profile, block/unblock, or delete instructors
              </p>
            </div>
            <button
              type="button"
              onClick={() => openUserModal("Faculty")}
              className="rounded-full bg-[#244C3A] px-4 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
            >
              + Add Faculty
            </button>
          </div>
          {visibleFaculty.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-[#C9C4BA] bg-[#F6F0E4]/50 p-6 text-center text-xs text-[#244C3A]/75">
              No faculty added yet. Click &ldquo;+ Add Faculty&rdquo; to enter an instructor.
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#C9C4BA]/70 text-[#244C3A]/80">
                    <th className="py-2 pr-4 font-semibold">ID</th>
                    <th className="py-2 pr-4 font-semibold">Faculty Name</th>
                    <th className="py-2 pr-4 font-semibold">Contact</th>
                    <th className="py-2 pr-4 font-semibold">Specialization</th>
                    <th className="py-2 pr-4 font-semibold">Assigned Courses</th>
                    <th className="py-2 pr-4 font-semibold">Status</th>
                    <th className="py-2 text-right font-semibold">Controls</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleFaculty.map((u) => {
                    const isBlocked = u.status === "Blocked";
                    const isCurrentActive =
                      state.facultyProfile.email.toLowerCase() === u.email.toLowerCase();
                    const assignedTitles = getFacultyAssignedCourses(u);
                    return (
                      <tr key={u.id} className="border-b border-[#C9C4BA]/40">
                        <td className="py-3 pr-4 font-mono text-[11px] font-semibold text-[#003B3B]">{u.studentCode || u.id}</td>
                        <td className="py-3 pr-4 font-bold text-[#003B3B]">{u.name}</td>
                        <td className="py-3 pr-4 text-[11px] text-[#244C3A]/85">
                          <div>{u.email}</div>
                          <div>{u.phone}</div>
                        </td>
                        <td className="py-3 pr-4 text-[#244C3A]/85">{u.batch}</td>
                        <td className="py-3 pr-4">
                          {assignedTitles.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {assignedTitles.map((title) => (
                                <span
                                  key={title}
                                  className="rounded-full bg-[#F6F0E4] px-2 py-0.5 text-[10.5px] font-semibold text-[#003B3B]"
                                >
                                  {title}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-[11px] text-[#244C3A]/55">None assigned</span>
                          )}
                        </td>
                        <td className="py-3 pr-4">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              isBlocked
                                ? "bg-[#C96B50]/15 text-[#C96B50]"
                                : "bg-[#244C3A]/15 text-[#244C3A]"
                            }`}
                          >
                            {u.status}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setState((prev) => ({
                                  ...prev,
                                  facultyProfile: {
                                    ...prev.facultyProfile,
                                    name: u.name,
                                    email: u.email,
                                    phone: u.phone === "Not provided" ? "" : u.phone,
                                    specializations: u.batch,
                                  },
                                }));
                                logAudit("ACTIVE_FACULTY_SET", `${u.name} (${u.id})`, adminDisplayName);
                              }}
                              className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                                isCurrentActive
                                  ? "border-[#244C3A] bg-[#244C3A]/15 text-[#244C3A]"
                                  : "border-[#C9C4BA] bg-[#FFFFFF] text-[#003B3B] hover:bg-[#F6F0E4]"
                              }`}
                            >
                              {isCurrentActive ? "Active Profile" : "Set Portal User"}
                            </button>
                            <button
                              type="button"
                              onClick={() => openUserModal("Faculty", u)}
                              className="rounded-full border border-[#C9C4BA] bg-[#FFFFFF] px-2.5 py-1 text-[11px] font-semibold text-[#003B3B] hover:bg-[#F6F0E4]"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleBlockUser(u)}
                              className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                                isBlocked
                                  ? "bg-[#244C3A] text-[#FFFFFF] hover:bg-[#003B3B]"
                                  : "border border-[#C96B50] bg-[#FFFFFF] text-[#C96B50] hover:bg-[#C96B50] hover:text-[#FFFFFF]"
                              }`}
                            >
                              {isBlocked ? "Unblock" : "Block"}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteUser(u)}
                              className="rounded-full border border-[#C9C4BA] bg-[#FFFFFF] px-2.5 py-1 text-[11px] font-semibold text-[#C96B50]"
                            >
                              Remove
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === "courses" && (
        <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C9C4BA]/50 pb-4">
            <div>
              <h1 className="text-lg font-bold text-[#003B3B]">Courses &amp; Batches</h1>
              <p className="text-xs text-[#244C3A]/75">
                Create, edit progress/learners/status, or remove courses
              </p>
            </div>
            <button
              type="button"
              onClick={() => openCourseModal()}
              className="rounded-full bg-[#C96B50] px-4 py-1.5 text-xs font-semibold text-[#FFFFFF] transition hover:opacity-90"
            >
              + Add Course
            </button>
          </div>
          {visibleCourses.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-[#C9C4BA] bg-[#F6F0E4]/50 p-6 text-center text-xs text-[#244C3A]/75">
              No courses added yet. Click &ldquo;+ Add Course&rdquo; to enter course details.
            </div>
          ) : (
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {visibleCourses.map((c) => (
                <div key={c.id} className="flex flex-col justify-between rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/75 p-4">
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
                      <span className="font-semibold text-[#C96B50]">
                        {c.learners} learners &middot; {c.progress}%
                      </span>
                    </div>
                    <div className="mt-2.5 text-xs font-bold text-[#003B3B]">{c.title}</div>
                    {c.subtitle && <p className="mt-1 text-[11px] text-[#244C3A]/75">{c.subtitle}</p>}
                    <div className="mt-2 text-[11px] font-medium text-[#244C3A]/85">
                      {c.batch} &middot; {c.instructor}
                      {c.duration ? ` · ${c.duration}` : ""}
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-[#C9C4BA]/45 pt-2.5 text-[11px]">
                    <span className="font-semibold text-[#244C3A]">{c.status}</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openCourseModal(c)}
                        className="font-semibold text-[#003B3B] hover:underline"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setState((prev) => ({
                            ...prev,
                            courses: prev.courses.filter((item) => item.id !== c.id),
                          }));
                          const delSlug = c.slug || (c.id.startsWith("crs-") ? c.id.slice(4) : "");
                          const qs = delSlug
                            ? `slug=${encodeURIComponent(delSlug)}&id=${encodeURIComponent(c.id)}`
                            : `id=${encodeURIComponent(c.id)}`;
                          fetch(`/api/content?${qs}`, {
                            method: "DELETE",
                            credentials: "include",
                          }).catch(() => {});
                          logAudit("COURSE_DELETED", c.title, adminDisplayName);
                        }}
                        className="font-semibold text-[#C96B50] hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "enrolments" && (
        <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C9C4BA]/50 pb-4">
            <div>
              <h1 className="text-lg font-bold text-[#003B3B]">Enrolment Requests</h1>
              <p className="text-xs text-[#244C3A]/75">
                Approve seats to activate students in the Students directory and unlock their courses
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAddEnrolOpen(true)}
              className="rounded-full bg-[#244C3A] px-4 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
            >
              + Add Enrolment Request
            </button>
          </div>
          {visibleEnrolments.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-[#C9C4BA] bg-[#F6F0E4]/50 p-6 text-center text-xs text-[#244C3A]/75">
              No enrolment requests yet.
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {visibleEnrolments.map((req) => (
                <div
                  key={req.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/75 p-4"
                >
                  <div>
                    <div className="text-sm font-bold text-[#003B3B]">{req.studentName}</div>
                    <div className="text-xs text-[#244C3A]/80">
                      {req.email} &middot; {req.course} &middot; {req.requestedAt}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {req.status === "Pending" ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleEnrolmentDecision(req.id, "Approved")}
                          className="rounded-full bg-[#244C3A] px-3.5 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
                        >
                          Approve Seat
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEnrolmentDecision(req.id, "Declined")}
                          className="rounded-full border border-[#C9C4BA] bg-[#FFFFFF] px-3.5 py-1.5 text-xs font-semibold text-[#C96B50] hover:bg-[#C96B50] hover:text-[#FFFFFF]"
                        >
                          Decline
                        </button>
                      </>
                    ) : (
                      <>
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            req.status === "Approved"
                              ? "bg-[#244C3A]/15 text-[#244C3A]"
                              : "bg-[#C96B50]/15 text-[#C96B50]"
                          }`}
                        >
                          {req.status}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleEnrolmentDecision(req.id, "Pending")}
                          className="rounded-full border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-1 text-xs font-semibold text-[#003B3B] hover:bg-[#F6F0E4]"
                        >
                          Reopen
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          enrolments: prev.enrolments.filter((e) => e.id !== req.id),
                        }))
                      }
                      className="rounded-full border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-1 text-xs font-semibold text-[#C96B50]"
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

      {activeTab === "materials" && (
        <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C9C4BA]/50 pb-4">
            <div>
              <h1 className="text-lg font-bold text-[#003B3B]">Study Materials Control</h1>
              <p className="text-xs text-[#244C3A]/75">
                Upload or remove resources visible in Student and Faculty portals
              </p>
            </div>
            <button
              type="button"
              onClick={() => setUploadMatOpen(true)}
              className="rounded-full bg-[#244C3A] px-4 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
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
                      onClick={() => {
                        setState((prev) => ({
                          ...prev,
                          materials: prev.materials.filter((item) => item.id !== m.id),
                        }));
                        logAudit("MATERIAL_DELETED", m.title, adminDisplayName);
                      }}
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

      {activeTab === "assignments" && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C9C4BA]/50 pb-4">
              <div>
                <h1 className="text-lg font-bold text-[#003B3B]">Assignments Control</h1>
                <p className="text-xs text-[#244C3A]/75">Review or remove batch assignments</p>
              </div>
            </div>
            {state.assignments.length === 0 ? (
              <div className="mt-5 rounded-xl border border-dashed border-[#C9C4BA] bg-[#F6F0E4]/50 p-6 text-center text-xs text-[#244C3A]/75">
                No assignments created yet.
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
                        onClick={() => {
                          if (a.attachmentDataUrl) {
                            setPreviewFile({
                              name: a.attachmentName || a.title,
                              dataUrl: a.attachmentDataUrl,
                            });
                          } else {
                            const summary = `${a.title}\nCourse: ${a.course}\nDue: ${a.dueDate}${a.dueTime ? ` at ${a.dueTime}` : ""}\nStatus: ${a.status}${a.attachmentName ? `\nAttachment: ${a.attachmentName}` : ""}`;
                            setPreviewFile({
                              name: a.attachmentName || a.title,
                              dataUrl: `data:text/plain;charset=utf-8,${encodeURIComponent(summary)}`,
                            });
                          }
                        }}
                        className="rounded-full border border-[#244C3A]/30 bg-[#FFFFFF] px-3 py-1 text-[11px] font-semibold text-[#003B3B] hover:bg-[#F6F0E4]"
                      >
                        View
                      </button>
                      <span className="rounded-full bg-[#C96B50]/15 px-3 py-1 text-[11px] font-semibold text-[#C96B50]">
                        {a.status}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setState((prev) => ({
                            ...prev,
                            assignments: prev.assignments.filter((item) => item.id !== a.id),
                            submissions: prev.submissions.filter((s) =>
                              s.assignmentId ? s.assignmentId !== a.id : s.assignment !== a.title
                            ),
                          }));
                          logAudit("ASSIGNMENT_DELETED", a.title, adminDisplayName);
                        }}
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

          <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C9C4BA]/50 pb-4">
              <div>
                <h2 className="text-lg font-bold text-[#003B3B]">
                  Student Submissions &amp; Grading ({pendingSubCount} Pending)
                </h2>
                <p className="text-xs text-[#244C3A]/75">
                  Grade, add feedback, view uploaded files, or remove entries
                </p>
              </div>
            </div>
            {state.submissions.length === 0 ? (
              <div className="mt-5 rounded-xl border border-dashed border-[#C9C4BA] bg-[#F6F0E4]/50 p-6 text-center text-xs text-[#244C3A]/75">
                No student submissions yet.
              </div>
            ) : (
              <div className="mt-5 space-y-3">
                {state.submissions.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/75 px-4 py-3"
                  >
                    <div>
                      <div className="text-xs font-bold text-[#003B3B]">{item.student}</div>
                      <div className="text-[11px] text-[#244C3A]/80">
                        {item.assignment} &middot; {item.fileName} &middot; {item.submittedAt}
                      </div>
                      {item.feedback && (
                        <div className="mt-1 text-[11px] font-medium text-[#244C3A]">
                          Feedback: {item.feedback}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (item.fileDataUrl) {
                            setPreviewFile({
                              name: item.fileName || item.assignment,
                              dataUrl: item.fileDataUrl,
                            });
                          } else {
                            const summary = `Student: ${item.student}\nAssignment: ${item.assignment}\nFile: ${item.fileName}\nSubmitted At: ${item.submittedAt}\nScore: ${item.score !== null ? `${item.score}/100` : "Not graded yet"}${item.feedback ? `\nFeedback: ${item.feedback}` : ""}`;
                            setPreviewFile({
                              name: item.fileName || item.assignment,
                              dataUrl: `data:text/plain;charset=utf-8,${encodeURIComponent(summary)}`,
                            });
                          }
                        }}
                        className="rounded-full border border-[#244C3A]/30 bg-[#FFFFFF] px-3 py-1 text-[11px] font-semibold text-[#003B3B] hover:bg-[#F6F0E4]"
                      >
                        View
                      </button>
                      {item.score !== null ? (
                        <button
                          type="button"
                          onClick={() => {
                            setGradingItem(item);
                            setGradeValue(String(item.score));
                            setGradeFeedback(item.feedback ?? "");
                          }}
                          className="rounded-full border border-[#C9C4BA] bg-[#FFFFFF] px-3.5 py-1 text-[11px] font-semibold text-[#244C3A] hover:bg-[#F6F0E4]"
                        >
                          Score: {item.score} (Edit)
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setGradingItem(item);
                            setGradeValue("");
                            setGradeFeedback("");
                          }}
                          className="rounded-full bg-[#C96B50] px-4 py-1 text-[11px] font-semibold text-[#FFFFFF] hover:opacity-90"
                        >
                          Grade Now
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setState((prev) => ({
                            ...prev,
                            submissions: prev.submissions.filter((s) => s.id !== item.id),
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
        </div>
      )}

      {activeTab === "quizzes" && (
        <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C9C4BA]/50 pb-4">
            <div>
              <h1 className="text-lg font-bold text-[#003B3B]">Quizzes &amp; Assessments Control</h1>
              <p className="text-xs text-[#244C3A]/75">
                Create quizzes, manage availability, reset scores, or delete assessments
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCreateQuizOpen(true)}
              className="rounded-full bg-[#244C3A] px-4 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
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
                      {qz.score ? ` · Latest Score: ${qz.score}` : ""}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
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
                    {qz.score && (
                      <button
                        type="button"
                        onClick={() =>
                          setState((prev) => ({
                            ...prev,
                            quizzes: prev.quizzes.map((item) =>
                              item.id === qz.id
                                ? { ...item, score: null, status: "Available" }
                                : item
                            ),
                          }))
                        }
                        className="rounded-full border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-1 text-[11px] font-semibold text-[#003B3B]"
                      >
                        Reset Score
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setState((prev) => ({
                          ...prev,
                          quizzes: prev.quizzes.filter((item) => item.id !== qz.id),
                        }));
                        logAudit("QUIZ_DELETED", qz.title, adminDisplayName);
                      }}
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

      {activeTab === "certificates" && (
        <AdminCertificateManager />
      )}

      {false && activeTab === "certificates" && (
        <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C9C4BA]/50 pb-4">
            <div>
              <h1 className="text-lg font-bold text-[#003B3B]">Issued Certificates Registry</h1>
              <p className="text-xs text-[#244C3A]/75">Issue, verify, or revoke student certificates</p>
            </div>
            <button
              type="button"
              onClick={() => setIssueCertOpen(true)}
              className="rounded-full bg-[#244C3A] px-4 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
            >
              + Issue Certificate
            </button>
          </div>
          {state.certificates.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-[#C9C4BA] bg-[#F6F0E4]/50 p-6 text-center text-xs text-[#244C3A]/75">
              No certificates issued yet.
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {state.certificates.map((cert) => {
                const audited = state.verifiedCertIds.includes(cert.id);
                return (
                  <div
                    key={cert.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/75 p-4"
                  >
                    <div>
                      <div className="text-xs font-bold text-[#003B3B]">
                        {cert.certCode} &middot; {cert.studentName}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#244C3A]/80">
                        {cert.course} &middot; Issued {cert.issuedOn} ({cert.grade})
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (!audited) {
                            setState((prev) => ({
                              ...prev,
                              verifiedCertIds: [...prev.verifiedCertIds, cert.id],
                            }));
                            logAudit("CERTIFICATE_VERIFIED", `${cert.certCode} • ${cert.studentName}`, adminDisplayName);
                          } else {
                            setState((prev) => ({
                              ...prev,
                              verifiedCertIds: prev.verifiedCertIds.filter((id) => id !== cert.id),
                            }));
                            logAudit("CERTIFICATE_SEAL_RESET", `${cert.certCode} • ${cert.studentName}`, adminDisplayName);
                          }
                        }}
                        className={`rounded-full px-3.5 py-1 text-[11px] font-semibold transition ${
                          audited
                            ? "border border-[#244C3A]/30 bg-[#244C3A]/15 text-[#244C3A]"
                            : "bg-[#244C3A] text-[#FFFFFF] hover:bg-[#003B3B]"
                        }`}
                      >
                        {audited ? "Revoke Seal" : "Verify Seal"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setState((prev) => ({
                            ...prev,
                            certificates: prev.certificates.filter((c) => c.id !== cert.id),
                          }));
                          logAudit("CERTIFICATE_REMOVED", cert.certCode, adminDisplayName);
                        }}
                        className="rounded-full border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-1 text-[11px] font-semibold text-[#C96B50]"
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

      {activeTab === "lectures" && (
        <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C9C4BA]/50 pb-4">
            <div>
              <h1 className="text-lg font-bold text-[#003B3B]">All Institute Lectures</h1>
              <p className="text-xs text-[#244C3A]/75">Schedule, launch, or cancel sessions</p>
            </div>
            <button
              type="button"
              onClick={() => setAddLectureOpen(true)}
              className="rounded-full bg-[#244C3A] px-4 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
            >
              + Schedule Lecture
            </button>
          </div>
          {state.lectures.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-[#C9C4BA] bg-[#F6F0E4]/50 p-6 text-center text-xs text-[#244C3A]/75">
              No lectures scheduled yet.
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {state.lectures.map((lec) => {
                const isLive = liveLectureId === lec.id;
                return (
                  <div
                    key={lec.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/75 p-4"
                  >
                    <div>
                      <div className="text-xs font-bold text-[#003B3B]">{lec.title}</div>
                      <div className="mt-0.5 text-[11px] text-[#244C3A]/80">
                        {lec.course} &middot; {lec.instructor} &middot; {lec.date} ({lec.time})
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-1 text-[11px] font-semibold text-[#244C3A]">
                        {lec.mode}
                      </span>
                      {lec.mode !== "Offline" && (
                        <button
                          type="button"
                          onClick={() => setLiveLectureId(isLive ? null : lec.id)}
                          className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold text-[#FFFFFF] ${
                            isLive ? "bg-[#C96B50]" : "bg-[#244C3A] hover:bg-[#003B3B]"
                          }`}
                        >
                          <VideoIcon className="h-3 w-3" />
                          {isLive ? "End Stream" : "Launch Meet"}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setState((prev) => ({
                            ...prev,
                            lectures: prev.lectures.filter((item) => item.id !== lec.id),
                          }));
                          logAudit("LECTURE_REMOVED", lec.title, adminDisplayName);
                        }}
                        className="rounded-full border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-1 text-[11px] font-semibold text-[#C96B50]"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === "payments" && (
        <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C9C4BA]/50 pb-4">
            <div>
              <h1 className="text-lg font-bold text-[#003B3B]">Payments &amp; Refunds</h1>
              <p className="text-xs text-[#244C3A]/75">
                Settled revenue: ₹{paidRevenue.toLocaleString("en-IN")} across{" "}
                {state.payments.length} invoices
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAddPaymentOpen(true)}
              className="rounded-full bg-[#244C3A] px-4 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
            >
              + Record Payment
            </button>
          </div>
          {state.payments.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-[#C9C4BA] bg-[#F6F0E4]/50 p-6 text-center text-xs text-[#244C3A]/75">
              No payment invoices recorded yet.
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {state.payments.map((pay) => (
                <div
                  key={pay.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/75 p-4"
                >
                  <div>
                    <div className="text-xs font-bold text-[#003B3B]">
                      {pay.invoiceNo} &middot; {pay.studentName} ({pay.amount})
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#244C3A]/80">
                      {pay.description} &middot; {pay.date} ({pay.method})
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                        pay.status === "Paid"
                          ? "bg-[#244C3A]/15 text-[#244C3A]"
                          : "bg-[#C96B50]/15 text-[#C96B50]"
                      }`}
                    >
                      {pay.status}
                    </span>
                    {pay.status === "Pending" && (
                      <button
                        type="button"
                        onClick={() => {
                          setState((prev) => ({
                            ...prev,
                            payments: prev.payments.map((p) =>
                              p.id === pay.id ? { ...p, status: "Paid" } : p
                            ),
                          }));
                          logAudit("FEE_SETTLED", `${pay.invoiceNo} • ${pay.studentName}`, adminDisplayName);
                        }}
                        className="rounded-full bg-[#244C3A] px-3.5 py-1 text-[11px] font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
                      >
                        Mark Settled
                      </button>
                    )}
                    {pay.status === "Paid" && (
                      <button
                        type="button"
                        onClick={() => {
                          setState((prev) => ({
                            ...prev,
                            payments: prev.payments.map((p) =>
                              p.id === pay.id ? { ...p, status: "Refund Review" } : p
                            ),
                          }));
                          logAudit("REFUND_FLAGGED", `${pay.invoiceNo} • ${pay.studentName}`, adminDisplayName);
                        }}
                        className="rounded-full border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-1 text-[11px] font-semibold text-[#003B3B]"
                      >
                        Flag Refund
                      </button>
                    )}
                    {pay.status === "Refund Review" && (
                      <button
                        type="button"
                        onClick={() => {
                          setState((prev) => ({
                            ...prev,
                            payments: prev.payments.map((p) =>
                              p.id === pay.id ? { ...p, status: "Refunded" } : p
                            ),
                          }));
                          logAudit("FEE_REFUNDED", `${pay.invoiceNo} • ${pay.studentName}`, adminDisplayName);
                        }}
                        className="rounded-full bg-[#C96B50] px-3.5 py-1 text-[11px] font-semibold text-[#FFFFFF]"
                      >
                        Approve Refund
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          payments: prev.payments.filter((p) => p.id !== pay.id),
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
            <h1 className="text-lg font-bold text-[#003B3B]">Institute Announcements</h1>
            <p className="text-xs text-[#244C3A]/75">Publish broadcasts visible in Student and Faculty portals</p>
          </div>
          <div className="mt-5 grid gap-5 lg:grid-cols-12">
            <form
              className="space-y-3 rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/75 p-4 lg:col-span-5"
              onSubmit={(e) => {
                e.preventDefault();
                if (!newNoticeTitle.trim() || !newNoticeBody.trim() || !newNoticeAudience.trim()) {
                  return;
                }
                const title = newNoticeTitle.trim();
                const audience = newNoticeAudience.trim();
                const body = newNoticeBody.trim();
                setState((prev) => ({
                  ...prev,
                  announcements: [
                    {
                      id: `adm-ann-${Date.now()}`,
                      title,
                      audience,
                      body,
                      postedAt: new Date().toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      }),
                    },
                    ...prev.announcements,
                  ],
                }));
                pushNotification("all", title, `${audience} • ${body}`);
                logAudit("ANNOUNCEMENT_PUBLISHED", `${title} • ${audience}`, adminDisplayName);
                setNewNoticeAudience("");
                setNewNoticeTitle("");
                setNewNoticeBody("");
              }}
            >
              <div className="text-xs font-bold text-[#003B3B]">Broadcast Notice</div>
              <input
                required
                value={newNoticeAudience}
                onChange={(e) => setNewNoticeAudience(e.target.value)}
                placeholder="Target audience"
                className="w-full rounded-lg border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-2 text-xs text-[#003B3B]"
              />
              <input
                required
                value={newNoticeTitle}
                onChange={(e) => setNewNoticeTitle(e.target.value)}
                placeholder="Notice title"
                className="w-full rounded-lg border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-2 text-xs text-[#003B3B]"
              />
              <textarea
                required
                rows={3}
                value={newNoticeBody}
                onChange={(e) => setNewNoticeBody(e.target.value)}
                placeholder="Write notice message..."
                className="w-full rounded-lg border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-2 text-xs text-[#003B3B]"
              />
              <button
                type="submit"
                className="rounded-full bg-[#244C3A] px-4 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
              >
                Broadcast Now
              </button>
            </form>
            <div className="space-y-3 lg:col-span-7">
              {state.announcements.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#C9C4BA] bg-[#F6F0E4]/50 p-6 text-center text-xs text-[#244C3A]/75">
                  No announcements broadcast yet.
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

      {activeTab === "tickets" && (
        <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-6">
          <div className="border-b border-[#C9C4BA]/50 pb-4">
            <h1 className="text-lg font-bold text-[#003B3B]">
              Support Tickets Management ({openTicketsCount} Open)
            </h1>
            <p className="text-xs text-[#244C3A]/75">
              Centralized Student and Faculty support requests, conversations, and resolution history
            </p>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTicketTab("active")}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  ticketTab === "active"
                    ? "bg-[#244C3A] text-[#FFFFFF]"
                    : "border border-[#C9C4BA] bg-[#FFFFFF] text-[#003B3B]"
                }`}
              >
                Active Requests ({adminTickets.filter((t) => t.status !== "Closed").length})
              </button>
              <button
                type="button"
                onClick={() => setTicketTab("history")}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  ticketTab === "history"
                    ? "bg-[#244C3A] text-[#FFFFFF]"
                    : "border border-[#C9C4BA] bg-[#FFFFFF] text-[#003B3B]"
                }`}
              >
                History ({adminTickets.filter((t) => t.status === "Closed").length})
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <input
                type="text"
                value={ticketSearch}
                onChange={(e) => setTicketSearch(e.target.value)}
                placeholder="Search ID, name, or subject..."
                className="rounded-xl border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-1.5 text-xs text-[#003B3B] focus:border-[#244C3A] focus:outline-none"
              />
              <select
                value={ticketRoleFilter}
                onChange={(e) => setTicketRoleFilter(e.target.value as "all" | "student" | "faculty")}
                className="rounded-xl border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-1.5 text-xs text-[#003B3B]"
              >
                <option value="all">All Roles</option>
                <option value="student">Student</option>
                <option value="faculty">Faculty</option>
              </select>
              <select
                value={ticketStatusFilter}
                onChange={(e) => setTicketStatusFilter(e.target.value as "all" | SupportTicketStatus)}
                className="rounded-xl border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-1.5 text-xs text-[#003B3B]"
              >
                <option value="all">All Statuses</option>
                <option value="Open">Open</option>
                <option value="In Progress">In Progress</option>
                <option value="Waiting for Response">Waiting for Response</option>
                <option value="Resolved">Resolved</option>
                <option value="Closed">Closed</option>
              </select>
            </div>
          </div>
          {ticketsError && (
            <div className="mt-4 rounded-xl border border-[#C96B50]/50 bg-[#C96B50]/10 px-4 py-2.5 text-xs font-medium text-[#C96B50]">
              {ticketsError}
            </div>
          )}
          {(() => {
            if (ticketsLoading) {
              return (
                <div className="mt-5 rounded-xl border border-dashed border-[#C9C4BA] bg-[#F6F0E4]/50 p-6 text-center text-xs text-[#244C3A]/75">
                  Loading support tickets...
                </div>
              );
            }
            const q = ticketSearch.trim().toLowerCase();
            const filteredTickets = adminTickets.filter((t) => {
              if (ticketTab === "active" && t.status === "Closed") return false;
              if (ticketTab === "history" && t.status !== "Closed") return false;
              if (ticketRoleFilter !== "all" && t.role !== ticketRoleFilter) return false;
              if (ticketStatusFilter !== "all" && t.status !== ticketStatusFilter) return false;
              if (
                q &&
                !t.id.toLowerCase().includes(q) &&
                !t.submittedBy.toLowerCase().includes(q) &&
                !t.subject.toLowerCase().includes(q)
              ) {
                return false;
              }
              return true;
            });
            if (filteredTickets.length === 0) {
              return (
                <div className="mt-5 rounded-xl border border-dashed border-[#C9C4BA] bg-[#F6F0E4]/50 p-6 text-center text-xs text-[#244C3A]/75">
                  No support tickets match the current view or filters.
                </div>
              );
            }
            return (
              <div className="mt-5 space-y-3">
                {filteredTickets.map((t) => (
                  <div
                    key={t.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/75 p-4"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-[#003B3B]">
                        {t.id} &middot; {t.subject}{" "}
                        <span className="ml-1 rounded-full bg-[#FFFFFF] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#244C3A]">
                          {t.role}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#244C3A]/80">
                        {t.message} &middot; {t.submittedBy} &middot; {t.updatedAt || t.createdAt}
                      </div>
                      {t.internalNotes && (
                        <div className="mt-1 text-[11px] italic text-[#003B3B]/75">
                          Internal Note: {t.internalNotes}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                          t.status === "Resolved" || t.status === "Closed"
                            ? "bg-[#244C3A]/15 text-[#244C3A]"
                            : "bg-[#C96B50] text-[#FFFFFF]"
                        }`}
                      >
                        {t.status}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setReplyTicket(t);
                          setTicketReplyDraft("");
                          setTicketInternalNoteDraft(t.internalNotes ?? "");
                          setTicketStatusDraft(t.status);
                        }}
                        className="rounded-full bg-[#244C3A] px-3 py-1 text-[11px] font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
                      >
                        Open / Manage
                      </button>
                      {t.status === "Closed" && (
                        <button
                          type="button"
                          disabled={ticketSaving}
                          onClick={async () => {
                            if (ticketSaving) return;
                            setTicketSaving(true);
                            setTicketsError(null);
                            try {
                              const res = await fetch("/api/support", {
                                method: "PATCH",
                                credentials: "include",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ ticketId: t.id, status: "Open" }),
                              });
                              const data = await res.json().catch(() => ({}));
                              if (!res.ok || !data.ticket) {
                                throw new Error(data.error || "Unable to reopen ticket.");
                              }
                              setAdminTickets((prev) =>
                                prev.map((item) => (item.id === t.id ? data.ticket : item))
                              );
                              logAudit("TICKET_REOPENED", `${t.id} → Open`, adminDisplayName);
                            } catch (err) {
                              setTicketsError(
                                err instanceof Error ? err.message : "Unable to reopen ticket."
                              );
                            } finally {
                              setTicketSaving(false);
                            }
                          }}
                          className="rounded-full border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-1 text-[11px] font-semibold text-[#003B3B] disabled:opacity-60"
                        >
                          Reopen
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            );
          })()}
        </div>
      )}

      {activeTab === "controls" && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-6">
            <div className="border-b border-[#C9C4BA]/50 pb-4">
              <h1 className="text-lg font-bold text-[#003B3B]">Portal Access &amp; Feature Controls</h1>
              <p className="text-xs text-[#244C3A]/75">
                Immediately enable or lock Student and Faculty capabilities across all portals
              </p>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  key: "studentPortalEnabled" as const,
                  title: "Student Portal Access",
                  desc: "Locks the entire Student Portal when paused",
                },
                {
                  key: "facultyPortalEnabled" as const,
                  title: "Faculty Portal Access",
                  desc: "Locks the entire Faculty Portal when paused",
                },
                {
                  key: "allowStudentSeatRequests" as const,
                  title: "Student Seat Requests",
                  desc: "Allows students to submit new enrolment requests",
                },
                {
                  key: "allowStudentUploads" as const,
                  title: "Student File Uploads",
                  desc: "Allows students to upload assignment files",
                },
                {
                  key: "allowFacultyCourseCreation" as const,
                  title: "Faculty Course Creation",
                  desc: "Allows faculty to create new courses directly",
                },
                {
                  key: "showPublicWebsiteLink" as const,
                  title: "Public Website Link",
                  desc: "Displays the website link in sidebar footer",
                },
              ].map((item) => {
                const enabled = controls[item.key];
                return (
                  <div
                    key={item.key}
                    className="flex flex-col justify-between rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/75 p-4"
                  >
                    <div>
                      <div className="text-xs font-bold text-[#003B3B]">{item.title}</div>
                      <p className="mt-1 text-[11px] text-[#244C3A]/80">{item.desc}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => togglePortalControl(item.key, item.title)}
                      className={`mt-4 w-full rounded-full py-1.5 text-xs font-semibold transition ${
                        enabled
                          ? "bg-[#244C3A] text-[#FFFFFF] hover:bg-[#003B3B]"
                          : "bg-[#C96B50] text-[#FFFFFF] hover:opacity-90"
                      }`}
                    >
                      {enabled ? "Enabled (Click to Pause)" : "Paused (Click to Enable)"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-6">
            <div className="border-b border-[#C9C4BA]/50 pb-4">
              <h2 className="text-base font-bold text-[#003B3B]">
                Branding &amp; Help Desk Configuration
              </h2>
              <p className="text-xs text-[#244C3A]/75">
                Controlled across all portals (sidebar tagline, website URL, and Help &amp; Support contact info)
              </p>
            </div>
            <form
              className="mt-5 grid max-w-2xl gap-4 sm:grid-cols-2"
              onSubmit={(e) => {
                e.preventDefault();
                setState((prev) => ({
                  ...prev,
                  portalControls: {
                    ...prev.portalControls,
                    brandSubtitle: ctrlTagline.trim(),
                    publicWebsiteUrl: ctrlWebsiteUrl.trim(),
                    supportEmail: ctrlSupportEmail.trim(),
                    supportPhone: ctrlSupportPhone.trim(),
                    campusAddress: ctrlCampusAddr.trim(),
                  },
                }));
                logAudit("PORTAL_BRANDING_UPDATED", "Updated branding & support desk settings", adminDisplayName);
                setCtrlSavedAt(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
              }}
            >
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#003B3B]">
                  Sidebar Brand Tagline
                </label>
                <input
                  value={ctrlTagline}
                  onChange={(e) => {
                    setCtrlTagline(e.target.value);
                    setCtrlSavedAt(null);
                  }}
                  placeholder="Enter sidebar tagline"
                  className="w-full rounded-xl border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-2 text-xs text-[#003B3B]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#003B3B]">
                  Public Website URL
                </label>
                <input
                  value={ctrlWebsiteUrl}
                  onChange={(e) => {
                    setCtrlWebsiteUrl(e.target.value);
                    setCtrlSavedAt(null);
                  }}
                  placeholder="Enter public website URL"
                  className="w-full rounded-xl border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-2 text-xs text-[#003B3B]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#003B3B]">
                  Support Desk Email
                </label>
                <input
                  type="email"
                  value={ctrlSupportEmail}
                  onChange={(e) => {
                    setCtrlSupportEmail(e.target.value);
                    setCtrlSavedAt(null);
                  }}
                  placeholder="Enter support email"
                  className="w-full rounded-xl border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-2 text-xs text-[#003B3B]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#003B3B]">
                  Support Helpline Phone
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}  
                  pattern="[0-9]{10}"
                  title="Enter a 10-digit phone number (digits only)"
                  value={ctrlSupportPhone}
                  onChange={(e) => {
                    const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 10);
                    setCtrlSupportPhone(digitsOnly);
                    setCtrlSavedAt(null);
                  }}
                  placeholder="10-digit phone number"
                  className="w-full rounded-xl border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-2 text-xs text-[#003B3B]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-[#003B3B]">
                  Campus Help Desk Address
                </label>
                <input
                  value={ctrlCampusAddr}
                  onChange={(e) => {
                    setCtrlCampusAddr(e.target.value);
                    setCtrlSavedAt(null);
                  }}
                  placeholder="Enter campus office address"
                  className="w-full rounded-xl border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-2 text-xs text-[#003B3B]"
                />
              </div>
              <div className="flex items-center gap-3 sm:col-span-2">
                <button
                  type="submit"
                  className="rounded-full bg-[#244C3A] px-5 py-2 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
                >
                  Save Portal Settings
                </button>
                {ctrlSavedAt && (
                  <span className="text-xs font-semibold text-[#244C3A]">
                    Saved at {ctrlSavedAt}
                  </span>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {activeTab === "cms" && (
        <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C9C4BA]/50 pb-4">
            <div>
              <h1 className="text-lg font-bold text-[#003B3B]">Website CMS Controls</h1>
              <p className="text-xs text-[#244C3A]/75">Create and manage public website blocks</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditingCms(null);
                  setCmsTitleDraft("");
                  setCmsSummaryDraft("");
                  setCmsModalOpen(true);
                }}
                className="rounded-full bg-[#C96B50] px-3.5 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:opacity-90"
              >
                + Add CMS Section
              </button>
              {controls.publicWebsiteUrl.trim() && (
                <a
                  href={controls.publicWebsiteUrl.trim()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full bg-[#244C3A] px-3.5 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
                >
                  Open Live Site &rarr;
                </a>
              )}
            </div>
          </div>
          {state.cmsSections.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-[#C9C4BA] bg-[#F6F0E4]/50 p-6 text-center text-xs text-[#244C3A]/75">
              No CMS sections added yet.
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {state.cmsSections.map((sec) => (
                <div
                  key={sec.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/75 p-4"
                >
                  <div>
                    <div className="text-xs font-bold text-[#003B3B]">{sec.section}</div>
                    <div className="mt-0.5 text-[11px] text-[#244C3A]/80">{sec.summary}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCms(sec);
                        setCmsTitleDraft(sec.section);
                        setCmsSummaryDraft(sec.summary);
                        setCmsModalOpen(true);
                      }}
                      className="rounded-full border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-1 text-[11px] font-semibold text-[#003B3B]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setState((prev) => ({
                          ...prev,
                          cmsSections: prev.cmsSections.map((item) =>
                            item.id === sec.id ? { ...item, published: !item.published } : item
                          ),
                        }));
                        logAudit(
                          "CMS_VISIBILITY_CHANGED",
                          `${sec.section} → ${sec.published ? "Hidden Draft" : "Published"}`,
                          adminDisplayName
                        );
                      }}
                      className={`rounded-full px-3.5 py-1 text-[11px] font-semibold text-[#FFFFFF] ${
                        sec.published ? "bg-[#244C3A]" : "bg-[#C96B50]"
                      }`}
                    >
                      {sec.published ? "Published" : "Hidden Draft"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setState((prev) => ({
                          ...prev,
                          cmsSections: prev.cmsSections.filter((item) => item.id !== sec.id),
                        }));
                        logAudit("CMS_SECTION_REMOVED", sec.section, adminDisplayName);
                      }}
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

      {activeTab === "audit" && (
        <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C9C4BA]/50 pb-4">
            <div>
              <h1 className="text-lg font-bold text-[#003B3B]">System Audit Logs</h1>
              <p className="text-xs text-[#244C3A]/75">Chronological operational &amp; approval events</p>
            </div>
            {state.auditEvents.length > 0 && (
              <button
                type="button"
                onClick={() => setState((prev) => ({ ...prev, auditEvents: [] }))}
                className="rounded-full border border-[#C96B50] px-3.5 py-1 text-xs font-semibold text-[#C96B50] hover:bg-[#C96B50] hover:text-[#FFFFFF]"
              >
                Clear Audit Logs
              </button>
            )}
          </div>
          {visibleAudit.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-[#C9C4BA] bg-[#F6F0E4]/50 p-6 text-center text-xs text-[#244C3A]/75">
              No audit log entries yet.
            </div>
          ) : (
            <div className="mt-5 space-y-2.5">
              {visibleAudit.map((ev) => (
                <div
                  key={ev.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/75 px-4 py-3"
                >
                  <div>
                    <div className="text-[11px] font-bold tracking-wide text-[#244C3A]">
                      {ev.action}
                    </div>
                    <div className="text-xs text-[#003B3B]">{ev.detail}</div>
                  </div>
                  <div className="text-right text-[11px] text-[#244C3A]/75">
                    <div>{ev.actor}</div>
                    <div>{ev.timestamp}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "profile" && (
        <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#C9C4BA]/50 pb-4">
            <div>
              <h1 className="text-lg font-bold text-[#003B3B]">Admin Profile &amp; Workspace</h1>
              <p className="text-xs text-[#244C3A]/75">
                Configure your admin display identity or reset entered workspace data
              </p>
            </div>
            <button
              type="button"
              onClick={resetAllData}
              className="rounded-full border border-[#C96B50] px-4 py-1.5 text-xs font-semibold text-[#C96B50] hover:bg-[#C96B50] hover:text-[#FFFFFF]"
            >
              Clear All Workspace Data
            </button>
          </div>
          <form
            className="mt-5 grid max-w-xl gap-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              setState((prev) => ({
                ...prev,
                adminProfile: {
                  name: draftAdminName.trim(),
                  title: draftAdminTitle.trim(),
                },
              }));
              setAdminSavedAt(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
            }}
          >
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#003B3B]">Admin Name</label>
              <input
                required
                value={draftAdminName}
                placeholder="Enter admin name"
                onChange={(e) => {
                  setDraftAdminName(e.target.value);
                  setAdminSavedAt(null);
                }}
                className="w-full rounded-xl border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-2 text-xs text-[#003B3B]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#003B3B]">Role Title</label>
              <input
                value={draftAdminTitle}
                placeholder="Enter role title"
                onChange={(e) => {
                  setDraftAdminTitle(e.target.value);
                  setAdminSavedAt(null);
                }}
                className="w-full rounded-xl border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-2 text-xs text-[#003B3B]"
              />
            </div>
            <div className="flex items-center gap-3 sm:col-span-2">
              <button
                type="submit"
                className="rounded-full bg-[#244C3A] px-5 py-2 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
              >
                Save Admin Profile
              </button>
              {adminSavedAt && (
                <span className="text-xs font-semibold text-[#244C3A]">
                  Updated at {adminSavedAt}
                </span>
              )}
            </div>
          </form>
        </div>
      )}

      {activeTab === "help" && <HelpSupportPanel role="admin" />}

      {/* Add / Edit Student & Faculty Modal */}
      {userModalRole && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#003B3B]/45 p-4 backdrop-blur-xs"
          onClick={() => {
            if (userModalSaving) return;
            setUserModalRole(null);
            setEditingUser(null);
          }}
        >
          <form
            onSubmit={handleSaveUser}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#C9C4BA] bg-[#FFFFFF] p-6 shadow-2xl"
          >
            <h3 className="text-base font-bold text-[#003B3B]">
              {editingUser ? `Edit ${userModalRole}` : `Add New ${userModalRole}`}
            </h3>
            {userModalRole === "Faculty" && (
              <p className="mt-1 text-[11px] text-[#244C3A]/80">
                {editingUser
                  ? "Update faculty contact details or set a new sign-in password."
                  : "Create sign-in credentials (email, phone number & password) to share with this faculty member."}
              </p>
            )}
            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">Full Name</label>
                <input
                  required
                  value={userNameDraft}
                  onChange={(e) => setUserNameDraft(e.target.value)}
                  placeholder="Enter full name"
                  className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">Email Address</label>
                <input
                  type="email"
                  required
                  value={userEmailDraft}
                  onChange={(e) => setUserEmailDraft(e.target.value)}
                  placeholder="Enter email address"
                  className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-[#003B3B]">
                    Phone{userModalRole === "Faculty" ? " *" : ""}
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    pattern="[0-9]{10}"
                    required={userModalRole === "Faculty"}
                    title="Enter a 10-digit phone number (digits only)"
                    value={userPhoneDraft}
                    onChange={(e) =>
                      setUserPhoneDraft(e.target.value.replace(/\D/g, "").slice(0, 10))
                    }
                    placeholder="10-digit phone number"
                    className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-[#003B3B]">
                    {userModalRole === "Student" ? "Batch Track" : "Specialization"}
                  </label>
                  <input
                    required
                    value={userTrackDraft}
                    onChange={(e) => setUserTrackDraft(e.target.value)}
                    placeholder={
                      userModalRole === "Student" ? "Enter batch track" : "Enter specialization"
                    }
                    className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                  />
                </div>
              </div>
              {userModalRole === "Faculty" && (
                <>
                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label className="font-semibold text-[#003B3B]">
                        {editingUser ? "New Sign-In Password (optional)" : "Sign-In Password *"}
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setUserPasswordDraft(generateFacultyPassword());
                          setShowUserPassword(true);
                        }}
                        className="text-[11px] font-semibold text-[#C96B50] hover:underline"
                      >
                        Generate
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type={showUserPassword ? "text" : "password"}
                        required={!editingUser}
                        minLength={6}
                        maxLength={128}
                        value={userPasswordDraft}
                        onChange={(e) => setUserPasswordDraft(e.target.value)}
                        placeholder={
                          editingUser ? "Leave blank to keep current password" : "Minimum 6 characters"
                        }
                        autoComplete="new-password"
                        className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowUserPassword((v) => !v)}
                        className="shrink-0 rounded-xl border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-2 text-[11px] font-semibold text-[#244C3A] hover:bg-[#F6F0E4]"
                      >
                        {showUserPassword ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>
                  <div>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <label className="font-semibold text-[#003B3B]">
                        Assign Courses ({userAssignedCourseIds.length} selected)
                      </label>
                      <div className="flex items-center gap-2.5">
                        {filteredAssignableCourses.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              const visibleIds = filteredAssignableCourses.map((c) => c.id);
                              const allVisibleSelected = visibleIds.every((id) =>
                                userAssignedCourseIds.includes(id)
                              );
                              setUserAssignedCourseIds((prev) => {
                                if (allVisibleSelected) {
                                  const visibleSet = new Set(visibleIds);
                                  return prev.filter((id) => !visibleSet.has(id));
                                }
                                const next = new Set(prev);
                                visibleIds.forEach((id) => next.add(id));
                                return Array.from(next);
                              });
                            }}
                            className="text-[11px] font-semibold text-[#244C3A] hover:underline"
                          >
                            {filteredAssignableCourses.every((c) =>
                              userAssignedCourseIds.includes(c.id)
                            )
                              ? "Uncheck visible"
                              : "Select visible"}
                          </button>
                        )}
                        {userAssignedCourseIds.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setUserAssignedCourseIds([])}
                            className="text-[11px] font-semibold text-[#C96B50] hover:underline"
                          >
                            Clear all
                          </button>
                        )}
                      </div>
                    </div>
                    <input
                      type="search"
                      value={courseAssignSearch}
                      onChange={(e) => setCourseAssignSearch(e.target.value)}
                      placeholder="Search courses (AEC, PDM, Professional)..."
                      aria-label="Search courses to assign"
                      className="mb-2 w-full rounded-xl border border-[#C9C4BA] bg-[#FFFFFF] px-3 py-1.5 text-xs text-[#003B3B] placeholder:text-[#244C3A]/55"
                    />
                    <div className="mb-2 flex flex-wrap gap-1.5">
                      {(["All", "AEC", "PDM", "Professional"] as const).map((cat) => {
                        const count =
                          cat === "All"
                            ? assignableCourses.length
                            : assignableCourses.filter(
                                (c) => normalizeCourseCategory(c.category) === cat
                              ).length;
                        const active = courseAssignCategory === cat;
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setCourseAssignCategory(cat)}
                            className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold transition ${
                              active
                                ? "bg-[#244C3A] text-[#FFFFFF]"
                                : "border border-[#C9C4BA] bg-[#FFFFFF] text-[#244C3A] hover:bg-[#F6F0E4]"
                            }`}
                          >
                            {cat} ({count})
                          </button>
                        );
                      })}
                    </div>
                    {filteredAssignableCourses.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-[#C9C4BA] bg-[#F6F0E4]/40 px-3 py-3 text-center text-[11px] text-[#244C3A]/75">
                        No courses match &ldquo;{courseAssignSearch.trim()}&rdquo;.
                      </div>
                    ) : (
                      <div className="max-h-48 space-y-1.5 overflow-y-auto rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 p-2.5">
                        {filteredAssignableCourses.map((c) => {
                          const checked = userAssignedCourseIds.includes(c.id);
                          const catLabel = normalizeCourseCategory(c.category);
                          return (
                            <label
                              key={c.id}
                              className={`flex cursor-pointer items-start gap-2.5 rounded-lg border px-2.5 py-2 transition ${
                                checked
                                  ? "border-[#244C3A] bg-[#FFFFFF]"
                                  : "border-transparent hover:bg-[#FFFFFF]/70"
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleCourseAssignment(c.id)}
                                className="mt-0.5 h-3.5 w-3.5 rounded border-[#C9C4BA] accent-[#244C3A]"
                              />
                              <span className="min-w-0 flex-1">
                                <span className="flex items-center justify-between gap-2">
                                  <span className="truncate font-semibold text-[#003B3B]">
                                    {c.title}
                                  </span>
                                  <span className="shrink-0 rounded-full bg-[#F6F0E4] px-2 py-0.5 text-[10px] font-semibold text-[#244C3A]">
                                    {catLabel}
                                  </span>
                                </span>
                                <span className="block truncate text-[10.5px] text-[#244C3A]/75">
                                  {c.batch}
                                </span>
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              )}
              {userModalError && (
                <div className="rounded-xl border border-[#C96B50]/40 bg-[#C96B50]/10 px-3 py-2 text-[11px] font-medium text-[#B42318]">
                  {userModalError}
                </div>
              )}
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={userModalSaving}
                onClick={() => {
                  setUserModalRole(null);
                  setEditingUser(null);
                }}
                className="rounded-full border border-[#C9C4BA] px-4 py-1.5 text-xs font-semibold text-[#244C3A] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={userModalSaving}
                className="rounded-full bg-[#244C3A] px-5 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B] disabled:opacity-60"
              >
                {userModalSaving
                  ? "Saving..."
                  : editingUser
                    ? "Save Changes"
                    : `Create ${userModalRole}`}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Faculty Credentials Share Modal */}
      {createdFacultyCreds && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#003B3B]/45 p-4 backdrop-blur-xs"
          onClick={() => setCreatedFacultyCreds(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[#C9C4BA] bg-[#FFFFFF] p-6 shadow-2xl"
          >
            <h3 className="text-base font-bold text-[#003B3B]">Faculty Sign-In Credentials Ready</h3>
            <p className="mt-1 text-xs text-[#244C3A]/80">
              Provide these credentials to <strong>{createdFacultyCreds.name}</strong> so they can sign in at{" "}
              <span className="font-mono">/login</span>.
            </p>
            <div className="mt-4 space-y-2 rounded-xl border border-[#C9C4BA]/70 bg-[#F6F0E4]/75 p-4 text-xs text-[#003B3B]">
              <div>
                <span className="font-semibold">Email:</span>{" "}
                <span className="font-mono">{createdFacultyCreds.email}</span>
              </div>
              <div>
                <span className="font-semibold">Phone:</span>{" "}
                <span className="font-mono">{createdFacultyCreds.phone}</span>
              </div>
              <div>
                <span className="font-semibold">Password:</span>{" "}
                <span className="font-mono">{createdFacultyCreds.password}</span>
              </div>
              {createdFacultyCreds.assignedCourses && createdFacultyCreds.assignedCourses.length > 0 && (
                <div>
                  <span className="font-semibold">Assigned Courses:</span>{" "}
                  <span>{createdFacultyCreds.assignedCourses.join(", ")}</span>
                </div>
              )}
            </div>
            <p className="mt-2.5 text-[11px] text-[#244C3A]/75">
              Copy and share these credentials now. For security, the password is encrypted and cannot be viewed again after closing.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const loginUrl =
                    typeof window !== "undefined" ? `${window.location.origin}/login` : "/login";
                  const text = [
                    "Roshani Technologies – Faculty Sign-In Credentials",
                    `Name: ${createdFacultyCreds.name}`,
                    `Login URL: ${loginUrl}`,
                    `Email: ${createdFacultyCreds.email}`,
                    `Phone: ${createdFacultyCreds.phone}`,
                    `Password: ${createdFacultyCreds.password}`,
                    ...(createdFacultyCreds.assignedCourses &&
                    createdFacultyCreds.assignedCourses.length > 0
                      ? [`Assigned Courses: ${createdFacultyCreds.assignedCourses.join(", ")}`]
                      : []),
                  ].join("\n");
                  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
                    navigator.clipboard.writeText(text).then(() => setCredsCopied(true)).catch(() => {});
                  }
                }}
                className="rounded-full border border-[#244C3A] bg-[#FFFFFF] px-4 py-1.5 text-xs font-semibold text-[#244C3A] hover:bg-[#F6F0E4]"
              >
                {credsCopied ? "Copied!" : "Copy Credentials"}
              </button>
              <button
                type="button"
                onClick={() => setCreatedFacultyCreds(null)}
                className="rounded-full bg-[#244C3A] px-5 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Enrolment Request Modal */}
      {addEnrolOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#003B3B]/45 p-4 backdrop-blur-xs"
          onClick={() => setAddEnrolOpen(false)}
        >
          <form
            onSubmit={handleAddEnrolmentRequest}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[#C9C4BA] bg-[#FFFFFF] p-6 shadow-2xl"
          >
            <h3 className="text-base font-bold text-[#003B3B]">Add Enrolment Request</h3>
            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">Student Name</label>
                <input
                  required
                  value={enrolName}
                  onChange={(e) => setEnrolName(e.target.value)}
                  placeholder="Enter student name"
                  className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-[#003B3B]">Email</label>
                  <input
                    type="email"
                    required
                    value={enrolEmail}
                    onChange={(e) => setEnrolEmail(e.target.value)}
                    placeholder="Enter email"
                    className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-[#003B3B]">Phone</label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    pattern="[0-9]{10}"
                    title="Enter a 10-digit phone number (digits only)"
                    value={enrolPhone}
                    onChange={(e) =>
                      setEnrolPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
                    }
                    placeholder="10-digit phone number"
                    className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">Course</label>
                {state.courses.length > 0 ? (
                  <select
                    required
                    value={enrolCourse}
                    onChange={(e) => setEnrolCourse(e.target.value)}
                    className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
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
                    value={enrolCourse}
                    onChange={(e) => setEnrolCourse(e.target.value)}
                    placeholder="Enter course name"
                    className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                  />
                )}
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddEnrolOpen(false)}
                className="rounded-full border border-[#C9C4BA] px-4 py-1.5 text-xs font-semibold text-[#244C3A]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#244C3A] px-5 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
              >
                Add Request
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add / Edit Course Modal */}
      {courseModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#003B3B]/45 p-4 backdrop-blur-xs"
          onClick={() => {
            setCourseModalOpen(false);
            setEditingCourse(null);
          }}
        >
          <form
            onSubmit={handleSaveCourse}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#C9C4BA] bg-[#FFFFFF] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#C9C4BA]/50 pb-3">
              <h3 className="text-base font-bold text-[#003B3B]">
                {editingCourse ? "Edit Course" : "Add New Course"}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setCourseModalOpen(false);
                  setEditingCourse(null);
                }}
                aria-label="Close modal"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#C9C4BA] text-[#244C3A] hover:bg-[#F6F0E4]"
              >
                &times;
              </button>
            </div>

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
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">Category</label>
                <select
                  required
                  value={courseCategory}
                  onChange={(e) => setCourseCategory(e.target.value)}
                  className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                >
                  <option value="">Select category...</option>
                  <option value="AEC">AEC (Architecture, Engineering &amp; Construction)</option>
                  <option value="PDM">PDM (Product Designing &amp; Manufacturing)</option>
                  <option value="Professional">Professional (Professional Courses)</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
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
                  <label className="mb-1 block font-semibold text-[#003B3B]">Instructor</label>
                  <input
                    required
                    value={courseInstructor}
                    onChange={(e) => setCourseInstructor(e.target.value)}
                    placeholder="Enter instructor name"
                    className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">
                  Cover Image (Landing Page Display)
                </label>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      const dataUrl = await compressCoverImageFile(file);
                      setCourseCoverImage(dataUrl);
                      setCourseModalError("");
                    } catch {
                      setCourseModalError("Could not process the selected cover image.");
                    }
                  }}
                  className="block w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 p-2 text-[#003B3B]"
                />
                {courseCoverImage && (
                  <div className="mt-2 flex items-center gap-3 rounded-xl border border-[#C9C4BA]/70 bg-[#F6F0E4]/40 p-2">
                    <img
                      src={courseCoverImage}
                      alt="Cover preview"
                      className="h-14 w-24 shrink-0 rounded-lg border border-[#C9C4BA]/50 object-cover"
                    />
                    <div className="min-w-0 flex-1 text-[11px] text-[#244C3A]">
                      <div className="font-semibold text-[#003B3B]">Cover image ready</div>
                      <button
                        type="button"
                        onClick={() => setCourseCoverImage("")}
                        className="mt-0.5 font-semibold text-[#C96B50] hover:underline"
                      >
                        Remove cover image
                      </button>
                    </div>
                  </div>
                )}
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">
                  Key Topics / Tags (optional)
                </label>
                <input
                  value={courseTopics}
                  onChange={(e) => setCourseTopics(e.target.value)}
                  placeholder="e.g. Part design, Assembly, Surfaces, Drafting"
                  className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                />
              </div>
              {editingCourse && (
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="mb-1 block font-semibold text-[#003B3B]">Progress %</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={courseProgress}
                      onChange={(e) => setCourseProgress(e.target.value)}
                      className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-[#003B3B]">Learners</label>
                    <input
                      type="number"
                      min={0}
                      value={courseLearners}
                      onChange={(e) => setCourseLearners(e.target.value)}
                      className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-[#003B3B]">Status</label>
                    <select
                      value={courseStatus}
                      onChange={(e) => setCourseStatus(e.target.value as "In Progress" | "Completed")}
                      className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-2 py-2 text-[#003B3B]"
                    >
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </div>
                </div>
              )}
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
              {courseModalError && (
                <div className="rounded-xl border border-[#C96B50]/40 bg-[#C96B50]/10 px-3 py-2 text-[11px] font-medium text-[#B42318]">
                  {courseModalError}
                </div>
              )}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={courseModalSaving}
                onClick={() => {
                  setCourseModalOpen(false);
                  setEditingCourse(null);
                }}
                className="rounded-full border border-[#C9C4BA] px-4 py-1.5 text-xs font-semibold text-[#244C3A] hover:bg-[#F6F0E4] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={courseModalSaving}
                className="rounded-full bg-[#244C3A] px-5 py-1.5 text-xs font-semibold text-[#FFFFFF] transition hover:bg-[#003B3B] disabled:opacity-60"
              >
                {courseModalSaving ? "Saving..." : editingCourse ? "Save Changes" : "Create Course"}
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
                  placeholder="Enter resource title"
                  className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">Course</label>
                {state.courses.length > 0 ? (
                  <select
                    required
                    value={matCourse}
                    onChange={(e) => setMatCourse(e.target.value)}
                    className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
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

      <FilePreviewModal
        file={previewFile}
        onClose={() => setPreviewFile(null)}
      />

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
            <h3 className="text-base font-bold text-[#003B3B]">Create Assignment</h3>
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
                {state.courses.length > 0 ? (
                  <select
                    required
                    value={asgCourse}
                    onChange={(e) => setAsgCourse(e.target.value)}
                    className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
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
                    value={asgDueDate}
                    onChange={(e) => setAsgDueDate(e.target.value)}
                    className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-[#003B3B]">Priority</label>
                  <select
                    required
                    value={asgStatus}
                    onChange={(e) => setAsgStatus(e.target.value as "Pending" | "Urgent" | "")}
                    className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                  >
                    <option value="">Select priority...</option>
                    <option value="Pending">Pending</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </div>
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
                Create Assignment
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Log Submission Modal */}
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

      {/* Admin Grade Submission Modal */}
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
              className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-sm font-semibold text-[#003B3B]"
            />
            <label className="mt-3 mb-1 block text-xs font-semibold text-[#003B3B]">
              Evaluation Feedback
            </label>
            <textarea
              rows={2}
              value={gradeFeedback}
              onChange={(e) => setGradeFeedback(e.target.value)}
              placeholder="Write review remarks"
              className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-xs text-[#003B3B]"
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
                  {state.courses.length > 0 ? (
                    <select
                      required
                      value={quizCourse}
                      onChange={(e) => setQuizCourse(e.target.value)}
                      className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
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

      {/* Issue Certificate Modal */}
      {issueCertOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#003B3B]/45 p-4 backdrop-blur-xs"
          onClick={() => setIssueCertOpen(false)}
        >
          <form
            onSubmit={handleIssueCertificate}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[#C9C4BA] bg-[#FFFFFF] p-6 shadow-2xl"
          >
            <h3 className="text-base font-bold text-[#003B3B]">Issue Verified Certificate</h3>
            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">Student Name</label>
                <input
                  required
                  value={certStudent}
                  onChange={(e) => setCertStudent(e.target.value)}
                  placeholder="Enter student name"
                  className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">Course</label>
                {state.courses.length > 0 ? (
                  <select
                    required
                    value={certCourse}
                    onChange={(e) => setCertCourse(e.target.value)}
                    className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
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
                    value={certCourse}
                    onChange={(e) => setCertCourse(e.target.value)}
                    placeholder="Enter course name"
                    className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                  />
                )}
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">Final Grade</label>
                <input
                  required
                  value={certGrade}
                  onChange={(e) => setCertGrade(e.target.value)}
                  placeholder="Enter final grade"
                  className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIssueCertOpen(false)}
                className="rounded-full border border-[#C9C4BA] px-4 py-1.5 text-xs font-semibold text-[#244C3A]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#244C3A] px-5 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
              >
                Issue Credential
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
            <h3 className="text-base font-bold text-[#003B3B]">Schedule Institute Lecture</h3>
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
                {state.courses.length > 0 ? (
                  <select
                    required
                    value={lecCourse}
                    onChange={(e) => setLecCourse(e.target.value)}
                    className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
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
                    value={lecCourse}
                    onChange={(e) => setLecCourse(e.target.value)}
                    placeholder="Enter course name"
                    className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                  />
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-[#003B3B]">Instructor</label>
                  <input
                    required
                    value={lecInstructor}
                    onChange={(e) => setLecInstructor(e.target.value)}
                    placeholder="Enter instructor name"
                    className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-[#003B3B]">Delivery Mode</label>
                  <select
                    required
                    value={lecMode}
                    onChange={(e) =>
                      setLecMode(e.target.value as "Hybrid" | "Online" | "Offline" | "")
                    }
                    className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                  >
                    <option value="">Select mode...</option>
                    <option value="Hybrid">Hybrid</option>
                    <option value="Online">Online</option>
                    <option value="Offline">Offline</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-[#003B3B]">Date</label>
                  <input
                    type="date"
                    required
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
                    placeholder="Enter time slot"
                    className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">
                  {lecMode === "Offline" ? "Campus Room / Lab" : "Meet URL (optional)"}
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
                    placeholder="Enter Google Meet URL"
                    className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                  />
                )}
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

      {/* Record Payment Modal */}
      {addPaymentOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#003B3B]/45 p-4 backdrop-blur-xs"
          onClick={() => setAddPaymentOpen(false)}
        >
          <form
            onSubmit={handleAddPayment}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[#C9C4BA] bg-[#FFFFFF] p-6 shadow-2xl"
          >
            <h3 className="text-base font-bold text-[#003B3B]">Record Fee Payment</h3>
            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">Student Name</label>
                <input
                  required
                  value={payStudent}
                  onChange={(e) => setPayStudent(e.target.value)}
                  placeholder="Enter student name"
                  className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">Fee Description</label>
                <input
                  required
                  value={payDesc}
                  onChange={(e) => setPayDesc(e.target.value)}
                  placeholder="Enter course or installment details"
                  className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                />
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="mb-1 block font-semibold text-[#003B3B]">Amount (INR)</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    placeholder="Amount"
                    className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-[#003B3B]">Method</label>
                  <input
                    required
                    value={payMethod}
                    onChange={(e) => setPayMethod(e.target.value)}
                    placeholder="Method"
                    className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-[#003B3B]">Status</label>
                  <select
                    required
                    value={payStatus}
                    onChange={(e) =>
                      setPayStatus(e.target.value as "Paid" | "Pending" | "Refund Review" | "")
                    }
                    className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-2 py-2 text-[#003B3B]"
                  >
                    <option value="">Select...</option>
                    <option value="Paid">Paid</option>
                    <option value="Pending">Pending</option>
                    <option value="Refund Review">Refund Review</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddPaymentOpen(false)}
                className="rounded-full border border-[#C9C4BA] px-4 py-1.5 text-xs font-semibold text-[#244C3A]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#244C3A] px-5 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
              >
                Save Invoice
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Support Ticket Reply Modal */}
      {replyTicket && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#003B3B]/45 p-4 backdrop-blur-xs"
          onClick={() => setReplyTicket(null)}
        >
          <form
            onSubmit={handleSaveTicketReply}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[#C9C4BA] bg-[#FFFFFF] p-6 shadow-2xl"
          >
            <h3 className="text-base font-bold text-[#003B3B]">
              Manage Ticket {replyTicket.id}
            </h3>
            <p className="mt-1 text-xs text-[#244C3A]/80">
              {replyTicket.subject} &middot; {replyTicket.submittedBy}
            </p>
            <div className="mt-3 rounded-xl border border-[#C9C4BA]/60 bg-[#F6F0E4]/75 p-3 text-xs text-[#003B3B]">
              <div className="text-[11px] font-semibold text-[#244C3A]/75">
                {replyTicket.role.toUpperCase()} Query &middot; {replyTicket.createdAt}
              </div>
              <p className="mt-1 leading-relaxed">{replyTicket.message}</p>
            </div>
            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">Conversation</label>
                <div className="max-h-44 space-y-2 overflow-y-auto rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 p-3">
                  {(Array.isArray(replyTicket.messages) && replyTicket.messages.length > 0
                    ? replyTicket.messages
                    : [
                        {
                          id: `${replyTicket.id}-init`,
                          senderId: replyTicket.ownerId || replyTicket.role,
                          senderName: replyTicket.submittedBy,
                          senderRole: replyTicket.role,
                          message: replyTicket.message,
                          timestamp: replyTicket.createdAt,
                        },
                      ]
                  ).map((msg) => (
                    <div key={msg.id} className="rounded-lg bg-[#FFFFFF] p-2 text-[11px] border border-[#C9C4BA]/60">
                      <div className="flex justify-between font-semibold text-[#244C3A]">
                        <span>
                          {msg.senderName} ({msg.senderRole})
                        </span>
                        <span>{msg.timestamp}</span>
                      </div>
                      <div className="mt-0.5 text-[#003B3B] whitespace-pre-wrap">{msg.message}</div>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">Status</label>
                <select
                  value={ticketStatusDraft}
                  onChange={(e) => setTicketStatusDraft(e.target.value as SupportTicketStatus)}
                  className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                >
                  <option value="Obsolete">Obsolete</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Waiting for Response">Waiting for Response</option>
                  <option value="Resolved">Resolved</option>
                  <option value="Closed">Closed</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">Admin Reply (visible to requester)</label>
                <textarea
                  rows={2}
                  value={ticketReplyDraft}
                  onChange={(e) => setTicketReplyDraft(e.target.value)}
                  placeholder="Add a reply to the conversation..."
                  className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">Internal Admin Notes (hidden from requester)</label>
                <textarea
                  rows={2}
                  value={ticketInternalNoteDraft}
                  onChange={(e) => setTicketInternalNoteDraft(e.target.value)}
                  placeholder="Internal notes for admin team only..."
                  className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReplyTicket(null)}
                className="rounded-full border border-[#C9C4BA] px-4 py-1.5 text-xs font-semibold text-[#244C3A]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#244C3A] px-5 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
              >
                Update Ticket
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add / Edit CMS Block Modal */}
      {cmsModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#003B3B]/45 p-4 backdrop-blur-xs"
          onClick={() => setCmsModalOpen(false)}
        >
          <form
            onSubmit={handleSaveCms}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[#C9C4BA] bg-[#FFFFFF] p-6 shadow-2xl"
          >
            <h3 className="text-base font-bold text-[#003B3B]">
              {editingCms ? "Edit Website CMS Section" : "Add Website CMS Section"}
            </h3>
            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">Section Name</label>
                <input
                  required
                  value={cmsTitleDraft}
                  onChange={(e) => setCmsTitleDraft(e.target.value)}
                  placeholder="Enter section name"
                  className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#003B3B]">
                  Published Content Summary
                </label>
                <textarea
                  required
                  rows={3}
                  value={cmsSummaryDraft}
                  onChange={(e) => setCmsSummaryDraft(e.target.value)}
                  placeholder="Enter section summary"
                  className="w-full rounded-xl border border-[#C9C4BA] bg-[#F6F0E4]/50 px-3 py-2 text-[#003B3B]"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCmsModalOpen(false)}
                className="rounded-full border border-[#C9C4BA] px-4 py-1.5 text-xs font-semibold text-[#244C3A]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#244C3A] px-5 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#003B3B]"
              >
                {editingCms ? "Save Changes" : "Add Section"}
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardShell>
  );
}
