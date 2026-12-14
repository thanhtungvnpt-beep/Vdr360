import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileSpreadsheet,
  GitBranch,
  Lock,
  Newspaper,
  Send,
  ShieldCheck,
  Tv,
  UserCheck,
  Users,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import {
  DepartmentHeader,
  KpiEditorialBox,
  SeverityStamp,
} from '../components/EditorialPrimitives';
import { trAiInsight, trArticle, trIssue, trIssueStatus } from '../i18n/translations';
import { UserProfile } from '../types/platform';

interface WorkflowPageProps {
  onOpenCsvImport: () => void;
  onOpenSettings: () => void;
  onOpenProfile: () => void;
}

type RoleTierFilter = 'ALL' | 'CENTRAL' | 'MANAGER' | 'CLERK';

export const WorkflowPage: React.FC<WorkflowPageProps> = ({
  onOpenCsvImport,
  onOpenSettings,
  onOpenProfile,
}) => {
  const {
    language,
    selectedVendorFilter,
    isVendorLocked,
    vendors,
    lines,
    equipment,
    ncrs,
    capas,
    issues,
    articles,
    aiInsights,
    dispatchLogs,
    auditLogs,
    integrationStatus,
    sseConnected,
    users,
    currentUser,
    switchUser,
    setActivePage,
    setBriefingMode,
    openNewsComposer,
    setActiveArticle,
    updateArticle,
    setInspectVendorId,
    runCronDigestNow,
  } = usePlatform();

  const isKo = language === 'ko';
  const activeScope =
    isVendorLocked && currentUser.vendorScope !== 'ALL'
      ? currentUser.vendorScope
      : selectedVendorFilter;
  const [activeSubTab, setActiveSubTab] = useState<'daily-flow' | 'pipelines' | 'rbac-matrix'>(
    'daily-flow'
  );
  const [selectedStageId, setSelectedStageId] = useState<string>('stage-1');
  const [roleTierFilter, setRoleTierFilter] = useState<RoleTierFilter>('ALL');
  const [cronFeedback, setCronFeedback] = useState<string | null>(null);
  const [cronRunning, setCronRunning] = useState(false);

  const subTabs = [
    {
      id: 'daily-flow',
      label: isKo ? '일일 운영 흐름 (07:00–17:00)' : 'Luồng vận hành ngày (07:00–17:00)',
    },
    {
      id: 'pipelines',
      label: isKo ? '3대 핵심 업무 파이프라인' : '3 Luồng nghiệp vụ cốt lõi',
    },
    {
      id: 'rbac-matrix',
      label: isKo
        ? `${users.length}개 계정·${vendors.length}개 벤더 권한 맵`
        : `Ma trận phân quyền ${users.length} tài khoản`,
    },
  ];

  // Vendor-scoped slices
  const scopedVendors = useMemo(
    () => (activeScope === 'ALL' ? vendors : vendors.filter((v) => v.id === activeScope)),
    [vendors, activeScope]
  );

  const scopedLines = useMemo(
    () => (activeScope === 'ALL' ? lines : lines.filter((l) => l.vendorId === activeScope)),
    [lines, activeScope]
  );

  const scopedEquipment = useMemo(
    () => (activeScope === 'ALL' ? equipment : equipment.filter((e) => e.vendorId === activeScope)),
    [equipment, activeScope]
  );

  const scopedNcrs = useMemo(
    () => (activeScope === 'ALL' ? ncrs : ncrs.filter((n) => n.vendorId === activeScope)),
    [ncrs, activeScope]
  );

  const scopedCapas = useMemo(
    () => (activeScope === 'ALL' ? capas : capas.filter((c) => c.vendorId === activeScope)),
    [capas, activeScope]
  );

  const scopedIssues = useMemo(
    () => (activeScope === 'ALL' ? issues : issues.filter((i) => i.vendorId === activeScope)),
    [issues, activeScope]
  );

  const scopedArticles = useMemo(
    () => (activeScope === 'ALL' ? articles : articles.filter((a) => a.vendorId === activeScope)),
    [articles, activeScope]
  );

  const scopedAiInsights = useMemo(
    () =>
      activeScope === 'ALL'
        ? aiInsights
        : aiInsights.filter((ins) => ins.affectedVendor === activeScope),
    [aiInsights, activeScope]
  );

  const scopedDispatchLogs = useMemo(
    () =>
      activeScope === 'ALL'
        ? dispatchLogs
        : dispatchLogs.filter((d) => d.targetVendor === activeScope || d.targetVendor === 'ALL'),
    [dispatchLogs, activeScope]
  );

  const scopedAuditLogs = useMemo(() => {
    if (activeScope === 'ALL') return auditLogs;
    const token = activeScope.toUpperCase();
    return auditLogs.filter(
      (entry) =>
        entry.target.toUpperCase().includes(token) ||
        entry.action.toUpperCase().includes(token) ||
        entry.role.toUpperCase().includes(token)
    );
  }, [auditLogs, activeScope]);

  // Live Workflow Counters
  const pendingArticles = scopedArticles.filter((a) => a.publishStatus === 'Pending Review');
  const draftArticles = scopedArticles.filter((a) => a.publishStatus === 'Draft');
  const publishedArticles = scopedArticles.filter(
    (a) => !a.publishStatus || a.publishStatus === 'Published'
  );
  const pinnedArticles = publishedArticles.filter((a) => a.pinned);

  const openIssues = scopedIssues.filter((i) => i.status !== 'Đã giải quyết');
  const escalatedIssues = scopedIssues.filter((i) => i.escalated && i.status !== 'Đã giải quyết');
  const resolvedIssues = scopedIssues.filter((i) => i.status === 'Đã giải quyết');

  const pendingAi = scopedAiInsights.filter((a) => a.approvalStatus === 'Pending Approval');
  const approvedAi = scopedAiInsights.filter((a) => a.approvalStatus === 'Approved');
  const executedAi = scopedAiInsights.filter((a) => a.approvalStatus === 'Executed after Approval');

  const breakdownCount = scopedEquipment.filter((e) => e.status === 'Breakdown').length;
  const openNcrCount = scopedNcrs.filter((n) => n.status !== 'Closed').length;
  const activeCapaCount = scopedCapas.filter((c) => c.status !== 'Completed').length;

  const canApproveNews =
    currentUser.role === 'Central Group Admin' ||
    (currentUser.vendorScope === 'ALL' && currentUser.canApproveAI);
  const canRunCron =
    currentUser.role === 'Central Group Admin' ||
    (currentUser.vendorScope === 'ALL' && currentUser.canApproveAI);

  const handleRunCron = async () => {
    if (!canRunCron) {
      setCronFeedback(
        isKo
          ? 'Group Admin 또는 본부 부서장만 수동 다이제스트 Cron을 실행할 수 있습니다.'
          : 'Chỉ Central Admin hoặc Trưởng bộ phận Group mới có quyền kích hoạt Cron Digest.'
      );
      return;
    }
    setCronRunning(true);
    setCronFeedback(null);
    const msg = await runCronDigestNow();
    setCronRunning(false);
    setCronFeedback(
      msg ||
        (isKo
          ? '서버 연결이 오프라인 상태이거나 인증이 필요합니다.'
          : 'Máy chủ chưa kết nối hoặc cần đăng nhập Admin để kích hoạt Cron.')
    );
  };

  // 6 Daily Workflow Stages
  const dailyStages = [
    {
      id: 'stage-1',
      time: '07:00 ICT',
      title: isKo ? '현장 데이터 입수 & 동기화' : 'Nhập liệu & Đồng bộ hiện trường',
      actors: isKo ? 'Line/QA Clerk · Vendor Manager' : 'Thư ký chuyền · Quản lý Vendor',
      summary: isKo
        ? `6개 부서 Excel/CSV 일괄 업로드 또는 VOMS/ETMS/GMES 실시간 연동 (${scopedLines.length}개 라인, ${scopedEquipment.length}대 설비).`
        : `Import Excel/CSV 6 bộ phận hoặc đồng bộ VOMS/ETMS/GMES (${scopedLines.length} chuyền, ${scopedEquipment.length} thiết bị).`,
      liveMetric: `${scopedVendors.length} ${isKo ? '벤더' : 'Vendor'} · ${scopedLines.length} ${isKo ? '라인' : 'Chuyền'}`,
      tone: breakdownCount > 0 ? ('warn' as const) : ('good' as const),
      icon: FileSpreadsheet,
      primaryActionLabel: isKo ? 'Excel / CSV 업로드' : 'Import Excel / CSV',
      primaryDisabled: !currentUser.canEdit,
      onPrimaryAction: onOpenCsvImport,
      secondaryActionLabel: isKo ? '연동 채널 설정' : 'Nguồn dữ liệu',
      onSecondaryAction: onOpenSettings,
    },
    {
      id: 'stage-2',
      time: '07:15 ICT',
      title: isKo ? '뉴스룸 편집 & AI 요약 생성' : 'Biên tập tòa soạn & AI Tóm tắt',
      actors: isKo ? 'Vendor Manager → Group Admin' : 'Quản lý Vendor → Ban biên tập',
      summary: isKo
        ? `벤더 현장 기사 제출(승인 대기) 후 편집부 검토 및 VI↔KO AI 자동 번역·1면 고정.`
        : `Vendor gửi bản tin hiện trường (Chờ duyệt); Admin/Trưởng phòng biên tập, dịch AI VI↔KO và ghim Trang nhất.`,
      liveMetric: `${pendingArticles.length} ${isKo ? '승인 대기' : 'Chờ duyệt'} · ${publishedArticles.length} ${isKo ? '발행' : 'Đã đăng'}`,
      tone: pendingArticles.length > 0 ? ('warn' as const) : ('good' as const),
      icon: Newspaper,
      primaryActionLabel: isKo ? '기사 작성 / 검수' : 'Soạn / Duyệt bản tin',
      primaryDisabled: !currentUser.canCreate,
      onPrimaryAction: () => openNewsComposer(),
      secondaryActionLabel: 'VENDOR DAILY',
      onSecondaryAction: () => setActivePage('vendor-daily'),
    },
    {
      id: 'stage-3',
      time: '07:30 ICT',
      title: isKo ? 'Cron 일일 다이제스트 자동 발송' : 'Cron tự động gửi Digest 07:30',
      actors: isKo ? '자동 스케줄러 (SMTP / Zalo / Kakao)' : 'Hệ thống tự động (Email / Zalo / Kakao)',
      summary: isKo
        ? `매일 07:30 호치민 시간 기준 핵심 리스크 요약본을 경영진 채널로 자동 배포합니다.`
        : `Đúng 07:30 (Asia/Ho_Chi_Minh), hệ thống tự động tổng hợp rủi ro gửi Email, Zalo OA, KakaoWork & Webhook.`,
      liveMetric: `${integrationStatus?.cron?.enabled === false ? (isKo ? '일시중지' : 'Tạm dừng') : 'ACTIVE 07:30'} · ${scopedDispatchLogs.length} logs`,
      tone: 'default' as const,
      icon: Send,
      primaryActionLabel: cronRunning
        ? isKo
          ? '발송 중...'
          : 'Đang gửi...'
        : isKo
          ? '즉시 다이제스트 발송'
          : 'Chạy Cron Digest ngay',
      primaryDisabled: !canRunCron,
      onPrimaryAction: handleRunCron,
      secondaryActionLabel: isKo ? '채널/SMTP 설정' : 'Cấu hình Kênh gửi',
      onSecondaryAction: onOpenSettings,
    },
    {
      id: 'stage-4',
      time: '08:00 ICT',
      title: isKo ? 'TV 브리핑 & 한-베 병기 보고서' : 'Giao ban TV 08:00 & Báo cáo VI | KO',
      actors: isKo ? '경영진 · 그룹 본부' : 'Ban Giám đốc · Nhóm điều hành',
      summary: isKo
        ? `대형 TV 브리핑 모드로 전사 라인 가동률을 점검하고 VI|KO 2열 인쇄·PDF 보고서를 회의에 배포합니다.`
        : `Chiếu chế độ TV Briefing toàn màn hình và xuất bản in song ngữ VI | KO song song cho cuộc họp sáng.`,
      liveMetric: `${scopedVendors.filter((v) => v.status === 'RỦI RO').length} ${isKo ? '위험 벤더' : 'Vendor Rủi ro'}`,
      tone: scopedVendors.some((v) => v.status === 'RỦI RO') ? ('risk' as const) : ('good' as const),
      icon: Tv,
      primaryActionLabel: isKo ? 'TV 브리핑 모드 실행' : 'Mở chế độ Giao ban TV',
      primaryDisabled: false,
      onPrimaryAction: () => setBriefingMode(true),
      secondaryActionLabel: isKo ? 'VI|KO 보고서 열기' : 'Mở Báo cáo VI | KO',
      onSecondaryAction: () => setActivePage('reports'),
    },
    {
      id: 'stage-5',
      time: '08:30–16:30',
      title: isKo ? '교대 중 이슈 에스컬레이션 & AI 승인' : 'Xử lý sự cố trong ca & AI HITL',
      actors: isKo ? 'Control Tower · EQM · Quality · AI' : 'Control Tower · Bộ phận · AI Advisor',
      summary: isKo
        ? `설비 돌발 정지·NCR 발생 시 자동 경보 및 뉴스화되며, AI 권고안은 관리자 승인 후 실행됩니다.`
        : `Sự cố/Breakdown/NCR tự động tạo cảnh báo; đề xuất AI phải qua bước Con người phê duyệt mới kích hoạt điều chuyển.`,
      liveMetric: `${openIssues.length} ${isKo ? '미해결 이슈' : 'Sự cố mở'} · ${pendingAi.length} AI`,
      tone: escalatedIssues.length > 0 || pendingAi.length > 0 ? ('risk' as const) : ('good' as const),
      icon: Bot,
      primaryActionLabel: 'Control Tower',
      primaryDisabled: false,
      onPrimaryAction: () => setActivePage('control-tower'),
      secondaryActionLabel: 'AI Advisor',
      onSecondaryAction: () => setActivePage('ai-advisor'),
    },
    {
      id: 'stage-6',
      time: '17:00 ICT',
      title: isKo ? '교대 마감 검증 & 감사 로그 기록' : 'Chốt ca 17:00 & Lưu vết Audit',
      actors: isKo ? 'QA Lead · EQM Lead · Central Admin' : 'QA Lead · EQM Lead · Group Admin',
      summary: isKo
        ? `CAPA 완료 확인, 라인 생산량 확정 및 모든 사용자 조작 이력을 타임스탬프 감사 로그에 영구 보존합니다.`
        : `Xác nhận CAPA, chốt sản lượng cuối ca và lưu toàn bộ thao tác người dùng kèm vai trò vào Audit Log.`,
      liveMetric: `${scopedAuditLogs.length} ${isKo ? '감사 이력' : 'Bản ghi Audit'} · ${activeCapaCount} CAPA`,
      tone: 'default' as const,
      icon: ShieldCheck,
      primaryActionLabel: isKo ? '감사·RBAC 프로필' : 'Kiểm tra RBAC & Tài khoản',
      primaryDisabled: false,
      onPrimaryAction: onOpenProfile,
      secondaryActionLabel: isKo ? '품질 CAPA 이동' : 'Mở Quality CAPA',
      onSecondaryAction: () => setActivePage('quality'),
    },
  ];

  const selectedStage = dailyStages.find((s) => s.id === selectedStageId) || dailyStages[0];

  // RBAC Filtered Accounts
  const filteredAccounts = useMemo(() => {
    return users.filter((u) => {
      if (activeScope !== 'ALL') {
        if (u.vendorScope !== 'ALL' && u.vendorScope !== activeScope) return false;
      }
      if (roleTierFilter === 'CENTRAL') return u.vendorScope === 'ALL';
      if (roleTierFilter === 'MANAGER') return u.role.startsWith('Vendor Manager');
      if (roleTierFilter === 'CLERK') return u.role.startsWith('Line/QA Clerk');
      return true;
    });
  }, [users, activeScope, roleTierFilter]);

  const roleTierBadge = (u: UserProfile) => {
    if (u.role === 'Central Group Admin') {
      return isKo ? '총괄 관리자' : 'Quản trị Tập đoàn';
    }
    if (u.vendorScope === 'ALL') {
      return isKo ? '본부 부서장' : 'Trưởng bộ phận';
    }
    if (u.role.startsWith('Vendor Manager')) {
      return isKo ? '벤더 관리자' : 'Quản lý Vendor';
    }
    return isKo ? '현장/품질 서기' : 'Thư ký Chuyền/QA';
  };

  return (
    <div>
      <DepartmentHeader
        editionTitle={isKo ? 'OPERATIONS WORKFLOW MAP' : 'SƠ ĐỒ LUỒNG CÔNG VIỆC'}
        headline={
          isKo
            ? 'VENDOR 360° 운영 워크플로우 및 권한 흐름 관제'
            : 'Kiến trúc Luồng công việc & Phân quyền Vận hành (Workflow Map)'
        }
        subtitle={
          isKo
            ? `07:00 데이터 수집부터 08:00 TV 브리핑, 이슈 에스컬레이션, AI 승인 및 ${users.length}개 계정 권한 체계를 한 화면에서 추적합니다.`
            : `Theo dõi trực quan toàn bộ chu trình từ nhập liệu 07:00, tòa soạn VENDOR DAILY, xử lý sự cố, AI Human-in-the-Loop đến ma trận ${users.length} tài khoản trên 7 vendor.`
        }
        subTabs={subTabs}
        activeSubTab={activeSubTab}
        onSubTabChange={(id) =>
          setActiveSubTab(id as 'daily-flow' | 'pipelines' | 'rbac-matrix')
        }
        rightActions={
          <button
            type="button"
            onClick={onOpenProfile}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#0B192C] text-white text-xs font-semibold hover:bg-[#1E293B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>{currentUser.role}</span>
          </button>
        }
      />

      {/* Top Live Telemetry Strip (Real state counters, tabular numerals) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <KpiEditorialBox
          label={isKo ? '뉴스룸 승인 대기 / 발행' : 'Tòa soạn: Chờ duyệt / Đã đăng'}
          value={`${pendingArticles.length} / ${publishedArticles.length}`}
          sublabel={
            isKo
              ? `1면 고정 기사 ${pinnedArticles.length}건 · 초안 ${draftArticles.length}건`
              : `${pinnedArticles.length} tin ghim Trang nhất · ${draftArticles.length} bản nháp`
          }
          tone={pendingArticles.length > 0 ? 'warn' : 'good'}
          onClick={() => setActivePage('vendor-daily')}
        />
        <KpiEditorialBox
          label={isKo ? '미해결 이슈 / 에스컬레이션' : 'Sự cố mở / Đang leo thang'}
          value={`${openIssues.length} / ${escalatedIssues.length}`}
          sublabel={
            isKo
              ? `설비 고장 ${breakdownCount}대 · 미결 NCR ${openNcrCount}건`
              : `${breakdownCount} máy Breakdown · ${openNcrCount} NCR chưa đóng`
          }
          tone={escalatedIssues.length > 0 || breakdownCount > 0 ? 'risk' : 'good'}
          onClick={() => setActivePage('control-tower')}
        />
        <KpiEditorialBox
          label={isKo ? 'AI 승인 대기 (HITL)' : 'AI Advisor chờ phê duyệt'}
          value={`${pendingAi.length}`}
          sublabel={
            isKo
              ? `승인 완료 ${approvedAi.length} · 실행 완료 ${executedAi.length}`
              : `${approvedAi.length} đã duyệt · ${executedAi.length} đã thực thi`
          }
          tone={pendingAi.length > 0 ? 'warn' : 'good'}
          onClick={() => setActivePage('ai-advisor')}
        />
        <KpiEditorialBox
          label={isKo ? '실시간 동기화 & Cron' : 'Đồng bộ SSE & Cron 07:30'}
          value={integrationStatus?.cron?.time || '07:30'}
          sublabel={
            sseConnected
              ? isKo
                ? `실시간 SSE 연결됨 · 발송 ${scopedDispatchLogs.length}건`
                : `SSE Live kết nối · ${scopedDispatchLogs.length} lượt gửi`
              : isKo
                ? `로컬 스토리지 모드 · 발송 ${scopedDispatchLogs.length}건`
                : `Chế độ Local · ${scopedDispatchLogs.length} lượt gửi`
          }
          tone={sseConnected ? 'good' : 'default'}
          onClick={onOpenSettings}
        />
      </div>

      {/* TAB 1: DAILY FLOW 07:00 -> 17:00 */}
      {activeSubTab === 'daily-flow' && (
        <div className="space-y-5">
          {/* Interactive 6-Stage Flow Grid */}
          <section className="bg-white border border-[#D4CCB8] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-[#E5DFD0]">
              <div className="flex items-center gap-2">
                <GitBranch className="w-4 h-4 text-[#0B192C]" />
                <h2 className="font-serif-editorial text-base font-bold text-[#14181F]">
                  {isKo
                    ? '1일 표준 운영 흐름도 (각 단계를 클릭해 상세 액션 실행)'
                    : 'Chu trình Vận hành Chuẩn trong ngày (Nhấp từng bước để thao tác trực tiếp)'}
                </h2>
              </div>
              <span className="text-xs font-mono-data text-[#475569]">
                {activeScope === 'ALL'
                  ? isKo
                    ? `전체 ${vendors.length}개 벤더 범위`
                    : `Phạm vi: Toàn bộ ${vendors.length} Vendor`
                  : `${isKo ? '벤더 필터' : 'Phạm vi'}: ${activeScope}`}
              </span>
            </div>

            {cronFeedback && (
              <div className="mb-4 px-3 py-2 bg-[#F2EDE1] border border-[#0B192C] text-xs font-medium text-[#14181F] flex items-center justify-between gap-2">
                <span>{cronFeedback}</span>
                <button
                  type="button"
                  onClick={() => setCronFeedback(null)}
                  className="text-[11px] font-bold underline cursor-pointer shrink-0"
                >
                  {isKo ? '닫기' : 'Đóng'}
                </button>
              </div>
            )}

            {/* Horizontal 6-Step Flowchart */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-6 gap-2.5">
              {dailyStages.map((stage, idx) => {
                const Icon = stage.icon;
                const isSelected = selectedStage.id === stage.id;
                const toneBorder = isSelected
                  ? 'border-[#0B192C] bg-[#FAF7F0] ring-1 ring-[#0B192C]'
                  : 'border-[#D4CCB8] bg-white hover:border-[#0B192C]';
                const statusColor =
                  stage.tone === 'risk'
                    ? 'text-[#B91C1C]'
                    : stage.tone === 'warn'
                      ? 'text-[#B45309]'
                      : stage.tone === 'good'
                        ? 'text-[#15803D]'
                        : 'text-[#0B192C]';

                return (
                  <div key={stage.id} className="relative flex items-stretch">
                    <button
                      type="button"
                      onClick={() => setSelectedStageId(stage.id)}
                      className={`w-full text-left border p-3 flex flex-col justify-between transition-colors cursor-pointer ${toneBorder}`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1 mb-2">
                          <span className="px-1.5 py-0.5 bg-[#0B192C] text-white font-mono-data text-[10px] font-bold">
                            {stage.time}
                          </span>
                          <Icon className="w-4 h-4 text-[#475569] shrink-0" />
                        </div>
                        <h3 className="text-xs font-bold text-[#14181F] leading-snug">
                          {idx + 1}. {stage.title}
                        </h3>
                        <p className="mt-1 text-[11px] text-[#64748B] leading-tight">
                          {stage.actors}
                        </p>
                      </div>

                      <div className="mt-3 pt-2 border-t border-[#E5DFD0] flex items-center justify-between gap-1">
                        <span className={`text-[11px] font-mono-data font-bold ${statusColor}`}>
                          {stage.liveMetric}
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Selected Stage Action Detail Strip */}
            <div className="mt-4 bg-[#F2EDE1] border border-[#D4CCB8] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1 max-w-3xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 bg-[#0B192C] text-white font-mono-data text-xs font-bold">
                    {selectedStage.time}
                  </span>
                  <span className="text-sm font-bold text-[#14181F]">{selectedStage.title}</span>
                  <span className="text-xs text-[#475569]">· {selectedStage.actors}</span>
                </div>
                <p className="text-xs text-[#334155] leading-relaxed">{selectedStage.summary}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={selectedStage.primaryDisabled}
                  onClick={selectedStage.onPrimaryAction}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#B91C1C] text-white text-xs font-bold hover:bg-[#991B1B] disabled:bg-[#CBD5E1] disabled:text-[#64748B] disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{selectedStage.primaryActionLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={selectedStage.onSecondaryAction}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-[#0B192C] text-[#0B192C] text-xs font-bold hover:bg-[#FAF7F0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{selectedStage.secondaryActionLabel}</span>
                </button>
              </div>
            </div>
          </section>

          {/* Bottom Split: Outbound Channels Log + Live Audit Trail */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Outbound Dispatch Stream */}
            <section className="bg-white border border-[#D4CCB8] p-4">
              <div className="flex items-center justify-between gap-2 pb-2.5 mb-3 border-b border-[#E5DFD0]">
                <div className="flex items-center gap-2">
                  <Send className="w-4 h-4 text-[#0B192C]" />
                  <h3 className="font-serif-editorial text-sm font-bold text-[#14181F]">
                    {isKo
                      ? '외부 알림 발송 이력 (Email / Zalo / Kakao)'
                      : 'Luồng phát cảnh báo ra ngoài (Email / Zalo OA / KakaoWork)'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="text-xs font-semibold text-[#0B192C] underline cursor-pointer"
                >
                  {isKo ? '설정 열기' : 'Cấu hình kênh'}
                </button>
              </div>
              <div className="divide-y divide-[#EFEADF]">
                {scopedDispatchLogs.length === 0 && (
                  <p className="py-4 text-xs text-[#64748B] italic text-center">
                    {isKo ? '선택 범위 내 발송 이력이 없습니다.' : 'Chưa có lượt gửi cảnh báo trong phạm vi này.'}
                  </p>
                )}
                {scopedDispatchLogs.slice(0, 6).map((log) => (
                  <div key={log.id} className="py-2 flex items-start justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="px-1.5 py-0.5 bg-[#F2EDE1] border border-[#D4CCB8] font-mono-data text-[10px] font-bold text-[#0B192C]">
                          {log.channel}
                        </span>
                        <span className="font-mono-data text-[11px] font-bold text-[#475569]">
                          {log.targetVendor}
                        </span>
                      </div>
                      <p className="mt-1 font-medium text-[#14181F] truncate">{log.title}</p>
                      <p className="text-[11px] text-[#64748B]">{log.recipient}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <span
                        className={`inline-block px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                          log.status === 'Delivered'
                            ? 'bg-[#DCFCE7] text-[#15803D]'
                            : 'bg-[#FEF3C7] text-[#B45309]'
                        }`}
                      >
                        {log.status}
                      </span>
                      <div className="mt-1 font-mono-data text-[10px] text-[#64748B]">
                        {log.timestamp}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Real-Time User Audit Trail */}
            <section className="bg-white border border-[#D4CCB8] p-4">
              <div className="flex items-center justify-between gap-2 pb-2.5 mb-3 border-b border-[#E5DFD0]">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#0B192C]" />
                  <h3 className="font-serif-editorial text-sm font-bold text-[#14181F]">
                    {isKo
                      ? '실시간 작업 감사 로그 (Audit Trail)'
                      : 'Nhật ký thao tác người dùng (Live Audit Trail)'}
                  </h3>
                </div>
                <span className="text-[11px] font-mono-data text-[#64748B]">
                  {scopedAuditLogs.length} {isKo ? '건 기록' : 'bản ghi'}
                </span>
              </div>
              <div className="divide-y divide-[#EFEADF]">
                {scopedAuditLogs.length === 0 && (
                  <p className="py-4 text-xs text-[#64748B] italic text-center">
                    {isKo ? '선택 범위 내 감사 기록이 없습니다.' : 'Chưa có nhật ký thao tác trong phạm vi này.'}
                  </p>
                )}
                {scopedAuditLogs.slice(0, 6).map((entry) => (
                  <div key={entry.id} className="py-2 flex items-start justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-[#14181F]">{entry.user}</span>
                        <span className="px-1.5 py-0.5 bg-[#F2EDE1] text-[10px] font-semibold text-[#475569]">
                          {entry.role}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[#334155]">
                        <span className="font-semibold text-[#0B192C]">{entry.action}</span>:{' '}
                        {entry.target}
                      </p>
                    </div>
                    <span className="font-mono-data text-[10px] text-[#64748B] shrink-0">
                      {entry.timestamp}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* TAB 2: 3 CORE BUSINESS PIPELINES */}
      {activeSubTab === 'pipelines' && (
        <div className="space-y-5">
          {/* Pipeline 1: Incident & Escalation */}
          <section className="bg-white border border-[#D4CCB8] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-[#E5DFD0]">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#B91C1C]" />
                <h2 className="font-serif-editorial text-base font-bold text-[#14181F]">
                  {isKo
                    ? '파이프라인 1: 현장 이슈 · 설비 고장 · 에스컬레이션'
                    : 'Luồng 1: Sự cố Hiện trường · Breakdown · Leo thang (Control Tower)'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActivePage('control-tower')}
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#0B192C] text-white text-xs font-semibold hover:bg-[#1E293B] cursor-pointer"
              >
                <span>{isKo ? '관제탑으로 이동' : 'Mở Control Tower'}</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              {[
                {
                  label: isKo ? '1. 계획 / 신규 감지' : '1. Kế hoạch / Mới ghi nhận',
                  items: scopedIssues.filter((i) => i.status === 'Kế hoạch'),
                  border: 'border-[#D4CCB8]',
                },
                {
                  label: isKo ? '2. 벤더 현장 처리 중' : '2. Đang xử lý tại Vendor',
                  items: scopedIssues.filter((i) => i.status === 'Đang xử lý' && !i.escalated),
                  border: 'border-[#D97706]',
                },
                {
                  label: isKo ? '3. 기한 초과 / 에스컬레이션' : '3. Quá hạn / Leo thang nhóm',
                  items: scopedIssues.filter(
                    (i) => (i.status === 'Quá hạn' || i.escalated) && i.status !== 'Đã giải quyết'
                  ),
                  border: 'border-[#B91C1C]',
                },
                {
                  label: isKo ? '4. 해결 완료 & 검증' : '4. Đã giải quyết & CAPA',
                  items: resolvedIssues,
                  border: 'border-[#15803D]',
                },
              ].map((col) => (
                <div key={col.label} className={`bg-[#FAF7F0] border ${col.border} p-3 flex flex-col`}>
                  <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[#D4CCB8]">
                    <span className="text-xs font-bold text-[#14181F]">{col.label}</span>
                    <span className="font-mono-data text-xs font-bold px-1.5 py-0.5 bg-white border border-[#D4CCB8]">
                      {col.items.length}
                    </span>
                  </div>
                  <div className="space-y-2 flex-1">
                    {col.items.length === 0 ? (
                      <p className="text-[11px] text-[#64748B] italic py-2">
                        {isKo ? '해당 단계 항목 없음' : 'Không có bản ghi ở bước này'}
                      </p>
                    ) : (
                      col.items.slice(0, 4).map((rawIss) => {
                        const iss = trIssue(rawIss, language);
                        return (
                          <button
                            key={iss.id}
                            type="button"
                            onClick={() => setActivePage('control-tower')}
                            className="w-full text-left bg-white border border-[#D4CCB8] p-2 hover:border-[#0B192C] transition-colors cursor-pointer"
                          >
                            <div className="flex items-center justify-between gap-1 mb-1">
                              <span className="font-mono-data text-[10px] font-bold text-[#0B192C]">
                                {iss.id} · {iss.vendorId}
                              </span>
                              <SeverityStamp severity={iss.severity} />
                            </div>
                            <div className="text-xs font-semibold text-[#14181F] line-clamp-2">
                              {iss.title}
                            </div>
                            <div className="mt-1 flex items-center justify-between text-[10px] text-[#64748B]">
                              <span>{iss.owner}</span>
                              <span>{trIssueStatus(iss.status, language)}</span>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Pipeline 2: Newsroom Editorial Flow */}
          <section className="bg-white border border-[#D4CCB8] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-[#E5DFD0]">
              <div className="flex items-center gap-2">
                <Newspaper className="w-4 h-4 text-[#0B192C]" />
                <h2 className="font-serif-editorial text-base font-bold text-[#14181F]">
                  {isKo
                    ? '파이프라인 2: VENDOR DAILY 뉴스룸 검수 · 발행'
                    : 'Luồng 2: Tòa soạn VENDOR DAILY (Gửi tin → Kiểm duyệt → Xuất bản)'}
                </h2>
              </div>
              <div className="flex items-center gap-2">
                {currentUser.canCreate && (
                  <button
                    type="button"
                    onClick={() => openNewsComposer()}
                    className="px-2.5 py-1 bg-[#B91C1C] text-white text-xs font-bold hover:bg-[#991B1B] cursor-pointer"
                  >
                    {isKo ? '+ 새 기사 작성' : '+ Soạn bản tin mới'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setActivePage('vendor-daily')}
                  className="px-2.5 py-1 bg-[#0B192C] text-white text-xs font-semibold hover:bg-[#1E293B] cursor-pointer"
                >
                  {isKo ? '1면 보기' : 'Xem Trang nhất'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {[
                {
                  title: isKo ? '1. 현장 제출 (승인 대기)' : '1. Chờ duyệt (Pending Review)',
                  desc: isKo
                    ? 'Vendor Manager가 제출한 기사 · 편집국 검토 필요'
                    : 'Bản tin từ Quản lý Vendor gửi lên — chờ Admin/Trưởng bộ phận phê duyệt',
                  items: pendingArticles,
                  canApproveHere: canApproveNews,
                },
                {
                  title: isKo ? '2. 초안 / 편집 보류' : '2. Bản nháp / Biên tập song ngữ',
                  desc: isKo
                    ? 'AI VI↔KO 번역 및 보충 취재 중인 기사'
                    : 'Tin đang biên tập và dịch song ngữ VI ↔ KO trước khi lên trang',
                  items: draftArticles,
                  canApproveHere: canApproveNews,
                },
                {
                  title: isKo ? '3. 정식 발행 (VENDOR DAILY)' : '3. Đã xuất bản (Trang nhất)',
                  desc: isKo
                    ? '전사 대시보드 및 아침 브리핑 보고서에 노출 중'
                    : 'Hiển thị công khai trên Trang nhất & Báo cáo sáng VI | KO',
                  items: publishedArticles,
                  canApproveHere: false,
                },
              ].map((col) => (
                <div key={col.title} className="bg-[#FAF7F0] border border-[#D4CCB8] p-3">
                  <div className="flex items-center justify-between gap-2 pb-1.5 mb-1 border-b border-[#D4CCB8]">
                    <span className="text-xs font-bold text-[#14181F]">{col.title}</span>
                    <span className="font-mono-data text-xs font-bold px-1.5 py-0.5 bg-white border border-[#D4CCB8]">
                      {col.items.length}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#64748B] mb-2.5">{col.desc}</p>
                  <div className="space-y-2">
                    {col.items.length === 0 ? (
                      <p className="text-[11px] text-[#64748B] italic py-2">
                        {isKo ? '해당 단계 기사 없음' : 'Chưa có bài viết ở bước này'}
                      </p>
                    ) : (
                      col.items.slice(0, 4).map((rawArt) => {
                        const art = trArticle(rawArt, language);
                        return (
                          <div
                            key={art.id}
                            className="bg-white border border-[#D4CCB8] p-2.5 space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-mono-data text-[10px] font-bold text-[#B91C1C]">
                                {art.vendorId} · {art.department}
                              </span>
                              {art.pinned && (
                                <span className="px-1.5 py-0.5 bg-[#0B192C] text-white text-[10px] font-bold">
                                  PINNED
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => setActiveArticle(rawArt)}
                              className="text-left text-xs font-bold text-[#14181F] hover:text-[#B91C1C] cursor-pointer block"
                            >
                              {art.headline}
                            </button>
                            <div className="flex items-center justify-between gap-2 pt-1">
                              <span className="text-[10px] text-[#64748B]">
                                {art.author} · {art.date}
                              </span>
                              {col.canApproveHere && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateArticle(art.id, { publishStatus: 'Published' })
                                  }
                                  className="px-2 py-0.5 bg-[#15803D] text-white text-[10px] font-bold hover:bg-[#166534] cursor-pointer"
                                >
                                  {isKo ? '즉시 발행' : 'Duyệt xuất bản'}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Pipeline 3: AI Advisor Human-in-the-Loop */}
          <section className="bg-white border border-[#D4CCB8] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-[#E5DFD0]">
              <div className="flex items-center gap-2">
                <Bot className="w-4 h-4 text-[#0B192C]" />
                <h2 className="font-serif-editorial text-base font-bold text-[#14181F]">
                  {isKo
                    ? '파이프라인 3: AI 어드바이저 승인 및 실행 (Human-in-the-Loop)'
                    : 'Luồng 3: AI Advisor Phê duyệt có Giám sát Con người (HITL)'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActivePage('ai-advisor')}
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#0B192C] text-white text-xs font-semibold hover:bg-[#1E293B] cursor-pointer"
              >
                <span>{isKo ? 'AI 어드바이저 열기' : 'Mở AI Advisor'}</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {[
                {
                  title: isKo ? '1. AI 분석 완료 · 승인 대기' : '1. AI đề xuất · Chờ phê duyệt',
                  items: pendingAi,
                },
                {
                  title: isKo ? '2. 관리자 승인 완료' : '2. Quản lý đã phê duyệt',
                  items: approvedAi,
                },
                {
                  title: isKo ? '3. 승인 후 자동 실행 완료' : '3. Đã thực thi tự động vào hệ thống',
                  items: executedAi,
                },
              ].map((col) => (
                <div key={col.title} className="bg-[#FAF7F0] border border-[#D4CCB8] p-3">
                  <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[#D4CCB8]">
                    <span className="text-xs font-bold text-[#14181F]">{col.title}</span>
                    <span className="font-mono-data text-xs font-bold px-1.5 py-0.5 bg-white border border-[#D4CCB8]">
                      {col.items.length}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {col.items.length === 0 ? (
                      <p className="text-[11px] text-[#64748B] italic py-2">
                        {isKo ? '해당 항목 없음' : 'Chưa có mục nào'}
                      </p>
                    ) : (
                      col.items.map((rawIns) => {
                        const ins = trAiInsight(rawIns, language);
                        return (
                          <button
                            key={ins.id}
                            type="button"
                            onClick={() => setActivePage('ai-advisor')}
                            className="w-full text-left bg-white border border-[#D4CCB8] p-2.5 hover:border-[#0B192C] transition-colors cursor-pointer"
                          >
                            <div className="flex items-center justify-between gap-1 mb-1">
                              <span className="font-mono-data text-[10px] font-bold text-[#0B192C]">
                                {ins.id} · {ins.affectedVendor}
                              </span>
                              <span className="text-[10px] font-bold text-[#475569]">
                                {ins.responsiblePerson}
                              </span>
                            </div>
                            <div className="text-xs font-bold text-[#14181F]">{ins.title}</div>
                            {ins.executionSummary && (
                              <div className="mt-1 text-[11px] text-[#15803D] font-medium">
                                {ins.executionSummary}
                              </div>
                            )}
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: RBAC PERMISSION MATRIX ACROSS ALL 18 ACCOUNTS & 7 VENDORS */}
      {activeSubTab === 'rbac-matrix' && (
        <div className="space-y-5">
          {/* Role Tier Architecture Table */}
          <section className="bg-white border border-[#D4CCB8] p-4">
            <div className="flex items-center gap-2 pb-3 mb-3 border-b border-[#E5DFD0]">
              <ShieldCheck className="w-4 h-4 text-[#0B192C]" />
              <h2 className="font-serif-editorial text-base font-bold text-[#14181F]">
                {isKo
                  ? '3단계 역할 기반 접근 제어 (RBAC) 및 데이터 범위 정책'
                  : 'Cấu trúc Phân quyền 3 Tầng (RBAC) trên 7 Nhà máy Vendor'}
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-[#F2EDE1] border-y border-[#D4CCB8] text-left text-[#14181F]">
                    <th className="py-2 px-3 font-bold">
                      {isKo ? '계층 (Tier)' : 'Tầng vai trò'}
                    </th>
                    <th className="py-2 px-3 font-bold">
                      {isKo ? '데이터 범위' : 'Phạm vi dữ liệu'}
                    </th>
                    <th className="py-2 px-3 font-bold">
                      {isKo ? '현장 입력 / CSV' : 'Nhập số liệu & Báo cáo sự cố'}
                    </th>
                    <th className="py-2 px-3 font-bold">
                      {isKo ? '뉴스 작성 / 편집' : 'Đăng tin & Biên tập'}
                    </th>
                    <th className="py-2 px-3 font-bold">
                      {isKo ? '삭제 및 AI·발행 승인' : 'Xóa & Duyệt AI / Xuất bản'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEADF]">
                  <tr>
                    <td className="py-2.5 px-3 font-bold text-[#0B192C]">
                      {isKo
                        ? 'Tầng 1: Central Admin & 본부 부서장 (4명)'
                        : 'Tầng 1: Central Admin & Trưởng Bộ phận (4)'}
                    </td>
                    <td className="py-2.5 px-3 font-mono-data">ALL ({vendors.length} Vendors)</td>
                    <td className="py-2.5 px-3 text-[#15803D] font-semibold">
                      {isKo ? '전체 허용' : 'Toàn quyền'}
                    </td>
                    <td className="py-2.5 px-3 text-[#15803D] font-semibold">
                      {isKo ? '즉시 발행 & 1면 고정' : 'Đăng trực tiếp & Ghim Trang nhất'}
                    </td>
                    <td className="py-2.5 px-3 text-[#15803D] font-semibold">
                      {isKo
                        ? 'Admin: 삭제+AI승인 / 부서장: 영역별'
                        : 'Admin: Xóa + Duyệt AI / Lead: Duyệt chuyên môn'}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3 font-bold text-[#B45309]">
                      {isKo
                        ? 'Tầng 2: Vendor Manager (7명 — 벤더별 1명)'
                        : 'Tầng 2: Quản lý Vendor (7 — mỗi Vendor 1)'}
                    </td>
                    <td className="py-2.5 px-3 font-mono-data">
                      {isKo ? '해당 벤더 전용 잠금' : 'Khóa riêng Vendor phụ trách'}
                    </td>
                    <td className="py-2.5 px-3 text-[#15803D] font-semibold">
                      {isKo ? '해당 벤더 생성/수정' : 'Tạo / Sửa / Import dữ liệu Vendor mình'}
                    </td>
                    <td className="py-2.5 px-3 text-[#B45309] font-semibold">
                      {isKo ? '작성 후 승인 대기' : 'Soạn tin gửi Tòa soạn (Chờ duyệt)'}
                    </td>
                    <td className="py-2.5 px-3 text-[#64748B]">
                      {isKo ? '삭제/AI승인 불가' : 'Không được Xóa bản ghi / Duyệt AI'}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3 font-bold text-[#475569]">
                      {isKo
                        ? 'Tầng 3: Line/QA Clerk (7명 — 벤더별 1명)'
                        : 'Tầng 3: Thư ký Chuyền/QA (7 — mỗi Vendor 1)'}
                    </td>
                    <td className="py-2.5 px-3 font-mono-data">
                      {isKo ? '해당 벤더 전용 잠금' : 'Khóa riêng Vendor phụ trách'}
                    </td>
                    <td className="py-2.5 px-3 text-[#15803D] font-semibold">
                      {isKo
                        ? '일일 라인 실적·진행 상태 업데이트 (신규 마스터 생성 제외)'
                        : 'Cập nhật số liệu ca & tiến độ ngày (Không tạo mới bản ghi gốc)'}
                    </td>
                    <td className="py-2.5 px-3 text-[#B91C1C] font-semibold">
                      {isKo ? '기사 열람 전용 (작성·승인 불가)' : 'Chỉ đọc bản tin (Không soạn/duyệt)'}
                    </td>
                    <td className="py-2.5 px-3 text-[#B91C1C]">
                      {isKo
                        ? '삭제·완료승인·PO확정·AI승인 차단(UI/서버 강제)'
                        : 'Chặn Xóa, Đóng NCR/Sự cố, PO & Duyệt AI (cả UI & Server)'}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Accounts Interactive Switcher Matrix */}
          <section className="bg-white border border-[#D4CCB8] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-4 border-b border-[#E5DFD0]">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#0B192C]" />
                <h2 className="font-serif-editorial text-base font-bold text-[#14181F]">
                  {isKo
                    ? `전체 계정 디렉터리 (${filteredAccounts.length} / ${users.length})`
                    : `Danh bạ ${users.length} Tài khoản trên ${vendors.length} Vendor (${filteredAccounts.length} / ${users.length})`}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'ALL', label: isKo ? `전체 (${users.length})` : `Tất cả (${users.length})` },
                    {
                      id: 'CENTRAL',
                      label: isKo
                        ? `그룹 본부 (${users.filter((u) => u.vendorScope === 'ALL').length})`
                        : `Trung tâm (${users.filter((u) => u.vendorScope === 'ALL').length})`,
                    },
                    {
                      id: 'MANAGER',
                      label: isKo
                        ? `벤더 관리자 (${users.filter((u) => u.role.startsWith('Vendor Manager')).length})`
                        : `Vendor Manager (${users.filter((u) => u.role.startsWith('Vendor Manager')).length})`,
                    },
                    {
                      id: 'CLERK',
                      label: isKo
                        ? `라인/QA 서기 (${users.filter((u) => u.role.startsWith('Line/QA Clerk')).length})`
                        : `Line/QA Clerk (${users.filter((u) => u.role.startsWith('Line/QA Clerk')).length})`,
                    },
                  ] as const
                ).map((btn) => (
                  <button
                    key={btn.id}
                    type="button"
                    onClick={() => setRoleTierFilter(btn.id)}
                    className={`px-2.5 py-1 text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      roleTierFilter === btn.id
                        ? 'bg-[#0B192C] text-white border-[#0B192C]'
                        : 'bg-[#FAF7F0] text-[#334155] border-[#D4CCB8] hover:border-[#0B192C]'
                    }`}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {filteredAccounts.map((u) => {
                const isActive = currentUser.id === u.id;
                return (
                  <div
                    key={u.id}
                    className={`border p-3 flex flex-col justify-between ${
                      isActive ? 'bg-[#FAF7F0] border-[#0B192C] ring-1 ring-[#0B192C]' : 'bg-white border-[#D4CCB8]'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-8 h-8 flex items-center justify-center text-xs font-bold shrink-0 ${
                              isActive
                                ? 'bg-[#B91C1C] text-white'
                                : 'bg-[#0B192C] text-white'
                            }`}
                          >
                            {u.initials}
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#14181F] truncate">
                              {u.name}
                            </div>
                            <div className="text-[11px] font-semibold text-[#475569] truncate">
                              {u.role}
                            </div>
                          </div>
                        </div>
                        <span className="px-1.5 py-0.5 bg-[#F2EDE1] border border-[#D4CCB8] text-[10px] font-bold text-[#0B192C] shrink-0">
                          {roleTierBadge(u)}
                        </span>
                      </div>

                      <div className="mt-2.5 grid grid-cols-2 gap-1.5 text-[11px] text-[#334155]">
                        <div className="bg-[#FAF7F0] border border-[#EFEADF] px-2 py-1 flex items-center justify-between">
                          <span>Vendor:</span>
                          <span className="font-mono-data font-bold text-[#0B192C]">
                            {u.vendorScope}
                          </span>
                        </div>
                        <div className="bg-[#FAF7F0] border border-[#EFEADF] px-2 py-1 flex items-center justify-between">
                          <span>Dept:</span>
                          <span className="font-mono-data font-bold text-[#0B192C]">
                            {u.departmentScope}
                          </span>
                        </div>
                      </div>

                      <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] font-mono-data">
                        <span
                          className={`px-1.5 py-0.5 border ${
                            u.canCreate
                              ? 'bg-[#DCFCE7] border-[#BBF7D0] text-[#15803D]'
                              : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#94A3B8]'
                          }`}
                        >
                          CREATE {u.canCreate ? '✓' : '✕'}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 border ${
                            u.canEdit
                              ? 'bg-[#DCFCE7] border-[#BBF7D0] text-[#15803D]'
                              : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#94A3B8]'
                          }`}
                        >
                          EDIT {u.canEdit ? '✓' : '✕'}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 border ${
                            u.canDelete
                              ? 'bg-[#DCFCE7] border-[#BBF7D0] text-[#15803D]'
                              : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#94A3B8]'
                          }`}
                        >
                          DELETE {u.canDelete ? '✓' : '✕'}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 border ${
                            u.canApproveAI
                              ? 'bg-[#DCFCE7] border-[#BBF7D0] text-[#15803D]'
                              : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#94A3B8]'
                          }`}
                        >
                          APPROVE AI {u.canApproveAI ? '✓' : '✕'}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-[#EFEADF] flex items-center justify-between gap-2">
                      {u.vendorScope !== 'ALL' ? (
                        <button
                          type="button"
                          onClick={() => setInspectVendorId(u.vendorScope as typeof vendors[number]['id'])}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0B192C] hover:underline cursor-pointer"
                        >
                          <Activity className="w-3 h-3" />
                          <span>{isKo ? `${u.vendorScope} 도시에` : `Hồ sơ ${u.vendorScope}`}</span>
                        </button>
                      ) : (
                        <span className="text-[11px] text-[#64748B] truncate">{u.email}</span>
                      )}

                      {isActive ? (
                        <span className="inline-flex items-center gap-1 px-2 py-1 bg-[#15803D] text-white text-[11px] font-bold shrink-0">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{isKo ? '현재 계정' : 'Đang sử dụng'}</span>
                        </span>
                      ) : u.active === false ? (
                        <span className="inline-flex items-center gap-1 px-2 py-1 bg-[#FEE2E2] text-[#B91C1C] text-[11px] font-bold shrink-0">
                          <Lock className="w-3 h-3" />
                          <span>{isKo ? '계정 잠금' : 'Đã khóa'}</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => switchUser(u.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#0B192C] text-white text-[11px] font-semibold hover:bg-[#B91C1C] transition-colors shrink-0 cursor-pointer"
                        >
                          {u.vendorScope !== 'ALL' && <Lock className="w-3 h-3" />}
                          <span>{isKo ? '이 역할로 전환' : 'Chuyển vai trò'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
