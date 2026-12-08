import React, { createContext, useContext, useEffect, useState } from 'react';
import {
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
  PageId,
  ProductionLine,
  SkillShortageRow,
  UserProfile,
  Vendor,
  VendorId,
} from '../types/platform';

const STORAGE_KEY = 'vendor360_demo_state_v3';
const LANG_STORAGE_KEY = 'vendor360_lang_v1';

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
  currentUserId: string;
}

function loadInitialState(): PersistedState {
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return JSON.parse(raw) as PersistedState;
      }
    } catch {
      // ignore corrupted storage
    }
  }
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
    currentUserId: INITIAL_USERS[0].id,
  };
}

interface PlatformContextValue extends PersistedState {
  language: Language;
  setLanguage: (lang: Language) => void;
  activePage: PageId;
  setActivePage: (page: PageId) => void;
  selectedVendorFilter: VendorId | 'ALL';
  setSelectedVendorFilter: (v: VendorId | 'ALL') => void;
  dateRange: DateRangePreset;
  setDateRange: (d: DateRangePreset) => void;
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
  updateNewModelStage: (projectId: string, stageIdx: number, progressPct: number, status: NewModelProject['stages'][number]['status']) => void;
  reviewAiInsight: (id: string, decision: 'Approved' | 'Rejected' | 'Executed after Approval') => void;
  addAiInsight: (insight: AiInsight) => void;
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
  const [selectedVendorFilter, setSelectedVendorFilter] = useState<VendorId | 'ALL'>('ALL');
  const [dateRange, setDateRange] = useState<DateRangePreset>('today');
  const [activeArticle, setActiveArticle] = useState<NewsArticle | null>(null);
  const [inspectVendorId, setInspectVendorId] = useState<VendorId | null>(null);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  const currentUser =
    INITIAL_USERS.find((u) => u.id === state.currentUserId) || INITIAL_USERS[0];

  const appendLog = (prev: PersistedState, action: string, target: string): AuditLogEntry[] => {
    const entry: AuditLogEntry = {
      id: `log-${Date.now()}`,
      timestamp: '08 Dec 2026 ' + new Date().toTimeString().slice(0, 5),
      user: currentUser.name,
      role: currentUser.role,
      action,
      target,
    };
    return [entry, ...prev.auditLogs].slice(0, 50);
  };

  const switchUser = (userId: string) => {
    setState((prev) => ({
      ...prev,
      currentUserId: userId,
    }));
    const targetUser = INITIAL_USERS.find((u) => u.id === userId);
    if (targetUser && targetUser.vendorScope !== 'ALL') {
      setSelectedVendorFilter(targetUser.vendorScope);
    } else {
      setSelectedVendorFilter('ALL');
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
      return {
        ...prev,
        issues: [newIssue, ...prev.issues],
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
    setState((prev) => ({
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
      auditLogs: appendLog(prev, `Chuyển cấp (Escalate) ${issueId}`, 'Control Tower'),
    }));
  };

  const addMaintenanceEvent: PlatformContextValue['addMaintenanceEvent'] = (ev) => {
    setState((prev) => {
      const id = `${ev.type}-${2050 + prev.maintenanceEvents.length}`;
      return {
        ...prev,
        maintenanceEvents: [{ ...ev, id }, ...prev.maintenanceEvents],
        auditLogs: appendLog(prev, `Tạo phiếu ${id}`, `${ev.vendorId} · ${ev.machineCode}`),
      };
    });
  };

  const updateMaintenanceEvent: PlatformContextValue['updateMaintenanceEvent'] = (id, patch) => {
    setState((prev) => ({
      ...prev,
      maintenanceEvents: prev.maintenanceEvents.map((m) => (m.id === id ? { ...m, ...patch } : m)),
      auditLogs: appendLog(prev, `Cập nhật bảo trì ${id}`, patch.repairStatus || 'EQM'),
    }));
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
    setState((prev) => ({
      ...prev,
      ncrs: [{ ...ncr, id: `NCR-${412 + prev.ncrs.length}` }, ...prev.ncrs],
      auditLogs: appendLog(prev, `Lập phiếu NCR mới`, `${ncr.vendorId} · ${ncr.lineCode}`),
    }));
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
              oee: Math.min(99, Math.round((actualQty / Math.max(1, l.plannedQty)) * 100)),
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
      vendors: prev.vendors.map((v) =>
        v.id === vendorId ? { ...v, manpowerActual: actual } : v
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

  const addAiInsight = (insight: AiInsight) => {
    setState((prev) => ({
      ...prev,
      aiInsights: [insight, ...prev.aiInsights],
      auditLogs: appendLog(prev, `Phân tích AI mới (${insight.affectedVendor})`, 'AI Advisor'),
    }));
  };

  const resetDemoData = () => {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(STORAGE_KEY);
    }
    setState({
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
      currentUserId: INITIAL_USERS[0].id,
    });
  };

  return (
    <PlatformContext.Provider
      value={{
        ...state,
        language,
        setLanguage,
        activePage,
        setActivePage,
        selectedVendorFilter,
        setSelectedVendorFilter,
        dateRange,
        setDateRange,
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
        addAiInsight,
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
