import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  IMAGE_ASSETS,
  INITIAL_AI_INSIGHTS,
  INITIAL_ARTICLES,
  INITIAL_AUDIT_LOGS,
  INITIAL_CAPAS,
  INITIAL_EQUIPMENT,
  INITIAL_ISO,
  INITIAL_ISSUES,
  INITIAL_LINES,
  INITIAL_MAINTENANCE_EVENTS,
  INITIAL_MANPOWER_DEPTS,
  INITIAL_MATERIALS,
  INITIAL_MRO_PARTS,
  INITIAL_NCRS,
  INITIAL_NEW_MODELS,
  INITIAL_NOTIFICATIONS,
  INITIAL_SKILL_SHORTAGES,
  INITIAL_TRANSFERS,
  INITIAL_USERS,
  INITIAL_VENDORS,
} from '../data/demoData';
import {
  AiInsight,
  AlertChannelSettings,
  AuditLogEntry,
  CapaRecord,
  DateRangePreset,
  EquipmentItem,
  EquipmentTransfer,
  IsoComplianceRecord,
  IssueRecord,
  Language,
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
  configuredUserIds: string[];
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
  addNcr: (ncr: Omit<NcrRecord, 'id'>) => void;
  updateNcr: (id: string, patch: Partial<NcrRecord>) => void;
  deleteNcr: (id: string) => boolean;
  updateCapa: (id: string, patch: Partial<CapaRecord>) => void;
  updateIsoRecord: (id: string, patch: Partial<IsoComplianceRecord>) => void;
  updateLineOutput: (lineId: string, actualQty: number, status: ProductionLine['status']) => void;
  updateManpowerDept: (vendorId: VendorId, actual: number) => void;
  updateMaterial: (id: string, patch: Partial<MaterialRecord>) => void;
  addMaterial: (mat: Omit<MaterialRecord, 'id'>) => void;
  updateNewModelStage: (
    projectId: string,
    stageIdx: number,
    progressPct: number,
    status: NewModelProject['stages'][number]['status']
  ) => void;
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
  generateAiMorningBrief: () => NewsArticle;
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
  logoutSession: () => void;
  refreshIntegrationStatus: () => Promise<void>;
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
  const [inspectVendorId, setInspectVendorId] = useState<VendorId | null>(null);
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
    configuredUserIds: [],
  });
  const [integrationStatus, setIntegrationStatus] = useState<ServerIntegrationStatus | null>(null);

  const skipNextBroadcastRef = useRef(false);
  const skipNextServerPushRef = useRef(false);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const clientIdRef = useRef<string>(
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `tab-${Math.random().toString(36).slice(2, 10)}`
  );

  const currentUser =
    INITIAL_USERS.find((u) => u.id === state.currentUserId) || INITIAL_USERS[0];
  const isVendorLocked = currentUser.vendorScope !== 'ALL';

  const setSelectedVendorFilter = (v: VendorId | 'ALL') => {
    if (currentUser.vendorScope !== 'ALL') {
      setSelectedVendorFilterRaw(currentUser.vendorScope);
      return;
    }
    setSelectedVendorFilterRaw(v);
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
    setNewsComposerPreset(preset || null);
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
          configuredUserIds: Array.isArray(data.configuredUserIds) ? data.configuredUserIds : [],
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

  useEffect(() => {
    refreshAuthStatus();
    refreshIntegrationStatus();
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
          setState((prev) => ({
            ...prev,
            ...(ev.data.payload as PersistedState),
            currentUserId: prev.currentUserId,
          }));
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
                    setState((prev) => ({
                      ...prev,
                      ...(srv.payload as Partial<PersistedState>),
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
        setState((prev) => ({
          ...prev,
          ...(data.payload as Partial<PersistedState>),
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

  const logoutSession = () => {
    setAuthToken(null);
    setAuthError(null);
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
    setState((prev) => ({
      ...prev,
      currentUserId: userId,
    }));
    const targetUser = INITIAL_USERS.find((u) => u.id === userId);
    if (targetUser && targetUser.vendorScope !== 'ALL') {
      setSelectedVendorFilterRaw(targetUser.vendorScope);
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
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const addIssue: PlatformContextValue['addIssue'] = (issue) => {
    setState((prev) => {
      const nextNum = prev.issues.length + 15;
      const newIssue: IssueRecord = {
        ...issue,
        id: `I-0${nextNum}`,
        escalated: false,
        history: [{ timestamp: '08 Dec 2026', actor: currentUser.name, note: 'Khởi tạo vấn đề mới' }],
        comments: [],
        attachments: [],
      };
      const autoArticle: NewsArticle | null =
        issue.severity === 'Cao'
          ? {
              id: `art-auto-${Date.now()}`,
              category: 'RỦI RO',
              department: issue.department,
              vendorId: issue.vendorId,
              headline: `[Auto-Dispatch] ${issue.vendorId}: ${issue.title}`,
              summary: `${issue.description} — Phụ trách: ${issue.owner} (Hạn: ${issue.deadline}).`,
              fullText: [
                `Hệ thống Control Tower tự động phát hành tin cảnh báo mức độ Cao cho sự cố ${newIssue.id} tại ${issue.vendorId} (${issue.department}).`,
                `Nguyên nhân sơ bộ: ${issue.rootCause}. Hành động triển khai: ${issue.action}.`,
              ],
              koHeadline: `[자동 속보] ${issue.vendorId}: ${issue.title}`,
              koSummary: `${issue.description} — 담당: ${issue.owner} (기한: ${issue.deadline})`,
              koFullText: [
                `관제탑 시스템이 ${issue.vendorId}(${issue.department})의 긴급 이슈 ${newIssue.id}에 대해 자동 경보 기사를 발행했습니다.`,
                `원인: ${issue.rootCause} / 조치: ${issue.action}`,
              ],
              date: '08 Dec 2026',
              author: 'Control Tower Auto-Feed',
              koAuthor: '관제탑 자동 피드',
              imageUrl: IMAGE_ASSETS.heroSmt,
              linkedPage: 'control-tower',
              publishStatus: 'Published',
              sourceType: 'Auto-Dispatch',
            }
          : null;

      const autoDispatchLog: OutboundDispatchLog | null =
        issue.severity === 'Cao' && prev.alertChannels.autoDispatchCritical
          ? {
              id: `dsp-${Date.now()}`,
              channel: prev.alertChannels.kakaoWorkEnabled ? 'KakaoWork' : 'Zalo OA',
              title: `Auto Alert ${newIssue.id}: ${issue.title}`,
              targetVendor: issue.vendorId,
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
        auditLogs: appendLog(prev, `Tạo vấn đề ${newIssue.id}`, `${newIssue.vendorId} · ${newIssue.department}`),
      };
    });
  };

  const updateIssue: PlatformContextValue['updateIssue'] = (id, patch) => {
    setState((prev) => ({
      ...prev,
      issues: prev.issues.map((item) =>
        item.id === id
          ? {
              ...item,
              ...patch,
              history: [
                { timestamp: '08 Dec 2026', actor: currentUser.name, note: `Cập nhật trạng thái: ${patch.status ?? item.status}` },
                ...item.history,
              ],
            }
          : item
      ),
      auditLogs: appendLog(prev, `Cập nhật ${id}`, patch.status || 'Chi tiết vấn đề'),
    }));
  };

  const deleteIssue = (id: string): boolean => {
    if (!currentUser.canDelete) return false;
    setState((prev) => ({
      ...prev,
      issues: prev.issues.filter((item) => item.id !== id),
      auditLogs: appendLog(prev, `Xóa vấn đề ${id}`, 'Control Tower'),
    }));
    return true;
  };

  const addIssueComment = (issueId: string, text: string) => {
    if (!text.trim()) return;
    setState((prev) => ({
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
    }));
  };

  const escalateIssue = (issueId: string) => {
    setState((prev) => {
      const target = prev.issues.find((i) => i.id === issueId);
      const autoArticle: NewsArticle | null = target
        ? {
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
            publishStatus: 'Published',
            sourceType: 'Auto-Dispatch',
            pinned: true,
          }
        : null;

      const autoLog: OutboundDispatchLog | null =
        target && prev.alertChannels.autoDispatchCritical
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
        articles: autoArticle ? [autoArticle, ...prev.articles] : prev.articles,
        dispatchLogs: autoLog ? [autoLog, ...prev.dispatchLogs] : prev.dispatchLogs,
        notifications: target
          ? [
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
            ]
          : prev.notifications,
        auditLogs: appendLog(prev, `Chuyển cấp (Escalate) ${issueId}`, 'Control Tower'),
      };
    });
  };

  const addMaintenanceEvent: PlatformContextValue['addMaintenanceEvent'] = (ev) => {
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
              publishStatus: 'Published',
              sourceType: 'Auto-Dispatch',
            }
          : null;

      return {
        ...prev,
        maintenanceEvents: [{ ...ev, id }, ...prev.maintenanceEvents],
        equipment:
          ev.type === 'CM'
            ? prev.equipment.map((eq) =>
                eq.id === ev.machineId ? { ...eq, status: 'Breakdown' } : eq
              )
            : prev.equipment,
        articles: autoArticle ? [autoArticle, ...prev.articles] : prev.articles,
        auditLogs: appendLog(prev, `Tạo phiếu ${id}`, `${ev.vendorId} · ${ev.machineCode}`),
      };
    });
  };

  const updateMaintenanceEvent: PlatformContextValue['updateMaintenanceEvent'] = (id, patch) => {
    setState((prev) => {
      const targetEv = prev.maintenanceEvents.find((m) => m.id === id);
      const nextEqm =
        targetEv && patch.repairStatus === 'Completed'
          ? prev.equipment.map((eq) =>
              eq.id === targetEv.machineId ? { ...eq, status: 'Running' as const } : eq
            )
          : prev.equipment;
      return {
        ...prev,
        maintenanceEvents: prev.maintenanceEvents.map((m) => (m.id === id ? { ...m, ...patch } : m)),
        equipment: nextEqm,
        auditLogs: appendLog(prev, `Cập nhật bảo trì ${id}`, patch.repairStatus || 'EQM'),
      };
    });
  };

  const updateEquipment: PlatformContextValue['updateEquipment'] = (id, patch) => {
    setState((prev) => ({
      ...prev,
      equipment: prev.equipment.map((eq) => (eq.id === id ? { ...eq, ...patch } : eq)),
      auditLogs: appendLog(prev, `Cập nhật thiết bị ${id}`, patch.status || patch.pmStatus || 'EQM'),
    }));
  };

  const updateMroPart: PlatformContextValue['updateMroPart'] = (id, patch) => {
    setState((prev) => ({
      ...prev,
      mroParts: prev.mroParts.map((p) => {
        if (p.id !== id) return p;
        const nextAvail = patch.availableQty ?? p.availableQty;
        const shortageQty = Math.max(0, p.requiredQty - nextAvail);
        return { ...p, ...patch, shortageQty };
      }),
      auditLogs: appendLog(prev, `Cập nhật MRO ${id}`, patch.purchaseStatus || 'Kho phụ tùng'),
    }));
  };

  const addTransfer: PlatformContextValue['addTransfer'] = (tr) => {
    setState((prev) => ({
      ...prev,
      transfers: [{ ...tr, id: `TRF-${303 + prev.transfers.length}` }, ...prev.transfers],
      auditLogs: appendLog(prev, `Lệnh điều chuyển ${tr.machineCode}`, `${tr.fromVendor} -> ${tr.toVendor}`),
    }));
  };

  const addNcr: PlatformContextValue['addNcr'] = (ncr) => {
    setState((prev) => {
      const id = `NCR-${412 + prev.ncrs.length}`;
      const autoArticle: NewsArticle | null =
        ncr.severity === 'Cao'
          ? {
              id: `art-ncr-${Date.now()}`,
              category: 'CHẤT LƯỢNG',
              department: 'Quality',
              vendorId: ncr.vendorId,
              headline: `Cảnh báo Chất lượng (${ncr.vendorId}): ${id} — ${ncr.defectType} (${ncr.defectQty} pcs)`,
              summary: `Phát sinh lỗi mức Cao trên Line ${ncr.lineCode}. Hành động: ${ncr.correctiveAction}`,
              fullText: [
                `Bộ phận QA vừa lập phiếu không phù hợp ${id} tại ${ncr.vendorId} (Line ${ncr.lineCode}) với số lượng ${ncr.defectQty} sản phẩm lỗi ${ncr.defectType}.`,
                `Nguyên nhân gốc 5-Why: ${ncr.rootCause}. Hành động khoanh vùng: ${ncr.correctiveAction} (Owner: ${ncr.owner}).`,
              ],
              koHeadline: `[품질 경보] ${ncr.vendorId}: ${id} — ${ncr.defectType} (${ncr.defectQty}개)`,
              koSummary: `${ncr.lineCode} 라인에서 중대 불량 발생. 조치: ${ncr.correctiveAction}`,
              koFullText: [
                `품질팀이 ${ncr.vendorId}(${ncr.lineCode})에서 ${ncr.defectQty}개 불량이 발생한 ${id} 부적합 보고서를 발행했습니다.`,
                `근본 원인: ${ncr.rootCause} / 조치: ${ncr.correctiveAction}`,
              ],
              date: '08 Dec 2026',
              author: 'QA Auto-Watch',
              koAuthor: 'QA 자동 경보',
              imageUrl: IMAGE_ASSETS.qualityLab,
              linkedPage: 'quality',
              publishStatus: 'Published',
              sourceType: 'Auto-Dispatch',
            }
          : null;

      return {
        ...prev,
        ncrs: [{ ...ncr, id }, ...prev.ncrs],
        articles: autoArticle ? [autoArticle, ...prev.articles] : prev.articles,
        auditLogs: appendLog(prev, `Lập phiếu ${id} mới`, `${ncr.vendorId} · ${ncr.lineCode}`),
      };
    });
  };

  const updateNcr: PlatformContextValue['updateNcr'] = (id, patch) => {
    setState((prev) => ({
      ...prev,
      ncrs: prev.ncrs.map((n) => (n.id === id ? { ...n, ...patch } : n)),
      auditLogs: appendLog(prev, `Cập nhật ${id}`, patch.status || 'Quality'),
    }));
  };

  const deleteNcr = (id: string): boolean => {
    if (!currentUser.canDelete) return false;
    setState((prev) => ({
      ...prev,
      ncrs: prev.ncrs.filter((n) => n.id !== id),
      auditLogs: appendLog(prev, `Xóa ${id}`, 'Quality'),
    }));
    return true;
  };

  const updateCapa: PlatformContextValue['updateCapa'] = (id, patch) => {
    setState((prev) => ({
      ...prev,
      capas: prev.capas.map((c) => (c.id === id ? { ...c, ...patch } : c)),
      auditLogs: appendLog(prev, `Cập nhật ${id}`, patch.status || 'CAPA'),
    }));
  };

  const updateIsoRecord: PlatformContextValue['updateIsoRecord'] = (id, patch) => {
    setState((prev) => ({
      ...prev,
      isoRecords: prev.isoRecords.map((r) => (r.id === id ? { ...r, ...patch } : r)),
      auditLogs: appendLog(prev, `Cập nhật Audit/ISO ${id}`, patch.auditStatus || patch.documentStatus || 'Quality'),
    }));
  };

  const updateLineOutput: PlatformContextValue['updateLineOutput'] = (lineId, actualQty, status) => {
    setState((prev) => ({
      ...prev,
      lines: prev.lines.map((l) =>
        l.id === lineId
          ? {
              ...l,
              actualQty,
              status,
              oee:
                status === 'Stopped'
                  ? Math.max(40, Math.round((actualQty / Math.max(1, l.plannedQty)) * 80))
                  : Math.min(99, Math.round((actualQty / Math.max(1, l.plannedQty)) * 100)),
            }
          : l
      ),
      auditLogs: appendLog(prev, `Cập nhật sản lượng Line ${lineId}`, `Thực tế: ${actualQty.toLocaleString()}`),
    }));
  };

  const updateManpowerDept: PlatformContextValue['updateManpowerDept'] = (vendorId, actual) => {
    setState((prev) => ({
      ...prev,
      manpowerDepts: prev.manpowerDepts.map((m) =>
        m.vendorId === vendorId
          ? { ...m, actual, shortage: Math.max(0, m.planned - actual) }
          : m
      ),
      auditLogs: appendLog(prev, `Cập nhật nhân lực ${vendorId}`, `Thực tế: ${actual}`),
    }));
  };

  const updateMaterial: PlatformContextValue['updateMaterial'] = (id, patch) => {
    setState((prev) => ({
      ...prev,
      materials: prev.materials.map((m) => {
        if (m.id !== id) return m;
        const avail = patch.availableQty ?? m.availableQty;
        return { ...m, ...patch, shortageQty: Math.max(0, m.demandQty - avail) };
      }),
      auditLogs: appendLog(prev, `Cập nhật vật tư ${id}`, patch.purchaseStatus || 'Material'),
    }));
  };

  const addMaterial: PlatformContextValue['addMaterial'] = (mat) => {
    setState((prev) => ({
      ...prev,
      materials: [{ ...mat, id: `MAT-0${prev.materials.length + 1}` }, ...prev.materials],
      auditLogs: appendLog(prev, `Thêm vật tư ${mat.materialCode}`, mat.vendorId),
    }));
  };

  const updateNewModelStage: PlatformContextValue['updateNewModelStage'] = (
    projectId,
    stageIdx,
    progressPct,
    status
  ) => {
    setState((prev) => ({
      ...prev,
      newModels: prev.newModels.map((nm) => {
        if (nm.id !== projectId) return nm;
        const nextStages = nm.stages.map((st, idx) =>
          idx === stageIdx
            ? {
                ...st,
                progressPct,
                status,
                actualCompletion: progressPct === 100 ? '2026-12-08' : st.actualCompletion,
              }
            : st
        );
        return { ...nm, stages: nextStages };
      }),
      auditLogs: appendLog(prev, `Cập nhật Stage ${stageIdx + 1} (${projectId})`, `${progressPct}% · ${status}`),
    }));
  };

  const reviewAiInsight: PlatformContextValue['reviewAiInsight'] = (id, decision) => {
    if (!currentUser.canApproveAI) return;
    setState((prev) => ({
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
    }));
  };

  // Real One-Click AI Execution Engine
  const executeAiInsightAction = (id: string): string => {
    if (!currentUser.canApproveAI) return '';
    const target = state.aiInsights.find((ins) => ins.id === id);
    if (!target) return '';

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
    setState((prev) => ({
      ...prev,
      aiInsights: [insight, ...prev.aiInsights],
      auditLogs: appendLog(prev, `Phân tích AI mới (${insight.affectedVendor})`, 'AI Advisor'),
    }));
  };

  const publishArticle: PlatformContextValue['publishArticle'] = (article, requestedStatus) => {
    const canPublishDirect = currentUser.vendorScope === 'ALL' && currentUser.canCreate;
    const finalStatus: NewsArticle['publishStatus'] =
      requestedStatus === 'Draft'
        ? 'Draft'
        : canPublishDirect && requestedStatus !== 'Pending Review'
          ? 'Published'
          : 'Pending Review';

    const created: NewsArticle = {
      ...article,
      id: `art-${Date.now()}`,
      date: '08 Dec 2026',
      author: `${currentUser.name} · ${currentUser.role}`,
      koAuthor: `${currentUser.name} · ${currentUser.role}`,
      publishStatus: finalStatus,
      sourceType: article.sourceType || 'Editorial',
      pinned: canPublishDirect ? Boolean(article.pinned) : false,
    };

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
    setState((prev) => ({
      ...prev,
      articles: prev.articles.map((a) => (a.id === id ? { ...a, ...patch } : a)),
      auditLogs: appendLog(
        prev,
        patch.publishStatus === 'Published'
          ? `Duyệt xuất bản bản tin ${id}`
          : patch.pinned !== undefined
            ? `${patch.pinned ? 'Ghim' : 'Bỏ ghim'} bản tin ${id}`
            : `Cập nhật bản tin ${id}`,
        'Newsroom'
      ),
    }));
  };

  const deleteArticle = (id: string): boolean => {
    if (!currentUser.canDelete) return false;
    setState((prev) => ({
      ...prev,
      articles: prev.articles.filter((a) => a.id !== id),
      auditLogs: appendLog(prev, `Xóa bản tin ${id}`, 'Newsroom'),
    }));
    return true;
  };

  const generateAiMorningBrief = (): NewsArticle => {
    const avgHealth = Math.round(
      computedVendors.reduce((acc, v) => acc + v.healthScore, 0) / Math.max(1, computedVendors.length)
    );
    const riskVendor = [...computedVendors].sort((a, b) => a.healthScore - b.healthScore)[0];
    const topVendor = [...computedVendors].sort((a, b) => b.healthScore - a.healthScore)[0];
    const openCount = state.issues.filter((i) => i.status !== 'Đã giải quyết').length;
    const criticalCount = state.issues.filter(
      (i) => i.severity === 'Cao' && i.status !== 'Đã giải quyết'
    ).length;
    const breakdownCount = state.equipment.filter((e) => e.status === 'Breakdown').length;
    const openNcrCount = state.ncrs.filter((n) => n.status !== 'Closed').length;

    const brief: NewsArticle = {
      id: `art-ai-${Date.now()}`,
      category: riskVendor && riskVendor.healthScore < 72 ? 'CẢNH BÁO' : 'TÍCH CỰC',
      department: 'Production',
      vendorId: riskVendor?.id || 'KTECH',
      headline: `[AI Morning Brief] Điểm sức khỏe Group đạt ${avgHealth}% — ${topVendor?.id} dẫn đầu, cần tập trung xử lý ${riskVendor?.id}`,
      summary: `Toàn Group ghi nhận ${openCount} vấn đề mở (${criticalCount} mức Cao), ${breakdownCount} máy dừng sửa và ${openNcrCount} phiếu NCR đang theo dõi.`,
      fullText: [
        `Bản tin tổng hợp tự động lúc ${new Date().toTimeString().slice(0, 5)} từ dữ liệu đồng bộ VOMS PRO, ETMS PRO và GMES trên 7 nhà máy Vendor.`,
        `Điểm sáng điều hành: ${topVendor?.id} tiếp tục dẫn đầu với Health Score ${topVendor?.healthScore}% và OEE ${topVendor?.oee}%, duy trì kỷ luật vận hành ổn định.`,
        `Điểm nghẽn ưu tiên: ${riskVendor?.id} đang ở mức ${riskVendor?.healthScore}% (${riskVendor?.status}) với ${breakdownCount} thiết bị Breakdown và ${openNcrCount} hồ sơ NCR chưa đóng. Ban điều hành đề nghị rà soát trực tiếp tại Control Tower trước 14:00.`,
      ],
      koHeadline: `[AI 모닝 브리핑] 그룹 건강도 ${avgHealth}% — ${topVendor?.id} 선두, ${riskVendor?.id} 집중 관리 필요`,
      koSummary: `전체 미결 이슈 ${openCount}건(긴급 ${criticalCount}건), 설비 고장 ${breakdownCount}대, NCR ${openNcrCount}건이 실시간 집계되었습니다.`,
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
    if (rows.length === 0) return 0;
    let applied = 0;

    setState((prev) => {
      const nextLines = [...prev.lines];
      const nextEquipment = [...prev.equipment];
      const nextNcrs = [...prev.ncrs];
      const nextMaterials = [...prev.materials];
      const nextManpower = [...prev.manpowerDepts];
      const nextModels = [...prev.newModels];

      const allowed = (vId: VendorId) =>
        currentUser.vendorScope === 'ALL' || currentUser.vendorScope === vId;

      if (dataset === 'lines') {
        rows.forEach((r) => {
          const code = (r.lineCode || r.line_code || '').trim();
          const actual = Number(r.actualQty || r.actual_qty || 0);
          const statusRaw = (r.status || '').trim();
          const status: ProductionLine['status'] =
            statusRaw === 'Stopped' || statusRaw === 'Test / Setup' ? statusRaw : 'Running';
          const idx = nextLines.findIndex((l) => l.lineCode.toLowerCase() === code.toLowerCase());
          if (idx >= 0 && !Number.isNaN(actual) && allowed(nextLines[idx].vendorId)) {
            const target = nextLines[idx];
            nextLines[idx] = {
              ...target,
              actualQty: actual,
              status,
              oee: Math.min(99, Math.round((actual / Math.max(1, target.plannedQty)) * 100)),
            };
            applied += 1;
          }
        });
      } else if (dataset === 'eqm') {
        rows.forEach((r) => {
          const code = (r.machineCode || r.machine_code || '').trim();
          const statusRaw = (r.status || '').trim();
          const avail = Number(r.availabilityPct || r.availability || '');
          const idx = nextEquipment.findIndex(
            (e) => e.machineCode.toLowerCase() === code.toLowerCase()
          );
          if (idx >= 0 && allowed(nextEquipment[idx].vendorId)) {
            const status: EquipmentItem['status'] =
              statusRaw === 'Breakdown' || statusRaw === 'Maintenance' || statusRaw === 'Setup'
                ? statusRaw
                : 'Running';
            nextEquipment[idx] = {
              ...nextEquipment[idx],
              status,
              availabilityPct:
                !Number.isNaN(avail) && avail > 0
                  ? Math.min(100, avail)
                  : nextEquipment[idx].availabilityPct,
            };
            applied += 1;
          }
        });
      } else if (dataset === 'quality') {
        rows.forEach((r) => {
          const id = (r.id || r.ncrId || '').trim();
          const statusRaw = (r.status || '').trim();
          const qty = Number(r.defectQty || r.defect_qty || '');
          const idx = nextNcrs.findIndex((n) => n.id.toLowerCase() === id.toLowerCase());
          if (idx >= 0 && allowed(nextNcrs[idx].vendorId)) {
            const status: NcrRecord['status'] =
              statusRaw === 'Investigating' || statusRaw === 'Verified' || statusRaw === 'Closed'
                ? statusRaw
                : 'Open';
            nextNcrs[idx] = {
              ...nextNcrs[idx],
              status,
              defectQty: !Number.isNaN(qty) && qty >= 0 ? qty : nextNcrs[idx].defectQty,
            };
            applied += 1;
          }
        });
      } else if (dataset === 'materials') {
        rows.forEach((r) => {
          const code = (r.materialCode || r.material_code || '').trim();
          const avail = Number(r.availableQty || r.available_qty || 0);
          const idx = nextMaterials.findIndex(
            (m) => m.materialCode.toLowerCase() === code.toLowerCase()
          );
          if (idx >= 0 && !Number.isNaN(avail) && allowed(nextMaterials[idx].vendorId)) {
            const m = nextMaterials[idx];
            const shortageQty = Math.max(0, m.demandQty - avail);
            nextMaterials[idx] = {
              ...m,
              availableQty: avail,
              shortageQty,
              purchaseStatus: shortageQty === 0 ? 'Sufficient' : m.purchaseStatus,
            };
            applied += 1;
          }
        });
      } else if (dataset === 'manpower') {
        rows.forEach((r) => {
          const vId = (r.vendorId || r.vendor || '').trim().toUpperCase();
          const actual = Number(r.actual || r.manpower_actual || 0);
          const idx = nextManpower.findIndex((m) => m.vendorId.toUpperCase() === vId);
          if (idx >= 0 && !Number.isNaN(actual) && allowed(nextManpower[idx].vendorId)) {
            const m = nextManpower[idx];
            nextManpower[idx] = { ...m, actual, shortage: Math.max(0, m.planned - actual) };
            applied += 1;
          }
        });
      } else if (dataset === 'new-model') {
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
            const updatedStages = nm.stages.map((st, sIdx) =>
              sIdx === stageIdx
                ? {
                    ...st,
                    progressPct: Math.max(0, Math.min(100, pct)),
                    status:
                      stRaw === 'Completed' || stRaw === 'Delayed' || stRaw === 'At Risk'
                        ? (stRaw as NewModelProject['stages'][number]['status'])
                        : 'On Track',
                  }
                : st
            );
            nextModels[idx] = {
              ...nm,
              stages: updatedStages,
            };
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
          vendor: targetVendor,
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
      targetVendor,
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

  const resetDemoData = () => {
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
        users: INITIAL_USERS,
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
        addNcr,
        updateNcr,
        deleteNcr,
        updateCapa,
        updateIsoRecord,
        updateLineOutput,
        updateManpowerDept,
        updateMaterial,
        addMaterial,
        updateNewModelStage,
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
        logoutSession,
        refreshIntegrationStatus,
        runCronDigestNow,
        updateCronSchedule,
        syncFromServer,
        pushToServer,
        applyCsvImport,
        updateAlertChannels,
        dispatchOutboundAlert,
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
