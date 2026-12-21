export type Language = 'vi' | 'ko';

export type DefaultVendorId =
  | 'KHV'
  | 'DAAL'
  | 'DREAM TECH'
  | 'KTECH'
  | 'HSTEC'
  | 'HOJEONG'
  | 'HOJEONG VINA';

export type VendorId = DefaultVendorId | (string & {});

export type PageId =
  | 'vendor-daily'
  | 'control-tower'
  | 'production'
  | 'eqm'
  | 'quality'
  | 'manpower'
  | 'material'
  | 'new-model'
  | 'kaizen'
  | 'reports'
  | 'ai-advisor'
  | 'workflow'
  | 'nhip-cau';

export type DepartmentId =
  | 'Production'
  | 'EQM'
  | 'Quality'
  | 'Manpower'
  | 'Material'
  | 'New Model';

export type OperationalStatus = 'ỔN ĐỊNH' | 'CẢNH BÁO' | 'RỦI RO';
export type SeverityLevel = 'Cao' | 'Trung bình' | 'Thấp';
export type DateRangePreset = 'today' | '7d' | '30d' | 'q4';
export type DataIngestionMode = 'manual' | 'hybrid' | 'api';
export type IngestionModuleId =
  | 'production'
  | 'eqm'
  | 'quality'
  | 'manpower'
  | 'material'
  | 'new-model';

export interface DataIngestionConfig {
  globalMode: DataIngestionMode;
  moduleOverrides: Partial<Record<IngestionModuleId, DataIngestionMode>>;
}

export type UserRole =
  | 'Central Group Admin'
  | 'EQM Department Lead'
  | 'Quality Assurance Lead'
  | 'Production Planner'
  | `Vendor Manager (${VendorId})`
  | `Line/QA Clerk (${VendorId})`;

export interface UserProfile {
  id: string;
  name: string;
  initials: string;
  email: string;
  role: UserRole;
  vendorScope: VendorId | 'ALL';
  departmentScope: DepartmentId | 'ALL';
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canApproveAI: boolean;
  active?: boolean;
}

export interface Vendor {
  id: VendorId;
  shortCode: string;
  name: string;
  factoryName: string;
  location: string;
  healthScore: number;
  status: OperationalStatus;
  linesCount: number;
  activeLines: number;
  stoppedLines: number;
  testLines: number;
  oee: number;
  plannedOutput: number;
  actualOutput: number;
  totalEquipment: number;
  runningEquipment: number;
  maintenanceEquipment: number;
  breakdownEquipment: number;
  setupEquipment: number;
  defectRate: number;
  ppm: number;
  manpowerPlanned: number;
  manpowerActual: number;
  materialReadiness: number;
  newModelProgress: number;
  director: string;
  integrationSource: 'VOMS PRO' | 'ETMS PRO' | 'GMES' | (string & {});
}

export interface ProductionLine {
  id: string;
  vendorId: VendorId;
  lineCode: string;
  modelName: string;
  status: 'Running' | 'Test / Setup' | 'Stopped';
  plannedQty: number;
  actualQty: number;
  oee: number;
  downtimeMinutes: number;
  shiftLeader: string;
  testRunYieldPct?: number;
  testRunVerdict?: 'Pending' | 'Pass' | 'Hold';
  varianceNote?: string;
  dailyLogs: { date: string; planned: number; actual: number; downtimeMin: number }[];
}

export interface EquipmentItem {
  id: string;
  machineCode: string;
  name: string;
  category: 'SMT Placer' | 'CNC Machining' | 'Reflow Oven' | 'AOI Inspection' | 'Auto Assembly' | 'Press / Molding';
  vendorId: VendorId;
  lineCode: string;
  status: 'Running' | 'Breakdown' | 'Maintenance' | 'Setup';
  availabilityPct: number;
  utilizationPct: number;
  lastPmDate: string;
  nextPmDate: string;
  pmStatus: 'Completed' | 'Upcoming' | 'Overdue';
  serialNumber: string;
  setupSteps?: boolean[];
}

export interface MaintenanceEvent {
  id: string;
  type: 'CM' | 'PM';
  machineId: string;
  machineCode: string;
  vendorId: VendorId;
  description: string;
  rootCause: string;
  technician: string;
  startTime: string;
  endTime: string;
  repairStatus: 'In Progress' | 'Waiting Spare Parts' | 'Completed' | 'Scheduled';
  downtimeHours: number;
  pmChecklist?: { label: string; koLabel?: string; checked: boolean }[];
  afterPhotoUrl?: string;
}

export interface MroSparePart {
  id: string;
  partCode: string;
  partName: string;
  vendorId: VendorId;
  requiredQty: number;
  availableQty: number;
  shortageQty: number;
  purchaseStatus: 'In Stock' | 'PO Issued' | 'In Transit' | 'Urgent Reorder';
  etaDate: string;
}

export interface EquipmentTransfer {
  id: string;
  machineCode: string;
  machineName: string;
  fromVendor: VendorId;
  toVendor: VendorId;
  reason: string;
  transferDate: string;
  status: 'Approved' | 'In Transit' | 'Completed';
}

export interface NcrRecord {
  id: string;
  vendorId: VendorId;
  lineCode: string;
  defectType: string;
  defectQty: number;
  severity: SeverityLevel;
  rootCause: string;
  correctiveAction: string;
  owner: string;
  deadline: string;
  status: 'Open' | 'Investigating' | 'Verified' | 'Closed';
  defectPhotoUrl?: string;
}

export interface CapaRecord {
  id: string;
  ncrId: string;
  vendorId: VendorId;
  title: string;
  preventiveAction: string;
  owner: string;
  dueDate: string;
  completionPct: number;
  status: 'In Progress' | 'Verification' | 'Completed' | 'Overdue';
}

export interface IsoComplianceRecord {
  id: string;
  vendorId: VendorId;
  standard: 'ISO 9001:2015' | 'ISO 14001:2015' | 'ISO 45001:2018' | 'IATF 16949';
  documentStatus: 'Valid' | 'Renewal Pending' | 'Action Required';
  expiryDate: string;
  auditStatus: 'Passed' | 'Minor NC' | 'Scheduled';
  nonComplianceCount: number;
  certificateNo?: string;
  certBody?: string;
  lastAuditDate?: string;
  certificateFile?: EvidenceFile;
}

export type AuditTemplateId = 'PROCESS_LINE' | 'ISO_SYSTEM' | 'ESD_EHS';

export type AuditItemResult = 'Pass' | 'Minor NC' | 'Major NC' | 'N/A';

export interface AuditChecksheetItem {
  id: string;
  clause: string;
  criterion: string;
  koCriterion?: string;
  result: AuditItemResult;
  finding?: string;
  evidencePhotoUrl?: string;
  linkedCapaId?: string;
}

export interface AuditChecksheet {
  id: string;
  vendorId: VendorId;
  isoRecordId?: string;
  templateId: AuditTemplateId;
  templateName: string;
  lineOrArea: string;
  auditor: string;
  auditDate: string;
  status: 'Draft' | 'Completed';
  items: AuditChecksheetItem[];
  scorePct: number;
  minorCount: number;
  majorCount: number;
  overallResult: 'Passed' | 'Minor NC' | 'Major NC';
  summaryNote?: string;
}

export interface ManpowerDeptBreakdown {
  vendorId: VendorId;
  department: string;
  planned: number;
  actual: number;
  shortage: number;
  skillCoveragePct: number;
  seniorityAvgMonths: number;
  weeklyPrevPlanned?: number;
  dayShiftActual?: number;
  nightShiftActual?: number;
  skillScores?: number[];
}

export interface SkillShortageRow {
  skill: string;
  shortageCount: number;
  affectedVendors: VendorId[];
  criticality: SeverityLevel;
}

export interface MaterialRecord {
  id: string;
  materialCode: string;
  materialName: string;
  vendorId: VendorId;
  demandQty: number;
  availableQty: number;
  shortageQty: number;
  unit: string;
  purchaseStatus: 'Sufficient' | 'PO Pending' | 'PO Approved' | 'Delayed';
  deliveryDate: string;
  supplier: string;
}

export type NewModelStageName =
  | '1. Machine Preparation'
  | '2. JIG Preparation'
  | '3. MRO Preparation'
  | '4. SET/PBA Preparation'
  | '5. Line Assembly'
  | '6. Test Run';

export interface NewModelStage {
  stage: NewModelStageName;
  plannedDeadline: string;
  actualCompletion: string;
  progressPct: number;
  responsiblePerson: string;
  status: 'Completed' | 'On Track' | 'Delayed' | 'At Risk';
}

export interface NewModelProject {
  id: string;
  projectCode: string;
  projectName: string;
  vendorId: VendorId;
  lineCode: string;
  blockName: string;
  overallStatus: 'On Schedule' | 'Acceleration Required' | 'Delayed' | 'Completed';
  deadline: string;
  prepSummary: {
    machinePct: number;
    jigPct: number;
    mroPct: number;
    setPbaPct: number;
  };
  stages: NewModelStage[];
  documents?: EvidenceFile[];
}

export interface IssueComment {
  id: string;
  author: string;
  role: string;
  timestamp: string;
  text: string;
}

export interface EvidenceFile {
  id: string;
  name: string;
  url: string;
  mimeType: string;
  uploadedAt: string;
  uploadedBy: string;
}

export interface IssueRecord {
  id: string;
  vendorId: VendorId;
  department: DepartmentId;
  title: string;
  description: string;
  severity: SeverityLevel;
  rootCause: string;
  action: string;
  owner: string;
  deadline: string;
  status: 'Đang xử lý' | 'Quá hạn' | 'Kế hoạch' | 'Đã giải quyết';
  escalated: boolean;
  openedAtIso?: string;
  slaHours?: number;
  autoEscalated?: boolean;
  history: { timestamp: string; actor: string; note: string }[];
  comments: IssueComment[];
  attachments: string[];
  evidenceFiles?: EvidenceFile[];
  koTitle?: string;
  koDescription?: string;
  koRootCause?: string;
  koAction?: string;
}

export interface NewsArticle {
  id: string;
  category: 'RỦI RO' | 'TÍCH CỰC' | 'CẢNH BÁO' | 'MODEL MỚI' | 'THIẾT BỊ' | 'CHẤT LƯỢNG' | 'VẬT TƯ';
  department: DepartmentId;
  vendorId: VendorId;
  headline: string;
  summary: string;
  fullText: string[];
  date: string;
  author: string;
  imageUrl?: string;
  linkedPage: PageId;
  publishStatus?: 'Published' | 'Pending Review' | 'Draft';
  sourceType?: 'Editorial' | 'Auto-Dispatch' | 'AI Brief' | 'Escalated Record';
  pinned?: boolean;
  koHeadline?: string;
  koSummary?: string;
  koFullText?: string[];
  koAuthor?: string;
}

export interface AiInsight {
  id: string;
  capabilityTag: string;
  title: string;
  affectedVendor: VendorId;
  department: DepartmentId;
  riskLevel: 'Cao' | 'Trung bình' | 'Thấp';
  verifiedFacts: string[];
  supportingData: string;
  predictionOrHypothesis: string;
  recommendedAction: string;
  responsiblePerson: string;
  deadline: string;
  approvalStatus: 'Pending Approval' | 'Approved' | 'Rejected' | 'Executed after Approval';
  reviewedBy?: string;
  reviewedAt?: string;
  actionType?: 'transfer-manpower' | 'transfer-equipment' | 'schedule-pm' | 'advance-capa';
  executionSummary?: string;
}

export interface AlertChannelSettings {
  emailRecipients: string;
  zaloOaEnabled: boolean;
  kakaoWorkEnabled: boolean;
  webhookUrl: string;
  dailyDigestTime: string;
  autoDispatchCritical: boolean;
}

export interface OutboundDispatchLog {
  id: string;
  channel: 'Email Digest' | 'Zalo OA' | 'KakaoWork' | 'Webhook';
  title: string;
  targetVendor: VendorId | 'ALL';
  recipient: string;
  timestamp: string;
  status: 'Delivered' | 'Simulated';
}

export interface NotificationItem {
  id: string;
  title: string;
  vendorId: VendorId;
  department: DepartmentId;
  severity: SeverityLevel;
  timestamp: string;
  read: boolean;
  targetPage: PageId;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  user: string;
  role: UserRole;
  action: string;
  target: string;
}

export interface ShiftHandoverRecord {
  id: string;
  vendorId: VendorId;
  date: string;
  shiftTransition: 'Day → Night' | 'Night → Day';
  outgoingLead: string;
  incomingLead: string;
  linesRunningSummary: string;
  openBreakdowns: string;
  pendingMroParts: string;
  qualityHolds: string;
  notes: string;
  status: 'Pending Sign-off' | 'Signed Off';
  signedOffAt?: string;
}

export interface CustomerOrderShipment {
  id: string;
  poNumber: string;
  customer: string;
  vendorId: VendorId;
  lineCode: string;
  modelName: string;
  orderQty: number;
  shippedQty: number;
  dueDate: string;
  status: 'On Track' | 'At Risk' | 'Delayed' | 'Shipped';
  otdPct: number;
}

export type KaizenCategory =
  | 'Cycle Time'
  | 'Quality / Yield'
  | 'Jig & EQM'
  | 'Material & Cost'
  | 'Manpower / Ergonomics';

export type KaizenStage =
  | 'Idea'
  | 'Pilot Test'
  | 'Verified'
  | 'Standardized'
  | 'Best Practice';

export interface KaizenReplication {
  vendorId: VendorId;
  targetLine: string;
  status: 'Recommended' | 'In Rollout' | 'Adopted' | 'N/A';
  assignedOwner: string;
  completedDate?: string;
  verifiedSavingsUsd?: number;
}

export interface KaizenProposal {
  id: string;
  vendorId: VendorId;
  lineCode: string;
  department: DepartmentId;
  category: KaizenCategory;
  title: string;
  problemBefore: string;
  solutionAfter: string;
  metricName: string;
  metricUnit: string;
  beforeValue: number;
  afterValue: number;
  lowerIsBetter: boolean;
  monthlySavingsUsd: number;
  manhoursSavedMonth: number;
  proposer: string;
  owner: string;
  submittedDate: string;
  targetDate: string;
  stage: KaizenStage;
  scores: {
    impact: number;
    feasibility: number;
    costEfficiency: number;
    scalability: number;
    totalScore: number;
  };
  isBestPractice: boolean;
  approvedBy?: string;
  approvedAt?: string;
  replications: KaizenReplication[];
  beforeImageUrl?: string;
  afterImageUrl?: string;
  evidenceFiles?: EvidenceFile[];
  koTitle?: string;
  koProblemBefore?: string;
  koSolutionAfter?: string;
  koMetricName?: string;
}

export type MagazineCategory =
  | 'hoat-dong-ket-noi'
  | 'guong-mat'
  | 'sinh-nhat'
  | 'vi-cong-dong'
  | 'van-hoa-an-toan'
  | 'khoanh-khac-dep'
  | 'chia-se-hoc-hoi'
  | 'su-kien-sap-toi';

export type MagazineTabId = 'trang-chu' | MagazineCategory;

export type MagazineArticleStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'REVIEWING'
  | 'APPROVED'
  | 'PUBLISHED'
  | 'REJECTED'
  | 'ARCHIVED';

export interface MagazineComment {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  vendorScope: VendorId | 'ALL';
  text: string;
  timestamp: string;
}

export interface MagazineArticle {
  id: string;
  title: string;
  summary: string;
  content: string[];
  category: MagazineCategory;
  vendorId: VendorId | 'ALL';
  authorId: string;
  authorName: string;
  authorRole: string;
  coverImage: string;
  galleryImages?: string[];
  publishedDate: string;
  scheduledDate?: string;
  status: MagazineArticleStatus;
  featured?: boolean;
  readTimeMin?: number;
  likes: string[];
  comments: MagazineComment[];
  reviewNote?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  tags?: string[];
  isDemo?: boolean;
  koTitle?: string;
  koSummary?: string;
}

export type MagazineEventCategory =
  | 'Thể thao'
  | 'Thiện nguyện'
  | 'Lễ hội & Gala'
  | 'Team Building'
  | 'Sinh nhật'
  | 'Văn hóa & Đào tạo';

export interface MagazineEvent {
  id: string;
  title: string;
  category: MagazineEventCategory;
  organizer: string;
  participatingVendors: VendorId[] | 'ALL';
  date: string;
  timeRange: string;
  location: string;
  description: string;
  coverImage: string;
  registrationDeadline: string;
  participantLimit: number;
  registeredUserIds: string[];
  registeredNames: string[];
  status: 'Open' | 'Closing Soon' | 'Full' | 'Completed';
  isDemo?: boolean;
}

export interface MagazineGalleryItem {
  id: string;
  albumName: string;
  eventId?: string;
  vendorId: VendorId | 'ALL';
  imageUrl: string;
  caption: string;
  uploadedBy: string;
  uploadDate: string;
  isDemo?: boolean;
}

export type RecognitionCategory =
  | 'Gương mặt tiêu biểu'
  | 'Nhân viên xuất sắc'
  | 'Tập thể xuất sắc'
  | 'Sáng kiến cải tiến'
  | 'Thành tích nổi bật';

export interface MagazineRecognition {
  id: string;
  category: RecognitionCategory;
  honoreeName: string;
  roleOrDept: string;
  vendorId: VendorId;
  period: string;
  achievement: string;
  photoUrl?: string;
  isSpotlight?: boolean;
  isDemo?: boolean;
}
