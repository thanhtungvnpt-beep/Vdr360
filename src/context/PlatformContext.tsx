import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  IMAGE_ASSETS,
  INITIAL_AI_INSIGHTS,
  INITIAL_ARTICLES,
  INITIAL_AUDIT_CHECKSHEETS,
  INITIAL_AUDIT_LOGS,
  INITIAL_CAPAS,
  INITIAL_EQUIPMENT,
  INITIAL_ISO,
  INITIAL_ISSUES,
  INITIAL_KAIZENS,
  INITIAL_LINES,
  INITIAL_MAINTENANCE_EVENTS,
  INITIAL_MANPOWER_DEPTS,
  INITIAL_MATERIALS,
  INITIAL_MRO_PARTS,
  INITIAL_NCRS,
  INITIAL_NEW_MODELS,
  INITIAL_NOTIFICATIONS,
  INITIAL_SHIFT_HANDOVERS,
  INITIAL_SHIPMENTS,
  INITIAL_SKILL_SHORTAGES,
  INITIAL_TRANSFERS,
  INITIAL_USERS,
  INITIAL_VENDORS,
} from '../data/demoData';
import {
  INITIAL_MAGAZINE_ARTICLES,
  INITIAL_MAGAZINE_EVENTS,
  INITIAL_MAGAZINE_GALLERY,
  INITIAL_MAGAZINE_RECOGNITIONS,
  migrateMagazineArticles,
  migrateMagazineEvents,
  migrateMagazineGallery,
  migrateMagazineRecognitions,
} from '../data/nhipCauData';
import {
  AiInsight,
  AlertChannelSettings,
  AuditChecksheet,
  AuditLogEntry,
  CapaRecord,
  CustomerOrderShipment,
  DataIngestionConfig,
  DataIngestionMode,
  DateRangePreset,
  EquipmentItem,
  EquipmentTransfer,
  EvidenceFile,
  IngestionModuleId,
  IsoComplianceRecord,
  IssueRecord,
  KaizenProposal,
  KaizenReplication,
  Language,
  MagazineArticle,
  MagazineArticleStatus,
  MagazineEvent,
  MagazineGalleryItem,
  MagazineRecognition,
  MaintenanceEvent,
  ManpowerDeptBreakdown,
  MaterialRecord,
  MroSparePart,
  NcrRecord,
  NewModelProject,
  NewsArticle,
  NotificationItem,
  OutboundDispatchLog,
  PageId,
  ProductionLine,
  ShiftHandoverRecord,
  SkillShortageRow,
  UserProfile,
  Vendor,
  VendorId,
} from '../types/platform';
import { recomputeVendorsFromOperations } from '../utils/kpiRollup';

const STORAGE_KEY = 'vendor360_demo_state_v4';
const LANG_STORAGE_KEY = 'vendor360_lang_v1';

const DEFAULT_ALERT_CHANNELS: AlertChannelSettings = {
  emailRecipients: 'board@outsourcing-group.vn, qa-lead@outsourcing-group.vn',
  zaloOaEnabled: true,
  kakaoWorkEnabled: true,
  webhookUrl: '',
  dailyDigestTime: '07:30',
  autoDispatchCritical: true,
};

const DEFAULT_INGESTION_CONFIG: DataIngestionConfig = {
  globalMode: 'hybrid',
  moduleOverrides: {},
};

function resolveModuleIngestionMode(
  config: DataIngestionConfig | undefined,
  moduleId: IngestionModuleId
): DataIngestionMode {
  const override = config?.moduleOverrides?.[moduleId];
  if (override === 'manual' || override === 'hybrid' || override === 'api') {
    return override;
  }
  const globalMode = config?.globalMode;
  if (globalMode === 'manual' || globalMode === 'hybrid' || globalMode === 'api') {
    return globalMode;
  }
  return 'hybrid';
}

const CSV_DATASET_TO_MODULE: Record<CsvImportDataset, IngestionModuleId> = {
  lines: 'production',
  eqm: 'eqm',
  quality: 'quality',
  manpower: 'manpower',
  materials: 'material',
  'new-model': 'new-model',
};

const INITIAL_DISPATCH_LOGS: OutboundDispatchLog[] = [
  {
    id: 'dsp-1',
    channel: 'Email Digest',
    title: 'VENDOR DAILY #018 — 07:30 Executive Morning Edition',
    targetVendor: 'ALL',
    recipient: 'board@outsourcing-group.vn',
    timestamp: '08 Dec 2026 07:30',
    status: 'Delivered',
  },
  {
    id: 'dsp-2',
    channel: 'KakaoWork',
    title: 'KTECH CNC-KTC-014 Breakdown & CNC ON3 Schedule Alert',
    targetVendor: 'KTECH',
    recipient: 'Korea HQ Ops Channel',
    timestamp: '08 Dec 2026 06:20',
    status: 'Delivered',
  },
];

export type CsvImportDataset = 'lines' | 'eqm' | 'quality' | 'manpower' | 'materials' | 'new-model';

export interface ServerAuthStatus {
  authConfigured: boolean;
  adminClaimed: boolean;
  envPasscodeActive: boolean;
  strictLoginGate: boolean;
  configuredUserIds: string[];
  disabledUserIds: string[];
  dynamicUsers: UserProfile[];
}

export interface ServerIntegrationStatus {
  geminiConfigured: boolean;
  smtpConfigured: boolean;
  zaloConfigured: boolean;
  kakaoConfigured: boolean;
  cron: {
    enabled: boolean;
    time: string;
    lastRunDate: string | null;
    lastRunAt: string | null;
  };
  connectedSseClients: number;
}

export type ConnectorSystemId = string;
export type ConnectorCategory = 'ERP' | 'MES' | 'WMS' | 'SPC / QMS' | 'CMMS' | 'Custom';

export interface ConnectorSystemStatus {
  id: ConnectorSystemId;
  label: string;
  category?: ConnectorCategory;
  isBuiltIn?: boolean;
  ingestPath: string;
  pullPath: string;
  keyConfigured: boolean;
  keyPrefix: string | null;
  pullUrlConfigured: boolean;
  pullHost?: string | null;
  lastIngestAt: string | null;
  lastVendorId: string | null;
  lastRecordCount: number;
  lastMode: 'push' | 'pull' | 'test' | null;
  lastSummary: string | null;
}

export interface ConnectorIngestLog {
  id: string;
  systemId: ConnectorSystemId;
  systemLabel: string;
  mode: 'push' | 'pull' | 'test';
  vendorId: string;
  appliedCount: number;
  timestamp: string;
  summary: string;
}

export interface ConnectorStatusPayload {
  systems: ConnectorSystemStatus[];
  ingestLogs: ConnectorIngestLog[];
}

export type AiProviderType = 'gemini' | 'openai' | 'anthropic' | 'deepseek' | 'openai-compatible';

export interface AiModelConfig {
  id: string;
  label: string;
  provider: AiProviderType;
  modelId: string;
  secretEnvVar: string;
  secretConfigured: boolean;
  baseHost?: string | null;
  isBuiltIn: boolean;
}

export interface AiModelsPayload {
  activeModelId: string;
  models: AiModelConfig[];
  availableSecretVars: { name: string; configured: boolean }[];
}

interface PersistedState {
  vendors: Vendor[];
  lines: ProductionLine[];
  equipment: EquipmentItem[];
  maintenanceEvents: MaintenanceEvent[];
  mroParts: MroSparePart[];
  transfers: EquipmentTransfer[];
  ncrs: NcrRecord[];
  capas: CapaRecord[];
  isoRecords: IsoComplianceRecord[];
  auditChecksheets: AuditChecksheet[];
  manpowerDepts: ManpowerDeptBreakdown[];
  skillShortages: SkillShortageRow[];
  materials: MaterialRecord[];
  newModels: NewModelProject[];
  issues: IssueRecord[];
  articles: NewsArticle[];
  aiInsights: AiInsight[];
  notifications: NotificationItem[];
  auditLogs: AuditLogEntry[];
  alertChannels: AlertChannelSettings;
  dispatchLogs: OutboundDispatchLog[];
  shipments: CustomerOrderShipment[];
  shiftHandovers: ShiftHandoverRecord[];
  kaizens: KaizenProposal[];
  magazineArticles: MagazineArticle[];
  magazineEvents: MagazineEvent[];
  magazineGallery: MagazineGalleryItem[];
  magazineRecognitions: MagazineRecognition[];
  ingestionConfig: DataIngestionConfig;
  currentUserId: string;
}

function getDefaultPersistedState(): PersistedState {
  return {
    vendors: INITIAL_VENDORS,
    lines: INITIAL_LINES,
    equipment: INITIAL_EQUIPMENT,
    maintenanceEvents: INITIAL_MAINTENANCE_EVENTS,
    mroParts: INITIAL_MRO_PARTS,
    transfers: INITIAL_TRANSFERS,
    ncrs: INITIAL_NCRS,
    capas: INITIAL_CAPAS,
    isoRecords: INITIAL_ISO,
    auditChecksheets: INITIAL_AUDIT_CHECKSHEETS,
    manpowerDepts: INITIAL_MANPOWER_DEPTS,
    skillShortages: INITIAL_SKILL_SHORTAGES,
    materials: INITIAL_MATERIALS,
    newModels: INITIAL_NEW_MODELS,
    issues: INITIAL_ISSUES,
    articles: INITIAL_ARTICLES,
    aiInsights: INITIAL_AI_INSIGHTS,
    notifications: INITIAL_NOTIFICATIONS,
    auditLogs: INITIAL_AUDIT_LOGS,
    alertChannels: DEFAULT_ALERT_CHANNELS,
    dispatchLogs: INITIAL_DISPATCH_LOGS,
    shipments: INITIAL_SHIPMENTS,
    shiftHandovers: INITIAL_SHIFT_HANDOVERS,
    kaizens: INITIAL_KAIZENS,
    magazineArticles: INITIAL_MAGAZINE_ARTICLES,
    magazineEvents: INITIAL_MAGAZINE_EVENTS,
    magazineGallery: INITIAL_MAGAZINE_GALLERY,
    magazineRecognitions: INITIAL_MAGAZINE_RECOGNITIONS,
    ingestionConfig: DEFAULT_INGESTION_CONFIG,
    currentUserId: INITIAL_USERS[0].id,
  };
}

function loadInitialState(): PersistedState {
  const defaults = getDefaultPersistedState();
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedState>;
        return {
          ...defaults,
          ...parsed,
          alertChannels: parsed.alertChannels || defaults.alertChannels,
          dispatchLogs: parsed.dispatchLogs || defaults.dispatchLogs,
          shipments: parsed.shipments || defaults.shipments,
          shiftHandovers: parsed.shiftHandovers || defaults.shiftHandovers,
          kaizens: parsed.kaizens || defaults.kaizens,
          magazineArticles: migrateMagazineArticles(parsed.magazineArticles),
          magazineEvents: migrateMagazineEvents(parsed.magazineEvents),
          magazineGallery: migrateMagazineGallery(parsed.magazineGallery),
          magazineRecognitions: migrateMagazineRecognitions(parsed.magazineRecognitions),
          auditChecksheets: parsed.auditChecksheets || defaults.auditChecksheets,
          ingestionConfig: parsed.ingestionConfig || defaults.ingestionConfig,
        };
      }
    } catch {
      // ignore corrupted storage
    }
  }
  return defaults;
}

interface PlatformContextValue extends PersistedState {
  language: Language;
  setLanguage: (lang: Language) => void;
  activePage: PageId;
  setActivePage: (page: PageId) => void;
  selectedVendorFilter: VendorId | 'ALL';
  setSelectedVendorFilter: (v: VendorId | 'ALL') => void;
  isVendorLocked: boolean;
  dateRange: DateRangePreset;
  setDateRange: (d: DateRangePreset) => void;
  briefingMode: boolean;
  setBriefingMode: (b: boolean) => void;
  activeArticle: NewsArticle | null;
  setActiveArticle: (a: NewsArticle | null) => void;
  inspectVendorId: VendorId | null;
  setInspectVendorId: (v: VendorId | null) => void;
  currentUser: UserProfile;
  users: UserProfile[];
  switchUser: (userId: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  // CRUD & Workflow Actions
  addIssue: (issue: Omit<IssueRecord, 'id' | 'history' | 'comments' | 'attachments' | 'escalated'>) => void;
  updateIssue: (id: string, patch: Partial<IssueRecord>) => void;
  deleteIssue: (id: string) => boolean;
  addIssueComment: (issueId: string, text: string) => void;
  escalateIssue: (issueId: string) => void;
  addMaintenanceEvent: (ev: Omit<MaintenanceEvent, 'id'>) => void;
  updateMaintenanceEvent: (id: string, patch: Partial<MaintenanceEvent>) => void;
  updateEquipment: (id: string, patch: Partial<EquipmentItem>) => void;
  updateMroPart: (id: string, patch: Partial<MroSparePart>) => void;
  addTransfer: (tr: Omit<EquipmentTransfer, 'id'>) => void;
  updateTransferStatus: (id: string, status: EquipmentTransfer['status']) => void;
  addNcr: (ncr: Omit<NcrRecord, 'id'>) => void;
  updateNcr: (id: string, patch: Partial<NcrRecord>) => void;
  deleteNcr: (id: string) => boolean;
  addCapa: (capa: Omit<CapaRecord, 'id'>) => void;
  updateCapa: (id: string, patch: Partial<CapaRecord>) => void;
  updateIsoRecord: (id: string, patch: Partial<IsoComplianceRecord>) => void;
  addAuditChecksheet: (
    sheet: Omit<AuditChecksheet, 'id' | 'scorePct' | 'minorCount' | 'majorCount' | 'overallResult'>
  ) => string;
  updateAuditChecksheet: (id: string, patch: Partial<AuditChecksheet>) => void;
  updateLineOutput: (
    lineId: string,
    actualQty: number,
    status: ProductionLine['status'],
    plannedQty?: number,
    meta?: {
      testRunYieldPct?: number;
      testRunVerdict?: ProductionLine['testRunVerdict'];
      varianceNote?: string;
    }
  ) => void;
  addProductionLine: (line: {
    vendorId: VendorId;
    lineCode: string;
    modelName: string;
    status: ProductionLine['status'];
    plannedQty: number;
    actualQty: number;
    downtimeMinutes?: number;
    shiftLeader?: string;
    varianceNote?: string;
  }) => { ok: boolean; id?: string; error?: string };
  updateProductionLine: (
    lineId: string,
    patch: Partial<
      Pick<
        ProductionLine,
        | 'vendorId'
        | 'lineCode'
        | 'modelName'
        | 'status'
        | 'plannedQty'
        | 'actualQty'
        | 'downtimeMinutes'
        | 'shiftLeader'
        | 'testRunYieldPct'
        | 'testRunVerdict'
        | 'varianceNote'
      >
    >
  ) => { ok: boolean; error?: string };
  deleteProductionLine: (lineId: string) => void;
  updateManpowerDept: (
    vendorId: VendorId,
    actual: number,
    patch?: {
      planned?: number;
      dayShiftActual?: number;
      nightShiftActual?: number;
      skillScores?: number[];
    }
  ) => void;
  updateMaterial: (id: string, patch: Partial<MaterialRecord>) => void;
  addMaterial: (mat: Omit<MaterialRecord, 'id'>) => void;
  addNewModelProject: (project: {
    projectCode: string;
    projectName: string;
    vendorId: VendorId;
    lineCode: string;
    blockName: string;
    deadline: string;
    owner: string;
  }) => void;
  updateNewModelStage: (
    projectId: string,
    stageIdx: number,
    progressPct: number,
    status: NewModelProject['stages'][number]['status']
  ) => void;
  updateNewModelDocuments: (projectId: string, documents: EvidenceFile[]) => void;
  reviewAiInsight: (id: string, decision: 'Approved' | 'Rejected' | 'Executed after Approval') => void;
  executeAiInsightAction: (id: string) => string;
  addAiInsight: (insight: AiInsight) => void;
  // Newsroom & Editorial Workflow
  isNewsComposerOpen: boolean;
  newsComposerPreset: Partial<NewsArticle> | null;
  openNewsComposer: (preset?: Partial<NewsArticle>) => void;
  closeNewsComposer: () => void;
  publishArticle: (
    article: Omit<NewsArticle, 'id' | 'date' | 'author'>,
    requestedStatus?: NewsArticle['publishStatus']
  ) => NewsArticle;
  updateArticle: (id: string, patch: Partial<NewsArticle>) => void;
  deleteArticle: (id: string) => boolean;
  generateAiMorningBrief: () => NewsArticle | null;
  // Multi-user Server Sync, SSE Realtime, Auth & Cron
  lastSyncedAt: string | null;
  syncStatus: 'idle' | 'syncing' | 'synced' | 'offline';
  sseConnected: boolean;
  authStatus: ServerAuthStatus;
  isAuthenticatedSession: boolean;
  authError: string | null;
  integrationStatus: ServerIntegrationStatus | null;
  getAuthHeaders: () => Record<string, string>;
  refreshAuthStatus: () => Promise<void>;
  claimAdminPassword: (password: string) => Promise<boolean>;
  loginWithPassword: (userId: string, password: string) => Promise<boolean>;
  provisionUserPassword: (userId: string, password: string) => Promise<boolean>;
  createDynamicUser: (payload: {
    name: string;
    email: string;
    tier: 'Vendor Manager' | 'Line/QA Clerk' | 'Department Lead';
    vendorId: VendorId;
    departmentScope: string;
    password: string;
  }) => Promise<UserProfile | null>;
  toggleUserActive: (userId: string, active: boolean) => Promise<boolean>;
  changeOwnPassword: (currentPassword: string, newPassword: string) => Promise<boolean>;
  setStrictLoginGate: (enabled: boolean) => Promise<boolean>;
  logoutSession: () => void;
  refreshIntegrationStatus: () => Promise<void>;
  connectorStatus: ConnectorStatusPayload | null;
  refreshConnectorStatus: () => Promise<void>;
  createConnectorSystem: (input: {
    label: string;
    id?: string;
    category?: ConnectorCategory;
    pullUrl?: string;
  }) => Promise<{ ok: boolean; system?: ConnectorSystemStatus; error?: string }>;
  deleteConnectorSystem: (
    systemId: ConnectorSystemId
  ) => Promise<{ ok: boolean; error?: string }>;
  generateConnectorKey: (
    systemId: ConnectorSystemId
  ) => Promise<{ ok: boolean; apiKey?: string; prefix?: string; error?: string }>;
  triggerConnectorPull: (
    systemId: ConnectorSystemId
  ) => Promise<{ ok: boolean; summary?: string; error?: string }>;
  simulateConnectorIngest: (
    systemId: ConnectorSystemId,
    vendorId?: VendorId
  ) => Promise<{ ok: boolean; summary?: string; error?: string }>;
  aiModelsState: AiModelsPayload | null;
  refreshAiModels: () => Promise<void>;
  addAiModel: (input: {
    label: string;
    provider: AiProviderType;
    modelId: string;
    secretEnvVar?: string;
    baseUrl?: string;
    setAsDefault?: boolean;
  }) => Promise<{ ok: boolean; model?: AiModelConfig; error?: string }>;
  removeAiModel: (id: string) => Promise<{ ok: boolean; error?: string }>;
  setActiveAiModel: (id: string) => Promise<{ ok: boolean; error?: string }>;
  runCronDigestNow: () => Promise<string | null>;
  updateCronSchedule: (enabled: boolean, time: string) => Promise<boolean>;
  syncFromServer: (tokenOverride?: string) => Promise<boolean>;
  pushToServer: () => Promise<boolean>;
  applyCsvImport: (dataset: CsvImportDataset, rows: Record<string, string>[]) => number;
  updateAlertChannels: (patch: Partial<AlertChannelSettings>) => void;
  dispatchOutboundAlert: (
    channel: OutboundDispatchLog['channel'],
    title: string,
    targetVendor: VendorId | 'ALL',
    summary?: string
  ) => Promise<OutboundDispatchLog>;
  // Shipments (PO / OTD), Shift Handover, SLA Auto-Escalation & Evidence Upload
  addShipment: (shipment: Omit<CustomerOrderShipment, 'id'>) => void;
  updateShipment: (id: string, patch: Partial<CustomerOrderShipment>) => void;
  addShiftHandover: (handover: Omit<ShiftHandoverRecord, 'id' | 'status'>) => void;
  signOffShiftHandover: (id: string) => void;
  runSlaAutoEscalation: () => number;
  uploadEvidenceFile: (file: File) => Promise<EvidenceFile>;
  // Kaizen / Continuous Improvement
  addKaizen: (
    proposal: Omit<
      KaizenProposal,
      'id' | 'submittedDate' | 'scores' | 'isBestPractice' | 'replications'
    >
  ) => void;
  updateKaizen: (id: string, patch: Partial<KaizenProposal>) => void;
  scoreAndCertifyKaizen: (
    id: string,
    scores: { impact: number; feasibility: number; costEfficiency: number; scalability: number },
    promoteBestPractice: boolean
  ) => void;
  assignKaizenReplication: (
    kaizenId: string,
    replication: Omit<KaizenReplication, 'completedDate'>
  ) => void;
  updateKaizenReplication: (
    kaizenId: string,
    vendorId: VendorId,
    patch: Partial<KaizenReplication>
  ) => void;
  deleteKaizen: (id: string) => boolean;
  addVendor: (input: {
    id: string;
    name: string;
    factoryName: string;
    location: string;
    director: string;
    integrationSource: Vendor['integrationSource'];
    manpowerPlanned: number;
    initialLineCode?: string;
    initialModelName?: string;
  }) => { ok: boolean; error?: string };
  removeVendor: (vendorId: VendorId) => { ok: boolean; error?: string };
  getModuleIngestionMode: (moduleId: IngestionModuleId) => DataIngestionMode;
  canManualInputForModule: (moduleId: IngestionModuleId) => boolean;
  updateGlobalIngestionMode: (mode: DataIngestionMode) => { ok: boolean; error?: string };
  setModuleIngestionMode: (
    moduleId: IngestionModuleId,
    mode: DataIngestionMode | 'inherit'
  ) => { ok: boolean; error?: string };
  // NHỊP CẦU OUTSOURCING Magazine Actions
  createMagazineArticle: (
    article: Omit<
      MagazineArticle,
      'id' | 'authorId' | 'authorName' | 'authorRole' | 'likes' | 'comments' | 'publishedDate'
    >
  ) => { ok: boolean; id?: string; error?: string };
  updateMagazineArticle: (
    id: string,
    patch: Partial<
      Pick<
        MagazineArticle,
        | 'title'
        | 'summary'
        | 'content'
        | 'category'
        | 'vendorId'
        | 'coverImage'
        | 'galleryImages'
        | 'featured'
        | 'scheduledDate'
        | 'tags'
        | 'reviewNote'
      >
    >
  ) => { ok: boolean; error?: string };
  transitionMagazineArticle: (
    id: string,
    nextStatus: MagazineArticleStatus,
    options?: { reviewNote?: string; scheduledDate?: string }
  ) => { ok: boolean; error?: string };
  deleteMagazineArticle: (id: string) => { ok: boolean; error?: string };
  toggleMagazineReaction: (articleId: string) => void;
  addMagazineComment: (articleId: string, text: string) => void;
  createMagazineEvent: (
    event: Omit<MagazineEvent, 'id' | 'registeredUserIds' | 'registeredNames'>
  ) => { ok: boolean; id?: string; error?: string };
  updateMagazineEvent: (
    id: string,
    patch: Partial<Omit<MagazineEvent, 'id'>>
  ) => { ok: boolean; error?: string };
  toggleEventRegistration: (eventId: string) => { ok: boolean; registered?: boolean; error?: string };
  addMagazineGalleryItem: (
    item: Omit<MagazineGalleryItem, 'id' | 'uploadedBy' | 'uploadDate'>
  ) => { ok: boolean; id?: string; error?: string };
  addMagazineRecognition: (
    rec: Omit<MagazineRecognition, 'id'>
  ) => { ok: boolean; id?: string; error?: string };
  resetDemoData: () => void;
}

const PlatformContext = createContext<PlatformContextValue | null>(null);

export const PlatformProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [language, setLanguageState] = useState<Language>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'ko' || saved === 'vi') return saved;
    }
    return 'vi';
  });
  const [activePage, setActivePage] = useState<PageId>('vendor-daily');
  const [selectedVendorFilter, setSelectedVendorFilterRaw] = useState<VendorId | 'ALL'>(() => {
    const initialUser =
      INITIAL_USERS.find((u) => u.id === loadInitialState().currentUserId) || INITIAL_USERS[0];
    return initialUser.vendorScope !== 'ALL' ? initialUser.vendorScope : 'ALL';
  });
  const [dateRange, setDateRange] = useState<DateRangePreset>('today');
  const [briefingMode, setBriefingMode] = useState(false);
  const [activeArticle, setActiveArticle] = useState<NewsArticle | null>(null);
  const [inspectVendorId, setInspectVendorIdRaw] = useState<VendorId | null>(null);
  const [isNewsComposerOpen, setIsNewsComposerOpen] = useState(false);
  const [newsComposerPreset, setNewsComposerPreset] = useState<Partial<NewsArticle> | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'offline'>('idle');
  const [sseConnected, setSseConnected] = useState(false);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const authTokenRef = useRef<string | null>(null);
  authTokenRef.current = authToken;
  const [authError, setAuthError] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<ServerAuthStatus>({
    authConfigured: false,
    adminClaimed: false,
    envPasscodeActive: false,
    strictLoginGate: false,
    configuredUserIds: [],
    disabledUserIds: [],
    dynamicUsers: [],
  });
  const [integrationStatus, setIntegrationStatus] = useState<ServerIntegrationStatus | null>(null);
  const [connectorStatus, setConnectorStatus] = useState<ConnectorStatusPayload | null>(null);
  const [aiModelsState, setAiModelsState] = useState<AiModelsPayload | null>(null);

  const skipNextBroadcastRef = useRef(false);
  const skipNextServerPushRef = useRef(false);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const clientIdRef = useRef<string>(
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `tab-${Math.random().toString(36).slice(2, 10)}`
  );

  const mergedUsers = useMemo(() => {
    const disabledSet = new Set(authStatus.disabledUserIds || []);
    const all = [...INITIAL_USERS, ...(authStatus.dynamicUsers || [])];
    return all.map((u) => ({
      ...u,
      active: !disabledSet.has(u.id),
    }));
  }, [authStatus.dynamicUsers, authStatus.disabledUserIds]);

  const currentUser =
    mergedUsers.find((u) => u.id === state.currentUserId) || mergedUsers[0];
  const isVendorLocked = currentUser.vendorScope !== 'ALL';

  const setSelectedVendorFilter = (v: VendorId | 'ALL') => {
    if (currentUser.vendorScope !== 'ALL') {
      setSelectedVendorFilterRaw(currentUser.vendorScope);
      return;
    }
    setSelectedVendorFilterRaw(v);
  };

  const setInspectVendorId = (v: VendorId | null) => {
    if (v && currentUser.vendorScope !== 'ALL' && v !== currentUser.vendorScope) {
      setInspectVendorIdRaw(currentUser.vendorScope);
      return;
    }
    setInspectVendorIdRaw(v);
  };

  // Real-time Dynamic Vendor KPI & Health Score Rollup
  const computedVendors = useMemo(
    () =>
      recomputeVendorsFromOperations(state.vendors, {
        lines: state.lines,
        equipment: state.equipment,
        ncrs: state.ncrs,
        manpowerDepts: state.manpowerDepts,
        materials: state.materials,
        newModels: state.newModels,
        issues: state.issues,
      }),
    [
      state.vendors,
      state.lines,
      state.equipment,
      state.ncrs,
      state.manpowerDepts,
      state.materials,
      state.newModels,
      state.issues,
    ]
  );

  const openNewsComposer = (preset?: Partial<NewsArticle>) => {
    if (!currentUser.canCreate) return;
    const scopedPreset =
      currentUser.vendorScope !== 'ALL'
        ? { ...preset, vendorId: currentUser.vendorScope }
        : preset;
    setNewsComposerPreset(scopedPreset || null);
    setIsNewsComposerOpen(true);
  };

  const closeNewsComposer = () => {
    setIsNewsComposerOpen(false);
    setNewsComposerPreset(null);
  };

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore
    }
  };

  const authHeaders = (tokenOverride?: string | null): Record<string, string> => {
    const t = tokenOverride !== undefined ? tokenOverride : authToken;
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (t) h.Authorization = `Bearer ${t}`;
    return h;
  };

  const refreshAuthStatus = async () => {
    try {
      const res = await fetch('/api/auth/status', {
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : undefined,
      });
      if (res.ok) {
        const data = await res.json();
        setAuthStatus({
          authConfigured: Boolean(data.authConfigured),
          adminClaimed: Boolean(data.adminClaimed),
          envPasscodeActive: Boolean(data.envPasscodeActive),
          strictLoginGate: Boolean(data.strictLoginGate),
          configuredUserIds: Array.isArray(data.configuredUserIds) ? data.configuredUserIds : [],
          disabledUserIds: Array.isArray(data.disabledUserIds) ? data.disabledUserIds : [],
          dynamicUsers: Array.isArray(data.dynamicUsers) ? data.dynamicUsers : [],
        });
      }
    } catch {
      // ignore offline
    }
  };

  const refreshIntegrationStatus = async () => {
    try {
      const res = await fetch('/api/integrations/status');
      if (res.ok) {
        const data = (await res.json()) as ServerIntegrationStatus;
        setIntegrationStatus(data);
      }
    } catch {
      // ignore
    }
  };

  const refreshConnectorStatus = async () => {
    try {
      const res = await fetch('/api/connectors/status', {
        headers: authTokenRef.current
          ? { Authorization: `Bearer ${authTokenRef.current}` }
          : undefined,
      });
      if (res.ok) {
        const data = (await res.json()) as ConnectorStatusPayload;
        setConnectorStatus(data);
      }
    } catch {
      // ignore
    }
  };

  const refreshAiModels = async () => {
    try {
      const res = await fetch('/api/ai-models', {
        headers: authTokenRef.current
          ? { Authorization: `Bearer ${authTokenRef.current}` }
          : undefined,
      });
      if (res.ok) {
        const data = (await res.json()) as AiModelsPayload;
        setAiModelsState(data);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    refreshAuthStatus();
    refreshIntegrationStatus();
    refreshConnectorStatus();
    refreshAiModels();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Multi-tab BroadcastChannel sync + Real-Time Cross-Device SSE Stream
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let ch: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      ch = new BroadcastChannel('vendor360_sync');
      channelRef.current = ch;
      ch.onmessage = (ev) => {
        if (ev.data?.type === 'STATE_SYNC' && ev.data?.payload) {
          skipNextBroadcastRef.current = true;
          skipNextServerPushRef.current = true;
          setState((prev) => {
            const incoming = ev.data.payload as Partial<PersistedState>;
            return {
              ...prev,
              ...incoming,
              magazineArticles: migrateMagazineArticles(
                incoming.magazineArticles || prev.magazineArticles
              ),
              magazineEvents: migrateMagazineEvents(
                incoming.magazineEvents || prev.magazineEvents
              ),
              magazineGallery: migrateMagazineGallery(
                incoming.magazineGallery || prev.magazineGallery
              ),
              magazineRecognitions: migrateMagazineRecognitions(
                incoming.magazineRecognitions || prev.magazineRecognitions
              ),
              ingestionConfig:
                incoming.ingestionConfig || prev.ingestionConfig || DEFAULT_INGESTION_CONFIG,
              currentUserId: prev.currentUserId,
            };
          });
        }
      };
    }

    let es: EventSource | null = null;
    if (typeof EventSource !== 'undefined') {
      es = new EventSource(`/api/events?clientId=${encodeURIComponent(clientIdRef.current)}`);
      es.addEventListener('init', () => {
        setSseConnected(true);
      });
      es.addEventListener('workspace_updated', (ev: MessageEvent) => {
        try {
          const data = JSON.parse(ev.data) as {
            clientId?: string | null;
            updatedAt?: string;
            requiresSync?: boolean;
            payload?: Partial<PersistedState>;
          };
          if (data.clientId && data.clientId === clientIdRef.current) return;
          if (data.payload) {
            skipNextBroadcastRef.current = true;
            skipNextServerPushRef.current = true;
            setState((prev) => ({
              ...prev,
              ...data.payload,
              magazineArticles: migrateMagazineArticles(
                data.payload?.magazineArticles || prev.magazineArticles
              ),
              magazineEvents: migrateMagazineEvents(
                data.payload?.magazineEvents || prev.magazineEvents
              ),
              magazineGallery: migrateMagazineGallery(
                data.payload?.magazineGallery || prev.magazineGallery
              ),
              magazineRecognitions: migrateMagazineRecognitions(
                data.payload?.magazineRecognitions || prev.magazineRecognitions
              ),
              ingestionConfig:
                data.payload?.ingestionConfig || prev.ingestionConfig || DEFAULT_INGESTION_CONFIG,
              currentUserId: prev.currentUserId,
            }));
            setLastSyncedAt(data.updatedAt || new Date().toISOString());
            setSyncStatus('synced');
          } else if (data.requiresSync) {
            const token = authTokenRef.current;
            if (token) {
              void fetch('/api/workspace', {
                headers: { Authorization: `Bearer ${token}` },
              })
                .then((r) => (r.ok ? r.json() : null))
                .then((srv) => {
                  if (srv?.exists && srv?.payload) {
                    skipNextBroadcastRef.current = true;
                    skipNextServerPushRef.current = true;
                    const srvPayload = srv.payload as Partial<PersistedState>;
                    setState((prev) => ({
                      ...prev,
                      ...srvPayload,
                      magazineArticles: migrateMagazineArticles(
                        srvPayload.magazineArticles || prev.magazineArticles
                      ),
                      magazineEvents: migrateMagazineEvents(
                        srvPayload.magazineEvents || prev.magazineEvents
                      ),
                      magazineGallery: migrateMagazineGallery(
                        srvPayload.magazineGallery || prev.magazineGallery
                      ),
                      magazineRecognitions: migrateMagazineRecognitions(
                        srvPayload.magazineRecognitions || prev.magazineRecognitions
                      ),
                      ingestionConfig:
                        srvPayload.ingestionConfig ||
                        prev.ingestionConfig ||
                        DEFAULT_INGESTION_CONFIG,
                      currentUserId: prev.currentUserId,
                    }));
                    setLastSyncedAt(srv.updatedAt || new Date().toISOString());
                    setSyncStatus('synced');
                  }
                })
                .catch(() => undefined);
            }
          }
        } catch {
          // ignore malformed SSE frame
        }
      });
      es.addEventListener('auth_updated', () => {
        void refreshAuthStatus();
      });
      es.addEventListener('connector_ingested', () => {
        void refreshConnectorStatus();
      });
      es.addEventListener('connectors_updated', () => {
        void refreshConnectorStatus();
      });
      es.addEventListener('ai_models_updated', () => {
        void refreshAiModels();
      });
      es.onerror = () => {
        setSseConnected(false);
      };
    }

    return () => {
      if (ch) {
        ch.close();
        channelRef.current = null;
      }
      if (es) {
        es.close();
        setSseConnected(false);
      }
    };
  }, []);

  // Persist locally & broadcast + debounced push to Express server store
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }

    if (skipNextBroadcastRef.current) {
      skipNextBroadcastRef.current = false;
    } else if (channelRef.current) {
      const { currentUserId: _ignore, ...sharedPayload } = state;
      channelRef.current.postMessage({ type: 'STATE_SYNC', payload: sharedPayload });
    }

    if (skipNextServerPushRef.current) {
      skipNextServerPushRef.current = false;
      return;
    }

    // If server auth is enabled and this browser session has not signed in yet, skip unauthenticated push
    if (authStatus.authConfigured && !authToken) {
      return;
    }

    const timer = window.setTimeout(async () => {
      try {
        const { currentUserId: _ignore, ...sharedPayload } = state;
        const res = await fetch('/api/workspace', {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({
            payload: sharedPayload,
            updatedBy: currentUser.name,
            clientId: clientIdRef.current,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          setLastSyncedAt(data.updatedAt || new Date().toISOString());
          setSyncStatus('synced');
        }
      } catch {
        setSyncStatus('offline');
      }
    }, 1000);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, currentUser.name, authToken, authStatus.authConfigured]);

  const syncFromServer = async (tokenOverride?: string): Promise<boolean> => {
    setSyncStatus('syncing');
    const activeToken = tokenOverride ?? authTokenRef.current;
    try {
      const res = await fetch('/api/workspace', {
        headers: activeToken ? { Authorization: `Bearer ${activeToken}` } : undefined,
      });
      if (!res.ok) {
        setSyncStatus('offline');
        return false;
      }
      const data = await res.json();
      if (data.exists && data.payload) {
        skipNextBroadcastRef.current = true;
        skipNextServerPushRef.current = true;
        const incoming = data.payload as Partial<PersistedState>;
        setState((prev) => ({
          ...prev,
          ...incoming,
          auditChecksheets: incoming.auditChecksheets || prev.auditChecksheets,
          magazineArticles: migrateMagazineArticles(
            incoming.magazineArticles || prev.magazineArticles
          ),
          magazineEvents: migrateMagazineEvents(incoming.magazineEvents || prev.magazineEvents),
          magazineGallery: migrateMagazineGallery(
            incoming.magazineGallery || prev.magazineGallery
          ),
          magazineRecognitions: migrateMagazineRecognitions(
            incoming.magazineRecognitions || prev.magazineRecognitions
          ),
          ingestionConfig:
            incoming.ingestionConfig || prev.ingestionConfig || DEFAULT_INGESTION_CONFIG,
          currentUserId: prev.currentUserId,
        }));
        setLastSyncedAt(data.updatedAt || new Date().toISOString());
      }
      setSyncStatus('synced');
      return true;
    } catch {
      setSyncStatus('offline');
      return false;
    }
  };

  const pushToServer = async (): Promise<boolean> => {
    setSyncStatus('syncing');
    try {
      const { currentUserId: _ignore, ...sharedPayload } = state;
      const res = await fetch('/api/workspace', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          payload: sharedPayload,
          updatedBy: currentUser.name,
          clientId: clientIdRef.current,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setLastSyncedAt(data.updatedAt || new Date().toISOString());
        setSyncStatus('synced');
        return true;
      }
      const errData = await res.json().catch(() => ({}));
      if (errData.error) setAuthError(errData.error);
      setSyncStatus('offline');
      return false;
    } catch {
      setSyncStatus('offline');
      return false;
    }
  };

  const claimAdminPassword = async (password: string): Promise<boolean> => {
    setAuthError(null);
    try {
      const res = await fetch('/api/auth/claim-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Failed to claim admin credentials.');
        return false;
      }
      setAuthToken(data.token);
      switchUser('u-admin');
      await refreshAuthStatus();
      return true;
    } catch {
      setAuthError('Cannot reach auth server.');
      return false;
    }
  };

  const loginWithPassword = async (userId: string, password: string): Promise<boolean> => {
    setAuthError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Login failed.');
        return false;
      }
      setAuthToken(data.token);
      switchUser(userId);
      await refreshAuthStatus();
      await syncFromServer(data.token);
      return true;
    } catch {
      setAuthError('Cannot reach auth server.');
      return false;
    }
  };

  const provisionUserPassword = async (userId: string, password: string): Promise<boolean> => {
    setAuthError(null);
    try {
      const res = await fetch('/api/auth/set-user-password', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ userId, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Failed to set password.');
        return false;
      }
      await refreshAuthStatus();
      return true;
    } catch {
      setAuthError('Cannot reach auth server.');
      return false;
    }
  };

  const createDynamicUser: PlatformContextValue['createDynamicUser'] = async (payload) => {
    setAuthError(null);
    try {
      const res = await fetch('/api/auth/users', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Failed to create user account.');
        return null;
      }
      await refreshAuthStatus();
      setState((prev) => ({
        ...prev,
        auditLogs: appendLog(prev, `Cấp tài khoản mới (${payload.vendorId})`, payload.name),
      }));
      return data.user as UserProfile;
    } catch {
      setAuthError('Cannot reach auth server.');
      return null;
    }
  };

  const toggleUserActive: PlatformContextValue['toggleUserActive'] = async (userId, active) => {
    setAuthError(null);
    try {
      const res = await fetch(`/api/auth/users/${encodeURIComponent(userId)}`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({ active }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Failed to update account status.');
        return false;
      }
      await refreshAuthStatus();
      setState((prev) => ({
        ...prev,
        auditLogs: appendLog(prev, active ? `Mở khóa tài khoản ${userId}` : `Khóa tài khoản ${userId}`, 'User Admin'),
      }));
      return true;
    } catch {
      setAuthError('Cannot reach auth server.');
      return false;
    }
  };

  const changeOwnPassword: PlatformContextValue['changeOwnPassword'] = async (
    currentPassword,
    newPassword
  ) => {
    setAuthError(null);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Failed to change password.');
        return false;
      }
      return true;
    } catch {
      setAuthError('Cannot reach auth server.');
      return false;
    }
  };

  const setStrictLoginGate: PlatformContextValue['setStrictLoginGate'] = async (enabled) => {
    setAuthError(null);
    try {
      const res = await fetch('/api/auth/settings', {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ strictLoginGate: enabled }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Failed to update Login Gate setting.');
        return false;
      }
      await refreshAuthStatus();
      return true;
    } catch {
      setAuthError('Cannot reach auth server.');
      return false;
    }
  };

  const logoutSession = () => {
    setAuthToken(null);
    setAuthError(null);
  };

  const createConnectorSystem: PlatformContextValue['createConnectorSystem'] = async (input) => {
    try {
      const res = await fetch('/api/connectors', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || 'Failed to add connector system.' };
      }
      await refreshConnectorStatus();
      return { ok: true, system: data.system };
    } catch {
      return { ok: false, error: 'Cannot reach server.' };
    }
  };

  const deleteConnectorSystem: PlatformContextValue['deleteConnectorSystem'] = async (
    systemId
  ) => {
    try {
      const res = await fetch(`/api/connectors/${encodeURIComponent(systemId)}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || 'Failed to remove connector system.' };
      }
      await refreshConnectorStatus();
      return { ok: true };
    } catch {
      return { ok: false, error: 'Cannot reach server.' };
    }
  };

  const generateConnectorKey: PlatformContextValue['generateConnectorKey'] = async (systemId) => {
    try {
      const res = await fetch(`/api/connectors/${encodeURIComponent(systemId)}/key`, {
        method: 'POST',
        headers: authHeaders(),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || 'Failed to generate API key.' };
      }
      await refreshConnectorStatus();
      return { ok: true, apiKey: data.apiKey, prefix: data.prefix };
    } catch {
      return { ok: false, error: 'Cannot reach server.' };
    }
  };

  const triggerConnectorPull: PlatformContextValue['triggerConnectorPull'] = async (systemId) => {
    try {
      await pushToServer();
      const res = await fetch(`/api/connectors/${encodeURIComponent(systemId)}/pull`, {
        method: 'POST',
        headers: authHeaders(),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || 'Pull failed.' };
      }
      await refreshConnectorStatus();
      await syncFromServer();
      return {
        ok: true,
        summary: `${data.system}: ${data.vendorId} (${data.appliedCount} records)`,
      };
    } catch {
      return { ok: false, error: 'Cannot reach server.' };
    }
  };

  const simulateConnectorIngest: PlatformContextValue['simulateConnectorIngest'] = async (
    systemId,
    vendorId
  ) => {
    try {
      await pushToServer();
      const res = await fetch(`/api/connectors/${encodeURIComponent(systemId)}/simulate-local`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(vendorId ? { vendorId } : {}),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || 'Simulation failed.' };
      }
      await refreshConnectorStatus();
      await syncFromServer();
      return {
        ok: true,
        summary: data.logEntry?.summary || `${data.system}: ${data.vendorId} (${data.appliedCount} records)`,
      };
    } catch {
      return { ok: false, error: 'Cannot reach server.' };
    }
  };

  const addAiModel: PlatformContextValue['addAiModel'] = async (input) => {
    try {
      const res = await fetch('/api/ai-models', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || 'Failed to add AI model.' };
      }
      await refreshAiModels();
      return { ok: true, model: data.model };
    } catch {
      return { ok: false, error: 'Cannot reach server.' };
    }
  };

  const removeAiModel: PlatformContextValue['removeAiModel'] = async (id) => {
    try {
      const res = await fetch(`/api/ai-models/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || 'Failed to remove AI model.' };
      }
      await refreshAiModels();
      return { ok: true };
    } catch {
      return { ok: false, error: 'Cannot reach server.' };
    }
  };

  const setActiveAiModel: PlatformContextValue['setActiveAiModel'] = async (id) => {
    try {
      const res = await fetch('/api/ai-models/active', {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ id }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || 'Failed to update default AI model.' };
      }
      await refreshAiModels();
      return { ok: true };
    } catch {
      return { ok: false, error: 'Cannot reach server.' };
    }
  };

  const runCronDigestNow = async (): Promise<string | null> => {
    try {
      const res = await fetch('/api/cron/run', {
        method: 'POST',
        headers: authHeaders(),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Cron execution rejected');
        return null;
      }
      await refreshIntegrationStatus();
      if (data.logEntry) {
        setState((prev) => ({
          ...prev,
          dispatchLogs: [data.logEntry, ...prev.dispatchLogs].slice(0, 30),
        }));
      }
      return data.detail || 'OK';
    } catch {
      return null;
    }
  };

  const updateCronSchedule = async (enabled: boolean, time: string): Promise<boolean> => {
    try {
      const res = await fetch('/api/cron/config', {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ enabled, time }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        if (d.error) setAuthError(d.error);
        return false;
      }
      await refreshIntegrationStatus();
      return true;
    } catch {
      return false;
    }
  };

  const appendLog = (prev: PersistedState, action: string, target: string): AuditLogEntry[] => {
    const entry: AuditLogEntry = {
      id: `log-${Date.now()}-${Math.floor(Math.random() * 100)}`,
      timestamp: '08 Dec 2026 ' + new Date().toTimeString().slice(0, 5),
      user: currentUser.name,
      role: currentUser.role,
      action,
      target,
    };
    return [entry, ...prev.auditLogs].slice(0, 60);
  };

  const switchUser = (userId: string) => {
    const targetUser = mergedUsers.find((u) => u.id === userId);
    if (targetUser && targetUser.active === false) return;
    setState((prev) => ({
      ...prev,
      currentUserId: userId,
    }));
    if (targetUser && targetUser.vendorScope !== 'ALL') {
      setSelectedVendorFilterRaw(targetUser.vendorScope);
      setInspectVendorIdRaw((prev) => (prev && prev !== targetUser.vendorScope ? null : prev));
      setActiveArticle((prev) => (prev && prev.vendorId !== targetUser.vendorScope ? null : prev));
    } else {
      setSelectedVendorFilterRaw('ALL');
    }
  };

  const markNotificationRead = (id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  };

  const markAllNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        currentUser.vendorScope === 'ALL' || n.vendorId === currentUser.vendorScope
          ? { ...n, read: true }
          : n
      ),
    }));
  };

  const addIssue: PlatformContextValue['addIssue'] = (issue) => {
    if (!currentUser.canCreate || !currentUser.canEdit) return;
    const effectiveVendor =
      currentUser.vendorScope !== 'ALL' ? currentUser.vendorScope : issue.vendorId;
    const canPublishDirect = currentUser.vendorScope === 'ALL' && currentUser.canCreate;

    setState((prev) => {
      const nextNum = prev.issues.length + 15;
      const slaHours = issue.severity === 'Cao' ? 4 : issue.severity === 'Trung bình' ? 12 : 24;
      const newIssue: IssueRecord = {
        ...issue,
        vendorId: effectiveVendor,
        id: `I-0${nextNum}`,
        escalated: false,
        openedAtIso: new Date().toISOString(),
        slaHours,
        history: [{ timestamp: '08 Dec 2026', actor: currentUser.name, note: 'Khởi tạo vấn đề mới' }],
        comments: [],
        attachments: [],
        evidenceFiles: [],
      };
      const autoArticle: NewsArticle | null =
        issue.severity === 'Cao'
          ? {
              id: `art-auto-${Date.now()}`,
              category: 'RỦI RO',
              department: issue.department,
              vendorId: effectiveVendor,
              headline: `[Auto-Dispatch] ${effectiveVendor}: ${issue.title}`,
              summary: `${issue.description} — Phụ trách: ${issue.owner} (Hạn: ${issue.deadline}).`,
              fullText: [
                `Hệ thống Control Tower tự động phát hành tin cảnh báo mức độ Cao cho sự cố ${newIssue.id} tại ${effectiveVendor} (${issue.department}).`,
                `Nguyên nhân sơ bộ: ${issue.rootCause}. Hành động triển khai: ${issue.action}.`,
              ],
              koHeadline: `[자동 속보] ${effectiveVendor}: ${issue.title}`,
              koSummary: `${issue.description} — 담당: ${issue.owner} (기한: ${issue.deadline})`,
              koFullText: [
                `관제탑 시스템이 ${effectiveVendor}(${issue.department})의 긴급 이슈 ${newIssue.id}에 대해 자동 경보 기사를 발행했습니다.`,
                `원인: ${issue.rootCause} / 조치: ${issue.action}`,
              ],
              date: '08 Dec 2026',
              author: 'Control Tower Auto-Feed',
              koAuthor: '관제탑 자동 피드',
              imageUrl: IMAGE_ASSETS.heroSmt,
              linkedPage: 'control-tower',
              publishStatus: canPublishDirect ? 'Published' : 'Pending Review',
              sourceType: 'Auto-Dispatch',
            }
          : null;

      const autoDispatchLog: OutboundDispatchLog | null =
        issue.severity === 'Cao' && prev.alertChannels.autoDispatchCritical
          ? {
              id: `dsp-${Date.now()}`,
              channel: prev.alertChannels.kakaoWorkEnabled ? 'KakaoWork' : 'Zalo OA',
              title: `Auto Alert ${newIssue.id}: ${issue.title}`,
              targetVendor: effectiveVendor,
              recipient: prev.alertChannels.kakaoWorkEnabled ? 'Korea HQ Ops' : 'VN Ops Zalo Group',
              timestamp: '08 Dec 2026 ' + new Date().toTimeString().slice(0, 5),
              status: 'Simulated',
            }
          : null;

      return {
        ...prev,
        issues: [newIssue, ...prev.issues],
        articles: autoArticle ? [autoArticle, ...prev.articles] : prev.articles,
        dispatchLogs: autoDispatchLog ? [autoDispatchLog, ...prev.dispatchLogs] : prev.dispatchLogs,
        auditLogs: appendLog(prev, `Tạo vấn đề ${newIssue.id}`, `${effectiveVendor} · ${issue.department}`),
      };
    });
  };

  const updateIssue: PlatformContextValue['updateIssue'] = (id, patch) => {
    if (!currentUser.canEdit) return;
    const canApproveClosure = currentUser.canCreate && currentUser.canEdit;

    setState((prev) => {
      const target = prev.issues.find((item) => item.id === id);
      if (!target) return prev;
      if (currentUser.vendorScope !== 'ALL' && target.vendorId !== currentUser.vendorScope) {
        return prev;
      }

      const safeStatus =
        !canApproveClosure && patch.status === 'Đã giải quyết'
          ? target.status
          : patch.status ?? target.status;

      const { vendorId: _ignoreVendor, ...restPatch } = patch;
      return {
        ...prev,
        issues: prev.issues.map((item) =>
          item.id === id
            ? {
                ...item,
                ...restPatch,
                vendorId: target.vendorId,
                status: safeStatus,
                history: [
                  { timestamp: '08 Dec 2026', actor: currentUser.name, note: `Cập nhật trạng thái: ${safeStatus}` },
                  ...item.history,
                ],
              }
            : item
        ),
        auditLogs: appendLog(prev, `Cập nhật ${id}`, safeStatus || 'Chi tiết vấn đề'),
      };
    });
  };

  const deleteIssue = (id: string): boolean => {
    if (!currentUser.canDelete) return false;
    const target = state.issues.find((i) => i.id === id);
    if (!target) return false;
    if (currentUser.vendorScope !== 'ALL' && target.vendorId !== currentUser.vendorScope) {
      return false;
    }
    setState((prev) => ({
      ...prev,
      issues: prev.issues.filter((item) => item.id !== id),
      auditLogs: appendLog(prev, `Xóa vấn đề ${id}`, 'Control Tower'),
    }));
    return true;
  };

  const addIssueComment = (issueId: string, text: string) => {
    if (!text.trim() || !currentUser.canEdit) return;
    setState((prev) => {
      const target = prev.issues.find((i) => i.id === issueId);
      if (!target) return prev;
      if (currentUser.vendorScope !== 'ALL' && target.vendorId !== currentUser.vendorScope) {
        return prev;
      }
      return {
        ...prev,
        issues: prev.issues.map((item) =>
          item.id === issueId
            ? {
                ...item,
                comments: [
                  ...item.comments,
                  {
                    id: `c-${Date.now()}`,
                    author: currentUser.name,
                    role: currentUser.role,
                    timestamp: '08 Dec ' + new Date().toTimeString().slice(0, 5),
                    text: text.trim(),
                  },
                ],
              }
            : item
        ),
        auditLogs: appendLog(prev, `Bình luận trên ${issueId}`, 'Issue Tracker'),
      };
    });
  };

  const escalateIssue = (issueId: string) => {
    if (!currentUser.canCreate || !currentUser.canEdit) return;
    const canPublishDirect = currentUser.vendorScope === 'ALL' && currentUser.canCreate;

    setState((prev) => {
      const target = prev.issues.find((i) => i.id === issueId);
      if (!target) return prev;
      if (currentUser.vendorScope !== 'ALL' && target.vendorId !== currentUser.vendorScope) {
        return prev;
      }

      const autoArticle: NewsArticle = {
        id: `art-esc-${Date.now()}`,
        category: 'RỦI RO',
        department: target.department,
        vendorId: target.vendorId,
        headline: `KHẨN CẤP (${target.vendorId}): Chuyển cấp ${target.id} — ${target.title}`,
        summary: `Sự cố được ${currentUser.name} chuyển cấp lên Ban Điều Hành Group. Hành động: ${target.action}`,
        fullText: [
          `Vào lúc ${new Date().toTimeString().slice(0, 5)} ngày 08/12/2026, sự cố ${target.id} tại ${target.vendorId} đã được kích hoạt quy trình Escalation khẩn cấp lên Ban Điều Hành Outsourcing Group.`,
          `Mô tả hiện trường: ${target.description}. Nguyên nhân gốc: ${target.rootCause}.`,
          `Phương án xử lý đang áp dụng: ${target.action} (Phụ trách: ${target.owner}, Deadline: ${target.deadline}).`,
        ],
        koHeadline: `[긴급 에스컬레이션] ${target.vendorId}: ${target.id} — ${target.title}`,
        koSummary: `${currentUser.name}님이 그룹 경영진으로 긴급 에스컬레이션했습니다. 조치: ${target.action}`,
        koFullText: [
          `2026년 12월 8일 ${new Date().toTimeString().slice(0, 5)}, ${target.vendorId}의 ${target.id} 이슈가 그룹 경영진 긴급 에스컬레이션 절차로 상정되었습니다.`,
          `현장 내용: ${target.description} / 근본 원인: ${target.rootCause}`,
          `시정 조치: ${target.action} (담당: ${target.owner}, 기한: ${target.deadline})`,
        ],
        date: '08 Dec 2026',
        author: 'Control Tower Escalation',
        koAuthor: '관제탑 에스컬레이션',
        imageUrl: IMAGE_ASSETS.heroSmt,
        linkedPage: 'control-tower',
        publishStatus: canPublishDirect ? 'Published' : 'Pending Review',
        sourceType: 'Auto-Dispatch',
        pinned: canPublishDirect,
      };

      const autoLog: OutboundDispatchLog | null = prev.alertChannels.autoDispatchCritical
        ? {
            id: `dsp-esc-${Date.now()}`,
            channel: prev.alertChannels.zaloOaEnabled ? 'Zalo OA' : 'Email Digest',
            title: `ESCALATED ${target.id} (${target.vendorId}): ${target.title}`,
            targetVendor: target.vendorId,
            recipient: prev.alertChannels.zaloOaEnabled
              ? 'VN Factory Directors'
              : prev.alertChannels.emailRecipients,
            timestamp: '08 Dec 2026 ' + new Date().toTimeString().slice(0, 5),
            status: 'Simulated',
          }
        : null;

      return {
        ...prev,
        issues: prev.issues.map((item) =>
          item.id === issueId
            ? {
                ...item,
                escalated: true,
                severity: 'Cao',
                history: [
                  { timestamp: '08 Dec 2026', actor: currentUser.name, note: 'Chuyển cấp xử lý khẩn cấp lên Ban Điều Hành Group' },
                  ...item.history,
                ],
              }
            : item
        ),
        articles: [autoArticle, ...prev.articles],
        dispatchLogs: autoLog ? [autoLog, ...prev.dispatchLogs] : prev.dispatchLogs,
        notifications: [
          {
            id: `n-esc-${Date.now()}`,
            title: `Escalation ${target.id} (${target.vendorId}): ${target.title}`,
            vendorId: target.vendorId,
            department: target.department,
            severity: 'Cao',
            timestamp: 'Vừa xong',
            read: false,
            targetPage: 'control-tower',
          },
          ...prev.notifications,
        ],
        auditLogs: appendLog(prev, `Chuyển cấp (Escalate) ${issueId}`, 'Control Tower'),
      };
    });
  };

  const cascadeEquipmentToLines = (
    prevLines: ProductionLine[],
    nextEquipment: EquipmentItem[],
    changedEq: EquipmentItem | undefined,
    opts: { canApproveEqm: boolean; ticketId?: string }
  ): ProductionLine[] => {
    if (!changedEq || !changedEq.lineCode) return prevLines;
    if (changedEq.status === 'Breakdown') {
      return prevLines.map((l) => {
        if (l.vendorId !== changedEq.vendorId || l.lineCode !== changedEq.lineCode) return l;
        const nextOee = Math.max(40, Math.round((l.actualQty / Math.max(1, l.plannedQty)) * 80));
        return {
          ...l,
          status: 'Stopped' as const,
          oee: nextOee,
          varianceNote: `[EQM Auto] Dừng Line do sự cố thiết bị ${changedEq.machineCode}${opts.ticketId ? ` (${opts.ticketId})` : ''}`,
        };
      });
    }
    if (changedEq.status === 'Running') {
      const stillBroken = nextEquipment.some(
        (eq) =>
          eq.id !== changedEq.id &&
          eq.vendorId === changedEq.vendorId &&
          eq.lineCode === changedEq.lineCode &&
          eq.status === 'Breakdown'
      );
      if (stillBroken) return prevLines;
      return prevLines.map((l) => {
        if (l.vendorId !== changedEq.vendorId || l.lineCode !== changedEq.lineCode) return l;
        if (l.status !== 'Stopped' || !l.varianceNote?.startsWith('[EQM Auto]')) return l;
        if (!opts.canApproveEqm) {
          return {
            ...l,
            varianceNote: `[EQM Auto] Thiết bị ${changedEq.machineCode} đã sửa xong — chờ Manager mở lại Running`,
          };
        }
        const nextOee = Math.min(99, Math.round((l.actualQty / Math.max(1, l.plannedQty)) * 100));
        return {
          ...l,
          status: 'Running' as const,
          oee: nextOee,
          varianceNote: `[EQM Auto] ${changedEq.machineCode} đã khắc phục xong — Line chạy lại`,
        };
      });
    }
    return prevLines;
  };

  const addMaintenanceEvent: PlatformContextValue['addMaintenanceEvent'] = (ev) => {
    if (!currentUser.canEdit) return;
    if (currentUser.vendorScope !== 'ALL' && ev.vendorId !== currentUser.vendorScope) return;
    if (ev.type === 'PM' && !(currentUser.canCreate && currentUser.canEdit)) return;

    setState((prev) => {
      const id = `${ev.type}-${2050 + prev.maintenanceEvents.length}`;
      const autoArticle: NewsArticle | null =
        ev.type === 'CM'
          ? {
              id: `art-cm-${Date.now()}`,
              category: 'THIẾT BỊ',
              department: 'EQM',
              vendorId: ev.vendorId,
              headline: `Cảnh báo EQM (${ev.vendorId}): Sự cố thiết bị ${ev.machineCode} (${id})`,
              summary: `${ev.description} — Kỹ thuật viên ${ev.technician} đang xử lý.`,
              fullText: [
                `Hệ thống ETMS PRO ghi nhận phiếu sửa chữa khẩn cấp ${id} cho thiết bị ${ev.machineCode} tại ${ev.vendorId}.`,
                `Mô tả lỗi: ${ev.description}. Nguyên nhân dự kiến: ${ev.rootCause}. Trạng thái: ${ev.repairStatus}.`,
              ],
              koHeadline: `[설비 속보] ${ev.vendorId}: ${ev.machineCode} 고장 발생 (${id})`,
              koSummary: `${ev.description} — 담당 엔지니어 ${ev.technician} 조치 중`,
              koFullText: [
                `ETMS PRO 시스템이 ${ev.vendorId} 공장의 ${ev.machineCode} 설비 긴급 보전 티켓(${id})을 접수했습니다.`,
                `고장 내용: ${ev.description} / 추정 원인: ${ev.rootCause}`,
              ],
              date: '08 Dec 2026',
              author: 'ETMS PRO Auto-Dispatch',
              koAuthor: 'ETMS PRO 자동 속보',
              imageUrl: IMAGE_ASSETS.eqmCnc,
              linkedPage: 'eqm',
              publishStatus:
                currentUser.vendorScope === 'ALL' && currentUser.canCreate
                  ? 'Published'
                  : 'Pending Review',
              sourceType: 'Auto-Dispatch',
            }
          : null;

      const nextEqm =
        ev.type === 'CM'
          ? prev.equipment.map((eq) =>
              eq.id === ev.machineId ? { ...eq, status: 'Breakdown' as const } : eq
            )
          : ev.type === 'PM'
            ? prev.equipment.map((eq) =>
                eq.id === ev.machineId && eq.pmStatus !== 'Overdue'
                  ? { ...eq, pmStatus: 'Upcoming' as const }
                  : eq
              )
            : prev.equipment;
      const changedEq = nextEqm.find((eq) => eq.id === ev.machineId);
      const nextLines =
        ev.type === 'CM'
          ? cascadeEquipmentToLines(prev.lines, nextEqm, changedEq, {
              canApproveEqm: currentUser.canCreate && currentUser.canEdit,
              ticketId: id,
            })
          : prev.lines;

      return {
        ...prev,
        maintenanceEvents: [{ ...ev, id }, ...prev.maintenanceEvents],
        equipment: nextEqm,
        lines: nextLines,
        articles: autoArticle ? [autoArticle, ...prev.articles] : prev.articles,
        auditLogs: appendLog(prev, `Tạo phiếu ${id}`, `${ev.vendorId} · ${ev.machineCode}`),
      };
    });
  };

  const updateMaintenanceEvent: PlatformContextValue['updateMaintenanceEvent'] = (id, patch) => {
    if (!currentUser.canEdit) return;
    const canApproveEqm = currentUser.canCreate && currentUser.canEdit;

    setState((prev) => {
      const targetEv = prev.maintenanceEvents.find((m) => m.id === id);
      if (!targetEv) return prev;
      if (currentUser.vendorScope !== 'ALL' && targetEv.vendorId !== currentUser.vendorScope) {
        return prev;
      }

      const safePatch: Partial<MaintenanceEvent> =
        !canApproveEqm && patch.repairStatus === 'Completed'
          ? { ...patch, repairStatus: targetEv.repairStatus }
          : patch;

      const isCompleting = safePatch.repairStatus === 'Completed';
      const nextEqm = isCompleting
        ? prev.equipment.map((eq) => {
            if (eq.id !== targetEv.machineId) return eq;
            if (targetEv.type === 'PM') {
              return {
                ...eq,
                status: 'Running' as const,
                pmStatus: 'Completed' as const,
                lastPmDate: '2026-12-08',
              };
            }
            return { ...eq, status: 'Running' as const };
          })
        : prev.equipment;
      const changedEq = isCompleting ? nextEqm.find((eq) => eq.id === targetEv.machineId) : undefined;
      const nextLines = cascadeEquipmentToLines(prev.lines, nextEqm, changedEq, { canApproveEqm });

      return {
        ...prev,
        maintenanceEvents: prev.maintenanceEvents.map((m) =>
          m.id === id ? { ...m, ...safePatch } : m
        ),
        equipment: nextEqm,
        lines: nextLines,
        auditLogs: appendLog(prev, `Cập nhật bảo trì ${id}`, safePatch.repairStatus || 'EQM'),
      };
    });
  };

  const updateEquipment: PlatformContextValue['updateEquipment'] = (id, patch) => {
    if (!currentUser.canEdit) return;
    const canApproveEqm = currentUser.canCreate && currentUser.canEdit;

    setState((prev) => {
      const target = prev.equipment.find((eq) => eq.id === id);
      if (!target) return prev;
      if (currentUser.vendorScope !== 'ALL' && target.vendorId !== currentUser.vendorScope) {
        return prev;
      }
      if (!canApproveEqm && (patch.pmStatus === 'Completed' || patch.status === 'Running')) {
        return prev;
      }
      const nextEqm = prev.equipment.map((eq) => (eq.id === id ? { ...eq, ...patch } : eq));
      const changedEq = nextEqm.find((eq) => eq.id === id);
      const nextLines =
        patch.status !== undefined
          ? cascadeEquipmentToLines(prev.lines, nextEqm, changedEq, { canApproveEqm })
          : prev.lines;
      return {
        ...prev,
        equipment: nextEqm,
        lines: nextLines,
        auditLogs: appendLog(prev, `Cập nhật thiết bị ${id}`, patch.status || patch.pmStatus || 'EQM'),
      };
    });
  };

  const updateMroPart: PlatformContextValue['updateMroPart'] = (id, patch) => {
    if (!currentUser.canEdit) return;
    setState((prev) => {
      const target = prev.mroParts.find((p) => p.id === id);
      if (!target) return prev;
      if (currentUser.vendorScope !== 'ALL' && target.vendorId !== currentUser.vendorScope) {
        return prev;
      }
      return {
        ...prev,
        mroParts: prev.mroParts.map((p) => {
          if (p.id !== id) return p;
          const nextAvail = Math.max(0, Math.round(patch.availableQty ?? p.availableQty));
          const shortageQty = Math.max(0, p.requiredQty - nextAvail);
          const autoPurchaseStatus =
            patch.purchaseStatus ??
            (patch.availableQty !== undefined && shortageQty === 0 ? 'In Stock' : p.purchaseStatus);
          return {
            ...p,
            ...patch,
            availableQty: nextAvail,
            shortageQty,
            purchaseStatus: autoPurchaseStatus,
          };
        }),
        auditLogs: appendLog(
          prev,
          `Cập nhật MRO ${id}`,
          patch.availableQty !== undefined
            ? `Tồn kho: ${patch.availableQty}`
            : patch.purchaseStatus || 'Kho phụ tùng'
        ),
      };
    });
  };

  const canManageEqmTransfer = () =>
    currentUser.role === 'Central Group Admin' ||
    currentUser.role === 'EQM Department Lead' ||
    (currentUser.vendorScope === 'ALL' && currentUser.canApproveAI);

  const addTransfer: PlatformContextValue['addTransfer'] = (tr) => {
    if (!canManageEqmTransfer()) return;
    setState((prev) => ({
      ...prev,
      transfers: [{ ...tr, id: `TRF-${303 + prev.transfers.length}` }, ...prev.transfers],
      auditLogs: appendLog(prev, `Lệnh điều chuyển ${tr.machineCode}`, `${tr.fromVendor} -> ${tr.toVendor}`),
    }));
  };

  const updateTransferStatus: PlatformContextValue['updateTransferStatus'] = (id, status) => {
    if (!canManageEqmTransfer()) return;
    setState((prev) => {
      const targetTr = prev.transfers.find((tr) => tr.id === id);
      if (!targetTr) return prev;
      const isCompleting = status === 'Completed' && targetTr.status !== 'Completed';
      let nextEquipment = prev.equipment;
      let nextLines = prev.lines;
      let logDetail: string = status;

      if (isCompleting) {
        const destLine =
          prev.lines.find((l) => l.vendorId === targetTr.toVendor)?.lineCode ||
          `${targetTr.toVendor.slice(0, 3)}-L01`;
        const codeUpper = targetTr.machineCode.trim().toUpperCase();
        const existingIdx = prev.equipment.findIndex(
          (eq) => eq.machineCode.trim().toUpperCase() === codeUpper
        );
        if (existingIdx >= 0) {
          const oldEq = prev.equipment[existingIdx];
          nextEquipment = prev.equipment.map((eq, idx) =>
            idx === existingIdx
              ? {
                  ...eq,
                  vendorId: targetTr.toVendor,
                  lineCode: destLine,
                  status: 'Setup' as const,
                  setupSteps: [true, false, false, false, false],
                }
              : eq
          );
          if (oldEq.status === 'Breakdown' && oldEq.lineCode) {
            nextLines = cascadeEquipmentToLines(
              prev.lines,
              nextEquipment,
              { ...oldEq, status: 'Running' },
              { canApproveEqm: true }
            );
          }
        } else {
          const newEq: EquipmentItem = {
            id: `eq-trf-${Date.now()}`,
            machineCode: codeUpper,
            name: targetTr.machineName,
            category: codeUpper.includes('AOI')
              ? 'AOI Inspection'
              : codeUpper.includes('SMT')
                ? 'SMT Placer'
                : 'CNC Machining',
            vendorId: targetTr.toVendor,
            lineCode: destLine,
            status: 'Setup',
            availabilityPct: 92.0,
            utilizationPct: 0,
            lastPmDate: targetTr.transferDate || '2026-12-08',
            nextPmDate: '2027-01-15',
            pmStatus: 'Upcoming',
            serialNumber: `TRF-${targetTr.id}`,
            setupSteps: [true, false, false, false, false],
          };
          nextEquipment = [newEq, ...prev.equipment];
        }
        logDetail = `Completed · Đã chuyển ${codeUpper} sang sổ máy ${targetTr.toVendor} (${destLine})`;
      }

      return {
        ...prev,
        transfers: prev.transfers.map((tr) => (tr.id === id ? { ...tr, status } : tr)),
        equipment: nextEquipment,
        lines: nextLines,
        auditLogs: appendLog(prev, `Cập nhật điều chuyển ${id}`, logDetail),
      };
    });
  };

  const addNcr: PlatformContextValue['addNcr'] = (ncr) => {
    if (!currentUser.canEdit) return;
    const effectiveVendor =
      currentUser.vendorScope === 'ALL' ? ncr.vendorId : currentUser.vendorScope;
    const safeQty = Math.max(1, Math.round(ncr.defectQty || 1));

    setState((prev) => {
      const id = `NCR-${412 + prev.ncrs.length}`;
      const normalizedNcr: NcrRecord = {
        ...ncr,
        id,
        vendorId: effectiveVendor,
        defectQty: safeQty,
        status: 'Open',
      };
      const autoArticle: NewsArticle | null =
        normalizedNcr.severity === 'Cao'
          ? {
              id: `art-ncr-${Date.now()}`,
              category: 'CHẤT LƯỢNG',
              department: 'Quality',
              vendorId: effectiveVendor,
              headline: `Cảnh báo Chất lượng (${effectiveVendor}): ${id} — ${normalizedNcr.defectType} (${safeQty} pcs)`,
              summary: `Phát sinh lỗi mức Cao trên Line ${normalizedNcr.lineCode}. Hành động: ${normalizedNcr.correctiveAction}`,
              fullText: [
                `Bộ phận QA vừa lập phiếu không phù hợp ${id} tại ${effectiveVendor} (Line ${normalizedNcr.lineCode}) với số lượng ${safeQty} sản phẩm lỗi ${normalizedNcr.defectType}.`,
                `Nguyên nhân gốc 5-Why: ${normalizedNcr.rootCause}. Hành động khoanh vùng: ${normalizedNcr.correctiveAction} (Owner: ${normalizedNcr.owner}).`,
              ],
              koHeadline: `[품질 경보] ${effectiveVendor}: ${id} — ${normalizedNcr.defectType} (${safeQty}개)`,
              koSummary: `${normalizedNcr.lineCode} 라인에서 중대 불량 발생. 조치: ${normalizedNcr.correctiveAction}`,
              koFullText: [
                `품질팀이 ${effectiveVendor}(${normalizedNcr.lineCode})에서 ${safeQty}개 불량이 발생한 ${id} 부적합 보고서를 발행했습니다.`,
                `근본 원인: ${normalizedNcr.rootCause} / 조치: ${normalizedNcr.correctiveAction}`,
              ],
              date: '08 Dec 2026',
              author: 'QA Auto-Watch',
              koAuthor: 'QA 자동 경보',
              imageUrl: IMAGE_ASSETS.qualityLab,
              linkedPage: 'quality',
              publishStatus:
                currentUser.vendorScope === 'ALL' && currentUser.canCreate
                  ? 'Published'
                  : 'Pending Review',
              sourceType: 'Auto-Dispatch',
            }
          : null;

      return {
        ...prev,
        ncrs: [normalizedNcr, ...prev.ncrs],
        articles: autoArticle ? [autoArticle, ...prev.articles] : prev.articles,
        auditLogs: appendLog(prev, `Lập phiếu ${id} mới`, `${effectiveVendor} · ${normalizedNcr.lineCode}`),
      };
    });
  };

  const updateNcr: PlatformContextValue['updateNcr'] = (id, patch) => {
    if (!currentUser.canEdit) return;
    const canApproveQuality = currentUser.canCreate && currentUser.canEdit;

    setState((prev) => {
      const target = prev.ncrs.find((n) => n.id === id);
      if (!target) return prev;
      if (currentUser.vendorScope !== 'ALL' && target.vendorId !== currentUser.vendorScope) {
        return prev;
      }

      const safeStatus: NcrRecord['status'] =
        !canApproveQuality && (patch.status === 'Verified' || patch.status === 'Closed')
          ? target.status
          : patch.status ?? target.status;

      const safeDefectQty =
        patch.defectQty !== undefined && !Number.isNaN(patch.defectQty)
          ? Math.max(0, Math.round(patch.defectQty))
          : target.defectQty;

      return {
        ...prev,
        ncrs: prev.ncrs.map((n) =>
          n.id === id
            ? {
                ...n,
                ...patch,
                status: safeStatus,
                defectQty: safeDefectQty,
              }
            : n
        ),
        auditLogs: appendLog(prev, `Cập nhật ${id}`, safeStatus),
      };
    });
  };

  const deleteNcr = (id: string): boolean => {
    if (!currentUser.canDelete) return false;
    const target = state.ncrs.find((n) => n.id === id);
    if (!target) return false;
    if (currentUser.vendorScope !== 'ALL' && target.vendorId !== currentUser.vendorScope) {
      return false;
    }
    setState((prev) => ({
      ...prev,
      ncrs: prev.ncrs.filter((n) => n.id !== id),
      auditLogs: appendLog(prev, `Xóa ${id}`, `${target.vendorId} · Quality`),
    }));
    return true;
  };

  const addCapa: PlatformContextValue['addCapa'] = (capa) => {
    if (!(currentUser.canCreate && currentUser.canEdit)) return;
    const effectiveVendor =
      currentUser.vendorScope === 'ALL' ? capa.vendorId : currentUser.vendorScope;
    const id = `CAPA-${205 + state.capas.length}`;
    const entry: CapaRecord = {
      ...capa,
      id,
      vendorId: effectiveVendor,
      completionPct: Math.max(0, Math.min(100, Math.round(capa.completionPct || 0))),
    };
    setState((prev) => ({
      ...prev,
      capas: [entry, ...prev.capas],
      auditLogs: appendLog(prev, `Tạo ${id} (${entry.ncrId})`, effectiveVendor),
    }));
  };

  const updateCapa: PlatformContextValue['updateCapa'] = (id, patch) => {
    if (!currentUser.canEdit) return;
    const canApproveQuality = currentUser.canCreate && currentUser.canEdit;

    setState((prev) => {
      const target = prev.capas.find((c) => c.id === id);
      if (!target) return prev;
      if (currentUser.vendorScope !== 'ALL' && target.vendorId !== currentUser.vendorScope) {
        return prev;
      }

      const safeStatus: CapaRecord['status'] =
        !canApproveQuality && patch.status === 'Completed'
          ? target.status
          : patch.status ?? target.status;

      const rawPct = patch.completionPct ?? target.completionPct;
      const safePct = canApproveQuality
        ? safeStatus === 'Completed'
          ? 100
          : Math.max(0, Math.min(100, Math.round(rawPct)))
        : Math.max(0, Math.min(99, Math.round(rawPct)));

      return {
        ...prev,
        capas: prev.capas.map((c) =>
          c.id === id
            ? {
                ...c,
                ...patch,
                status: safeStatus,
                completionPct: safePct,
              }
            : c
        ),
        auditLogs: appendLog(prev, `Cập nhật ${id}`, safeStatus),
      };
    });
  };

  const updateIsoRecord: PlatformContextValue['updateIsoRecord'] = (id, patch) => {
    if (!(currentUser.canCreate && currentUser.canEdit)) return;
    setState((prev) => {
      const target = prev.isoRecords.find((r) => r.id === id);
      if (!target) return prev;
      if (currentUser.vendorScope !== 'ALL' && target.vendorId !== currentUser.vendorScope) {
        return prev;
      }
      return {
        ...prev,
        isoRecords: prev.isoRecords.map((r) => (r.id === id ? { ...r, ...patch } : r)),
        auditLogs: appendLog(
          prev,
          `Cập nhật Audit/ISO ${id}`,
          patch.auditStatus || patch.documentStatus || 'Quality'
        ),
      };
    });
  };

  const computeAuditStats = (items: AuditChecksheet['items']) => {
    const evaluable = items.filter((it) => it.result !== 'N/A');
    const points = evaluable.reduce((sum, it) => {
      if (it.result === 'Pass') return sum + 1;
      if (it.result === 'Minor NC') return sum + 0.5;
      return sum;
    }, 0);
    const scorePct = evaluable.length > 0 ? Math.round((points / evaluable.length) * 100) : 100;
    const minorCount = items.filter((it) => it.result === 'Minor NC').length;
    const majorCount = items.filter((it) => it.result === 'Major NC').length;
    const overallResult: AuditChecksheet['overallResult'] =
      majorCount > 0 ? 'Major NC' : minorCount > 0 ? 'Minor NC' : 'Passed';
    return { scorePct, minorCount, majorCount, overallResult };
  };

  const addAuditChecksheet: PlatformContextValue['addAuditChecksheet'] = (sheet) => {
    if (!(currentUser.canCreate && currentUser.canEdit)) return '';
    const effectiveVendor =
      currentUser.vendorScope !== 'ALL' ? currentUser.vendorScope : sheet.vendorId;
    const id = `AUD-${Math.floor(26120 + Math.random() * 900)}`;
    const stats = computeAuditStats(sheet.items);
    const newSheet: AuditChecksheet = {
      ...sheet,
      id,
      vendorId: effectiveVendor,
      ...stats,
    };

    setState((prev) => {
      const nextIsoRecords =
        newSheet.status === 'Completed' && newSheet.isoRecordId
          ? prev.isoRecords.map((iso) =>
              iso.id === newSheet.isoRecordId && iso.vendorId === effectiveVendor
                ? {
                    ...iso,
                    lastAuditDate: newSheet.auditDate,
                    auditStatus: (stats.overallResult === 'Passed'
                      ? 'Passed'
                      : 'Minor NC') as IsoComplianceRecord['auditStatus'],
                    nonComplianceCount: stats.minorCount + stats.majorCount,
                    documentStatus: (stats.overallResult === 'Passed'
                      ? 'Valid'
                      : 'Action Required') as IsoComplianceRecord['documentStatus'],
                  }
                : iso
            )
          : prev.isoRecords;

      return {
        ...prev,
        auditChecksheets: [newSheet, ...prev.auditChecksheets],
        isoRecords: nextIsoRecords,
        auditLogs: appendLog(
          prev,
          `Lập Checksheet Audit ${id}`,
          `${effectiveVendor} · ${newSheet.templateName} (${stats.scorePct}%)`
        ),
      };
    });
    return id;
  };

  const updateAuditChecksheet: PlatformContextValue['updateAuditChecksheet'] = (id, patch) => {
    if (!(currentUser.canCreate && currentUser.canEdit)) return;
    setState((prev) => {
      const target = prev.auditChecksheets.find((s) => s.id === id);
      if (!target) return prev;
      if (currentUser.vendorScope !== 'ALL' && target.vendorId !== currentUser.vendorScope) {
        return prev;
      }
      const nextItems = patch.items ?? target.items;
      const stats = computeAuditStats(nextItems);
      const updated: AuditChecksheet = {
        ...target,
        ...patch,
        vendorId: target.vendorId,
        items: nextItems,
        ...stats,
      };

      const nextIsoRecords =
        updated.status === 'Completed' && updated.isoRecordId
          ? prev.isoRecords.map((iso) =>
              iso.id === updated.isoRecordId && iso.vendorId === updated.vendorId
                ? {
                    ...iso,
                    lastAuditDate: updated.auditDate,
                    auditStatus: (stats.overallResult === 'Passed'
                      ? 'Passed'
                      : 'Minor NC') as IsoComplianceRecord['auditStatus'],
                    nonComplianceCount: stats.minorCount + stats.majorCount,
                    documentStatus: (stats.overallResult === 'Passed'
                      ? 'Valid'
                      : 'Action Required') as IsoComplianceRecord['documentStatus'],
                  }
                : iso
            )
          : prev.isoRecords;

      return {
        ...prev,
        auditChecksheets: prev.auditChecksheets.map((s) => (s.id === id ? updated : s)),
        isoRecords: nextIsoRecords,
        auditLogs: appendLog(
          prev,
          `Chấm điểm Audit ${id}`,
          `${updated.vendorId} · ${updated.status} (${stats.scorePct}% · ${stats.overallResult})`
        ),
      };
    });
  };

  const buildHoldNcrIfNeeded = (
    prevNcrs: NcrRecord[],
    opts: {
      vendorId: VendorId;
      lineCode: string;
      modelName: string;
      shiftLeader: string;
      actualQty: number;
      yieldPct?: number;
      varianceNote?: string;
    }
  ): NcrRecord | null => {
    const alreadyOpen = prevNcrs.some(
      (n) =>
        n.vendorId === opts.vendorId &&
        n.lineCode === opts.lineCode &&
        n.status !== 'Closed' &&
        n.defectType.startsWith('[Test Run Hold]')
    );
    if (alreadyOpen) return null;
    const fpy = opts.yieldPct ?? 92;
    const failRate = Math.max(1, 100 - fpy);
    const estDefects = Math.max(
      1,
      Math.round((Math.max(100, opts.actualQty) * failRate) / 100)
    );
    return {
      id: `NCR-${412 + prevNcrs.length}`,
      vendorId: opts.vendorId,
      lineCode: opts.lineCode,
      defectType: `[Test Run Hold] ${opts.modelName}`,
      defectQty: estDefects,
      severity: fpy < 90 ? 'Cao' : 'Trung bình',
      rootCause:
        opts.varianceNote?.trim() ||
        `Test Run FPY ${fpy}% chưa đạt chuẩn xuất chuyền (Auto-linked from Production)`,
      correctiveAction:
        'Cách ly lô Test Run (Hold), kiểm tra 100% thông số công đoạn và xác nhận lại trước khi chạy.',
      owner: opts.shiftLeader || currentUser.name,
      deadline: '2026-12-10',
      status: 'Open',
    };
  };

  const updateLineOutput: PlatformContextValue['updateLineOutput'] = (
    lineId,
    actualQty,
    status,
    plannedQty,
    meta
  ) => {
    if (!currentUser.canEdit) return;
    const canApproveProd = currentUser.canCreate && currentUser.canEdit;

    setState((prev) => {
      const target = prev.lines.find((l) => l.id === lineId);
      if (!target) return prev;
      if (currentUser.vendorScope !== 'ALL' && target.vendorId !== currentUser.vendorScope) {
        return prev;
      }

      const safeStatus: ProductionLine['status'] =
        !canApproveProd && target.status !== 'Running' && status === 'Running'
          ? target.status
          : status;
      const nextPlanned =
        canApproveProd && plannedQty !== undefined && !Number.isNaN(plannedQty)
          ? Math.max(100, Math.round(plannedQty))
          : target.plannedQty;
      const nextActual = Math.max(0, Math.round(actualQty));
      const nextOee =
        safeStatus === 'Stopped'
          ? Math.max(40, Math.round((nextActual / Math.max(1, nextPlanned)) * 80))
          : Math.min(99, Math.round((nextActual / Math.max(1, nextPlanned)) * 100));

      const nextYield =
        meta?.testRunYieldPct !== undefined && !Number.isNaN(meta.testRunYieldPct)
          ? Math.max(0, Math.min(100, Math.round(meta.testRunYieldPct * 10) / 10))
          : target.testRunYieldPct;

      const requestedVerdict = meta?.testRunVerdict;
      const safeVerdict: ProductionLine['testRunVerdict'] =
        requestedVerdict !== undefined
          ? !canApproveProd && requestedVerdict === 'Pass'
            ? target.testRunVerdict ?? 'Pending'
            : requestedVerdict
          : target.testRunVerdict;

      const nextVarianceNote =
        meta?.varianceNote !== undefined ? meta.varianceNote.trim() : target.varianceNote;

      const actualDelta = nextActual - target.actualQty;
      const plannedDelta = nextPlanned - target.plannedQty;
      const nextDailyLogs =
        target.dailyLogs.length > 0
          ? target.dailyLogs.map((log, idx) => {
              if (idx !== target.dailyLogs.length - 1) return log;
              return {
                ...log,
                planned: Math.max(0, log.planned + plannedDelta),
                actual: Math.max(0, log.actual + actualDelta),
              };
            })
          : [{ date: '08 Dec', planned: nextPlanned, actual: nextActual, downtimeMin: target.downtimeMinutes }];

      const autoHoldNcr =
        safeVerdict === 'Hold' && target.testRunVerdict !== 'Hold'
          ? buildHoldNcrIfNeeded(prev.ncrs, {
              vendorId: target.vendorId,
              lineCode: target.lineCode,
              modelName: target.modelName,
              shiftLeader: target.shiftLeader,
              actualQty: nextActual,
              yieldPct: nextYield,
              varianceNote: nextVarianceNote,
            })
          : null;

      return {
        ...prev,
        lines: prev.lines.map((l) =>
          l.id === lineId
            ? {
                ...l,
                plannedQty: nextPlanned,
                actualQty: nextActual,
                status: safeStatus,
                oee: nextOee,
                testRunYieldPct: nextYield,
                testRunVerdict: safeVerdict,
                varianceNote: nextVarianceNote,
                dailyLogs: nextDailyLogs,
              }
            : l
        ),
        ncrs: autoHoldNcr ? [autoHoldNcr, ...prev.ncrs] : prev.ncrs,
        auditLogs: appendLog(
          prev,
          `Cập nhật Line ${target.lineCode}`,
          `KH: ${nextPlanned.toLocaleString()} · TT: ${nextActual.toLocaleString()} · ${safeStatus}${safeVerdict ? ` (${safeVerdict})` : ''}${autoHoldNcr ? ` · Tự động tạo ${autoHoldNcr.id}` : ''}`
        ),
      };
    });
  };

  const addProductionLine: PlatformContextValue['addProductionLine'] = (input) => {
    if (!currentUser.canCreate || !currentUser.canEdit) {
      return { ok: false, error: 'Missing create/edit permission' };
    }
    if (!canManualInputForModule('production')) {
      return { ok: false, error: 'Production is locked to 100% API Auto mode' };
    }
    const targetVendor =
      currentUser.vendorScope !== 'ALL' ? currentUser.vendorScope : input.vendorId;
    const cleanCode = input.lineCode.trim().toUpperCase();
    const cleanModel = input.modelName.trim();
    if (!cleanCode || !cleanModel) {
      return { ok: false, error: 'Line code and model name are required' };
    }
    const duplicate = state.lines.some(
      (l) => l.lineCode.trim().toUpperCase() === cleanCode
    );
    if (duplicate) {
      return { ok: false, error: `Line ${cleanCode} already exists` };
    }

    const safePlanned = Math.max(100, Math.round(Number(input.plannedQty) || 10000));
    const safeActual = Math.max(0, Math.round(Number(input.actualQty) || 0));
    const safeDowntime = Math.max(0, Math.round(Number(input.downtimeMinutes) || 0));
    const calcOee =
      input.status === 'Stopped'
        ? Math.max(40, Math.round((safeActual / Math.max(1, safePlanned)) * 80))
        : Math.min(99, Math.round((safeActual / Math.max(1, safePlanned)) * 100));
    const newId = `line-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    const newLine: ProductionLine = {
      id: newId,
      vendorId: targetVendor,
      lineCode: cleanCode,
      modelName: cleanModel,
      status: input.status,
      plannedQty: safePlanned,
      actualQty: safeActual,
      oee: calcOee,
      downtimeMinutes: safeDowntime,
      shiftLeader: input.shiftLeader?.trim() || 'Line Leader',
      varianceNote: input.varianceNote?.trim() || undefined,
      ...(input.status === 'Test / Setup'
        ? { testRunYieldPct: 92, testRunVerdict: 'Pending' as const }
        : {}),
      dailyLogs: [
        {
          date: '08 Dec',
          planned: safePlanned,
          actual: safeActual,
          downtimeMin: safeDowntime,
        },
      ],
    };

    setState((prev) => ({
      ...prev,
      lines: [newLine, ...prev.lines],
      auditLogs: appendLog(
        prev,
        `Thêm Line ${cleanCode}`,
        `${targetVendor} · ${cleanModel} · KH ${safePlanned.toLocaleString()}`
      ),
    }));
    return { ok: true, id: newId };
  };

  const updateProductionLine: PlatformContextValue['updateProductionLine'] = (
    lineId,
    patch
  ) => {
    if (!currentUser.canEdit) {
      return { ok: false, error: 'Missing edit permission' };
    }
    if (!canManualInputForModule('production')) {
      return { ok: false, error: 'Production is locked to 100% API Auto mode' };
    }
    const target = state.lines.find((l) => l.id === lineId);
    if (!target) return { ok: false, error: 'Line not found' };
    if (currentUser.vendorScope !== 'ALL' && target.vendorId !== currentUser.vendorScope) {
      return { ok: false, error: 'Vendor scope restriction' };
    }

    const canApproveProd = currentUser.canCreate && currentUser.canEdit;
    const nextCode =
      canApproveProd && patch.lineCode !== undefined
        ? patch.lineCode.trim().toUpperCase() || target.lineCode
        : target.lineCode;

    if (
      nextCode !== target.lineCode &&
      state.lines.some((l) => l.id !== lineId && l.lineCode.trim().toUpperCase() === nextCode)
    ) {
      return { ok: false, error: `Line ${nextCode} already exists` };
    }

    const nextVendor: VendorId =
      canApproveProd && currentUser.vendorScope === 'ALL' && patch.vendorId
        ? patch.vendorId
        : target.vendorId;
    const nextModel =
      canApproveProd && patch.modelName !== undefined
        ? patch.modelName.trim() || target.modelName
        : target.modelName;
    const nextLeader =
      canApproveProd && patch.shiftLeader !== undefined
        ? patch.shiftLeader.trim() || target.shiftLeader
        : target.shiftLeader;

    const requestedStatus = patch.status ?? target.status;
    const safeStatus: ProductionLine['status'] =
      !canApproveProd && target.status !== 'Running' && requestedStatus === 'Running'
        ? target.status
        : requestedStatus;

    const nextPlanned =
      canApproveProd && patch.plannedQty !== undefined && !Number.isNaN(patch.plannedQty)
        ? Math.max(100, Math.round(patch.plannedQty))
        : target.plannedQty;
    const nextActual =
      patch.actualQty !== undefined && !Number.isNaN(patch.actualQty)
        ? Math.max(0, Math.round(patch.actualQty))
        : target.actualQty;
    const nextDowntime =
      patch.downtimeMinutes !== undefined && !Number.isNaN(patch.downtimeMinutes)
        ? Math.max(0, Math.round(patch.downtimeMinutes))
        : target.downtimeMinutes;

    const nextOee =
      safeStatus === 'Stopped'
        ? Math.max(40, Math.round((nextActual / Math.max(1, nextPlanned)) * 80))
        : Math.min(99, Math.round((nextActual / Math.max(1, nextPlanned)) * 100));

    const nextYield =
      patch.testRunYieldPct !== undefined && !Number.isNaN(patch.testRunYieldPct)
        ? Math.max(0, Math.min(100, Math.round(patch.testRunYieldPct * 10) / 10))
        : target.testRunYieldPct;

    const safeVerdict: ProductionLine['testRunVerdict'] =
      patch.testRunVerdict !== undefined
        ? !canApproveProd && patch.testRunVerdict === 'Pass'
          ? target.testRunVerdict ?? 'Pending'
          : patch.testRunVerdict
        : target.testRunVerdict;

    const nextVarianceNote =
      patch.varianceNote !== undefined ? patch.varianceNote.trim() : target.varianceNote;

    const actualDelta = nextActual - target.actualQty;
    const plannedDelta = nextPlanned - target.plannedQty;
    const nextDailyLogs =
      target.dailyLogs.length > 0
        ? target.dailyLogs.map((log, idx) =>
            idx !== target.dailyLogs.length - 1
              ? log
              : {
                  ...log,
                  planned: Math.max(0, log.planned + plannedDelta),
                  actual: Math.max(0, log.actual + actualDelta),
                  downtimeMin: nextDowntime,
                }
          )
        : [
            {
              date: '08 Dec',
              planned: nextPlanned,
              actual: nextActual,
              downtimeMin: nextDowntime,
            },
          ];

    setState((prev) => {
      const autoHoldNcr =
        safeVerdict === 'Hold' && target.testRunVerdict !== 'Hold'
          ? buildHoldNcrIfNeeded(prev.ncrs, {
              vendorId: nextVendor,
              lineCode: nextCode,
              modelName: nextModel,
              shiftLeader: nextLeader,
              actualQty: nextActual,
              yieldPct: nextYield,
              varianceNote: nextVarianceNote,
            })
          : null;
      return {
        ...prev,
        lines: prev.lines.map((l) =>
          l.id === lineId
            ? {
                ...l,
                vendorId: nextVendor,
                lineCode: nextCode,
                modelName: nextModel,
                shiftLeader: nextLeader,
                plannedQty: nextPlanned,
                actualQty: nextActual,
                downtimeMinutes: nextDowntime,
                status: safeStatus,
                oee: nextOee,
                testRunYieldPct: nextYield,
                testRunVerdict: safeVerdict,
                varianceNote: nextVarianceNote,
                dailyLogs: nextDailyLogs,
              }
            : l
        ),
        ncrs: autoHoldNcr ? [autoHoldNcr, ...prev.ncrs] : prev.ncrs,
        auditLogs: appendLog(
          prev,
          `Chỉnh sửa Line ${nextCode}`,
          `${nextVendor} · ${nextModel} · KH ${nextPlanned.toLocaleString()} · TT ${nextActual.toLocaleString()} · ${safeStatus}${autoHoldNcr ? ` · Tự động tạo ${autoHoldNcr.id}` : ''}`
        ),
      };
    });
    return { ok: true };
  };

  const deleteProductionLine: PlatformContextValue['deleteProductionLine'] = (lineId) => {
    if (!currentUser.canCreate || !currentUser.canEdit) return;
    if (!canManualInputForModule('production')) return;
    setState((prev) => {
      const target = prev.lines.find((l) => l.id === lineId);
      if (!target) return prev;
      if (currentUser.vendorScope !== 'ALL' && target.vendorId !== currentUser.vendorScope) {
        return prev;
      }
      return {
        ...prev,
        lines: prev.lines.filter((l) => l.id !== lineId),
        auditLogs: appendLog(
          prev,
          `Xóa Line ${target.lineCode}`,
          `${target.vendorId} · ${target.modelName}`
        ),
      };
    });
  };

  const updateManpowerDept: PlatformContextValue['updateManpowerDept'] = (
    vendorId,
    actual,
    patch
  ) => {
    if (!currentUser.canCreate || !currentUser.canEdit) return;
    if (currentUser.vendorScope !== 'ALL' && vendorId !== currentUser.vendorScope) return;

    setState((prev) => ({
      ...prev,
      manpowerDepts: prev.manpowerDepts.map((m) => {
        if (m.vendorId !== vendorId) return m;
        const nextPlanned =
          patch?.planned !== undefined && !Number.isNaN(patch.planned)
            ? Math.max(10, Math.min(5000, Math.round(patch.planned)))
            : m.planned;

        let nextDay = m.dayShiftActual ?? Math.round(m.actual * 0.62);
        let nextNight = m.nightShiftActual ?? Math.max(0, m.actual - nextDay);
        let nextActual = Number.isNaN(actual)
          ? m.actual
          : Math.max(0, Math.min(5000, Math.round(actual)));

        if (patch?.dayShiftActual !== undefined || patch?.nightShiftActual !== undefined) {
          nextDay = Math.max(
            0,
            Math.min(5000, Math.round(patch.dayShiftActual ?? nextDay))
          );
          nextNight = Math.max(
            0,
            Math.min(5000, Math.round(patch.nightShiftActual ?? nextNight))
          );
          nextActual = nextDay + nextNight;
        } else if (actual !== m.actual) {
          nextDay = Math.round(nextActual * 0.62);
          nextNight = Math.max(0, nextActual - nextDay);
        }

        const nextSkills =
          patch?.skillScores && patch.skillScores.length === 5
            ? patch.skillScores.map((s) => Math.max(0, Math.min(100, Math.round(s))))
            : m.skillScores;
        const nextSkillPct = nextSkills
          ? Math.round(nextSkills.reduce((acc, s) => acc + s, 0) / nextSkills.length)
          : m.skillCoveragePct;

        return {
          ...m,
          planned: nextPlanned,
          actual: nextActual,
          shortage: Math.max(0, nextPlanned - nextActual),
          dayShiftActual: nextDay,
          nightShiftActual: nextNight,
          skillScores: nextSkills,
          skillCoveragePct: nextSkillPct,
        };
      }),
      auditLogs: appendLog(
        prev,
        `Cập nhật nhân lực ${vendorId}`,
        patch?.skillScores
          ? `Ma trận kỹ năng (${Math.round(patch.skillScores.reduce((a, b) => a + b, 0) / patch.skillScores.length)}%)`
          : patch?.planned !== undefined
            ? `Định biên KH: ${patch.planned}`
            : `Thực tế: ${actual}`
      ),
    }));
  };

  const updateMaterial: PlatformContextValue['updateMaterial'] = (id, patch) => {
    if (!currentUser.canEdit) return;
    const canApprovePo = currentUser.canCreate && currentUser.canEdit;

    setState((prev) => {
      const target = prev.materials.find((m) => m.id === id);
      if (!target) return prev;
      if (currentUser.vendorScope !== 'ALL' && target.vendorId !== currentUser.vendorScope) {
        return prev;
      }

      const nextDemand = canApprovePo
        ? Math.max(0, Math.round(patch.demandQty ?? target.demandQty))
        : target.demandQty;
      const nextAvail = Math.max(0, Math.round(patch.availableQty ?? target.availableQty));
      const nextShortage = Math.max(0, nextDemand - nextAvail);

      let nextStatus: MaterialRecord['purchaseStatus'] =
        patch.purchaseStatus ?? target.purchaseStatus;
      if (!canApprovePo && patch.purchaseStatus === 'PO Approved') {
        nextStatus = target.purchaseStatus;
      }
      if (nextShortage === 0) {
        nextStatus = 'Sufficient';
      } else if (nextStatus === 'Sufficient') {
        nextStatus =
          target.purchaseStatus !== 'Sufficient' ? target.purchaseStatus : 'PO Pending';
      }

      return {
        ...prev,
        materials: prev.materials.map((m) =>
          m.id === id
            ? {
                ...m,
                ...patch,
                vendorId: target.vendorId,
                demandQty: nextDemand,
                availableQty: nextAvail,
                shortageQty: nextShortage,
                purchaseStatus: nextStatus,
              }
            : m
        ),
        auditLogs: appendLog(
          prev,
          `Cập nhật vật tư ${target.materialCode}`,
          `Tồn: ${nextAvail} · PO: ${nextStatus}`
        ),
      };
    });
  };

  const addMaterial: PlatformContextValue['addMaterial'] = (mat) => {
    if (!currentUser.canCreate || !currentUser.canEdit) return;
    const scopedVendor =
      currentUser.vendorScope === 'ALL' ? mat.vendorId : currentUser.vendorScope;
    const demandQty = Math.max(0, Math.round(mat.demandQty));
    const availableQty = Math.max(0, Math.round(mat.availableQty));
    const shortageQty = Math.max(0, demandQty - availableQty);
    const purchaseStatus: MaterialRecord['purchaseStatus'] =
      shortageQty === 0
        ? 'Sufficient'
        : mat.purchaseStatus === 'Sufficient'
          ? 'PO Pending'
          : mat.purchaseStatus;

    setState((prev) => ({
      ...prev,
      materials: [
        {
          ...mat,
          id: `MAT-${String(prev.materials.length + 1).padStart(2, '0')}-${Date.now().toString().slice(-3)}`,
          vendorId: scopedVendor,
          demandQty,
          availableQty,
          shortageQty,
          purchaseStatus,
        },
        ...prev.materials,
      ],
      auditLogs: appendLog(prev, `Thêm vật tư ${mat.materialCode}`, scopedVendor),
    }));
  };

  const syncNewModelFromStages = (
    nm: NewModelProject,
    nextStages: NewModelProject['stages']
  ): NewModelProject => {
    const nextPrepSummary = {
      machinePct: nextStages[0]?.progressPct ?? nm.prepSummary.machinePct,
      jigPct: nextStages[1]?.progressPct ?? nm.prepSummary.jigPct,
      mroPct: nextStages[2]?.progressPct ?? nm.prepSummary.mroPct,
      setPbaPct: nextStages[3]?.progressPct ?? nm.prepSummary.setPbaPct,
    };
    const allCompleted = nextStages.every(
      (st) => st.progressPct === 100 && st.status === 'Completed'
    );
    const hasDelayed = nextStages.some((st) => st.status === 'Delayed');
    const hasAtRisk = nextStages.some((st) => st.status === 'At Risk');
    const nextOverallStatus: NewModelProject['overallStatus'] = allCompleted
      ? 'Completed'
      : hasDelayed
        ? 'Delayed'
        : hasAtRisk
          ? 'Acceleration Required'
          : 'On Schedule';

    return {
      ...nm,
      prepSummary: nextPrepSummary,
      overallStatus: nextOverallStatus,
      stages: nextStages,
    };
  };

  const addNewModelProject: PlatformContextValue['addNewModelProject'] = (project) => {
    if (!currentUser.canCreate || !currentUser.canEdit) return;
    const effectiveVendor =
      currentUser.vendorScope === 'ALL' ? project.vendorId : currentUser.vendorScope;
    const targetDeadline = project.deadline || '2027-01-15';
    const ownerName = project.owner.trim() || currentUser.name;
    const stageNames: NewModelProject['stages'][number]['stage'][] = [
      '1. Machine Preparation',
      '2. JIG Preparation',
      '3. MRO Preparation',
      '4. SET/PBA Preparation',
      '5. Line Assembly',
      '6. Test Run',
    ];
    const newEntry: NewModelProject = {
      id: `NM-${Date.now().toString().slice(-5)}`,
      projectCode: project.projectCode.trim().toUpperCase(),
      projectName: project.projectName.trim(),
      vendorId: effectiveVendor,
      lineCode: project.lineCode.trim().toUpperCase(),
      blockName: project.blockName.trim() || 'Block A1',
      overallStatus: 'On Schedule',
      deadline: targetDeadline,
      prepSummary: { machinePct: 0, jigPct: 0, mroPct: 0, setPbaPct: 0 },
      stages: stageNames.map((stage) => ({
        stage,
        plannedDeadline: targetDeadline,
        actualCompletion: 'Pending',
        progressPct: 0,
        responsiblePerson: ownerName,
        status: 'On Track',
      })),
    };
    setState((prev) => ({
      ...prev,
      newModels: [newEntry, ...prev.newModels],
      auditLogs: appendLog(
        prev,
        `Tạo dự án Model mới ${newEntry.projectCode}`,
        `${effectiveVendor} · ${newEntry.lineCode}`
      ),
    }));
  };

  const updateNewModelStage: PlatformContextValue['updateNewModelStage'] = (
    projectId,
    stageIdx,
    progressPct,
    status
  ) => {
    if (!currentUser.canEdit) return;
    const canApproveCompletion = currentUser.canCreate && currentUser.canEdit;
    const clampedPct = canApproveCompletion
      ? Math.max(0, Math.min(100, Math.round(progressPct)))
      : Math.max(0, Math.min(99, Math.round(progressPct)));
    const safeStatus: NewModelProject['stages'][number]['status'] =
      !canApproveCompletion && status === 'Completed'
        ? 'On Track'
        : clampedPct === 100 && canApproveCompletion
          ? 'Completed'
          : clampedPct < 100 && status === 'Completed'
            ? 'On Track'
            : status;

    setState((prev) => ({
      ...prev,
      newModels: prev.newModels.map((nm) => {
        if (nm.id !== projectId) return nm;
        if (currentUser.vendorScope !== 'ALL' && nm.vendorId !== currentUser.vendorScope) {
          return nm;
        }
        const nextStages = nm.stages.map((st, idx) =>
          idx === stageIdx
            ? {
                ...st,
                progressPct: clampedPct,
                status: safeStatus,
                actualCompletion:
                  clampedPct === 100 && safeStatus === 'Completed'
                    ? '2026-12-08'
                    : clampedPct > 0
                      ? 'In Progress'
                      : 'Pending',
              }
            : st
        );
        return syncNewModelFromStages(nm, nextStages);
      }),
      auditLogs: appendLog(
        prev,
        `Cập nhật Stage ${stageIdx + 1} (${projectId})`,
        `${clampedPct}% · ${safeStatus}`
      ),
    }));
  };

  const updateNewModelDocuments: PlatformContextValue['updateNewModelDocuments'] = (
    projectId,
    documents
  ) => {
    if (!currentUser.canEdit) return;
    setState((prev) => {
      const target = prev.newModels.find((nm) => nm.id === projectId);
      if (!target) return prev;
      if (currentUser.vendorScope !== 'ALL' && target.vendorId !== currentUser.vendorScope) {
        return prev;
      }
      return {
        ...prev,
        newModels: prev.newModels.map((nm) =>
          nm.id === projectId ? { ...nm, documents } : nm
        ),
        auditLogs: appendLog(
          prev,
          `Cập nhật tài liệu kỹ thuật ${target.projectCode}`,
          `${documents.length} tệp`
        ),
      };
    });
  };

  const reviewAiInsight: PlatformContextValue['reviewAiInsight'] = (id, decision) => {
    if (!currentUser.canApproveAI) return;
    setState((prev) => {
      const target = prev.aiInsights.find((ins) => ins.id === id);
      if (!target) return prev;
      if (currentUser.vendorScope !== 'ALL' && target.affectedVendor !== currentUser.vendorScope) {
        return prev;
      }
      return {
        ...prev,
        aiInsights: prev.aiInsights.map((ins) =>
          ins.id === id
            ? {
                ...ins,
                approvalStatus: decision,
                reviewedBy: currentUser.name,
                reviewedAt: '08 Dec 2026 ' + new Date().toTimeString().slice(0, 5),
              }
            : ins
        ),
        auditLogs: appendLog(prev, `AI Governance: ${decision} (${id})`, 'AI Advisor'),
      };
    });
  };

  // Real One-Click AI Execution Engine
  const executeAiInsightAction = (id: string): string => {
    if (!currentUser.canApproveAI) return '';
    const target = state.aiInsights.find((ins) => ins.id === id);
    if (!target) return '';
    if (currentUser.vendorScope !== 'ALL' && target.affectedVendor !== currentUser.vendorScope) {
      return '';
    }

    const nowStamp = '08 Dec 2026 ' + new Date().toTimeString().slice(0, 5);
    let summaryNote = '';

    setState((prev) => {
      let nextTransfers = prev.transfers;
      let nextManpower = prev.manpowerDepts;
      let nextEquipment = prev.equipment;
      let nextCapas = prev.capas;
      let nextNcrs = prev.ncrs;
      let nextIssues = prev.issues;
      let nextMro = prev.mroParts;

      if (target.actionType === 'transfer-equipment') {
        const newTr: EquipmentTransfer = {
          id: `TRF-${303 + prev.transfers.length}`,
          machineCode: 'CNC-BACKUP-01',
          machineName: 'Fanuc Robodrill Alpha-D21 (Block B)',
          fromVendor: 'KHV',
          toVendor: 'KTECH',
          reason: `AI-01 Auto-Execute: Dự phòng Line KTC-L03 (${target.title})`,
          transferDate: '2026-12-09',
          status: 'Approved',
        };
        nextTransfers = [newTr, ...prev.transfers];
        nextMro = prev.mroParts.map((p) =>
          p.partCode === 'BRG-7014C' ? { ...p, purchaseStatus: 'In Transit', etaDate: '2026-12-10' } : p
        );
        summaryNote = `Đã tạo lệnh điều chuyển ${newTr.id} (KHV → KTECH) & kích hoạt vận chuyển khẩn vòng bi 7014C.`;
      } else if (target.actionType === 'transfer-manpower') {
        nextManpower = prev.manpowerDepts.map((m) => {
          if (m.vendorId === 'HOJEONG VINA') {
            const act = Math.max(m.planned, m.actual - 14);
            return { ...m, actual: act, shortage: Math.max(0, m.planned - act) };
          }
          if (m.vendorId === 'DAAL') {
            const act = m.actual + 14;
            return { ...m, actual: act, shortage: Math.max(0, m.planned - act) };
          }
          return m;
        });
        summaryNote = 'Đã điều động +14 kỹ thuật viên từ HOJEONG VINA sang DAAL và cập nhật nhân lực thực tế (412/432).';
      } else if (target.actionType === 'schedule-pm') {
        nextEquipment = prev.equipment.map((eq) =>
          eq.machineCode === 'AOI-HST-003'
            ? { ...eq, pmStatus: 'Completed', status: 'Running', lastPmDate: '2026-12-08' }
            : eq
        );
        summaryNote = 'Đã xác nhận hoàn tất lịch bảo dưỡng AOI-HST-003 tại HSTEC và khôi phục trạng thái Running.';
      } else if (target.actionType === 'advance-capa') {
        nextCapas = prev.capas.map((c) =>
          c.id === 'CAPA-113' ? { ...c, completionPct: 100, status: 'Completed' } : c
        );
        nextNcrs = prev.ncrs.map((n) =>
          n.id === 'NCR-409' ? { ...n, status: 'Verified' } : n
        );
        summaryNote = 'Đã nghiệm thu CAPA-113 (100%) và chuyển NCR-409 sang trạng thái Verified tại HOJEONG.';
      } else {
        const nextNum = prev.issues.length + 15;
        const createdIssue: IssueRecord = {
          id: `I-0${nextNum}`,
          vendorId: target.affectedVendor,
          department: target.department,
          title: `[AI Action] ${target.title}`,
          description: target.predictionOrHypothesis,
          severity: target.riskLevel,
          rootCause: target.verifiedFacts[0] || target.supportingData,
          action: target.recommendedAction,
          owner: target.responsiblePerson,
          deadline: target.deadline,
          status: 'Đang xử lý',
          escalated: target.riskLevel === 'Cao',
          history: [{ timestamp: nowStamp, actor: currentUser.name, note: `Tự động tạo từ phê duyệt ${target.id}` }],
          comments: [],
          attachments: [],
        };
        nextIssues = [createdIssue, ...prev.issues];
        summaryNote = `Đã tự động lập phiếu hành động ${createdIssue.id} trên Control Tower cho ${target.affectedVendor}.`;
      }

      const autoNews: NewsArticle = {
        id: `art-ai-exec-${Date.now()}`,
        category: 'TÍCH CỰC',
        department: target.department,
        vendorId: target.affectedVendor,
        headline: `Thực thi AI (${target.affectedVendor}): ${target.id} đã được ${currentUser.name} phê duyệt`,
        summary: summaryNote,
        fullText: [
          `Quyết định AI ${target.id} đã được phê duyệt và thực thi trực tiếp vào lúc ${nowStamp}.`,
          summaryNote,
        ],
        koHeadline: `[AI 실행 완료] ${target.affectedVendor}: ${target.id} 조치 자동 반영`,
        koSummary: summaryNote,
        koFullText: [`${nowStamp}에 ${currentUser.name}님이 ${target.id} 제안을 승인하여 시스템에 즉시 실행되었습니다.`, summaryNote],
        date: '08 Dec 2026',
        author: 'AI Execution Engine',
        koAuthor: 'AI 자동 실행 엔진',
        imageUrl: IMAGE_ASSETS.heroSmt,
        linkedPage: 'ai-advisor',
        publishStatus: 'Published',
        sourceType: 'Auto-Dispatch',
      };

      return {
        ...prev,
        transfers: nextTransfers,
        manpowerDepts: nextManpower,
        equipment: nextEquipment,
        capas: nextCapas,
        ncrs: nextNcrs,
        issues: nextIssues,
        mroParts: nextMro,
        articles: [autoNews, ...prev.articles],
        aiInsights: prev.aiInsights.map((ins) =>
          ins.id === id
            ? {
                ...ins,
                approvalStatus: 'Executed after Approval',
                reviewedBy: currentUser.name,
                reviewedAt: nowStamp,
                executionSummary: summaryNote,
              }
            : ins
        ),
        auditLogs: appendLog(prev, `AI Execute: ${target.id}`, summaryNote.slice(0, 60)),
      };
    });

    return summaryNote;
  };

  const addAiInsight = (insight: AiInsight) => {
    if (!currentUser.canCreate && !currentUser.canApproveAI) return;
    const scopedInsight: AiInsight =
      currentUser.vendorScope !== 'ALL'
        ? { ...insight, affectedVendor: currentUser.vendorScope }
        : insight;

    setState((prev) => ({
      ...prev,
      aiInsights: [scopedInsight, ...prev.aiInsights],
      auditLogs: appendLog(prev, `Phân tích AI mới (${scopedInsight.affectedVendor})`, 'AI Advisor'),
    }));
  };

  const publishArticle: PlatformContextValue['publishArticle'] = (article, requestedStatus) => {
    const canPublishDirect = currentUser.vendorScope === 'ALL' && currentUser.canCreate;
    const scopedVendorId =
      currentUser.vendorScope !== 'ALL' ? currentUser.vendorScope : article.vendorId;
    const finalStatus: NewsArticle['publishStatus'] =
      requestedStatus === 'Draft'
        ? 'Draft'
        : canPublishDirect && requestedStatus !== 'Pending Review'
          ? 'Published'
          : 'Pending Review';

    const created: NewsArticle = {
      ...article,
      vendorId: scopedVendorId,
      id: `art-${Date.now()}`,
      date: '08 Dec 2026',
      author: `${currentUser.name} · ${currentUser.role}`,
      koAuthor: `${currentUser.name} · ${currentUser.role}`,
      publishStatus: currentUser.canCreate ? finalStatus : 'Draft',
      sourceType: article.sourceType || 'Editorial',
      pinned: canPublishDirect ? Boolean(article.pinned) : false,
    };

    if (!currentUser.canCreate) {
      return created;
    }

    setState((prev) => ({
      ...prev,
      articles: [created, ...prev.articles],
      notifications:
        finalStatus === 'Pending Review'
          ? [
              {
                id: `n-news-${Date.now()}`,
                title: `Bài chờ duyệt tòa soạn: ${created.headline}`,
                vendorId: created.vendorId,
                department: created.department,
                severity: 'Trung bình',
                timestamp: 'Vừa xong',
                read: false,
                targetPage: 'control-tower',
              },
              ...prev.notifications,
            ]
          : prev.notifications,
      auditLogs: appendLog(
        prev,
        finalStatus === 'Published'
          ? `Xuất bản bản tin (${created.vendorId})`
          : `Gửi duyệt bản tin (${created.vendorId})`,
        created.headline.slice(0, 48)
      ),
    }));
    return created;
  };

  const updateArticle: PlatformContextValue['updateArticle'] = (id, patch) => {
    const canApproveNews =
      currentUser.role === 'Central Group Admin' ||
      (currentUser.vendorScope === 'ALL' && currentUser.canApproveAI);
    if (!currentUser.canCreate && !canApproveNews) return;

    setState((prev) => {
      const target = prev.articles.find((a) => a.id === id);
      if (!target) return prev;
      if (currentUser.vendorScope !== 'ALL' && target.vendorId !== currentUser.vendorScope) {
        return prev;
      }

      const safePatch: Partial<NewsArticle> = { ...patch };
      if (currentUser.vendorScope !== 'ALL') {
        safePatch.vendorId = currentUser.vendorScope;
      }
      if (!canApproveNews) {
        if (safePatch.publishStatus === 'Published') {
          safePatch.publishStatus = target.publishStatus ?? 'Pending Review';
        }
        delete safePatch.pinned;
      }

      return {
        ...prev,
        articles: prev.articles.map((a) => (a.id === id ? { ...a, ...safePatch } : a)),
        auditLogs: appendLog(
          prev,
          safePatch.publishStatus === 'Published'
            ? `Duyệt xuất bản bản tin ${id}`
            : safePatch.pinned !== undefined
              ? `${safePatch.pinned ? 'Ghim' : 'Bỏ ghim'} bản tin ${id}`
              : `Cập nhật bản tin ${id}`,
          'Newsroom'
        ),
      };
    });
  };

  const deleteArticle = (id: string): boolean => {
    if (!currentUser.canDelete) return false;
    const target = state.articles.find((a) => a.id === id);
    if (target && currentUser.vendorScope !== 'ALL' && target.vendorId !== currentUser.vendorScope) {
      return false;
    }
    setState((prev) => ({
      ...prev,
      articles: prev.articles.filter((a) => a.id !== id),
      auditLogs: appendLog(prev, `Xóa bản tin ${id}`, 'Newsroom'),
    }));
    return true;
  };

  const generateAiMorningBrief = (): NewsArticle | null => {
    const canGenerate =
      currentUser.canApproveAI || (currentUser.vendorScope === 'ALL' && currentUser.canCreate);
    if (!canGenerate) return null;

    const scopedVendors =
      currentUser.vendorScope === 'ALL'
        ? computedVendors
        : computedVendors.filter((v) => v.id === currentUser.vendorScope);
    const scopedIssues =
      currentUser.vendorScope === 'ALL'
        ? state.issues
        : state.issues.filter((i) => i.vendorId === currentUser.vendorScope);
    const scopedEquip =
      currentUser.vendorScope === 'ALL'
        ? state.equipment
        : state.equipment.filter((e) => e.vendorId === currentUser.vendorScope);
    const scopedNcrs =
      currentUser.vendorScope === 'ALL'
        ? state.ncrs
        : state.ncrs.filter((n) => n.vendorId === currentUser.vendorScope);

    const avgHealth = Math.round(
      scopedVendors.reduce((acc, v) => acc + v.healthScore, 0) / Math.max(1, scopedVendors.length)
    );
    const riskVendor = [...scopedVendors].sort((a, b) => a.healthScore - b.healthScore)[0];
    const topVendor = [...scopedVendors].sort((a, b) => b.healthScore - a.healthScore)[0];
    const openCount = scopedIssues.filter((i) => i.status !== 'Đã giải quyết').length;
    const criticalCount = scopedIssues.filter(
      (i) => i.severity === 'Cao' && i.status !== 'Đã giải quyết'
    ).length;
    const breakdownCount = scopedEquip.filter((e) => e.status === 'Breakdown').length;
    const openNcrCount = scopedNcrs.filter((n) => n.status !== 'Closed').length;

    const brief: NewsArticle = {
      id: `art-ai-${Date.now()}`,
      category: riskVendor && riskVendor.healthScore < 72 ? 'CẢNH BÁO' : 'TÍCH CỰC',
      department: 'Production',
      vendorId: riskVendor?.id || (currentUser.vendorScope !== 'ALL' ? currentUser.vendorScope : 'KTECH'),
      headline: `[AI Morning Brief] Điểm sức khỏe Group đạt ${avgHealth}% — ${topVendor?.id} dẫn đầu, cần tập trung xử lý ${riskVendor?.id}`,
      summary: `Toàn phạm vi ghi nhận ${openCount} vấn đề mở (${criticalCount} mức Cao), ${breakdownCount} máy dừng sửa và ${openNcrCount} phiếu NCR đang theo dõi.`,
      fullText: [
        `Bản tin tổng hợp tự động lúc ${new Date().toTimeString().slice(0, 5)} từ dữ liệu đồng bộ VOMS PRO, ETMS PRO và GMES (${scopedVendors.length} nhà máy Vendor).`,
        `Điểm sáng điều hành: ${topVendor?.id} đạt Health Score ${topVendor?.healthScore}% và OEE ${topVendor?.oee}%, duy trì kỷ luật vận hành ổn định.`,
        `Điểm nghẽn ưu tiên: ${riskVendor?.id} đang ở mức ${riskVendor?.healthScore}% (${riskVendor?.status}) với ${breakdownCount} thiết bị Breakdown và ${openNcrCount} hồ sơ NCR chưa đóng. Ban điều hành đề nghị rà soát trực tiếp tại Control Tower trước 14:00.`,
      ],
      koHeadline: `[AI 모닝 브리핑] 건강도 ${avgHealth}% — ${topVendor?.id} 선두, ${riskVendor?.id} 집중 관리 필요`,
      koSummary: `미결 이슈 ${openCount}건(긴급 ${criticalCount}건), 설비 고장 ${breakdownCount}대, NCR ${openNcrCount}건이 실시간 집계되었습니다.`,
      koFullText: [
        `VOMS PRO, ETMS PRO, GMES 데이터를 기반으로 ${new Date().toTimeString().slice(0, 5)} 자동 생성된 일일 경영 브리핑입니다.`,
        `우수 벤더: ${topVendor?.id}(건강도 ${topVendor?.healthScore}%, OEE ${topVendor?.oee}%)가 안정적인 가동 실적을 기록 중입니다.`,
        `집중 관리 대상: ${riskVendor?.id}(건강도 ${riskVendor?.healthScore}%, 상태 ${riskVendor?.status})의 설비 복구 및 미결 이슈 해소를 14:00 전 우선 점검하시기 바랍니다.`,
      ],
      date: '08 Dec 2026',
      author: 'AI Advisor Newsroom Engine',
      koAuthor: 'AI 어드바이저 뉴스룸 엔진',
      imageUrl: IMAGE_ASSETS.heroSmt,
      linkedPage: 'vendor-daily',
      publishStatus: 'Pending Review',
      sourceType: 'AI Brief',
    };

    setState((prev) => ({
      ...prev,
      articles: [brief, ...prev.articles],
      auditLogs: appendLog(prev, 'AI tạo bản tin tổng hợp đầu ca', 'Newsroom'),
    }));
    return brief;
  };

  // Bulk CSV / Excel Importer across all 6 operational pillars
  const applyCsvImport = (dataset: CsvImportDataset, rows: Record<string, string>[]): number => {
    const targetModule = CSV_DATASET_TO_MODULE[dataset];
    if (
      !currentUser.canEdit ||
      rows.length === 0 ||
      resolveModuleIngestionMode(state.ingestionConfig, targetModule) === 'api'
    ) {
      return 0;
    }
    let applied = 0;

    setState((prev) => {
      if (resolveModuleIngestionMode(prev.ingestionConfig, targetModule) === 'api') {
        return prev;
      }
      const nextLines = [...prev.lines];
      const nextEquipment = [...prev.equipment];
      const nextNcrs = [...prev.ncrs];
      const nextMaterials = [...prev.materials];
      const nextManpower = [...prev.manpowerDepts];
      const nextModels = [...prev.newModels];

      const allowed = (vId: VendorId) =>
        currentUser.vendorScope === 'ALL' || currentUser.vendorScope === vId;

      if (dataset === 'lines') {
        const canApproveProd = currentUser.canCreate && currentUser.canEdit;
        rows.forEach((r) => {
          const code = (r.lineCode || r.line_code || '').trim();
          const actual = Number(r.actualQty || r.actual_qty || 0);
          const statusRaw = (r.status || '').trim();
          const parsedStatus: ProductionLine['status'] =
            statusRaw === 'Stopped' || statusRaw === 'Test / Setup' ? statusRaw : 'Running';
          const idx = nextLines.findIndex((l) => l.lineCode.toLowerCase() === code.toLowerCase());
          if (idx >= 0 && !Number.isNaN(actual) && allowed(nextLines[idx].vendorId)) {
            const target = nextLines[idx];
            const safeStatus: ProductionLine['status'] =
              !canApproveProd && target.status !== 'Running' && parsedStatus === 'Running'
                ? target.status
                : parsedStatus;
            const nextActual = Math.max(0, Math.round(actual));
            nextLines[idx] = {
              ...target,
              actualQty: nextActual,
              status: safeStatus,
              oee:
                safeStatus === 'Stopped'
                  ? Math.max(40, Math.round((nextActual / Math.max(1, target.plannedQty)) * 80))
                  : Math.min(99, Math.round((nextActual / Math.max(1, target.plannedQty)) * 100)),
            };
            applied += 1;
          }
        });
      } else if (dataset === 'eqm') {
        const canApproveEqm = currentUser.canCreate && currentUser.canEdit;
        rows.forEach((r) => {
          const code = (r.machineCode || r.machine_code || '').trim();
          const statusRaw = (r.status || '').trim();
          const avail = Number(r.availabilityPct || r.availability || '');
          const idx = nextEquipment.findIndex(
            (e) => e.machineCode.toLowerCase() === code.toLowerCase()
          );
          if (idx >= 0 && allowed(nextEquipment[idx].vendorId)) {
            const target = nextEquipment[idx];
            const parsedStatus: EquipmentItem['status'] =
              statusRaw === 'Breakdown' || statusRaw === 'Maintenance' || statusRaw === 'Setup'
                ? statusRaw
                : 'Running';
            const safeStatus: EquipmentItem['status'] =
              !canApproveEqm && target.status !== 'Running' && parsedStatus === 'Running'
                ? target.status
                : parsedStatus;
            nextEquipment[idx] = {
              ...target,
              status: safeStatus,
              availabilityPct:
                !Number.isNaN(avail) && avail > 0
                  ? Math.max(0, Math.min(100, avail))
                  : target.availabilityPct,
            };
            applied += 1;
          }
        });
      } else if (dataset === 'quality') {
        const canApproveQuality = currentUser.canCreate && currentUser.canEdit;
        rows.forEach((r) => {
          const id = (r.id || r.ncrId || '').trim();
          const statusRaw = (r.status || '').trim();
          const qty = Number(r.defectQty || r.defect_qty || '');
          const idx = nextNcrs.findIndex((n) => n.id.toLowerCase() === id.toLowerCase());
          if (idx >= 0 && allowed(nextNcrs[idx].vendorId)) {
            const parsedStatus: NcrRecord['status'] =
              statusRaw === 'Investigating' || statusRaw === 'Verified' || statusRaw === 'Closed'
                ? statusRaw
                : 'Open';
            const safeStatus: NcrRecord['status'] =
              !canApproveQuality && (parsedStatus === 'Verified' || parsedStatus === 'Closed')
                ? 'Investigating'
                : parsedStatus;
            nextNcrs[idx] = {
              ...nextNcrs[idx],
              status: safeStatus,
              defectQty: !Number.isNaN(qty) && qty >= 0 ? Math.round(qty) : nextNcrs[idx].defectQty,
            };
            applied += 1;
          }
        });
      } else if (dataset === 'materials') {
        rows.forEach((r) => {
          const code = (r.materialCode || r.material_code || '').trim();
          const availRaw = Number(r.availableQty || r.available_qty || 0);
          const idx = nextMaterials.findIndex(
            (m) => m.materialCode.toLowerCase() === code.toLowerCase()
          );
          if (idx >= 0 && !Number.isNaN(availRaw) && allowed(nextMaterials[idx].vendorId)) {
            const m = nextMaterials[idx];
            const avail = Math.max(0, Math.round(availRaw));
            const shortageQty = Math.max(0, m.demandQty - avail);
            nextMaterials[idx] = {
              ...m,
              availableQty: avail,
              shortageQty,
              purchaseStatus:
                shortageQty === 0
                  ? 'Sufficient'
                  : m.purchaseStatus === 'Sufficient'
                    ? 'PO Pending'
                    : m.purchaseStatus,
            };
            applied += 1;
          }
        });
      } else if (dataset === 'manpower') {
        if (currentUser.canCreate && currentUser.canEdit) {
          rows.forEach((r) => {
            const vId = (r.vendorId || r.vendor || '').trim().toUpperCase();
            const actualRaw = Number(r.actual || r.manpower_actual || 0);
            const idx = nextManpower.findIndex((m) => m.vendorId.toUpperCase() === vId);
            if (idx >= 0 && !Number.isNaN(actualRaw) && allowed(nextManpower[idx].vendorId)) {
              const m = nextManpower[idx];
              const safeActual = Math.max(0, Math.min(5000, Math.round(actualRaw)));
              nextManpower[idx] = { ...m, actual: safeActual, shortage: Math.max(0, m.planned - safeActual) };
              applied += 1;
            }
          });
        }
      } else if (dataset === 'new-model') {
        const canApproveCompletion = currentUser.canCreate && currentUser.canEdit;
        rows.forEach((r) => {
          const code = (r.projectCode || r.project_code || '').trim();
          const stageIdx = Number(r.stageIndex ?? r.stage_index ?? 0);
          const pct = Number(r.progressPct ?? r.progress_pct ?? 0);
          const stRaw = (r.status || '').trim();
          const idx = nextModels.findIndex(
            (nm) => nm.projectCode.toLowerCase() === code.toLowerCase()
          );
          if (idx >= 0 && allowed(nextModels[idx].vendorId) && stageIdx >= 0 && stageIdx < nextModels[idx].stages.length) {
            const nm = nextModels[idx];
            const safePct = canApproveCompletion
              ? Math.max(0, Math.min(100, Math.round(pct)))
              : Math.max(0, Math.min(99, Math.round(pct)));
            const rawStatus: NewModelProject['stages'][number]['status'] =
              stRaw === 'Completed' || stRaw === 'Delayed' || stRaw === 'At Risk'
                ? (stRaw as NewModelProject['stages'][number]['status'])
                : 'On Track';
            const safeStatus: NewModelProject['stages'][number]['status'] =
              !canApproveCompletion && rawStatus === 'Completed'
                ? 'On Track'
                : safePct === 100 && canApproveCompletion
                  ? 'Completed'
                  : safePct < 100 && rawStatus === 'Completed'
                    ? 'On Track'
                    : rawStatus;
            const updatedStages = nm.stages.map((st, sIdx) =>
              sIdx === stageIdx
                ? {
                    ...st,
                    progressPct: safePct,
                    status: safeStatus,
                    actualCompletion:
                      safePct === 100 && safeStatus === 'Completed'
                        ? '2026-12-08'
                        : safePct > 0
                          ? 'In Progress'
                          : 'Pending',
                  }
                : st
            );
            nextModels[idx] = syncNewModelFromStages(nm, updatedStages);
            applied += 1;
          }
        });
      }

      return {
        ...prev,
        lines: nextLines,
        equipment: nextEquipment,
        ncrs: nextNcrs,
        materials: nextMaterials,
        manpowerDepts: nextManpower,
        newModels: nextModels,
        auditLogs: appendLog(prev, `Import CSV/Excel (${dataset})`, `${applied} dòng cập nhật`),
      };
    });

    return applied;
  };

  const updateAlertChannels = (patch: Partial<AlertChannelSettings>) => {
    if (
      currentUser.role !== 'Central Group Admin' &&
      !(currentUser.vendorScope === 'ALL' && currentUser.canApproveAI)
    ) {
      return;
    }
    setState((prev) => ({
      ...prev,
      alertChannels: { ...prev.alertChannels, ...patch },
      auditLogs: appendLog(prev, 'Cập nhật kênh cảnh báo', 'Alert Channels'),
    }));
  };

  const dispatchOutboundAlert = async (
    channel: OutboundDispatchLog['channel'],
    title: string,
    targetVendor: VendorId | 'ALL',
    summary?: string
  ): Promise<OutboundDispatchLog> => {
    const canDispatch =
      currentUser.canCreate &&
      currentUser.canEdit &&
      (currentUser.vendorScope === 'ALL' ||
        targetVendor === currentUser.vendorScope ||
        targetVendor === 'ALL');

    const scopedTarget: VendorId | 'ALL' =
      currentUser.vendorScope !== 'ALL' ? currentUser.vendorScope : targetVendor;

    if (!canDispatch) {
      return {
        id: `dsp-blocked-${Date.now()}`,
        channel,
        title,
        targetVendor: scopedTarget,
        recipient: 'Blocked (RBAC)',
        timestamp: '08 Dec 2026 ' + new Date().toTimeString().slice(0, 5),
        status: 'Simulated',
      };
    }

    let status: OutboundDispatchLog['status'] = 'Simulated';
    const recipient =
      channel === 'Email Digest'
        ? state.alertChannels.emailRecipients
        : channel === 'Webhook'
          ? state.alertChannels.webhookUrl || 'Webhook URL'
          : channel === 'KakaoWork'
            ? 'Korea HQ Ops Channel'
            : 'VN Factory Zalo OA';

    try {
      const res = await fetch('/api/dispatch-alert', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          channel,
          title,
          summary,
          vendor: scopedTarget,
          webhookUrl: state.alertChannels.webhookUrl,
          recipient,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.status === 'Delivered') status = 'Delivered';
      }
    } catch {
      status = 'Simulated';
    }

    const log: OutboundDispatchLog = {
      id: `dsp-${Date.now()}`,
      channel,
      title,
      targetVendor: scopedTarget,
      recipient,
      timestamp: '08 Dec 2026 ' + new Date().toTimeString().slice(0, 5),
      status,
    };

    setState((prev) => ({
      ...prev,
      dispatchLogs: [log, ...prev.dispatchLogs].slice(0, 30),
      auditLogs: appendLog(prev, `Phát tin qua ${channel}`, title.slice(0, 48)),
    }));
    return log;
  };

  const addShipment: PlatformContextValue['addShipment'] = (shipment) => {
    if (!currentUser.canCreate || !currentUser.canEdit) return;
    const effectiveVendor =
      currentUser.vendorScope === 'ALL' ? shipment.vendorId : currentUser.vendorScope;
    setState((prev) => ({
      ...prev,
      shipments: [
        { ...shipment, vendorId: effectiveVendor, id: `po-${Date.now()}` },
        ...prev.shipments,
      ],
      auditLogs: appendLog(prev, `Thêm đơn hàng PO ${shipment.poNumber}`, `${effectiveVendor} · ${shipment.lineCode}`),
    }));
  };

  const updateShipment: PlatformContextValue['updateShipment'] = (id, patch) => {
    if (!currentUser.canEdit) return;
    const canApproveProd = currentUser.canCreate && currentUser.canEdit;

    setState((prev) => {
      const target = prev.shipments.find((s) => s.id === id);
      if (!target) return prev;
      if (currentUser.vendorScope !== 'ALL' && target.vendorId !== currentUser.vendorScope) {
        return prev;
      }

      const safeShippedQty =
        patch.shippedQty !== undefined && !Number.isNaN(patch.shippedQty)
          ? Math.max(0, Math.min(target.orderQty, Math.round(patch.shippedQty)))
          : target.shippedQty;

      const safeStatus: CustomerOrderShipment['status'] =
        !canApproveProd && patch.status === 'Shipped'
          ? target.status
          : patch.status ?? target.status;

      const safeOtdPct =
        canApproveProd && patch.otdPct !== undefined && !Number.isNaN(patch.otdPct)
          ? Math.max(0, Math.min(100, Math.round(patch.otdPct)))
          : target.otdPct;

      return {
        ...prev,
        shipments: prev.shipments.map((s) =>
          s.id === id
            ? {
                ...s,
                ...patch,
                shippedQty: safeShippedQty,
                status: safeStatus,
                otdPct: safeOtdPct,
              }
            : s
        ),
        auditLogs: appendLog(
          prev,
          `Cập nhật giao hàng ${target.poNumber}`,
          patch.shippedQty !== undefined
            ? `Đã giao: ${safeShippedQty.toLocaleString()}/${target.orderQty.toLocaleString()}`
            : safeStatus
        ),
      };
    });
  };

  const addShiftHandover: PlatformContextValue['addShiftHandover'] = (handover) => {
    if (!currentUser.canCreate || !currentUser.canEdit) return;
    const effectiveVendor =
      currentUser.vendorScope !== 'ALL' ? currentUser.vendorScope : handover.vendorId;
    const id = `SH-${Date.now().toString().slice(-6)}-${effectiveVendor.slice(0, 3)}`;
    const entry: ShiftHandoverRecord = {
      ...handover,
      vendorId: effectiveVendor,
      id,
      status: 'Pending Sign-off',
    };
    setState((prev) => ({
      ...prev,
      shiftHandovers: [entry, ...prev.shiftHandovers],
      auditLogs: appendLog(prev, `Lập biên bản giao ca ${id}`, `${effectiveVendor} · ${handover.shiftTransition}`),
    }));
  };

  const signOffShiftHandover: PlatformContextValue['signOffShiftHandover'] = (id) => {
    if (!currentUser.canEdit) return;
    const signedAt = `08 Dec 2026 ${new Date().toTimeString().slice(0, 5)}`;
    setState((prev) => {
      const target = prev.shiftHandovers.find((h) => h.id === id);
      if (!target) return prev;
      if (currentUser.vendorScope !== 'ALL' && target.vendorId !== currentUser.vendorScope) {
        return prev;
      }
      return {
        ...prev,
        shiftHandovers: prev.shiftHandovers.map((h) =>
          h.id === id ? { ...h, status: 'Signed Off', signedOffAt: signedAt } : h
        ),
        auditLogs: appendLog(prev, `Xác nhận nhận ca ${id}`, `${target.vendorId} · Shift Handover`),
      };
    });
  };

  const runSlaAutoEscalation = (): number => {
    if (!currentUser.canCreate || !currentUser.canEdit) return 0;
    let escalatedCount = 0;
    const nowMs = Date.now();
    setState((prev) => {
      const breachedIds: string[] = [];
      const nextIssues = prev.issues.map((iss) => {
        if (currentUser.vendorScope !== 'ALL' && iss.vendorId !== currentUser.vendorScope) {
          return iss;
        }
        if (iss.status === 'Đã giải quyết' || iss.escalated) return iss;
        const openedMs = iss.openedAtIso ? Date.parse(iss.openedAtIso) : nowMs - 5 * 3600 * 1000;
        const limitHrs = iss.slaHours ?? (iss.severity === 'Cao' ? 4 : iss.severity === 'Trung bình' ? 12 : 24);
        const elapsedHrs = (nowMs - openedMs) / 3600000;
        const breached = elapsedHrs >= limitHrs || iss.status === 'Quá hạn';
        if (!breached) return iss;
        breachedIds.push(iss.id);
        return {
          ...iss,
          escalated: true,
          autoEscalated: true,
          severity: 'Cao' as const,
          history: [
            {
              timestamp: '08 Dec ' + new Date().toTimeString().slice(0, 5),
              actor: 'Auto-SLA Escalation Engine',
              note: `Tự động chuyển cấp do quá SLA (${limitHrs}h)`,
            },
            ...iss.history,
          ],
        };
      });
      escalatedCount = breachedIds.length;
      if (breachedIds.length === 0) return prev;
      return {
        ...prev,
        issues: nextIssues,
        notifications: [
          ...breachedIds.map((bid) => {
            const target = prev.issues.find((i) => i.id === bid)!;
            return {
              id: `n-sla-${bid}-${nowMs}`,
              title: `[Auto-SLA] ${target.id} (${target.vendorId}) vượt ngưỡng xử lý -> Đã leo thang Group`,
              vendorId: target.vendorId,
              department: target.department,
              severity: 'Cao' as const,
              timestamp: 'Vừa xong',
              read: false,
              targetPage: 'control-tower' as const,
            };
          }),
          ...prev.notifications,
        ],
        auditLogs: appendLog(
          prev,
          `Auto-SLA Escalation (${breachedIds.join(', ')})`,
          'Control Tower SLA'
        ),
      };
    });
    return escalatedCount;
  };

  const uploadEvidenceFile = async (file: File): Promise<EvidenceFile> => {
    const base64Data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });

    try {
      const res = await fetch('/api/uploads', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          filename: file.name,
          mimeType: file.type,
          base64Data,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        return {
          id: data.id || `ev-${Date.now()}`,
          name: data.name || file.name,
          url: data.url,
          mimeType: data.mimeType || file.type,
          uploadedAt: '08 Dec 2026 ' + new Date().toTimeString().slice(0, 5),
          uploadedBy: currentUser.name,
        };
      }
    } catch {
      // fallback to local preview DataURL if offline/preview
    }

    return {
      id: `ev-local-${Date.now()}`,
      name: file.name,
      url: base64Data,
      mimeType: file.type,
      uploadedAt: '08 Dec 2026 ' + new Date().toTimeString().slice(0, 5),
      uploadedBy: currentUser.name,
    };
  };

  const canApproveGroupKaizen =
    currentUser.vendorScope === 'ALL' &&
    (currentUser.canApproveAI || currentUser.role === 'Central Group Admin');

  const computeKaizenTotal = (s: {
    impact: number;
    feasibility: number;
    costEfficiency: number;
    scalability: number;
  }) => {
    const clamp = (n: number) => Math.max(1, Math.min(10, Math.round(n)));
    const imp = clamp(s.impact);
    const fea = clamp(s.feasibility);
    const cos = clamp(s.costEfficiency);
    const sca = clamp(s.scalability);
    const totalScore = Math.round(imp * 3 + fea * 2 + cos * 3 + sca * 2);
    return { impact: imp, feasibility: fea, costEfficiency: cos, scalability: sca, totalScore };
  };

  const addKaizen: PlatformContextValue['addKaizen'] = (proposal) => {
    if (!currentUser.canCreate || !currentUser.canEdit) return;
    const effectiveVendor =
      currentUser.vendorScope !== 'ALL' ? currentUser.vendorScope : proposal.vendorId;
    const safeStage: KaizenProposal['stage'] =
      proposal.stage === 'Best Practice' && !canApproveGroupKaizen
        ? 'Standardized'
        : proposal.stage;
    const defaultScores = computeKaizenTotal({
      impact: 7,
      feasibility: 8,
      costEfficiency: 7,
      scalability: 7,
    });

    setState((prev) => {
      const id = `KZN-2612-${String(prev.kaizens.length + 1).padStart(2, '0')}`;
      const newRecord: KaizenProposal = {
        ...proposal,
        id,
        vendorId: effectiveVendor,
        beforeValue: Number.isFinite(proposal.beforeValue) ? proposal.beforeValue : 0,
        afterValue: Number.isFinite(proposal.afterValue) ? proposal.afterValue : 0,
        monthlySavingsUsd: Math.max(0, Math.round(proposal.monthlySavingsUsd || 0)),
        manhoursSavedMonth: Math.max(0, Math.round(proposal.manhoursSavedMonth || 0)),
        submittedDate: '2026-12-08',
        stage: safeStage,
        scores: defaultScores,
        isBestPractice: safeStage === 'Best Practice' && canApproveGroupKaizen,
        replications: [],
      };
      return {
        ...prev,
        kaizens: [newRecord, ...prev.kaizens],
        auditLogs: appendLog(
          prev,
          `Tạo đề xuất Kaizen ${id}`,
          `${effectiveVendor} · ${newRecord.lineCode}`
        ),
      };
    });
  };

  const updateKaizen: PlatformContextValue['updateKaizen'] = (id, patch) => {
    if (!currentUser.canEdit) return;
    const canEditFullProposal = currentUser.canCreate && currentUser.canEdit;

    setState((prev) => {
      const target = prev.kaizens.find((k) => k.id === id);
      if (!target) return prev;
      if (currentUser.vendorScope !== 'ALL' && target.vendorId !== currentUser.vendorScope) {
        return prev;
      }

      let safeStage = patch.stage ?? target.stage;
      if (!canApproveGroupKaizen && safeStage === 'Best Practice') {
        safeStage = target.stage;
      }
      if (!canEditFullProposal && (safeStage === 'Verified' || safeStage === 'Standardized')) {
        safeStage = target.stage;
      }

      if (!canEditFullProposal) {
        // Line/QA Clerks may only record Before/After field measurements, evidence photos, and Idea/Pilot stage
        const clerkPatch: Partial<KaizenProposal> = {
          beforeValue:
            patch.beforeValue !== undefined && Number.isFinite(patch.beforeValue)
              ? patch.beforeValue
              : target.beforeValue,
          afterValue:
            patch.afterValue !== undefined && Number.isFinite(patch.afterValue)
              ? patch.afterValue
              : target.afterValue,
          beforeImageUrl:
            patch.beforeImageUrl !== undefined ? patch.beforeImageUrl : target.beforeImageUrl,
          afterImageUrl:
            patch.afterImageUrl !== undefined ? patch.afterImageUrl : target.afterImageUrl,
          evidenceFiles: patch.evidenceFiles ?? target.evidenceFiles,
          stage: safeStage,
        };
        return {
          ...prev,
          kaizens: prev.kaizens.map((k) => (k.id === id ? { ...k, ...clerkPatch } : k)),
          auditLogs: appendLog(
            prev,
            `Cập nhật số liệu Kaizen ${id}`,
            `${target.vendorId} · ${safeStage}`
          ),
        };
      }

      const safePatch: Partial<KaizenProposal> = {
        ...patch,
        vendorId: target.vendorId,
        stage: safeStage,
        isBestPractice: canApproveGroupKaizen
          ? (patch.isBestPractice ?? target.isBestPractice)
          : target.isBestPractice,
        scores: target.scores,
        replications: target.replications,
      };
      if (patch.monthlySavingsUsd !== undefined) {
        safePatch.monthlySavingsUsd = Math.max(0, Math.round(patch.monthlySavingsUsd));
      }
      if (patch.manhoursSavedMonth !== undefined) {
        safePatch.manhoursSavedMonth = Math.max(0, Math.round(patch.manhoursSavedMonth));
      }

      return {
        ...prev,
        kaizens: prev.kaizens.map((k) => (k.id === id ? { ...k, ...safePatch } : k)),
        auditLogs: appendLog(prev, `Cập nhật Kaizen ${id}`, `${target.vendorId} · ${safeStage}`),
      };
    });
  };

  const scoreAndCertifyKaizen: PlatformContextValue['scoreAndCertifyKaizen'] = (
    id,
    rawScores,
    promoteBestPractice
  ) => {
    if (!canApproveGroupKaizen) return;
    const computed = computeKaizenTotal(rawScores);

    setState((prev) => {
      const target = prev.kaizens.find((k) => k.id === id);
      if (!target) return prev;
      const nextBest = promoteBestPractice;
      const nextStage: KaizenProposal['stage'] = nextBest
        ? 'Best Practice'
        : target.stage === 'Best Practice'
          ? 'Standardized'
          : target.stage;

      const shouldPublishNews = nextBest && !target.isBestPractice;
      const autoArticle: NewsArticle | null = shouldPublishNews
        ? {
            id: `art-kzn-${Date.now()}`,
            category: 'TÍCH CỰC',
            department: target.department,
            vendorId: target.vendorId,
            headline: `Best Practice (${target.vendorId}): ${target.title} (+$${target.monthlySavingsUsd.toLocaleString()}/tháng)`,
            summary: `Đạt ${computed.totalScore}/100 điểm Kaizen. Được phê duyệt nhân rộng chuẩn hóa sang các Vendor trong Group.`,
            fullText: [
              `Hội đồng Kỹ thuật Group vừa chứng nhận sáng kiến ${target.id} tại ${target.vendorId} (${target.lineCode}) đạt chuẩn Group Best Practice với điểm đánh giá ${computed.totalScore}/100.`,
              `Trước cải tiến: ${target.problemBefore}`,
              `Sau cải tiến: ${target.solutionAfter} — Tiết kiệm ước tính $${target.monthlySavingsUsd.toLocaleString()}/tháng và ${target.manhoursSavedMonth} giờ công.`,
            ],
            koHeadline: `[Best Practice] ${target.vendorId}: ${target.koTitle || target.title} (${computed.totalScore}점)`,
            koSummary: `Kaizen 평가 ${computed.totalScore}/100점 획득. 전 벤더 수평 전개(Yokoten) 표준으로 승인되었습니다.`,
            koFullText: [
              `그룹 기술위원회가 ${target.vendorId}(${target.lineCode})의 ${target.id} 개선 과제를 그룹 Best Practice(${computed.totalScore}/100점)로 인증했습니다.`,
              `예상 절감 효과: 월 $${target.monthlySavingsUsd.toLocaleString()} 및 ${target.manhoursSavedMonth} 공수(시간).`,
            ],
            date: '08 Dec 2026',
            author: 'Kaizen Committee · Group Ops',
            koAuthor: '그룹 개선위원회',
            imageUrl: IMAGE_ASSETS.newModelSetup,
            linkedPage: 'kaizen',
            publishStatus: 'Published',
            sourceType: 'Auto-Dispatch',
          }
        : null;

      return {
        ...prev,
        kaizens: prev.kaizens.map((k) =>
          k.id === id
            ? {
                ...k,
                scores: computed,
                isBestPractice: nextBest,
                stage: nextStage,
                approvedBy: nextBest ? currentUser.name : k.approvedBy,
                approvedAt: nextBest ? '08 Dec 2026' : k.approvedAt,
              }
            : k
        ),
        articles: autoArticle ? [autoArticle, ...prev.articles] : prev.articles,
        notifications: shouldPublishNews
          ? [
              {
                id: `n-kzn-${Date.now()}`,
                title: `Best Practice mới (${target.vendorId}): ${target.title} (${computed.totalScore}/100đ)`,
                vendorId: target.vendorId,
                department: target.department,
                severity: 'Thấp',
                timestamp: 'Vừa xong',
                read: false,
                targetPage: 'kaizen',
              },
              ...prev.notifications,
            ]
          : prev.notifications,
        auditLogs: appendLog(
          prev,
          `Chấm điểm Kaizen ${id} (${computed.totalScore}đ)`,
          nextBest ? 'Chứng nhận Best Practice' : 'Cập nhật điểm Kaizen'
        ),
      };
    });
  };

  const assignKaizenReplication: PlatformContextValue['assignKaizenReplication'] = (
    kaizenId,
    replication
  ) => {
    if (!canApproveGroupKaizen) return;
    setState((prev) => {
      const target = prev.kaizens.find((k) => k.id === kaizenId);
      if (!target || !target.isBestPractice) return prev;
      if (replication.vendorId === target.vendorId) return prev;
      const exists = target.replications.some((r) => r.vendorId === replication.vendorId);
      const nextReps = exists
        ? target.replications.map((r) =>
            r.vendorId === replication.vendorId ? { ...r, ...replication } : r
          )
        : [...target.replications, replication];

      return {
        ...prev,
        kaizens: prev.kaizens.map((k) =>
          k.id === kaizenId ? { ...k, replications: nextReps } : k
        ),
        notifications: [
          {
            id: `n-rep-${Date.now()}-${replication.vendorId}`,
            title: `Nhân rộng Best Practice ${target.id} -> ${replication.vendorId} (${replication.targetLine})`,
            vendorId: replication.vendorId,
            department: target.department,
            severity: 'Thấp',
            timestamp: 'Vừa xong',
            read: false,
            targetPage: 'kaizen',
          },
          ...prev.notifications,
        ],
        auditLogs: appendLog(
          prev,
          `Giao nhân rộng ${kaizenId}`,
          `${replication.vendorId} (${replication.targetLine})`
        ),
      };
    });
  };

  const updateKaizenReplication: PlatformContextValue['updateKaizenReplication'] = (
    kaizenId,
    vendorId,
    patch
  ) => {
    if (!(currentUser.canCreate && currentUser.canEdit)) return;
    if (currentUser.vendorScope !== 'ALL' && currentUser.vendorScope !== vendorId) return;

    setState((prev) => {
      const target = prev.kaizens.find((k) => k.id === kaizenId);
      if (!target || !target.isBestPractice) return prev;
      if (target.vendorId === vendorId) return prev;
      const repExists = target.replications.some((r) => r.vendorId === vendorId);

      const nextStatus = patch.status ?? 'In Rollout';
      const defaultLine =
        prev.lines.find((l) => l.vendorId === vendorId)?.lineCode || `${vendorId}-L01`;

      const nextReps: KaizenReplication[] = repExists
        ? target.replications.map((r) => {
            if (r.vendorId !== vendorId) return r;
            const resolvedStatus = patch.status ?? r.status;
            return {
              ...r,
              ...patch,
              vendorId,
              completedDate:
                resolvedStatus === 'Adopted'
                  ? patch.completedDate || r.completedDate || '08 Dec 2026'
                  : r.completedDate,
              verifiedSavingsUsd:
                patch.verifiedSavingsUsd !== undefined
                  ? Math.max(0, Math.round(patch.verifiedSavingsUsd))
                  : r.verifiedSavingsUsd,
            };
          })
        : [
            ...target.replications,
            {
              vendorId,
              targetLine: patch.targetLine || defaultLine,
              status: nextStatus,
              assignedOwner: patch.assignedOwner || currentUser.name,
              verifiedSavingsUsd:
                patch.verifiedSavingsUsd !== undefined
                  ? Math.max(0, Math.round(patch.verifiedSavingsUsd))
                  : 0,
              completedDate: nextStatus === 'Adopted' ? '08 Dec 2026' : undefined,
            },
          ];

      return {
        ...prev,
        kaizens: prev.kaizens.map((k) =>
          k.id === kaizenId ? { ...k, replications: nextReps } : k
        ),
        auditLogs: appendLog(
          prev,
          repExists ? `Cập nhật nhân rộng ${kaizenId}` : `Đăng ký áp dụng ${kaizenId}`,
          `${vendorId} · ${patch.status || 'In Rollout'}`
        ),
      };
    });
  };

  const deleteKaizen = (id: string): boolean => {
    if (!currentUser.canDelete) return false;
    const target = state.kaizens.find((k) => k.id === id);
    if (!target) return false;
    setState((prev) => ({
      ...prev,
      kaizens: prev.kaizens.filter((k) => k.id !== id),
      auditLogs: appendLog(prev, `Xóa Kaizen ${id}`, target.vendorId),
    }));
    return true;
  };

  const addVendor: PlatformContextValue['addVendor'] = (input) => {
    if (currentUser.role !== 'Central Group Admin') {
      return { ok: false, error: 'Only Central Group Admin can add vendors.' };
    }
    const cleanId = input.id.trim().toUpperCase().replace(/\s+/g, ' ');
    if (cleanId.length < 2 || cleanId.length > 24 || cleanId === 'ALL') {
      return { ok: false, error: 'Vendor code must be 2–24 characters and cannot be ALL.' };
    }
    if (state.vendors.some((v) => v.id.toUpperCase() === cleanId)) {
      return { ok: false, error: `Vendor "${cleanId}" already exists.` };
    }

    const shortCode =
      cleanId.replace(/[^A-Z0-9]/g, '').slice(0, 6) || cleanId.slice(0, 6);
    const plannedHeadcount = Math.max(10, Math.round(input.manpowerPlanned || 120));
    const lineCode = (input.initialLineCode?.trim() || `${shortCode}-L01`).toUpperCase();
    const modelName = input.initialModelName?.trim() || 'SMT / Precision Line A';
    const director = input.director.trim() || 'Plant Director';

    const newVendor: Vendor = {
      id: cleanId,
      shortCode,
      name: input.name.trim() || `${cleanId} Precision Vina`,
      factoryName: input.factoryName.trim() || `${cleanId} Factory – Industrial Park`,
      location: input.location.trim() || 'Bắc Ninh',
      healthScore: 90,
      status: 'ỔN ĐỊNH',
      linesCount: 1,
      activeLines: 1,
      stoppedLines: 0,
      testLines: 0,
      oee: 90,
      plannedOutput: 40000,
      actualOutput: 36000,
      totalEquipment: 48,
      runningEquipment: 46,
      maintenanceEquipment: 2,
      breakdownEquipment: 0,
      setupEquipment: 0,
      defectRate: 0.48,
      ppm: 480,
      manpowerPlanned: plannedHeadcount,
      manpowerActual: plannedHeadcount,
      materialReadiness: 96,
      newModelProgress: 85,
      director,
      integrationSource: input.integrationSource || 'GMES',
    };

    const starterLine: ProductionLine = {
      id: `line-${shortCode.toLowerCase()}-${Date.now().toString().slice(-4)}`,
      vendorId: cleanId,
      lineCode,
      modelName,
      status: 'Running',
      plannedQty: 40000,
      actualQty: 36000,
      oee: 90,
      downtimeMinutes: 10,
      shiftLeader: director,
      dailyLogs: [
        { date: '06 Dec', planned: 40000, actual: 35600, downtimeMin: 14 },
        { date: '07 Dec', planned: 40000, actual: 36200, downtimeMin: 10 },
        { date: '08 Dec', planned: 40000, actual: 36000, downtimeMin: 10 },
      ],
    };

    const dayShift = Math.round(plannedHeadcount * 0.62);
    const starterManpower: ManpowerDeptBreakdown = {
      vendorId: cleanId,
      department: 'Production',
      planned: plannedHeadcount,
      actual: plannedHeadcount,
      shortage: 0,
      skillCoveragePct: 90,
      seniorityAvgMonths: 14,
      weeklyPrevPlanned: plannedHeadcount,
      dayShiftActual: dayShift,
      nightShiftActual: Math.max(0, plannedHeadcount - dayShift),
      skillScores: [90, 90, 90, 90, 90],
    };

    setState((prev) => ({
      ...prev,
      vendors: [...prev.vendors, newVendor],
      lines: [...prev.lines, starterLine],
      manpowerDepts: [...prev.manpowerDepts, starterManpower],
      notifications: [
        {
          id: `n-vnd-${Date.now()}`,
          title: `Đã thêm nhà máy Vendor mới: ${cleanId} (${newVendor.factoryName})`,
          vendorId: cleanId,
          department: 'Production',
          severity: 'Thấp',
          timestamp: 'Vừa xong',
          read: false,
          targetPage: 'control-tower',
        },
        ...prev.notifications,
      ],
      auditLogs: appendLog(prev, `Thêm Vendor mới ${cleanId}`, `${newVendor.factoryName} · ${lineCode}`),
    }));

    return { ok: true };
  };

  const removeVendor: PlatformContextValue['removeVendor'] = (vendorId) => {
    if (currentUser.role !== 'Central Group Admin') {
      return { ok: false, error: 'Only Central Group Admin can remove vendors.' };
    }
    if (state.vendors.length <= 1) {
      return { ok: false, error: 'Cannot remove the last remaining vendor.' };
    }
    if (!state.vendors.some((v) => v.id === vendorId)) {
      return { ok: false, error: `Vendor "${vendorId}" not found.` };
    }

    if (selectedVendorFilter === vendorId) {
      setSelectedVendorFilterRaw('ALL');
    }
    if (inspectVendorId === vendorId) {
      setInspectVendorIdRaw(null);
    }
    if (activeArticle && activeArticle.vendorId === vendorId) {
      setActiveArticle(null);
    }

    setState((prev) => ({
      ...prev,
      vendors: prev.vendors.filter((v) => v.id !== vendorId),
      lines: prev.lines.filter((l) => l.vendorId !== vendorId),
      equipment: prev.equipment.filter((e) => e.vendorId !== vendorId),
      maintenanceEvents: prev.maintenanceEvents.filter((m) => m.vendorId !== vendorId),
      mroParts: prev.mroParts.filter((p) => p.vendorId !== vendorId),
      transfers: prev.transfers.filter((t) => t.fromVendor !== vendorId && t.toVendor !== vendorId),
      ncrs: prev.ncrs.filter((n) => n.vendorId !== vendorId),
      capas: prev.capas.filter((c) => c.vendorId !== vendorId),
      isoRecords: prev.isoRecords.filter((r) => r.vendorId !== vendorId),
      auditChecksheets: prev.auditChecksheets.filter((s) => s.vendorId !== vendorId),
      manpowerDepts: prev.manpowerDepts.filter((m) => m.vendorId !== vendorId),
      materials: prev.materials.filter((m) => m.vendorId !== vendorId),
      newModels: prev.newModels.filter((nm) => nm.vendorId !== vendorId),
      shipments: prev.shipments.filter((s) => s.vendorId !== vendorId),
      shiftHandovers: prev.shiftHandovers.filter((h) => h.vendorId !== vendorId),
      issues: prev.issues.filter((i) => i.vendorId !== vendorId),
      articles: prev.articles.filter((a) => a.vendorId !== vendorId),
      aiInsights: prev.aiInsights.filter((a) => a.affectedVendor !== vendorId),
      notifications: prev.notifications.filter((n) => n.vendorId !== vendorId),
      kaizens: prev.kaizens
        .filter((k) => k.vendorId !== vendorId)
        .map((k) => ({
          ...k,
          replications: k.replications.filter((r) => r.vendorId !== vendorId),
        })),
      auditLogs: appendLog(prev, `Xóa Vendor ${vendorId}`, 'Đã dọn dữ liệu liên quan'),
    }));

    return { ok: true };
  };

  const getModuleIngestionMode: PlatformContextValue['getModuleIngestionMode'] = (moduleId) =>
    resolveModuleIngestionMode(state.ingestionConfig, moduleId);

  const canManualInputForModule: PlatformContextValue['canManualInputForModule'] = (moduleId) =>
    resolveModuleIngestionMode(state.ingestionConfig, moduleId) !== 'api';

  const updateGlobalIngestionMode: PlatformContextValue['updateGlobalIngestionMode'] = (mode) => {
    if (currentUser.role !== 'Central Group Admin') {
      return { ok: false, error: 'Only Central Group Admin can change Data Ingestion Mode.' };
    }
    const labelMap: Record<DataIngestionMode, string> = {
      manual: 'Manual / Excel Only',
      hybrid: 'Hybrid (Manual + Local API)',
      api: 'Local API Auto',
    };
    setState((prev) => ({
      ...prev,
      ingestionConfig: {
        globalMode: mode,
        moduleOverrides: prev.ingestionConfig?.moduleOverrides || {},
      },
      auditLogs: appendLog(prev, 'Đổi chế độ nạp dữ liệu mặc định', labelMap[mode]),
    }));
    return { ok: true };
  };

  const setModuleIngestionMode: PlatformContextValue['setModuleIngestionMode'] = (moduleId, mode) => {
    if (currentUser.role !== 'Central Group Admin') {
      return { ok: false, error: 'Only Central Group Admin can configure screen ingestion mode.' };
    }
    setState((prev) => {
      const nextOverrides = { ...(prev.ingestionConfig?.moduleOverrides || {}) };
      if (mode === 'inherit') {
        delete nextOverrides[moduleId];
      } else {
        nextOverrides[moduleId] = mode;
      }
      return {
        ...prev,
        ingestionConfig: {
          globalMode: prev.ingestionConfig?.globalMode || 'hybrid',
          moduleOverrides: nextOverrides,
        },
        auditLogs: appendLog(
          prev,
          `Cấu hình nạp dữ liệu màn hình ${moduleId.toUpperCase()}`,
          mode === 'inherit' ? 'Theo mặc định hệ thống' : mode.toUpperCase()
        ),
      };
    });
    return { ok: true };
  };

  // =========================================================================
  // NHỊP CẦU OUTSOURCING — Community Magazine Actions (Shared RBAC & Data)
  // =========================================================================
  const isMagGroupAdmin = currentUser.role === 'Central Group Admin';
  const isMagVendorAdmin =
    currentUser.role.startsWith('Vendor Manager') ||
    (currentUser.canCreate && currentUser.canEdit && !isMagGroupAdmin);

  const formatTodayVn = () => {
    const d = new Date();
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    return `${dd}/${mm}/${d.getFullYear()}`;
  };

  const formatNowVn = () => {
    const d = new Date();
    const hh = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `${formatTodayVn()} ${hh}:${min}`;
  };

  const createMagazineArticle: PlatformContextValue['createMagazineArticle'] = (input) => {
    if (!input.title.trim() || !input.summary.trim()) {
      return { ok: false, error: 'Vui lòng nhập đầy đủ tiêu đề và tóm tắt bài viết.' };
    }
    const effectiveVendor: VendorId | 'ALL' =
      currentUser.vendorScope === 'ALL' ? input.vendorId : currentUser.vendorScope;
    const requestedStatus: MagazineArticleStatus = input.status || 'DRAFT';
    const safeStatus: MagazineArticleStatus = isMagGroupAdmin
      ? requestedStatus
      : requestedStatus === 'PUBLISHED' ||
          requestedStatus === 'APPROVED' ||
          requestedStatus === 'REVIEWING' ||
          requestedStatus === 'ARCHIVED'
        ? 'SUBMITTED'
        : requestedStatus;
    const id = `mag-${Date.now()}`;
    const newArticle: MagazineArticle = {
      ...input,
      id,
      vendorId: effectiveVendor,
      featured: isMagGroupAdmin ? Boolean(input.featured) : false,
      status: safeStatus,
      authorId: currentUser.id,
      authorName: currentUser.name,
      authorRole: currentUser.role,
      publishedDate: formatTodayVn(),
      likes: [],
      comments: [],
      isDemo: false,
    };
    setState((prev) => ({
      ...prev,
      magazineArticles: [newArticle, ...prev.magazineArticles],
      notifications:
        safeStatus === 'SUBMITTED'
          ? [
              {
                id: `n-mag-${Date.now()}`,
                title: `[Nhịp Cầu] Bài viết mới chờ duyệt: ${newArticle.title}`,
                vendorId:
                  effectiveVendor === 'ALL' ? prev.vendors[0]?.id || 'KHV' : effectiveVendor,
                department: 'Production',
                severity: 'Thấp',
                timestamp: formatNowVn(),
                read: false,
                targetPage: 'nhip-cau',
              },
              ...prev.notifications,
            ]
          : prev.notifications,
      auditLogs: appendLog(
        prev,
        `Nhịp Cầu · Tạo bài viết (${safeStatus})`,
        `${newArticle.title} · ${effectiveVendor}`
      ),
    }));
    return { ok: true, id };
  };

  const updateMagazineArticle: PlatformContextValue['updateMagazineArticle'] = (id, patch) => {
    const target = state.magazineArticles.find((a) => a.id === id);
    if (!target) return { ok: false, error: 'Không tìm thấy bài viết.' };
    const isOwner = target.authorId === currentUser.id;
    const sameVendor =
      currentUser.vendorScope === 'ALL' || target.vendorId === currentUser.vendorScope;
    if (!isMagGroupAdmin && !isOwner && !(isMagVendorAdmin && sameVendor)) {
      return { ok: false, error: 'Bạn không có quyền chỉnh sửa bài viết này.' };
    }
    setState((prev) => ({
      ...prev,
      magazineArticles: prev.magazineArticles.map((a) => {
        if (a.id !== id) return a;
        const safeVendor: VendorId | 'ALL' =
          currentUser.vendorScope === 'ALL'
            ? (patch.vendorId ?? a.vendorId)
            : currentUser.vendorScope;
        return {
          ...a,
          ...patch,
          vendorId: safeVendor,
          featured: isMagGroupAdmin ? (patch.featured ?? a.featured) : a.featured,
        };
      }),
      auditLogs: appendLog(prev, 'Nhịp Cầu · Cập nhật bài viết', target.title),
    }));
    return { ok: true };
  };

  const transitionMagazineArticle: PlatformContextValue['transitionMagazineArticle'] = (
    id,
    nextStatus,
    options
  ) => {
    const target = state.magazineArticles.find((a) => a.id === id);
    if (!target) return { ok: false, error: 'Không tìm thấy bài viết.' };
    const isOwner = target.authorId === currentUser.id;
    const sameVendor =
      currentUser.vendorScope === 'ALL' || target.vendorId === currentUser.vendorScope;
    const adminOnlyTargets: MagazineArticleStatus[] = [
      'REVIEWING',
      'APPROVED',
      'PUBLISHED',
      'REJECTED',
      'ARCHIVED',
    ];
    if (adminOnlyTargets.includes(nextStatus) && !isMagGroupAdmin) {
      return {
        ok: false,
        error: 'Chỉ Central Group Admin (Ban Biên Tập) mới có quyền duyệt, từ chối, xuất bản hoặc lưu trữ.',
      };
    }
    if (
      (nextStatus === 'DRAFT' || nextStatus === 'SUBMITTED') &&
      !isMagGroupAdmin &&
      !isOwner &&
      !(isMagVendorAdmin && sameVendor)
    ) {
      return { ok: false, error: 'Bạn không có quyền gửi duyệt bài viết này.' };
    }
    setState((prev) => ({
      ...prev,
      magazineArticles: prev.magazineArticles.map((a) =>
        a.id === id
          ? {
              ...a,
              status: nextStatus,
              publishedDate: nextStatus === 'PUBLISHED' ? formatTodayVn() : a.publishedDate,
              scheduledDate: options?.scheduledDate ?? a.scheduledDate,
              reviewNote: options?.reviewNote ?? a.reviewNote,
              reviewedBy: adminOnlyTargets.includes(nextStatus)
                ? currentUser.name
                : a.reviewedBy,
              reviewedAt: adminOnlyTargets.includes(nextStatus) ? formatNowVn() : a.reviewedAt,
            }
          : a
      ),
      auditLogs: appendLog(prev, `Nhịp Cầu · Chuyển trạng thái ${nextStatus}`, target.title),
    }));
    return { ok: true };
  };

  const deleteMagazineArticle: PlatformContextValue['deleteMagazineArticle'] = (id) => {
    const target = state.magazineArticles.find((a) => a.id === id);
    if (!target) return { ok: false, error: 'Không tìm thấy bài viết.' };
    const canDeleteOwnDraft = target.authorId === currentUser.id && target.status === 'DRAFT';
    if (!isMagGroupAdmin && !canDeleteOwnDraft) {
      return { ok: false, error: 'Chỉ Group Admin hoặc tác giả (bản nháp) mới được xóa bài.' };
    }
    setState((prev) => ({
      ...prev,
      magazineArticles: prev.magazineArticles.filter((a) => a.id !== id),
      auditLogs: appendLog(prev, 'Nhịp Cầu · Xóa bài viết', target.title),
    }));
    return { ok: true };
  };

  const toggleMagazineReaction: PlatformContextValue['toggleMagazineReaction'] = (articleId) => {
    setState((prev) => ({
      ...prev,
      magazineArticles: prev.magazineArticles.map((a) => {
        if (a.id !== articleId) return a;
        const hasLiked = a.likes.includes(currentUser.id);
        return {
          ...a,
          likes: hasLiked
            ? a.likes.filter((uid) => uid !== currentUser.id)
            : [...a.likes, currentUser.id],
        };
      }),
    }));
  };

  const addMagazineComment: PlatformContextValue['addMagazineComment'] = (articleId, text) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      magazineArticles: prev.magazineArticles.map((a) => {
        if (a.id !== articleId) return a;
        return {
          ...a,
          comments: [
            ...a.comments,
            {
              id: `mc-${Date.now()}`,
              authorId: currentUser.id,
              authorName: currentUser.name,
              authorRole: currentUser.role,
              vendorScope: currentUser.vendorScope,
              text: trimmed,
              timestamp: formatNowVn(),
            },
          ],
        };
      }),
    }));
  };

  const createMagazineEvent: PlatformContextValue['createMagazineEvent'] = (input) => {
    if (!isMagGroupAdmin && !isMagVendorAdmin) {
      return { ok: false, error: 'Chỉ Group Admin hoặc Vendor Admin mới có quyền tạo sự kiện.' };
    }
    if (!input.title.trim() || !input.location.trim()) {
      return { ok: false, error: 'Vui lòng nhập tên sự kiện và địa điểm.' };
    }
    const id = `evt-${Date.now()}`;
    const vendorsList: VendorId[] | 'ALL' =
      currentUser.vendorScope === 'ALL'
        ? input.participatingVendors
        : [currentUser.vendorScope];
    const newEvt: MagazineEvent = {
      ...input,
      id,
      participatingVendors: vendorsList,
      registeredUserIds: [],
      registeredNames: [],
      participantLimit: Math.max(10, Math.round(input.participantLimit || 100)),
      isDemo: false,
    };
    setState((prev) => ({
      ...prev,
      magazineEvents: [newEvt, ...prev.magazineEvents],
      auditLogs: appendLog(prev, 'Nhịp Cầu · Tạo sự kiện', `${newEvt.title} (${newEvt.date})`),
    }));
    return { ok: true, id };
  };

  const updateMagazineEvent: PlatformContextValue['updateMagazineEvent'] = (id, patch) => {
    if (!isMagGroupAdmin && !isMagVendorAdmin) {
      return { ok: false, error: 'Không có quyền cập nhật sự kiện.' };
    }
    setState((prev) => ({
      ...prev,
      magazineEvents: prev.magazineEvents.map((ev) => (ev.id === id ? { ...ev, ...patch } : ev)),
      auditLogs: appendLog(prev, 'Nhịp Cầu · Cập nhật sự kiện', id),
    }));
    return { ok: true };
  };

  const toggleEventRegistration: PlatformContextValue['toggleEventRegistration'] = (eventId) => {
    const target = state.magazineEvents.find((ev) => ev.id === eventId);
    if (!target) return { ok: false, error: 'Không tìm thấy sự kiện.' };
    const already = target.registeredUserIds.includes(currentUser.id);
    if (!already && target.status === 'Completed') {
      return { ok: false, error: 'Sự kiện đã kết thúc.' };
    }
    if (!already && target.registeredUserIds.length >= target.participantLimit) {
      return { ok: false, error: 'Sự kiện đã đủ số lượng đăng ký.' };
    }
    setState((prev) => ({
      ...prev,
      magazineEvents: prev.magazineEvents.map((ev) => {
        if (ev.id !== eventId) return ev;
        const isReg = ev.registeredUserIds.includes(currentUser.id);
        const nextIds = isReg
          ? ev.registeredUserIds.filter((uid) => uid !== currentUser.id)
          : [...ev.registeredUserIds, currentUser.id];
        const nextNames = isReg
          ? ev.registeredNames.filter((nm) => nm !== currentUser.name)
          : [...ev.registeredNames, currentUser.name];
        const nextStatus: MagazineEvent['status'] =
          nextIds.length >= ev.participantLimit
            ? 'Full'
            : ev.status === 'Full'
              ? 'Open'
              : ev.status;
        return {
          ...ev,
          registeredUserIds: nextIds,
          registeredNames: nextNames,
          status: nextStatus,
        };
      }),
      auditLogs: appendLog(
        prev,
        already ? 'Nhịp Cầu · Hủy đăng ký sự kiện' : 'Nhịp Cầu · Đăng ký sự kiện',
        target.title
      ),
    }));
    return { ok: true, registered: !already };
  };

  const addMagazineGalleryItem: PlatformContextValue['addMagazineGalleryItem'] = (item) => {
    if (!item.imageUrl.trim() || !item.caption.trim()) {
      return { ok: false, error: 'Vui lòng chọn ảnh và nhập chú thích.' };
    }
    const id = `gal-${Date.now()}`;
    const effectiveVendor: VendorId | 'ALL' =
      currentUser.vendorScope === 'ALL' ? item.vendorId : currentUser.vendorScope;
    const newItem: MagazineGalleryItem = {
      ...item,
      id,
      vendorId: effectiveVendor,
      uploadedBy: currentUser.name,
      uploadDate: formatTodayVn(),
      isDemo: false,
    };
    setState((prev) => ({
      ...prev,
      magazineGallery: [newItem, ...prev.magazineGallery],
      auditLogs: appendLog(prev, 'Nhịp Cầu · Tải ảnh Gallery', `${newItem.albumName} · ${effectiveVendor}`),
    }));
    return { ok: true, id };
  };

  const addMagazineRecognition: PlatformContextValue['addMagazineRecognition'] = (rec) => {
    if (!isMagGroupAdmin) {
      return { ok: false, error: 'Chỉ Central Group Admin mới có quyền cập nhật Bảng Vinh Danh.' };
    }
    if (!rec.honoreeName.trim() || !rec.achievement.trim()) {
      return { ok: false, error: 'Vui lòng nhập tên cá nhân/tập thể và thành tích.' };
    }
    const id = `rec-${Date.now()}`;
    setState((prev) => ({
      ...prev,
      magazineRecognitions: [
        { ...rec, id, isDemo: false },
        ...(rec.isSpotlight
          ? prev.magazineRecognitions.map((r) => ({ ...r, isSpotlight: false }))
          : prev.magazineRecognitions),
      ],
      auditLogs: appendLog(prev, 'Nhịp Cầu · Vinh danh mới', `${rec.honoreeName} (${rec.vendorId})`),
    }));
    return { ok: true, id };
  };

  const resetDemoData = () => {
    if (currentUser.role !== 'Central Group Admin') return;
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(STORAGE_KEY);
    }
    setState(getDefaultPersistedState());
  };

  return (
    <PlatformContext.Provider
      value={{
        ...state,
        vendors: computedVendors,
        language,
        setLanguage,
        activePage,
        setActivePage,
        selectedVendorFilter,
        setSelectedVendorFilter,
        isVendorLocked,
        dateRange,
        setDateRange,
        briefingMode,
        setBriefingMode,
        activeArticle,
        setActiveArticle,
        inspectVendorId,
        setInspectVendorId,
        currentUser,
        users: mergedUsers,
        switchUser,
        markNotificationRead,
        markAllNotificationsRead,
        addIssue,
        updateIssue,
        deleteIssue,
        addIssueComment,
        escalateIssue,
        addMaintenanceEvent,
        updateMaintenanceEvent,
        updateEquipment,
        updateMroPart,
        addTransfer,
        updateTransferStatus,
        addNcr,
        updateNcr,
        deleteNcr,
        addCapa,
        updateCapa,
        updateIsoRecord,
        addAuditChecksheet,
        updateAuditChecksheet,
        updateLineOutput,
        addProductionLine,
        updateProductionLine,
        deleteProductionLine,
        updateManpowerDept,
        updateMaterial,
        addMaterial,
        addNewModelProject,
        updateNewModelStage,
        updateNewModelDocuments,
        reviewAiInsight,
        executeAiInsightAction,
        addAiInsight,
        isNewsComposerOpen,
        newsComposerPreset,
        openNewsComposer,
        closeNewsComposer,
        publishArticle,
        updateArticle,
        deleteArticle,
        generateAiMorningBrief,
        lastSyncedAt,
        syncStatus,
        sseConnected,
        authStatus,
        isAuthenticatedSession: Boolean(authToken),
        authError,
        integrationStatus,
        getAuthHeaders: () => authHeaders(),
        refreshAuthStatus,
        claimAdminPassword,
        loginWithPassword,
        provisionUserPassword,
        createDynamicUser,
        toggleUserActive,
        changeOwnPassword,
        setStrictLoginGate,
        logoutSession,
        refreshIntegrationStatus,
        connectorStatus,
        refreshConnectorStatus,
        createConnectorSystem,
        deleteConnectorSystem,
        generateConnectorKey,
        triggerConnectorPull,
        simulateConnectorIngest,
        aiModelsState,
        refreshAiModels,
        addAiModel,
        removeAiModel,
        setActiveAiModel,
        runCronDigestNow,
        updateCronSchedule,
        syncFromServer,
        pushToServer,
        applyCsvImport,
        updateAlertChannels,
        dispatchOutboundAlert,
        addShipment,
        updateShipment,
        addShiftHandover,
        signOffShiftHandover,
        runSlaAutoEscalation,
        uploadEvidenceFile,
        addKaizen,
        updateKaizen,
        scoreAndCertifyKaizen,
        assignKaizenReplication,
        updateKaizenReplication,
        deleteKaizen,
        addVendor,
        removeVendor,
        getModuleIngestionMode,
        canManualInputForModule,
        updateGlobalIngestionMode,
        setModuleIngestionMode,
        createMagazineArticle,
        updateMagazineArticle,
        transitionMagazineArticle,
        deleteMagazineArticle,
        toggleMagazineReaction,
        addMagazineComment,
        createMagazineEvent,
        updateMagazineEvent,
        toggleEventRegistration,
        addMagazineGalleryItem,
        addMagazineRecognition,
        resetDemoData,
      }}
    >
      {children}
    </PlatformContext.Provider>
  );
};

export function usePlatform() {
  const ctx = useContext(PlatformContext);
  if (!ctx) throw new Error('usePlatform must be used within PlatformProvider');
  return ctx;
}
