export type RoleKey = "student" | "faculty" | "admin";

export interface CourseItem {
  id: string;
  title: string;
  category: string;
  subtitle: string;
  batch: string;
  instructor: string;
  duration: string;
  learners: number;
  progress: number;
  status: "In Progress" | "Completed";
}

export interface LectureItem {
  id: string;
  title: string;
  mode: "Hybrid" | "Online" | "Offline";
  course: string;
  instructor: string;
  date: string;
  time: string;
  location?: string;
  meetUrl?: string;
}

export interface AssignmentItem {
  id: string;
  title: string;
  course: string;
  dueDate: string;
  dueTime?: string;
  status: "Urgent" | "Pending";
  attachmentName?: string;
  attachmentDataUrl?: string;
}

export interface SubmissionItem {
  id: string;
  assignmentId?: string;
  student: string;
  assignment: string;
  fileName: string;
  fileDataUrl?: string;
  submittedAt: string;
  isLate?: boolean;
  score: number | null;
  feedback?: string;
}

export interface EnrolmentRequest {
  id: string;
  courseId?: string;
  studentName: string;
  email: string;
  phone?: string;
  course: string;
  requestedAt: string;
  status: "Pending" | "Approved" | "Declined";
}

export interface AuditEvent {
  id: string;
  action: string;
  detail: string;
  timestamp: string;
  actor: string;
}

export interface DirectoryUser {
  id: string;
  name: string;
  role: "Student" | "Faculty" | "Admin";
  batch: string;
  email: string;
  phone: string;
  status: "Active" | "Verified" | "Blocked";
}

export interface QuizQuestion {
  prompt: string;
  options: string[];
  correctIndex: number;
}

export interface QuizItem {
  id: string;
  title: string;
  course: string;
  questions: number;
  duration: string;
  score: string | null;
  status: "Available" | "Completed" | "Scheduled";
  questionsList: QuizQuestion[];
}

export interface CertificateItem {
  id: string;
  certCode: string;
  studentName: string;
  course: string;
  issuedOn: string;
  grade: string;
}

export interface PaymentItem {
  id: string;
  invoiceNo: string;
  studentName: string;
  description: string;
  amount: string;
  amountValue: number;
  date: string;
  method: string;
  status: "Paid" | "Pending" | "Refund Review" | "Refunded";
}

export interface StudyMaterialItem {
  id: string;
  title: string;
  course: string;
  format: string;
  size: string;
  updated: string;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  audience: string;
  body: string;
  postedAt: string;
}

export interface CmsSectionItem {
  id: string;
  section: string;
  summary: string;
  published: boolean;
}

export interface NotificationItem {
  id: string;
  role: RoleKey | "all";
  title: string;
  meta: string;
  unread: boolean;
}

export type SupportTicketStatus =
  | "Open"
  | "In Progress"
  | "Waiting for Response"
  | "Resolved"
  | "Closed";

export interface SupportTicketMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: RoleKey;
  message: string;
  timestamp: string;
}

export interface SupportTicketItem {
  id: string;
  ownerId?: string;
  studentEmail?: string;
  role: RoleKey;
  submittedBy: string;
  subject: string;
  message: string;
  createdAt: string;
  updatedAt?: string;
  status: SupportTicketStatus;
  adminNote?: string;
  internalNotes?: string;
  messages?: SupportTicketMessage[];
}

export interface PortalControlsData {
  studentPortalEnabled: boolean;
  facultyPortalEnabled: boolean;
  allowStudentSeatRequests: boolean;
  allowStudentUploads: boolean;
  allowFacultyCourseCreation: boolean;
  showPublicWebsiteLink: boolean;
  brandSubtitle: string;
  publicWebsiteUrl: string;
  supportEmail: string;
  supportPhone: string;
  campusAddress: string;
}

export interface StudentProfileData {
  name: string;
  email: string;
  phone: string;
  city: string;
  batch: string;
}

export interface FacultyProfileData {
  name: string;
  email: string;
  phone: string;
  designation: string;
  specializations: string;
  officeHours: string;
  campusLab: string;
}

export interface AdminProfileData {
  name: string;
  title: string;
}

export const DEFAULT_PORTAL_CONTROLS: PortalControlsData = {
  studentPortalEnabled: true,
  facultyPortalEnabled: true,
  allowStudentSeatRequests: true,
  allowStudentUploads: true,
  allowFacultyCourseCreation: true,
  showPublicWebsiteLink: true,
  brandSubtitle: "",
  publicWebsiteUrl: "/",
  supportEmail: "",
  supportPhone: "",
  campusAddress: "",
};

export const EMPTY_STUDENT_PROFILE: StudentProfileData = {
  name: "",
  email: "",
  phone: "",
  city: "",
  batch: "",
};

export const EMPTY_FACULTY_PROFILE: FacultyProfileData = {
  name: "",
  email: "",
  phone: "",
  designation: "",
  specializations: "",
  officeHours: "",
  campusLab: "",
};

export const EMPTY_ADMIN_PROFILE: AdminProfileData = {
  name: "",
  title: "",
};
