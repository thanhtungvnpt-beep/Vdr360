import React, { createContext, useContext, useEffect, useState } from 'react';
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
  const [isNewsComposerOpen, setIsNewsComposerOpen] = useState(false);
  const [newsComposerPreset, setNewsComposerPreset] = useState<Partial<NewsArticle> | null>(null);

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

      return {
        ...prev,
        issues: [newIssue, ...prev.issues],
        articles: autoArticle ? [autoArticle, ...prev.articles] : prev.articles,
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
        articles: autoArticle ? [autoArticle, ...prev.articles] : prev.articles,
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

  const publishArticle: PlatformContextValue['publishArticle'] = (article, requestedStatus) => {
    const canPublishDirect = currentUser.role !== 'Vendor Manager (KTECH)';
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
      state.vendors.reduce((acc, v) => acc + v.healthScore, 0) / Math.max(1, state.vendors.length)
    );
    const riskVendor = [...state.vendors].sort((a, b) => a.healthScore - b.healthScore)[0];
    const topVendor = [...state.vendors].sort((a, b) => b.healthScore - a.healthScore)[0];
    const openCount = state.issues.filter((i) => i.status !== 'Đã giải quyết').length;
    const criticalCount = state.issues.filter(
      (i) => i.severity === 'Cao' && i.status !== 'Đã giải quyết'
    ).length;
    const breakdownCount = state.equipment.filter((e) => e.status === 'Breakdown').length;
    const openNcrCount = state.ncrs.filter((n) => n.status !== 'Closed').length;

    const brief: NewsArticle = {
      id: `art-ai-${Date.now()}`,
      category: riskVendor && riskVendor.healthScore < 70 ? 'CẢNH BÁO' : 'TÍCH CỰC',
      department: 'Production',
      vendorId: riskVendor?.id || 'KTECH',
      headline: `[AI Morning Brief] Điểm sức khỏe Group đạt ${avgHealth}% — ${topVendor?.id} dẫn đầu, cần tập trung xử lý ${riskVendor?.id}`,
      summary: `Toàn Group ghi nhận ${openCount} vấn đề mở (${criticalCount} mức Cao), ${breakdownCount} máy dừng sửa và ${openNcrCount} phiếu NCR đang theo dõi.`,
      fullText: [
        `Bản tin tổng hợp tự động lúc ${new Date().toTimeString().slice(0, 5)} từ dữ liệu đồng bộ VOMS PRO, ETMS PRO và GMES trên 7 nhà máy Vendor.`,
        `Điểm sáng điều hành: ${topVendor?.id} tiếp tục dẫn đầu với Health Score ${topVendor?.healthScore}% và OEE ${topVendor?.oee}%, duy trì kỷ luật vận hành ổn định.`,
        `Điểm nghẽn ưu tiên: ${riskVendor?.id} đang ở mức ${riskVendor?.healthScore}% (${riskVendor?.status}) với ${breakdownCount} thiết bị Breakdown toàn Group và ${openNcrCount} hồ sơ NCR chưa đóng. Ban điều hành đề nghị rà soát trực tiếp tại Control Tower trước 14:00.`,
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
        isNewsComposerOpen,
        newsComposerPreset,
        openNewsComposer,
        closeNewsComposer,
        publishArticle,
        updateArticle,
        deleteArticle,
        generateAiMorningBrief,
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
