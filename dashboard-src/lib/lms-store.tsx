"use client";

import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import {
  AdminProfileData,
  AnnouncementItem,
  AssignmentItem,
  AuditEvent,
  CertificateItem,
  CmsSectionItem,
  CourseItem,
  DEFAULT_PORTAL_CONTROLS,
  DirectoryUser,
  EMPTY_ADMIN_PROFILE,
  EMPTY_FACULTY_PROFILE,
  EMPTY_STUDENT_PROFILE,
  EnrolmentRequest,
  FacultyProfileData,
  LectureItem,
  NotificationItem,
  NotificationRecipient,
  PaymentItem,
  PortalControlsData,
  RoleKey,
  StudentProfileData,
  StudyMaterialItem,
  SubmissionItem,
  SupportTicketItem,
  QuizItem,
} from "./lms-data";

export interface LmsState {
  users: DirectoryUser[];
  courses: CourseItem[];
  enrolments: EnrolmentRequest[];
  lectures: LectureItem[];
  materials: StudyMaterialItem[];
  assignments: AssignmentItem[];
  submissions: SubmissionItem[];
  quizzes: QuizItem[];
  certificates: CertificateItem[];
  verifiedCertIds: string[];
  payments: PaymentItem[];
  announcements: AnnouncementItem[];
  cmsSections: CmsSectionItem[];
  auditEvents: AuditEvent[];
  notifications: NotificationItem[];
  supportTickets: SupportTicketItem[];
  portalControls: PortalControlsData;
  studentProfile: StudentProfileData;
  facultyProfile: FacultyProfileData;
  adminProfile: AdminProfileData;
}

const STORAGE_KEY = "roshani_lms_workspace_v2";

const EMPTY_STATE: LmsState = {
  users: [],
  courses: [],
  enrolments: [],
  lectures: [],
  materials: [],
  assignments: [],
  submissions: [],
  quizzes: [],
  certificates: [],
  verifiedCertIds: [],
  payments: [],
  announcements: [],
  cmsSections: [],
  auditEvents: [],
  notifications: [],
  supportTickets: [],
  portalControls: DEFAULT_PORTAL_CONTROLS,
  studentProfile: EMPTY_STUDENT_PROFILE,
  facultyProfile: EMPTY_FACULTY_PROFILE,
  adminProfile: EMPTY_ADMIN_PROFILE,
};

interface LmsContextValue {
  state: LmsState;
  hydrated: boolean;
  setState: React.Dispatch<React.SetStateAction<LmsState>>;
  logAudit: (action: string, detail: string, actor?: string) => void;
  pushNotification: (
    role: RoleKey | "all",
    title: string,
    meta: string,
    recipient?: NotificationRecipient
  ) => void;
  resetAllData: () => void;
}

const LmsContext = createContext<LmsContextValue | null>(null);

export function LmsProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<LmsState>(EMPTY_STATE);
  const [hydrated, setHydrated] = useState(false);
  const backendReadyRef = useRef(false);
  const skipNextSyncRef = useRef(false);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<LmsState>;
        skipNextSyncRef.current = true;
        setState({
          ...EMPTY_STATE,
          ...parsed,
          portalControls: { ...DEFAULT_PORTAL_CONTROLS, ...parsed.portalControls },
          studentProfile: { ...EMPTY_STUDENT_PROFILE, ...parsed.studentProfile },
          facultyProfile: { ...EMPTY_FACULTY_PROFILE, ...parsed.facultyProfile },
          adminProfile: { ...EMPTY_ADMIN_PROFILE, ...parsed.adminProfile },
        });
      }
    } catch {
      // Ignore malformed storage payload
    } finally {
      setHydrated(true);
    }

    // Load authoritative LMS state from Node.js / Supabase backend
    fetch("/api/lms", { credentials: "include", cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((lmsPayload) => {
        if (lmsPayload && lmsPayload.lms) {
          const remote = lmsPayload.lms as Partial<LmsState>;
          skipNextSyncRef.current = true;
          setState((prev) => ({
            ...EMPTY_STATE,
            ...prev,
            ...remote,
            portalControls: { ...DEFAULT_PORTAL_CONTROLS, ...prev.portalControls, ...remote.portalControls },
            studentProfile: { ...EMPTY_STUDENT_PROFILE, ...prev.studentProfile, ...remote.studentProfile },
            facultyProfile: { ...EMPTY_FACULTY_PROFILE, ...prev.facultyProfile, ...remote.facultyProfile },
            adminProfile: { ...EMPTY_ADMIN_PROFILE, ...prev.adminProfile, ...remote.adminProfile },
          }));
        }
        backendReadyRef.current = true;
      })
      .catch(() => {
        // Offline / standalone fallback
      });

    // Sync authenticated main-website user session if present
    fetch("/api/auth", { credentials: "include", cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data || !data.authenticated || !data.user) return;
        const authUser = data.user as {
          name?: string;
          email?: string;
          phone?: string;
          role?: string;
          studentCode?: string;
        };
        const uRole = String(authUser.role || "student").toLowerCase();
        skipNextSyncRef.current = true;
        setState((prev) => {
          if (uRole === "admin") {
            return {
              ...prev,
              adminProfile: {
                ...prev.adminProfile,
                name: authUser.name || prev.adminProfile.name || "",
              },
            };
          }
          if (uRole === "faculty" || uRole === "trainer") {
            return {
              ...prev,
              facultyProfile: {
                ...prev.facultyProfile,
                name: authUser.name || prev.facultyProfile.name || "",
                email: authUser.email || prev.facultyProfile.email || "",
                phone: authUser.phone || prev.facultyProfile.phone || "",
              },
            };
          }
          return {
            ...prev,
            studentProfile: {
              ...prev.studentProfile,
              name: authUser.name || prev.studentProfile.name || "",
              email: authUser.email || prev.studentProfile.email || "",
              phone: authUser.phone || prev.studentProfile.phone || "",
              studentCode: authUser.studentCode || prev.studentProfile.studentCode || "",
            },
          };
        });
      })
      .catch(() => {
        // Offline / standalone fallback
      });
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }

    if (!backendReadyRef.current) return;
    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false;
      return;
    }

    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(() => {
      const { supportTickets: _omitSupportTickets, ...lmsWithoutTickets } = state;
      fetch("/api/lms", {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lms: lmsWithoutTickets }),
      }).catch(() => {
        // Offline fallback — localStorage still retains state
      });
    }, 300);

    return () => {
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    };
  }, [state, hydrated]);

  const logAudit = (action: string, detail: string, actor?: string) => {
    setState((prev) => ({
      ...prev,
      auditEvents: [
        {
          id: `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          action,
          detail,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          actor: actor || prev.adminProfile.name || "System Operator",
        },
        ...prev.auditEvents,
      ],
    }));
  };

  const pushNotification = (
    role: RoleKey | "all",
    title: string,
    meta: string,
    recipient?: NotificationRecipient
  ) => {
    setState((prev) => ({
      ...prev,
      notifications: [
        {
          id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          role,
          title,
          meta,
          unread: true,
          ...(recipient?.recipientId ? { recipientId: recipient.recipientId } : {}),
          ...(recipient?.recipientEmail ? { recipientEmail: recipient.recipientEmail } : {}),
          ...(recipient?.recipientName ? { recipientName: recipient.recipientName } : {}),
        },
        ...prev.notifications,
      ],
    }));
  };

  const resetAllData = () => {
    skipNextSyncRef.current = true;
    setState(EMPTY_STATE);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    fetch("/api/lms", { method: "DELETE", credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (payload && payload.lms) {
          skipNextSyncRef.current = true;
          setState({ ...EMPTY_STATE, ...payload.lms });
        }
      })
      .catch(() => {
        // Ignore
      });
  };

  return (
    <LmsContext.Provider
      value={{ state, hydrated, setState, logAudit, pushNotification, resetAllData }}
    >
      {children}
    </LmsContext.Provider>
  );
}

export function useLmsStore() {
  const ctx = useContext(LmsContext);
  if (!ctx) {
    throw new Error("useLmsStore must be used inside LmsProvider");
  }
  return ctx;
}
