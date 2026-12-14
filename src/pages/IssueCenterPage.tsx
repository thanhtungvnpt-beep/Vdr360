import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  Clock,
  Cpu,
  Edit3,
  FileText,
  Languages,
  MessageSquare,
  Newspaper,
  Paperclip,
  Pin,
  Plus,
  Send,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { IMAGE_ASSETS } from '../data/demoData';
import {
  DepartmentHeader,
  EditorialImage,
  KpiEditorialBox,
  SeverityStamp,
} from '../components/EditorialPrimitives';
import {
  DEPT_LABELS_I18N,
  trArticle,
  trArticleCategory,
  trIssue,
  trIssueStatus,
} from '../i18n/translations';
import { DepartmentId, IssueRecord, SeverityLevel, VendorId } from '../types/platform';

export const IssueCenterPage: React.FC = () => {
  const {
    vendors,
    issues,
    articles,
    selectedVendorFilter,
    isVendorLocked,
    addIssue,
    updateIssue,
    deleteIssue,
    addIssueComment,
    escalateIssue,
    openNewsComposer,
    updateArticle,
    deleteArticle,
    generateAiMorningBrief,
    dispatchOutboundAlert,
    setActiveArticle,
    setActivePage,
    shiftHandovers,
    addShiftHandover,
    signOffShiftHandover,
    runSlaAutoEscalation,
    uploadEvidenceFile,
    currentUser,
    language,
    getAuthHeaders,
  } = usePlatform();

  const isKo = language === 'ko';
  const canApproveNews =
    currentUser.role === 'Central Group Admin' ||
    (currentUser.vendorScope === 'ALL' && currentUser.canApproveAI);
  const canManageOps = currentUser.canCreate && currentUser.canEdit;
  const canGenerateAiBrief =
    currentUser.canApproveAI || (currentUser.vendorScope === 'ALL' && currentUser.canCreate);
  const effectiveVendorFilter: VendorId | 'ALL' =
    isVendorLocked && currentUser.vendorScope !== 'ALL'
      ? currentUser.vendorScope
      : selectedVendorFilter;
  const defaultScopedVendor: VendorId =
    effectiveVendorFilter !== 'ALL' ? effectiveVendorFilter : 'KTECH';

  const ISSUE_TABS = [
    { id: 'overview', label: isKo ? '종합 현황' : 'Tổng quan' },
    { id: 'all', label: isKo ? '이슈 목록' : 'Danh sách vấn đề' },
    { id: 'actions', label: isKo ? '조치 (Action)' : 'Hành động (Action)' },
    { id: 'overdue', label: isKo ? '기한 초과' : 'Quá hạn' },
    { id: 'handover', label: isKo ? '교대 인수인계 (Shift)' : 'Bàn giao ca (Shift Handover)' },
    { id: 'newsroom', label: isKo ? '뉴스룸 (출판)' : 'Tòa soạn (Newsroom)' },
    { id: 'reports', label: isKo ? '보고서' : 'Báo cáo' },
  ];

  const [subTab, setSubTab] = useState('overview');
  const [newsStatusFilter, setNewsStatusFilter] = useState<'ALL' | 'Pending Review' | 'Published' | 'Draft'>('ALL');
  const [deptFilter, setDeptFilter] = useState<DepartmentId | 'ALL'>('ALL');
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [editingAction, setEditingAction] = useState(false);
  const [draftOwner, setDraftOwner] = useState('');
  const [draftDeadline, setDraftDeadline] = useState('');
  const [draftRootCause, setDraftRootCause] = useState('');
  const [draftAction, setDraftAction] = useState('');
  const [showNewModal, setShowNewModal] = useState(false);

  const [newVendor, setNewVendor] = useState<VendorId>(defaultScopedVendor);
  const [newDept, setNewDept] = useState<DepartmentId>('Production');
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCause, setNewCause] = useState('');
  const [newAction, setNewAction] = useState('');
  const [newSeverity, setNewSeverity] = useState<SeverityLevel>('Trung bình');
  const [newOwner, setNewOwner] = useState('Planner');
  const [newDeadline, setNewDeadline] = useState('14 Dec');
  const [newKoTitle, setNewKoTitle] = useState('');
  const [newKoDesc, setNewKoDesc] = useState('');
  const [newKoCause, setNewKoCause] = useState('');
  const [newKoAction, setNewKoAction] = useState('');
  const [issueTranslating, setIssueTranslating] = useState(false);
  const [issueTranslateErr, setIssueTranslateErr] = useState<string | null>(null);
  const [dispatchBanner, setDispatchBanner] = useState<string | null>(null);
  const [slaNotice, setSlaNotice] = useState<string | null>(null);
  const [uploadingEvidence, setUploadingEvidence] = useState(false);
  const [uploadEvidenceErr, setUploadEvidenceErr] = useState<string | null>(null);
  const [showHandoverForm, setShowHandoverForm] = useState(false);
  const [shVendor, setShVendor] = useState<VendorId>(defaultScopedVendor);
  const [shTransition, setShTransition] = useState<'Day → Night' | 'Night → Day'>('Day → Night');
  const [shIncomingLead, setShIncomingLead] = useState('');
  const [shLinesSummary, setShLinesSummary] = useState('');
  const [shBreakdowns, setShBreakdowns] = useState('');
  const [shMro, setShMro] = useState('');
  const [shQuality, setShQuality] = useState('');
  const [shNotes, setShNotes] = useState('');

  const filteredIssues = issues
    .filter((i) => {
      if (effectiveVendorFilter !== 'ALL' && i.vendorId !== effectiveVendorFilter) return false;
      if (deptFilter !== 'ALL' && i.department !== deptFilter) return false;
      if (subTab === 'overdue' && i.status !== 'Quá hạn') return false;
      return true;
    })
    .map((i) => trIssue(i, language));

  const openIssuesList = filteredIssues.filter((i) => i.status !== 'Đã giải quyết');
  const openCount = openIssuesList.length;
  const criticalCount = openIssuesList.filter((i) => i.severity === 'Cao').length;
  const mediumOpenCount = openIssuesList.filter((i) => i.severity === 'Trung bình').length;
  const lowOpenCount = openIssuesList.filter((i) => i.severity === 'Thấp').length;
  const overdueCount = filteredIssues.filter((i) => i.status === 'Quá hạn').length;
  const resolvedCount = filteredIssues.filter((i) => i.status === 'Đã giải quyết').length;

  const priorityTopIssues = [...openIssuesList]
    .sort((a, b) => {
      const rank = (s: SeverityLevel) => (s === 'Cao' ? 0 : s === 'Trung bình' ? 1 : 2);
      const rDiff = rank(a.severity) - rank(b.severity);
      if (rDiff !== 0) return rDiff;
      return (a.status === 'Quá hạn' ? 0 : 1) - (b.status === 'Quá hạn' ? 0 : 1);
    })
    .slice(0, 3);

  const scopedArticles = articles.filter(
    (a) => effectiveVendorFilter === 'ALL' || a.vendorId === effectiveVendorFilter
  );

  const rawActiveIssue = selectedIssueId ? issues.find((i) => i.id === selectedIssueId) || null : null;
  const activeIssue: IssueRecord | null = rawActiveIssue ? trIssue(rawActiveIssue, language) : null;

  const openIssueDrawer = (iss: IssueRecord) => {
    setSelectedIssueId(iss.id);
    setEditingAction(false);
    setDraftOwner(iss.owner);
    setDraftDeadline(iss.deadline);
    setDraftRootCause(iss.rootCause);
    setDraftAction(iss.action);
  };

  const handleSaveDrawerEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeIssue) return;
    updateIssue(activeIssue.id, {
      owner: draftOwner.trim() || activeIssue.owner,
      deadline: draftDeadline.trim() || activeIssue.deadline,
      rootCause: draftRootCause.trim() || activeIssue.rootCause,
      action: draftAction.trim() || activeIssue.action,
    });
    setEditingAction(false);
  };

  const handleAddAttachment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeIssue || !rawActiveIssue || !attachmentName.trim()) return;
    updateIssue(activeIssue.id, {
      attachments: [...rawActiveIssue.attachments, attachmentName.trim()],
    });
    setAttachmentName('');
  };

  const handleTranslateNewIssue = async () => {
    if (!newTitle.trim()) return;
    setIssueTranslating(true);
    setIssueTranslateErr(null);
    try {
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          targetLang: 'ko',
          fields: {
            title: newTitle.trim(),
            description: newDesc.trim() || newTitle.trim(),
            rootCause: newCause.trim() || 'Đang điều tra nguyên nhân',
            action: newAction.trim() || 'Triển khai hành động khắc phục',
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      const tr = data.translated || {};
      if (tr.title) setNewKoTitle(tr.title);
      if (tr.description) setNewKoDesc(tr.description);
      if (tr.rootCause) setNewKoCause(tr.rootCause);
      if (tr.action) setNewKoAction(tr.action);
    } catch (err: unknown) {
      setIssueTranslateErr(err instanceof Error ? err.message : 'Translation failed');
    } finally {
      setIssueTranslating(false);
    }
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !canManageOps) return;
    addIssue({
      vendorId: isVendorLocked && currentUser.vendorScope !== 'ALL' ? currentUser.vendorScope : newVendor,
      department: newDept,
      title: newTitle.trim(),
      description: newDesc.trim() || newTitle.trim(),
      severity: newSeverity,
      rootCause: newCause.trim() || (isKo ? '근본 원인 분석 중' : 'Đang điều tra nguyên nhân'),
      action: newAction.trim() || (isKo ? '시정 조치 진행' : 'Triển khai hành động khắc phục'),
      owner: newOwner.trim(),
      deadline: newDeadline.trim(),
      status: 'Đang xử lý',
      koTitle: newKoTitle.trim() || undefined,
      koDescription: newKoDesc.trim() || undefined,
      koRootCause: newKoCause.trim() || undefined,
      koAction: newKoAction.trim() || undefined,
    });
    setNewTitle('');
    setNewDesc('');
    setNewCause('');
    setNewAction('');
    setNewKoTitle('');
    setNewKoDesc('');
    setNewKoCause('');
    setNewKoAction('');
    setIssueTranslateErr(null);
    setShowNewModal(false);
  };

  const resolutionStageIndex = (status: IssueRecord['status']) => {
    if (status === 'Kế hoạch') return 0;
    if (status === 'Đang xử lý') return 1;
    if (status === 'Quá hạn') return 1;
    return 3;
  };

  return (
    <div className="space-y-5">
      <DepartmentHeader
        editionTitle={isKo ? '이슈 및 조치 | 통합 관제탑' : 'ISSUE & ACTION | CONTROL TOWER'}
        headline={
          isKo
            ? 'ISSUE TRACKER – 해결 필요 이슈 및 조치 현황'
            : 'ISSUE TRACKER – NHỮNG VẤN ĐỀ CẦN GIẢI QUYẾT'
        }
        subtitle={
          isKo
            ? `${vendors.length}개 벤더 부서 간 이슈 통합 관리: 근본 원인 분석, 에스컬레이션, 조치 이력 및 완료 승인.`
            : `Trung tâm điều phối sự cố liên phòng ban across ${vendors.length} Vendors: phân tích nguyên nhân gốc, chuyển cấp (Escalation), theo dõi Action và xác nhận đóng vấn đề.`
        }
        subTabs={ISSUE_TABS}
        activeSubTab={subTab}
        onSubTabChange={(t) => {
          if (t === 'reports') setActivePage('reports');
          else setSubTab(t);
        }}
        rightActions={
          <div className="flex items-center gap-2">
            <select
              aria-label={isKo ? '부서 필터' : 'Lọc theo bộ phận'}
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value as DepartmentId | 'ALL')}
              className="text-xs font-semibold bg-[#FAF7F0] border border-[#D4CCB8] px-2 py-1 text-[#14181F] cursor-pointer"
            >
              <option value="ALL">{isKo ? '전체 부서' : 'Tất cả bộ phận'}</option>
              {(['Production', 'EQM', 'Quality', 'Manpower', 'Material', 'New Model'] as DepartmentId[]).map(
                (d) => (
                  <option key={d} value={d}>
                    {DEPT_LABELS_I18N[language][d]}
                  </option>
                )
              )}
            </select>
            {canManageOps && (
              <button
                type="button"
                onClick={() => {
                  const count = runSlaAutoEscalation();
                  setSlaNotice(
                    count > 0
                      ? isKo
                        ? `SLA 자동 스캔 완료: 기한 초과 이슈 ${count}건을 그룹 관제탑으로 긴급 에스컬레이션했습니다.`
                        : `Quét SLA tự động: Đã leo thang khẩn ${count} vấn đề quá hạn lên Control Tower & Newsroom!`
                      : isKo
                        ? 'SLA 스캔 완료: 추가 에스컬레이션 대상이 없습니다.'
                        : 'Quét SLA hoàn tất: Không có vấn đề mới vượt ngưỡng SLA.'
                  );
                  setTimeout(() => setSlaNotice(null), 4000);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#0B192C] text-white text-xs font-semibold hover:bg-[#1E3A5F] cursor-pointer"
              >
                <Clock className="w-3.5 h-3.5 text-[#FDE68A]" />
                {isKo ? 'SLA 자동 스캔' : 'Quét SLA tự động'}
              </button>
            )}
            {canManageOps && (
              <button
                type="button"
                onClick={() => {
                  setNewVendor(defaultScopedVendor);
                  setShowNewModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#B91C1C] text-white text-xs font-semibold hover:bg-[#991B1B] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {isKo ? '신규 이슈 등록' : 'Tạo vấn đề mới'}
              </button>
            )}
          </div>
        }
      />

      {slaNotice && (
        <div className="bg-[#FEF3C7] border border-[#D97706] text-[#92400E] px-4 py-2 text-xs font-semibold">
          {slaNotice}
        </div>
      )}

      <div className="bg-[#F2EDE1] border border-[#D4CCB8] px-4 py-2 text-xs flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-[#14181F]">
          {isKo
            ? `운영 권한: ${currentUser.role} · 범위 ${currentUser.vendorScope}`
            : `Phân quyền Control Tower: ${currentUser.role} · Phạm vi ${currentUser.vendorScope}`}
        </span>
        <span className="text-[#475569]">
          {canManageOps
            ? isKo
              ? '이슈 등록·에스컬레이션·SLA 스캔 및 완료 승인 가능'
              : 'Được tạo sự cố, quét SLA, chuyển cấp & phê duyệt đóng'
            : isKo
              ? '현장 진행 상태/코멘트/증빙 업데이트 가능 (완료 승인은 관리자 전용)'
              : 'Chỉ cập nhật tiến độ, bình luận & ảnh chứng minh (Đóng sự cố cần Quản lý)'}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KpiEditorialBox
          label={isKo ? '미결 이슈 (Open)' : 'Tổng vấn đề đang mở'}
          value={openCount}
          sublabel={`${resolvedCount} ${isKo ? '건 해결됨' : 'đã giải quyết'}`}
        />
        <KpiEditorialBox label={isKo ? '긴급/높음 (Critical)' : 'Mức độ Cao (Critical)'} value={criticalCount} tone="risk" />
        <KpiEditorialBox
          label={isKo ? '기한 초과 (Overdue)' : 'Quá hạn (Overdue)'}
          value={overdueCount}
          tone={overdueCount > 0 ? 'risk' : 'good'}
        />
        <KpiEditorialBox label={isKo ? '해결 완료 (Resolved)' : 'Đã giải quyết (Resolved)'} value={resolvedCount} tone="good" />
      </div>

      {subTab === 'overview' && (
        <div className="bg-white border border-[#D4CCB8] p-4 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-4">
            <EditorialImage
              src={IMAGE_ASSETS.manpowerTeam}
              alt={isKo ? '자동화 조립 라인 현황판' : 'Hệ thống dây chuyền lắp ráp tự động'}
              caption={
                isKo
                  ? '라인별 생산 목표 및 가동 상태 실시간 모니터링 (DEMO DATA)'
                  : 'Giám sát sản lượng & cảnh báo theo từng chuyền (DEMO DATA)'
              }
              className="w-full h-36 object-cover"
            />
          </div>
          <div className="lg:col-span-8 space-y-3">
            <h2 className="font-serif-editorial text-xl font-bold text-[#14181F]">
              {isKo
                ? `미결 이슈 ${openCount}건 업데이트, 긴급(높음) 이슈 ${criticalCount}건 우선 대응 필요`
                : `Cập nhật ${openCount} vấn đề đang mở, ${criticalCount} vấn đề mức độ Cao cần ưu tiên`}
            </h2>
            <p className="text-xs text-[#475569]">
              {priorityTopIssues.length === 0
                ? isKo
                  ? `${effectiveVendorFilter === 'ALL' ? '전체' : effectiveVendorFilter} 범위에 미결 이슈가 없습니다.`
                  : `Hiện không có vấn đề tồn đọng trong phạm vi ${effectiveVendorFilter === 'ALL' ? 'toàn Group' : effectiveVendorFilter}.`
                : isKo
                  ? `중점 모니터링(${effectiveVendorFilter === 'ALL' ? `전체 ${vendors.length}개 벤더` : effectiveVendorFilter}): ${priorityTopIssues.map((it) => `${it.id} (${it.vendorId}: ${it.title})`).join(' · ')}. 아래 행을 클릭해 상세 이력을 확인하세요.`
                  : `Trọng tâm ${effectiveVendorFilter === 'ALL' ? 'toàn Group' : effectiveVendorFilter}: ${priorityTopIssues.map((it) => `${it.id} (${it.vendorId}: ${it.title})`).join(' · ')}. Nhấp từng dòng bên dưới để mở hồ sơ chi tiết.`}
            </p>
            <div className="grid grid-cols-4 gap-2.5 text-center">
              <div className="border border-[#D4CCB8] bg-[#FAF7F0] py-2">
                <div className="text-[11px] font-semibold text-[#475569]">
                  {isKo ? '미결 합계' : 'Đang mở'}
                </div>
                <div className="text-xl font-black font-mono-data">{openCount}</div>
              </div>
              <div className="border border-[#FECACA] bg-[#FEE2E2]/40 py-2">
                <div className="text-[11px] font-semibold text-[#B91C1C]">
                  {isKo ? '높음' : 'Cao'}
                </div>
                <div className="text-xl font-black font-mono-data text-[#B91C1C]">{criticalCount}</div>
              </div>
              <div className="border border-[#FDE68A] bg-[#FEF3C7]/40 py-2">
                <div className="text-[11px] font-semibold text-[#B45309]">
                  {isKo ? '보통' : 'Trung bình'}
                </div>
                <div className="text-xl font-black font-mono-data text-[#B45309]">{mediumOpenCount}</div>
              </div>
              <div className="border border-[#BBF7D0] bg-[#DCFCE7]/40 py-2">
                <div className="text-[11px] font-semibold text-[#15803D]">
                  {isKo ? '낮음' : 'Thấp'}
                </div>
                <div className="text-xl font-black font-mono-data text-[#15803D]">{lowOpenCount}</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {subTab === 'newsroom' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#D4CCB8] p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif-editorial text-lg font-bold text-[#14181F]">
                {isKo
                  ? 'VENDOR DAILY 뉴스룸 — 기사 승인 및 발행 관제'
                  : 'TÒA SOẠN VENDOR DAILY — Kiểm duyệt, Tự động phát tin & Xuất bản'}
              </h2>
              <p className="text-xs text-[#475569] mt-0.5">
                {isKo
                  ? '자동 속보(Auto-Dispatch), AI 모닝 브리핑 및 벤더/부서별 제출 기사를 통합 관리합니다.'
                  : 'Quản lý tập trung tin tự động từ sự cố (Auto-Dispatch), bản tin tổng hợp AI và bài viết do các Vendor/Trưởng bộ phận gửi lên.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {currentUser.canCreate && (
                <button
                  type="button"
                  onClick={() => openNewsComposer()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#B91C1C] text-white text-xs font-bold hover:bg-[#991B1B] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {isKo ? '새 기사 작성' : 'Soạn bản tin mới'}
                </button>
              )}
              {canGenerateAiBrief && (
                <button
                  type="button"
                  onClick={() => generateAiMorningBrief()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0B192C] text-white text-xs font-bold hover:bg-[#1E3A5F] cursor-pointer"
                >
                  <Cpu className="w-3.5 h-3.5 text-[#FDE68A]" />
                  {isKo ? 'AI 일일 브리핑 생성' : 'AI Tổng hợp bản tin đầu ca'}
                </button>
              )}
              {canManageOps && (
                <button
                  type="button"
                  onClick={async () => {
                    const log = await dispatchOutboundAlert(
                      'Email Digest',
                      `VENDOR DAILY Newsroom Morning Dispatch (${effectiveVendorFilter})`,
                      effectiveVendorFilter,
                      `Published dispatches summary (${scopedArticles.filter((a) => (a.publishStatus ?? 'Published') === 'Published').length} articles).`
                    );
                    setDispatchBanner(
                      isKo
                        ? `[${log.channel}] 발송 완료 (${log.status})`
                        : `Đã phát hành bản tin qua [${log.channel}] (${log.status})`
                    );
                    setTimeout(() => setDispatchBanner(null), 3500);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#0B192C] bg-white text-[#0B192C] text-xs font-bold hover:bg-[#F2EDE1] cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  {isKo ? '일일 다이제스트 발송' : 'Gửi Digest sáng'}
                </button>
              )}
            </div>
          </div>
          {dispatchBanner && (
            <div className="bg-[#DCFCE7] border border-[#BBF7D0] text-[#15803D] px-4 py-2 text-xs font-semibold">
              {dispatchBanner}
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center text-xs">
            <div className="bg-white border border-[#D4CCB8] p-3">
              <div className="text-[#475569] font-semibold uppercase text-[10px]">
                {isKo ? '발행 완료 (Published)' : 'Đã xuất bản (Published)'}
              </div>
              <div className="text-xl font-black font-mono-data text-[#15803D] mt-0.5">
                {scopedArticles.filter((a) => (a.publishStatus ?? 'Published') === 'Published').length}
              </div>
            </div>
            <div className="bg-white border border-[#D4CCB8] p-3">
              <div className="text-[#475569] font-semibold uppercase text-[10px]">
                {isKo ? '승인 대기 (Pending)' : 'Chờ tòa soạn duyệt'}
              </div>
              <div className="text-xl font-black font-mono-data text-[#D97706] mt-0.5">
                {scopedArticles.filter((a) => a.publishStatus === 'Pending Review').length}
              </div>
            </div>
            <div className="bg-white border border-[#D4CCB8] p-3">
              <div className="text-[#475569] font-semibold uppercase text-[10px]">
                {isKo ? '자동 발행 (Auto-Dispatch)' : 'Tự động từ sự cố'}
              </div>
              <div className="text-xl font-black font-mono-data text-[#0B192C] mt-0.5">
                {scopedArticles.filter((a) => a.sourceType === 'Auto-Dispatch').length}
              </div>
            </div>
            <div className="bg-white border border-[#D4CCB8] p-3">
              <div className="text-[#475569] font-semibold uppercase text-[10px]">
                {isKo ? '초안 (Draft)' : 'Bản nháp (Draft)'}
              </div>
              <div className="text-xl font-black font-mono-data text-[#64748B] mt-0.5">
                {scopedArticles.filter((a) => a.publishStatus === 'Draft').length}
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#D4CCB8]">
            <div className="px-4 py-2.5 bg-[#F2EDE1] border-b border-[#D4CCB8] flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'ALL', label: isKo ? '전체' : 'Tất cả' },
                    { id: 'Pending Review', label: isKo ? '승인 대기' : 'Chờ duyệt' },
                    { id: 'Published', label: isKo ? '발행됨' : 'Đã xuất bản' },
                    { id: 'Draft', label: isKo ? '초안' : 'Nháp' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setNewsStatusFilter(f.id)}
                    className={`px-2.5 py-1 font-semibold cursor-pointer ${
                      newsStatusFilter === f.id
                        ? 'bg-[#0B192C] text-white'
                        : 'bg-white border border-[#D4CCB8] text-[#334155]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <span className="text-[11px] text-[#64748B]">
                {canApproveNews
                  ? isKo
                    ? '편집국 승인 권한: 기사 승인 및 1면 고정 가능'
                    : 'Quyền Ban biên tập: Có quyền duyệt đăng & ghim trang nhất'
                  : isKo
                    ? `현재 역할 (${currentUser.role})`
                    : `Vai trò hiện tại (${currentUser.role})`}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                    <th className="py-2 px-3 text-left">{isKo ? '분류 / 출처' : 'Chuyên mục / Nguồn'}</th>
                    <th className="py-2 px-3 text-left">{isKo ? '제목 및 요약' : 'Tiêu đề & Tóm tắt'}</th>
                    <th className="py-2 px-3 text-left">Vendor</th>
                    <th className="py-2 px-3 text-left">{isKo ? '작성자' : 'Tác giả'}</th>
                    <th className="py-2 px-3 text-left">{isKo ? '상태' : 'Trạng thái'}</th>
                    <th className="py-2 px-3 text-right">{isKo ? '작업' : 'Thao tác'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5DEC9]">
                  {scopedArticles
                    .filter((a) => {
                      const st = a.publishStatus ?? 'Published';
                      if (newsStatusFilter !== 'ALL' && st !== newsStatusFilter) return false;
                      return true;
                    })
                    .map((raw) => {
                      const art = trArticle(raw, language);
                      const st = raw.publishStatus ?? 'Published';
                      return (
                        <tr key={art.id} className="hover:bg-[#FAF7F0]">
                          <td className="py-2.5 px-3">
                            <div className="font-bold text-[#14181F]">
                              {trArticleCategory(art.category, language)}
                            </div>
                            <div className="text-[10px] font-mono-data text-[#64748B]">
                              {raw.sourceType || 'Editorial'}
                              {raw.pinned ? ' · PINNED' : ''}
                            </div>
                          </td>
                          <td
                            onClick={() => setActiveArticle(raw)}
                            className="py-2.5 px-3 max-w-md cursor-pointer"
                          >
                            <div className="font-serif-editorial font-bold text-[#14181F] hover:text-[#B91C1C]">
                              {art.headline}
                            </div>
                            <div className="text-[11px] text-[#475569] line-clamp-1">{art.summary}</div>
                          </td>
                          <td className="py-2.5 px-3 font-bold">{art.vendorId}</td>
                          <td className="py-2.5 px-3 text-[11px] text-[#475569]">
                            <div>{art.author}</div>
                            <div className="font-mono-data text-[10px]">{art.date}</div>
                          </td>
                          <td className="py-2.5 px-3">
                            <span
                              className={`px-2 py-0.5 text-[10px] font-bold uppercase ${
                                st === 'Published'
                                  ? 'bg-[#DCFCE7] text-[#15803D]'
                                  : st === 'Pending Review'
                                    ? 'bg-[#FEF3C7] text-[#B45309]'
                                    : 'bg-[#E2E8F0] text-[#475569]'
                              }`}
                            >
                              {st}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {canApproveNews && st !== 'Published' && (
                                <button
                                  type="button"
                                  onClick={() => updateArticle(raw.id, { publishStatus: 'Published' })}
                                  className="px-2 py-1 bg-[#15803D] text-white text-[11px] font-semibold cursor-pointer"
                                >
                                  {isKo ? '승인' : 'Duyệt đăng'}
                                </button>
                              )}
                              {canApproveNews && st === 'Published' && (
                                <button
                                  type="button"
                                  onClick={() => updateArticle(raw.id, { pinned: !raw.pinned })}
                                  className={`px-2 py-1 border text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                                    raw.pinned
                                      ? 'bg-[#B91C1C] text-white border-[#B91C1C]'
                                      : 'bg-white border-[#D4CCB8] text-[#14181F]'
                                  }`}
                                >
                                  <Pin className="w-3 h-3" />
                                  {raw.pinned ? (isKo ? '고정해제' : 'Bỏ ghim') : isKo ? '고정' : 'Ghim'}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setActiveArticle(raw)}
                                className="px-2 py-1 border border-[#D4CCB8] bg-white text-[11px] font-semibold cursor-pointer"
                              >
                                {isKo ? '읽기' : 'Đọc'}
                              </button>
                              {currentUser.canDelete && (
                                <button
                                  type="button"
                                  onClick={() => deleteArticle(raw.id)}
                                  className="p-1 text-[#B91C1C] hover:text-[#7F1D1D] cursor-pointer"
                                  title={isKo ? '삭제' : 'Xóa'}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {subTab === 'handover' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#D4CCB8] p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <ArrowRightLeft className="w-5 h-5 text-[#0B192C] shrink-0 mt-0.5" />
              <div>
                <h2 className="font-serif-editorial text-lg font-bold text-[#14181F]">
                  {isKo
                    ? '주간 ↔ 야간 교대 인수인계 (Shift Handover & Sign-off)'
                    : 'BIÊN BẢN BÀN GIAO CA (DAY ↔ NIGHT SHIFT HANDOVER)'}
                </h2>
                <p className="text-xs text-[#475569] mt-0.5">
                  {isKo
                    ? '교대 시 가동 라인, 고장 설비, MRO 대기 부품 및 QA 보류 로트를 기록하고 차기 조장이 서명 확정합니다.'
                    : 'Ghi nhận tình trạng chuyền, máy hỏng, linh kiện MRO chờ nhập và lô QA Hold giữa 2 ca để Trưởng ca tiếp nhận ký xác nhận.'}
                </p>
              </div>
            </div>
            {canManageOps && (
              <button
                type="button"
                onClick={() => {
                  setShVendor(defaultScopedVendor);
                  setShowHandoverForm((v) => !v);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0B192C] text-white text-xs font-bold hover:bg-[#1E3A5F] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {isKo ? '신규 교대 일지 작성' : 'Lập biên bản bàn giao ca'}
              </button>
            )}
          </div>

          {showHandoverForm && canManageOps && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                addShiftHandover({
                  vendorId: isVendorLocked && currentUser.vendorScope !== 'ALL' ? currentUser.vendorScope : shVendor,
                  date: '08 Dec 2026',
                  shiftTransition: shTransition,
                  outgoingLead: currentUser.name,
                  incomingLead: shIncomingLead.trim() || 'Night Shift Supervisor',
                  linesRunningSummary: shLinesSummary.trim() || 'All assigned lines monitored',
                  openBreakdowns: shBreakdowns.trim() || 'None',
                  pendingMroParts: shMro.trim() || 'None',
                  qualityHolds: shQuality.trim() || 'None',
                  notes: shNotes.trim() || 'Tiếp tục theo dõi thông số đầu ca.',
                });
                setShIncomingLead('');
                setShLinesSummary('');
                setShBreakdowns('');
                setShMro('');
                setShQuality('');
                setShNotes('');
                setShowHandoverForm(false);
              }}
              className="bg-white border border-[#14181F] p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs"
            >
              <div>
                <label className="block font-bold mb-1">Vendor</label>
                <select
                  disabled={isVendorLocked}
                  value={isVendorLocked && currentUser.vendorScope !== 'ALL' ? currentUser.vendorScope : shVendor}
                  onChange={(e) => setShVendor(e.target.value as VendorId)}
                  className="w-full border border-[#D4CCB8] px-2 py-1.5 bg-white font-semibold disabled:opacity-70"
                >
                  {vendors.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.id}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">{isKo ? '교대 전환' : 'Chuyển giao ca'}</label>
                <select
                  value={shTransition}
                  onChange={(e) => setShTransition(e.target.value as 'Day → Night' | 'Night → Day')}
                  className="w-full border border-[#D4CCB8] px-2 py-1.5 bg-white font-semibold"
                >
                  <option value="Day → Night">Day → Night</option>
                  <option value="Night → Day">Night → Day</option>
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">{isKo ? '인수자 (Incoming Lead)' : 'Trưởng ca nhận'}</label>
                <input
                  type="text"
                  required
                  value={shIncomingLead}
                  onChange={(e) => setShIncomingLead(e.target.value)}
                  placeholder="VD: Nguyễn Minh Đạt (Ca Đêm)"
                  className="w-full border border-[#D4CCB8] px-2 py-1.5"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">{isKo ? '라인 가동 요약' : 'Tóm tắt dây chuyền'}</label>
                <input
                  type="text"
                  value={shLinesSummary}
                  onChange={(e) => setShLinesSummary(e.target.value)}
                  placeholder="VD: 3/4 Line chạy, KTC-L03 chờ vòng bi"
                  className="w-full border border-[#D4CCB8] px-2 py-1.5"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">{isKo ? '설비 고장 / MRO 대기' : 'Máy hỏng / MRO chờ'}</label>
                <input
                  type="text"
                  value={shBreakdowns}
                  onChange={(e) => setShBreakdowns(e.target.value)}
                  placeholder="VD: CNC-KTC-014"
                  className="w-full border border-[#D4CCB8] px-2 py-1.5"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">{isKo ? 'QA 보류 / 전달 메모' : 'QA Hold / Lưu ý bàn giao'}</label>
                <input
                  type="text"
                  value={shNotes}
                  onChange={(e) => setShNotes(e.target.value)}
                  placeholder="VD: Kiểm tra 100% AOI đầu ca"
                  className="w-full border border-[#D4CCB8] px-2 py-1.5"
                />
              </div>
              <div className="sm:col-span-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowHandoverForm(false)}
                  className="px-3 py-1.5 border border-[#D4CCB8] bg-[#FAF7F0] font-semibold cursor-pointer"
                >
                  {isKo ? '취소' : 'Hủy'}
                </button>
                <button type="submit" className="px-4 py-1.5 bg-[#B91C1C] text-white font-bold cursor-pointer">
                  {isKo ? '인수인계 저장' : 'Phát hành biên bản'}
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {shiftHandovers.filter(
              (h) => effectiveVendorFilter === 'ALL' || h.vendorId === effectiveVendorFilter
            ).length === 0 ? (
              <div className="lg:col-span-2 bg-white border border-[#D4CCB8] p-6 text-center text-xs text-[#64748B] italic">
                {isKo
                  ? '선택한 범위 내 교대 인수인계 기록이 없습니다.'
                  : 'Chưa có biên bản bàn giao ca nào trong phạm vi đang lọc.'}
              </div>
            ) : (
              shiftHandovers
                .filter((h) => effectiveVendorFilter === 'ALL' || h.vendorId === effectiveVendorFilter)
                .map((h) => (
                  <div key={h.id} className="bg-white border border-[#D4CCB8] p-4 text-xs space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5DEC9] pb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono-data font-bold text-[#0B192C]">{h.id}</span>
                        <span className="px-2 py-0.5 bg-[#0B192C] text-white font-bold text-[10px]">
                          {h.vendorId}
                        </span>
                        <span className="font-mono-data font-semibold text-[#475569]">
                          {h.date} · {h.shiftTransition}
                        </span>
                      </div>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-bold uppercase ${
                          h.status === 'Signed Off'
                            ? 'bg-[#DCFCE7] text-[#15803D]'
                            : 'bg-[#FEF3C7] text-[#B45309]'
                        }`}
                      >
                        {h.status === 'Signed Off'
                          ? isKo
                            ? `인수 완료 (${h.signedOffAt || ''})`
                            : `Đã nhận ca (${h.signedOffAt || ''})`
                          : isKo
                            ? '서명 대기'
                            : 'Chờ xác nhận ca'}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div className="bg-[#FAF7F0] p-2 border border-[#E5DEC9]">
                        <div className="text-[#64748B]">{isKo ? '인계자 (Outgoing)' : 'Ca giao (Outgoing)'}</div>
                        <div className="font-bold text-[#14181F]">{h.outgoingLead}</div>
                      </div>
                      <div className="bg-[#FAF7F0] p-2 border border-[#E5DEC9]">
                        <div className="text-[#64748B]">{isKo ? '인수자 (Incoming)' : 'Ca nhận (Incoming)'}</div>
                        <div className="font-bold text-[#14181F]">{h.incomingLead}</div>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div>
                        <strong>{isKo ? '라인:' : 'Dây chuyền:'}</strong> {h.linesRunningSummary}
                      </div>
                      <div>
                        <strong>{isKo ? '설비 고장:' : 'Máy dừng:'}</strong>{' '}
                        <span className="text-[#B91C1C]">{h.openBreakdowns}</span>
                      </div>
                      <div>
                        <strong>MRO:</strong> {h.pendingMroParts} · <strong>QA Hold:</strong> {h.qualityHolds}
                      </div>
                      <div className="text-[#475569] italic">{h.notes}</div>
                    </div>
                    {h.status === 'Pending Sign-off' &&
                      currentUser.canEdit &&
                      (currentUser.vendorScope === 'ALL' || currentUser.vendorScope === h.vendorId) && (
                        <div className="pt-1 flex justify-end">
                          <button
                            type="button"
                            onClick={() => signOffShiftHandover(h.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#15803D] text-white font-bold hover:bg-[#166534] cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {isKo ? '인수 확인 (Sign-off)' : 'Xác nhận nhận ca (Sign-off)'}
                          </button>
                        </div>
                      )}
                  </div>
                ))
            )}
          </div>
        </div>
      )}

      {subTab !== 'newsroom' && subTab !== 'handover' && (
      <div className="bg-white border border-[#D4CCB8]">
        <div className="px-4 py-3 bg-[#F2EDE1] border-b border-[#D4CCB8] flex items-center justify-between">
          <h3 className="font-serif-editorial text-base font-bold">
            {isKo
              ? '이슈 및 시정 조치 관리 테이블 (행 클릭 시 상세 서랍 열림)'
              : 'Bảng quản lý Vấn đề & Hành động khắc phục (Nhấp vào dòng để mở Issue Detail Drawer)'}
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                <th className="py-2 px-3 text-left">ID</th>
                <th className="py-2 px-3 text-left">{isKo ? '벤더 / 부서' : 'Vendor / Bộ phận'}</th>
                <th className="py-2 px-3 text-left">{isKo ? '이슈 및 근본 원인' : 'Vấn đề & Nguyên nhân gốc'}</th>
                <th className="py-2 px-3 text-left">{isKo ? '조치 내용' : 'Hành động'}</th>
                <th className="py-2 px-3 text-left">{isKo ? '심각도' : 'Mức độ'}</th>
                <th className="py-2 px-3 text-left">SLA</th>
                <th className="py-2 px-3 text-left">{isKo ? '담당 / 기한' : 'Phụ trách / Hạn'}</th>
                <th className="py-2 px-3 text-left">{isKo ? '상태' : 'Trạng thái'}</th>
                <th className="py-2 px-3 text-right">{isKo ? '삭제' : 'Xóa'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5DEC9]">
              {filteredIssues.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-[#64748B] italic">
                    {isKo
                      ? '선택한 필터 범위 내 이슈가 없습니다.'
                      : 'Không có vấn đề nào trong bộ lọc hiện tại.'}
                  </td>
                </tr>
              )}
              {filteredIssues.map((iss) => {
                const rawRef = issues.find((r) => r.id === iss.id);
                const limitHrs = rawRef?.slaHours ?? (iss.severity === 'Cao' ? 4 : iss.severity === 'Trung bình' ? 12 : 24);
                const openedMs = rawRef?.openedAtIso ? Date.parse(rawRef.openedAtIso) : Date.now() - 2 * 3600000;
                const remainingHrs = Number((limitHrs - (Date.now() - openedMs) / 3600000).toFixed(1));
                const breached = iss.status !== 'Đã giải quyết' && (remainingHrs <= 0 || iss.status === 'Quá hạn');

                return (
                <tr
                  key={iss.id}
                  onClick={() => openIssueDrawer(iss)}
                  className="hover:bg-[#FAF7F0] cursor-pointer"
                >
                  <td className="py-2.5 px-3 font-mono-data font-bold text-[#0B192C]">
                    {iss.id}
                    {iss.escalated && (
                      <div className="text-[10px] text-[#B91C1C] font-bold uppercase">
                        {rawRef?.autoEscalated ? 'Auto-Esc' : 'Escalated'}
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="font-bold">{iss.vendorId}</div>
                    <div className="text-[11px] text-[#64748B]">
                      {DEPT_LABELS_I18N[language][iss.department]}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 max-w-xs">
                    <div className="font-semibold text-[#14181F]">{iss.title}</div>
                    <div className="text-[11px] text-[#475569] line-clamp-1">{iss.rootCause}</div>
                  </td>
                  <td className="py-2.5 px-3 max-w-xs text-[#334155]">
                    <span className="line-clamp-2">{iss.action}</span>
                  </td>
                  <td className="py-2.5 px-3">
                    <SeverityStamp severity={iss.severity} />
                  </td>
                  <td className="py-2.5 px-3 font-mono-data text-[11px]">
                    {iss.status === 'Đã giải quyết' ? (
                      <span className="text-[#15803D] font-bold">SLA OK</span>
                    ) : breached ? (
                      <span className="px-1.5 py-0.5 bg-[#FEE2E2] text-[#B91C1C] font-bold">
                        {isKo ? `${limitHrs}h 초과` : `Quá ${limitHrs}h`}
                      </span>
                    ) : (
                      <span className="text-[#B45309] font-semibold">
                        {isKo ? `잔여 ${remainingHrs}h` : `Còn ${remainingHrs}h`}
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 font-mono-data text-[11px]">
                    <div>{iss.owner}</div>
                    <div className="text-[#64748B]">{iss.deadline}</div>
                  </td>
                  <td className="py-2.5 px-3" onClick={(e) => e.stopPropagation()}>
                    <select
                      aria-label={`Status ${iss.id}`}
                      disabled={!currentUser.canEdit}
                      value={iss.status}
                      onChange={(e) =>
                        updateIssue(iss.id, { status: e.target.value as IssueRecord['status'] })
                      }
                      className={`border border-[#D4CCB8] px-2 py-0.5 text-xs font-semibold cursor-pointer ${
                        iss.status === 'Quá hạn'
                          ? 'bg-[#FEE2E2] text-[#B91C1C]'
                          : iss.status === 'Đã giải quyết'
                            ? 'bg-[#DCFCE7] text-[#15803D]'
                            : 'bg-[#FAF7F0]'
                      }`}
                    >
                      <option value="Đang xử lý">{trIssueStatus('Đang xử lý', language)}</option>
                      <option value="Quá hạn">{trIssueStatus('Quá hạn', language)}</option>
                      <option value="Kế hoạch">{trIssueStatus('Kế hoạch', language)}</option>
                      <option value="Đã giải quyết" disabled={!canManageOps && iss.status !== 'Đã giải quyết'}>
                        {trIssueStatus('Đã giải quyết', language)}
                      </option>
                    </select>
                  </td>
                  <td className="py-2.5 px-3 text-right" onClick={(e) => e.stopPropagation()}>
                    {currentUser.canDelete && (
                      <button
                        type="button"
                        onClick={() => deleteIssue(iss.id)}
                        className="text-[#B91C1C] hover:text-[#7F1D1D] p-1 cursor-pointer"
                        title={isKo ? '이슈 삭제' : 'Xóa vấn đề'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              );
              })}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {/* DEEP ISSUE DETAIL CASE FILE DRAWER */}
      {activeIssue && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex justify-end"
          onClick={() => setSelectedIssueId(null)}
        >
          <aside
            className="bg-[#FAF7F0] w-full max-w-2xl h-full overflow-y-auto border-l-2 border-[#14181F] shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#0B192C] text-white px-5 py-4 flex items-center justify-between sticky top-0 z-10">
              <div>
                <div className="text-[11px] font-mono-data uppercase text-[#94A3B8]">
                  {activeIssue.id} · {activeIssue.vendorId} ·{' '}
                  {DEPT_LABELS_I18N[language][activeIssue.department]}
                </div>
                <h3 className="font-serif-editorial text-lg font-bold mt-0.5">
                  {activeIssue.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedIssueId(null)}
                className="text-[#CBD5E1] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs flex-1">
              {/* 4-Step Resolution Pipeline */}
              <div className="bg-white border border-[#D4CCB8] p-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] mb-2">
                  {isKo ? '조치 처리 단계 (Workflow)' : 'Tiến trình xử lý sự cố'}
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[
                    isKo ? '01. 계획/접수' : '01. Tiếp nhận',
                    isKo ? '02. 원인 조사' : '02. Điều tra gốc',
                    isKo ? '03. 조치 실행' : '03. Thực thi Action',
                    isKo ? '04. 완료 승인' : '04. Xác nhận đóng',
                  ].map((stepLabel, idx) => {
                    const currentStep = resolutionStageIndex(activeIssue.status);
                    const done = idx <= currentStep;
                    return (
                      <div
                        key={stepLabel}
                        className={`px-2 py-1.5 text-center font-semibold border ${
                          done
                            ? idx === 3
                              ? 'bg-[#DCFCE7] border-[#15803D] text-[#15803D]'
                              : 'bg-[#0B192C] border-[#0B192C] text-white'
                            : 'bg-[#FAF7F0] border-[#D4CCB8] text-[#64748B]'
                        }`}
                      >
                        {stepLabel}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Root Cause & Action Case Card with Inline Edit */}
              <div className="bg-white border border-[#D4CCB8] p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <SeverityStamp severity={activeIssue.severity} />
                    <span className="font-mono-data font-bold text-[#0B192C]">
                      {trIssueStatus(activeIssue.status, language)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-data font-bold">
                      {isKo ? '담당:' : 'Owner:'} {activeIssue.owner} · {isKo ? '기한:' : 'Deadline:'}{' '}
                      {activeIssue.deadline}
                    </span>
                    {currentUser.canEdit && (
                      <button
                        type="button"
                        onClick={() => setEditingAction((v) => !v)}
                        className="px-2 py-1 border border-[#D4CCB8] bg-[#FAF7F0] hover:border-[#0B192C] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3 h-3" />
                        {isKo ? '편집' : 'Chỉnh sửa'}
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-sm text-[#14181F] leading-relaxed">{activeIssue.description}</p>

                {editingAction ? (
                  <form onSubmit={handleSaveDrawerEdit} className="pt-3 border-t border-[#E5DEC9] space-y-2.5">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block font-bold mb-1">{isKo ? '담당자' : 'Phụ trách'}</label>
                        <input
                          type="text"
                          value={draftOwner}
                          onChange={(e) => setDraftOwner(e.target.value)}
                          className="w-full border border-[#D4CCB8] px-2 py-1 bg-white"
                        />
                      </div>
                      <div>
                        <label className="block font-bold mb-1">{isKo ? '마감일' : 'Deadline'}</label>
                        <input
                          type="text"
                          value={draftDeadline}
                          onChange={(e) => setDraftDeadline(e.target.value)}
                          className="w-full border border-[#D4CCB8] px-2 py-1 bg-white font-mono-data"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block font-bold mb-1">{isKo ? '근본 원인 (Root Cause)' : 'Nguyên nhân gốc'}</label>
                      <input
                        type="text"
                        value={draftRootCause}
                        onChange={(e) => setDraftRootCause(e.target.value)}
                        className="w-full border border-[#D4CCB8] px-2 py-1 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">{isKo ? '시정 조치 계획' : 'Hành động khắc phục'}</label>
                      <input
                        type="text"
                        value={draftAction}
                        onChange={(e) => setDraftAction(e.target.value)}
                        className="w-full border border-[#D4CCB8] px-2 py-1 bg-white"
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingAction(false)}
                        className="px-3 py-1 border border-[#D4CCB8] bg-[#FAF7F0] font-semibold cursor-pointer"
                      >
                        {isKo ? '취소' : 'Hủy'}
                      </button>
                      <button
                        type="submit"
                        className="px-3 py-1 bg-[#0B192C] text-white font-semibold cursor-pointer"
                      >
                        {isKo ? '저장' : 'Lưu cập nhật'}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-3 pt-3 border-t border-[#E5DEC9]">
                    <div className="bg-[#FAF7F0] border border-[#E5DEC9] p-2.5">
                      <div className="text-[10px] font-bold uppercase text-[#64748B] mb-1">
                        {isKo ? '근본 원인 분석 (Root Cause)' : 'Phân tích nguyên nhân gốc'}
                      </div>
                      <div className="text-[#14181F]">{activeIssue.rootCause}</div>
                    </div>
                    <div className="bg-[#FAF7F0] border border-[#E5DEC9] p-2.5">
                      <div className="text-[10px] font-bold uppercase text-[#64748B] mb-1">
                        {isKo ? '시정 조치 방안 (Action Plan)' : 'Phương án hành động'}
                      </div>
                      <div className="text-[#14181F]">{activeIssue.action}</div>
                    </div>
                  </div>
                )}
              </div>

              {canManageOps && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={activeIssue.escalated}
                    onClick={() => escalateIssue(activeIssue.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold cursor-pointer ${
                      activeIssue.escalated
                        ? 'bg-[#E2E8F0] text-[#64748B] cursor-not-allowed'
                        : 'bg-[#B91C1C] text-white hover:bg-[#991B1B]'
                    }`}
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    {activeIssue.escalated
                      ? isKo
                        ? '그룹 에스컬레이션 완료'
                        : 'Đã chuyển cấp Group'
                      : isKo
                        ? '긴급 에스컬레이션'
                        : 'Chuyển cấp khẩn (Escalate)'}
                  </button>
                  <button
                    type="button"
                    disabled={activeIssue.status === 'Đã giải quyết'}
                    onClick={() => updateIssue(activeIssue.id, { status: 'Đã giải quyết' })}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold cursor-pointer ${
                      activeIssue.status === 'Đã giải quyết'
                        ? 'bg-[#DCFCE7] text-[#15803D]'
                        : 'bg-[#15803D] text-white hover:bg-[#166534]'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {activeIssue.status === 'Đã giải quyết'
                      ? isKo
                        ? '해결 확정됨'
                        : 'Đã xác nhận hoàn thành'
                      : isKo
                        ? '해결 완료 승인'
                        : 'Xác nhận đã giải quyết'}
                  </button>
                  {currentUser.canCreate && (
                    <button
                      type="button"
                      onClick={() => {
                        openNewsComposer({
                          category: activeIssue.severity === 'Cao' ? 'RỦI RO' : 'CẢNH BÁO',
                          vendorId: activeIssue.vendorId,
                          department: activeIssue.department,
                          linkedPage: 'control-tower',
                          sourceType: 'Escalated Record',
                          headline: `${activeIssue.vendorId} (${activeIssue.id}): ${activeIssue.title}`,
                          summary: `${activeIssue.description} — Phụ trách: ${activeIssue.owner} (Hạn: ${activeIssue.deadline}).`,
                          fullText: [
                            `Bản tin được trích xuất từ hồ sơ sự cố ${activeIssue.id} tại ${activeIssue.vendorId} (${activeIssue.department}).`,
                            `Nguyên nhân gốc: ${activeIssue.rootCause}. Phương án khắc phục: ${activeIssue.action}.`,
                          ],
                        });
                        setSelectedIssueId(null);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-[#0B192C] text-white hover:bg-[#1E3A5F] cursor-pointer"
                    >
                      <Newspaper className="w-3.5 h-3.5 text-[#FDE68A]" />
                      {isKo ? '1면 뉴스로 발행' : 'Đưa lên Vendor Daily'}
                    </button>
                  )}
                </div>
              )}

              {/* Evidence & Attachments Manager */}
              <div className="bg-white border border-[#D4CCB8] p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-bold uppercase text-[#475569]">
                    <Paperclip className="w-3.5 h-3.5" />
                    <span>
                      {isKo ? '증빙 사진 · PDF 및 첨부 문서' : 'Ảnh hiện trường, PDF & Bằng chứng'} (
                      {activeIssue.attachments.length + (rawActiveIssue?.evidenceFiles?.length || 0)})
                    </span>
                  </div>
                  {currentUser.canEdit && (
                    <label className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#0B192C] text-white text-[11px] font-bold hover:bg-[#1E3A5F] cursor-pointer">
                      <Upload className="w-3 h-3" />
                      <span>
                        {uploadingEvidence
                          ? isKo
                            ? '업로드 중...'
                            : 'Đang tải...'
                          : isKo
                            ? '현장 사진 / PDF 업로드'
                            : 'Tải Ảnh / PDF lên'}
                      </span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,application/pdf"
                        disabled={uploadingEvidence}
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file || !rawActiveIssue) return;
                          if (file.size > 3 * 1024 * 1024) {
                            setUploadEvidenceErr(
                              isKo ? '최대 3MB 파일만 업로드할 수 있습니다.' : 'Dung lượng tệp tối đa 3 MB.'
                            );
                            return;
                          }
                          setUploadingEvidence(true);
                          setUploadEvidenceErr(null);
                          try {
                            const uploaded = await uploadEvidenceFile(file);
                            updateIssue(rawActiveIssue.id, {
                              evidenceFiles: [...(rawActiveIssue.evidenceFiles || []), uploaded],
                            });
                          } catch {
                            setUploadEvidenceErr(
                              isKo ? '파일 업로드에 실패했습니다.' : 'Không thể tải tệp lên Server.'
                            );
                          } finally {
                            setUploadingEvidence(false);
                            e.target.value = '';
                          }
                        }}
                      />
                    </label>
                  )}
                </div>

                {uploadEvidenceErr && (
                  <div className="bg-[#FEE2E2] border border-[#FECACA] text-[#B91C1C] px-2.5 py-1 text-[11px]">
                    {uploadEvidenceErr}
                  </div>
                )}

                {rawActiveIssue?.evidenceFiles && rawActiveIssue.evidenceFiles.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {rawActiveIssue.evidenceFiles.map((ev) => (
                      <div key={ev.id} className="border border-[#D4CCB8] bg-[#FAF7F0] p-2 flex items-center gap-2.5">
                        {ev.mimeType.startsWith('image/') ? (
                          <a href={ev.url} target="_blank" rel="noopener noreferrer" className="shrink-0">
                            <img
                              src={ev.url}
                              alt={ev.name}
                              className="w-14 h-12 object-cover border border-[#D4CCB8]"
                            />
                          </a>
                        ) : (
                          <div className="w-12 h-12 bg-[#0B192C] text-white flex items-center justify-center shrink-0">
                            <FileText className="w-5 h-5" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <a
                            href={ev.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block font-bold text-[#0B192C] hover:underline truncate"
                          >
                            {ev.name}
                          </a>
                          <div className="text-[10px] font-mono-data text-[#64748B] truncate">
                            {ev.uploadedBy} · {ev.uploadedAt}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {activeIssue.attachments.length === 0 &&
                (!rawActiveIssue?.evidenceFiles || rawActiveIssue.evidenceFiles.length === 0) ? (
                  <div className="text-[#64748B]">{isKo ? '첨부 파일 없음' : 'Chưa có tệp đính kèm.'}</div>
                ) : activeIssue.attachments.length > 0 ? (
                  <ul className="space-y-1 font-mono-data text-[#0B192C]">
                    {activeIssue.attachments.map((att, idx) => (
                      <li key={idx} className="bg-[#FAF7F0] border border-[#E5DEC9] px-2.5 py-1 flex items-center justify-between">
                        <span>{att}</span>
                        <span className="text-[10px] text-[#15803D] font-bold">VERIFIED</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
                {currentUser.canEdit && (
                  <form onSubmit={handleAddAttachment} className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={attachmentName}
                      onChange={(e) => setAttachmentName(e.target.value)}
                      placeholder={isKo ? '증빙 파일명 추가 (예: 8D_Report.pdf)' : 'Hoặc nhập tên tài liệu tham chiếu (VD: 8D_Report.pdf)'}
                      className="flex-1 border border-[#D4CCB8] px-2 py-1 text-xs bg-white"
                    />
                    <button
                      type="submit"
                      className="px-2.5 py-1 bg-[#F2EDE1] border border-[#D4CCB8] hover:border-[#0B192C] font-semibold cursor-pointer"
                    >
                      {isKo ? '+ 첨부' : '+ Đính kèm'}
                    </button>
                  </form>
                )}
              </div>

              <div className="bg-white border border-[#D4CCB8] p-3">
                <div className="font-bold uppercase text-[#475569] mb-2">
                  {isKo ? '조치 이력 (Action History)' : 'Lịch sử hành động (Action History)'}
                </div>
                <div className="space-y-2 max-h-44 overflow-y-auto">
                  {activeIssue.history.map((h, i) => (
                    <div key={i} className="border-b border-[#F2EDE1] pb-1.5 last:border-0">
                      <div className="font-mono-data text-[10px] text-[#64748B]">
                        {h.timestamp} · {h.actor}
                      </div>
                      <div className="text-[#14181F]">{h.note}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-[#D4CCB8] p-3 space-y-3">
                <div className="flex items-center gap-1.5 font-bold uppercase text-[#475569]">
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>
                    {isKo ? '협업 코멘트' : 'Trao đổi điều phối'} ({activeIssue.comments.length})
                  </span>
                </div>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {activeIssue.comments.map((c) => (
                    <div key={c.id} className="bg-[#FAF7F0] border border-[#E5DEC9] p-2">
                      <div className="flex justify-between text-[10px] text-[#64748B]">
                        <strong className="text-[#14181F]">
                          {c.author} ({c.role})
                        </strong>
                        <span className="font-mono-data">{c.timestamp}</span>
                      </div>
                      <p className="mt-1 text-[#14181F]">{c.text}</p>
                    </div>
                  ))}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    addIssueComment(activeIssue.id, commentText);
                    setCommentText('');
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder={isKo ? '협업 메모를 입력하세요...' : 'Nhập ghi chú phối hợp xử lý...'}
                    className="flex-1 border border-[#D4CCB8] px-2.5 py-1.5 text-xs bg-white"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 bg-[#0B192C] text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Send className="w-3 h-3" />
                    {isKo ? '전송' : 'Gửi'}
                  </button>
                </form>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* CREATE NEW ISSUE MODAL */}
      {showNewModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setShowNewModal(false)}
        >
          <form
            onSubmit={handleCreate}
            className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-lg w-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#B91C1C] text-white px-5 py-3 flex items-center justify-between">
              <span className="text-sm font-bold">
                {isKo ? '신규 이슈 및 조치 등록' : 'Khởi tạo Vấn đề & Hành động mới'}
              </span>
              <button type="button" onClick={() => setShowNewModal(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-bold mb-1">Vendor</label>
                  <select
                    disabled={isVendorLocked}
                    value={isVendorLocked && currentUser.vendorScope !== 'ALL' ? currentUser.vendorScope : newVendor}
                    onChange={(e) => setNewVendor(e.target.value as VendorId)}
                    className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5 disabled:opacity-70"
                  >
                    {vendors.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.id}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">{isKo ? '부서' : 'Bộ phận'}</label>
                  <select
                    value={newDept}
                    onChange={(e) => setNewDept(e.target.value as DepartmentId)}
                    className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5"
                  >
                    {(['Production', 'EQM', 'Quality', 'Manpower', 'Material', 'New Model'] as DepartmentId[]).map(
                      (d) => (
                        <option key={d} value={d}>
                          {DEPT_LABELS_I18N[language][d]}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">{isKo ? '심각도' : 'Mức độ'}</label>
                  <select
                    value={newSeverity}
                    onChange={(e) => setNewSeverity(e.target.value as SeverityLevel)}
                    className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5"
                  >
                    <option value="Cao">{isKo ? '높음' : 'Cao'}</option>
                    <option value="Trung bình">{isKo ? '보통' : 'Trung bình'}</option>
                    <option value="Thấp">{isKo ? '낮음' : 'Thấp'}</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-bold mb-1">{isKo ? '이슈 제목' : 'Tiêu đề vấn đề'}</label>
                <input
                  required
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">{isKo ? '상세 설명' : 'Mô tả chi tiết'}</label>
                <textarea
                  rows={2}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold mb-1">{isKo ? '근본 원인' : 'Nguyên nhân gốc'}</label>
                  <input
                    type="text"
                    value={newCause}
                    onChange={(e) => setNewCause(e.target.value)}
                    className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">{isKo ? '시정 조치' : 'Hành động đề xuất'}</label>
                  <input
                    type="text"
                    value={newAction}
                    onChange={(e) => setNewAction(e.target.value)}
                    className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold mb-1">{isKo ? '담당자' : 'Người phụ trách'}</label>
                  <input
                    type="text"
                    value={newOwner}
                    onChange={(e) => setNewOwner(e.target.value)}
                    className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">{isKo ? '마감일' : 'Deadline'}</label>
                  <input
                    type="text"
                    value={newDeadline}
                    onChange={(e) => setNewDeadline(e.target.value)}
                    className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5"
                  />
                </div>
              </div>
              <div className="border-t border-[#E5DEC9] pt-2 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#0B192C]">
                    {isKo ? '이중 언어 지원 (한국어 자동 번역)' : 'Song ngữ Việt ↔ Hàn (AI Auto-Translate)'}
                  </span>
                  <button
                    type="button"
                    disabled={issueTranslating || !newTitle.trim()}
                    onClick={handleTranslateNewIssue}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#0B192C] text-white text-[11px] font-bold disabled:opacity-40 cursor-pointer"
                  >
                    <Languages className="w-3 h-3 text-[#FDE68A]" />
                    {issueTranslating
                      ? isKo
                        ? '번역 중...'
                        : 'Đang dịch...'
                      : isKo
                        ? 'AI 한국어 번역'
                        : 'AI Dịch sang tiếng Hàn'}
                  </button>
                </div>
                {issueTranslateErr && (
                  <div className="bg-[#FEE2E2] border border-[#FECACA] text-[#B91C1C] px-2.5 py-1.5">
                    {issueTranslateErr}
                  </div>
                )}
                {newKoTitle && (
                  <div className="bg-[#FAF7F0] border border-[#D4CCB8] p-2 text-[11px] space-y-0.5">
                    <div className="font-bold text-[#14181F]">[KO] {newKoTitle}</div>
                    {newKoCause && <div className="text-[#475569]">원인: {newKoCause}</div>}
                    {newKoAction && <div className="text-[#475569]">조치: {newKoAction}</div>}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="px-3 py-1.5 border border-[#D4CCB8] bg-white font-semibold cursor-pointer"
                >
                  {isKo ? '취소' : 'Hủy'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#0B192C] text-white font-semibold cursor-pointer"
                >
                  {isKo ? '등록' : 'Tạo vấn đề'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
