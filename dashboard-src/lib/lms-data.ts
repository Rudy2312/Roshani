export type RoleKey = "student" | "faculty" | "admin";

export interface CourseItem {
  id: string;
  slug?: string;
  title: string;
  category: string;
  subtitle: string;
  batch: string;
  instructor: string;
  duration?: string;
  coverImage?: string;
  topics?: string[];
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
  ownerId?: string;
  studentEmail?: string;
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
  ownerId?: string;
  studentEmail?: string;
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
  studentCode?: string;
  name: string;
  role: "Student" | "Faculty" | "Admin";
  batch: string;
  email: string;
  phone: string;
  status: "Active" | "Verified" | "Blocked";
  assignedCourseIds?: string[];
  assignedCourses?: string[];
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

export interface NotificationRecipient {
  recipientId?: string;
  recipientEmail?: string;
  recipientName?: string;
}

export interface NotificationItem {
  id: string;
  role: RoleKey | "all";
  title: string;
  meta: string;
  unread: boolean;
  recipientId?: string;
  recipientEmail?: string;
  recipientName?: string;
}

export function extractLegacyStudentRecipientName(title: string, meta: string): string {
  const cleanTitle = String(title || "").trim();
  const cleanMeta = String(meta || "").trim();
  if (!cleanTitle || !cleanMeta) return "";
  if (cleanTitle.startsWith("Assignment graded:")) {
    const m = /^(.+?)\s+scored\s+\d+/i.exec(cleanMeta);
    return m ? m[1].trim() : "";
  }
  if (cleanTitle.startsWith("Seat approved:")) {
    const m = /^(.+?)\s+enrolled$/i.exec(cleanMeta);
    return m ? m[1].trim() : "";
  }
  if (cleanTitle.startsWith("Enrolment declined:")) {
    return cleanMeta;
  }
  if (cleanTitle.startsWith("Certificate issued:")) {
    const m = /•\s*(.+)$/.exec(cleanMeta);
    return m ? m[1].trim() : "";
  }
  return "";
}

export function isStudentNotificationVisible(
  n: NotificationItem,
  student: { id?: string; email?: string; name?: string }
): boolean {
  if (!n || (n.role !== "student" && n.role !== "all")) return false;
  const recId = String(n.recipientId || "").trim();
  const recEmail = String(n.recipientEmail || "").trim().toLowerCase();
  const explicitRecName = String(n.recipientName || "").trim().toLowerCase();
  const recName =
    explicitRecName ||
    (!recId && !recEmail
      ? extractLegacyStudentRecipientName(n.title, n.meta).toLowerCase()
      : "");

  if (!recId && !recEmail && !recName) {
    return true; // Broadcast notification (lectures, assignments, quizzes, general)
  }

  const userId = String(student.id || "").trim();
  const userEmail = String(student.email || "").trim().toLowerCase();
  const userName = String(student.name || "").trim().toLowerCase();

  if (recId && userId) return recId === userId;
  if (recEmail && userEmail) return recEmail === userEmail;
  if (recId || recEmail) return false;
  return Boolean(userName && recName === userName);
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
  studentCode?: string;
  avatarDataUrl?: string;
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

export function normalizeCourseCategory(rawCategory?: string): string {
  const cat = String(rawCategory || "").trim();
  const low = cat.toLowerCase();
  if (low === "aec" || low.includes("architecture, engineering")) return "AEC";
  if (low === "pdm" || low.includes("product designing and manufacturing")) return "PDM";
  if (low === "professional" || low === "professional courses" || low === "special courses") {
    return "Professional";
  }
  return cat || "PDM";
}

const RAW_LANDING_COURSES: ReadonlyArray<[string, string, "AEC" | "PDM" | "Professional", string]> = [
  ["autocad", "Autodesk AutoCAD", "AEC", "2D drafting and 3D design for architectural and engineering drawings."],
  ["revit", "Revit Architecture / Structure / MEP", "AEC", "BIM modelling across architecture, structure and MEP disciplines."],
  ["tekla-structures", "Trimble Tekla Structures", "AEC", "Detailed structural steel and concrete modelling."],
  ["sketchup-pro", "Trimble SketchUp Pro", "AEC", "Fast 3D modelling for architecture and interiors."],
  ["rhinoceros", "Rhinoceros (Rhino)", "AEC", "Free-form NURBS modelling for design and architecture."],
  ["grasshopper", "Grasshopper", "AEC", "Visual programming for parametric and generative design in Rhino."],
  ["autolisp-programming", "AutoLISP Programming", "AEC", "Automating AutoCAD tasks and creating custom CAD commands."],
  ["microstation", "MicroStation", "AEC", "CAD software for infrastructure engineering and detailed 2D/3D design."],
  ["staad-pro", "STAAD.Pro", "AEC", "Structural analysis and design software for buildings, bridges and civil structures."],
  ["openroads-designer", "OpenRoads Designer", "AEC", "Civil infrastructure design for road and terrain modelling."],
  ["mxroad", "MXROAD", "AEC", "Highway alignment, earthworks and road corridor modelling."],
  ["smartplant-3d", "SmartPlant 3D (SP3D)", "AEC", "3D plant layout, piping, equipment and industrial facility modelling."],
  ["aveva-e3d", "AVEVA E3D", "AEC", "Advanced 3D plant design for equipment layout and piping projects."],
  ["aveva-pdms", "AVEVA PDMS", "AEC", "3D modelling of process plants, piping systems and industrial structures."],
  ["pds", "Plant Design System (PDS)", "AEC", "Developing 3D models of industrial facilities, piping and structural components."],
  ["lumion", "Lumion", "AEC", "Architectural visualization for realistic renders and animations."],
  ["enscape", "Enscape", "AEC", "Real-time architectural rendering and VR visualization."],
  ["vray", "V-Ray", "AEC", "Photorealistic architectural rendering, lighting and materials."],
  ["twinmotion", "Twinmotion", "AEC", "Real-time 3D visualization for architectural presentations."],
  ["d5-render", "D5 Render", "AEC", "Real-time rendering for architectural visualizations and animations."],
  ["autodesk-forma", "Autodesk Forma", "AEC", "Cloud-based site planning, conceptual building and environmental analysis."],
  ["autodesk-insight", "Autodesk Insight", "AEC", "Building energy and environmental performance analysis tools."],
  ["autodesk-navisworks-manage", "Autodesk Navisworks Manage", "AEC", "BIM coordination, clash detection and 4D construction simulation."],
  ["coreldraw", "CorelDRAW", "AEC", "Vector graphic design for technical illustrations and page layouts."],
  ["adobe-photoshop", "Adobe Photoshop", "AEC", "Image editing and post-production for architectural renders."],
  ["adobe-illustrator", "Adobe Illustrator", "AEC", "Vector graphics for diagrams, illustrations and presentation assets."],
  ["adobe-indesign", "Adobe InDesign", "AEC", "Multi-page layout and publishing for portfolios and technical reports."],
  ["3ds-max", "Autodesk 3ds Max", "AEC", "3D modelling, rendering and animation for architectural visualization."],
  ["autodesk-maya", "Autodesk Maya", "AEC", "3D modelling, animation and rendering for digital scenes."],
  ["autodesk-infraworks", "Autodesk InfraWorks", "AEC", "Infrastructure planning and 3D modelling for roads, bridges and cities."],
  ["autocad-map-3d", "AutoCAD Map 3D", "AEC", "GIS and mapping connecting CAD drawings with spatial data."],
  ["vr-using-trezi", "VR Using Trezi", "AEC", "Virtual reality design visualization and walkthrough collaboration."],
  ["autodesk-recap-pro", "Autodesk ReCap Pro", "AEC", "Reality capture for laser scans, point clouds and 3D models."],
  ["autodesk-raster-design", "Autodesk Raster Design", "AEC", "Raster image editing and vectorization integrated into CAD workflows."],
  ["catia", "CATIA", "PDM", "Advanced 3D CAD for complex product and mechanical design."],
  ["inventor-professional", "Autodesk Inventor Professional", "PDM", "Mechanical design, assemblies, sheet metal and engineering drawings."],
  ["ilogic-programming", "Programming with iLogic", "PDM", "Automate Inventor designs with rule-based programming."],
  ["fusion-360", "Autodesk Fusion 360", "PDM", "Cloud CAD for modelling, assemblies and product design."],
  ["autodesk-nastran", "Autodesk Nastran", "PDM", "Finite element analysis for strength, stress and vibration simulation."],
  ["reverse-engineering", "Reverse Engineering", "PDM", "3D scanning, point cloud processing and CAD reconstruction."],
  ["advanced-engineering-drawing-technology", "Advanced Engineering Drawing Technology", "PDM", "Technical documentation, GD&T and manufacturing drawings."],
  ["autodesk-mudbox", "Autodesk Mudbox", "PDM", "Digital sculpting and texture painting for 3D models."],
  ["autodesk-showcase", "Autodesk Showcase", "PDM", "Interactive product design reviews and visual presentations."],
  ["matlab", "MATLAB – MathWorks", "PDM", "Numerical computing, modelling and engineering simulation."],
  ["eplan-electric-p8", "EPLAN Electric P8", "PDM", "Electrical schematics, control panels and terminal documentation."],
  ["mastercam", "Mastercam", "PDM", "CAM software for CNC programming and toolpath generation."],
  ["vuforia-studio", "Vuforia Studio", "PDM", "Augmented reality platform for industrial and connected products."],
  ["unigraphics", "Unigraphics (UG)", "PDM", "CAD/CAM/CAE for mechanical design, assemblies and manufacturing."],
  ["creo-parametric", "Creo Parametric – PTC", "PDM", "Parametric 3D CAD for mechanical product design and assemblies."],
  ["siemens-nx", "Siemens NX", "PDM", "Integrated CAD/CAM/CAE platform for advanced product engineering."],
  ["ansys", "ANSYS", "PDM", "Engineering simulation for structural, thermal and CFD analysis."],
  ["solidworks", "SOLIDWORKS", "PDM", "3D CAD for mechanical design, assemblies and design validation."],
  ["solidedge", "Solid Edge", "PDM", "Mechanical CAD combining synchronous technology and parametric modelling."],
  ["nav-nirman", "Master Builder", "Professional", "Specialised engineering and construction course for practical project development."],
  ["rachnakar", "Creative Designer", "Professional", "Specialised training for creative design and engineering project development."],
  ["lakshya-nirman", "Solid Foundations", "Professional", "Specialised construction and engineering course focused on execution."],
  ["code-warrior", "Code Warrior", "Professional", "Specialised programming and coding course for problem-solving."],
  ["prayojanarthak-nirman", "Prayojanarthak Nirman", "Professional", "Specialised course for purposeful planning and construction project delivery."],
];

export const LANDING_COURSE_CATALOG: CourseItem[] = RAW_LANDING_COURSES.map(([slug, title, category, subtitle]) => ({
  id: `crs-${slug}`,
  title,
  category,
  subtitle,
  batch: `Batch ${new Date().getFullYear()}`,
  instructor: "Roshani Faculty",
  duration: "8 Weeks",
  learners: 0,
  progress: 0,
  status: "In Progress",
}));
