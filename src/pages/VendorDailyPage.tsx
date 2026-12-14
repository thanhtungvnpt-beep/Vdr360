import React, { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Cpu,
  Factory,
  Layers,
  Newspaper,
  Package,
  Plus,
  ShieldCheck,
  Sun,
  Tv,
  Users,
  Wrench,
} from 'lucide-react';
import {
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { usePlatform } from '../context/PlatformContext';
import { IMAGE_ASSETS } from '../data/demoData';
import { EditorialImage, StatusLabel } from '../components/EditorialPrimitives';
import { NewsArchiveModal } from '../components/NewsComposerModal';
import { trAiInsight, trArticle, trArticleCategory } from '../i18n/translations';
import { PageId, VendorId } from '../types/platform';
import { getDateRangeLabel, getTrendSeriesByRange } from '../utils/kpiRollup';

const FactoryEngravingLeft: React.FC = () => (
  <svg
    viewBox="0 0 180 56"
    className="w-36 md:w-44 h-12 text-[#334155] opacity-80 hidden sm:block"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.1"
    aria-hidden="true"
  >
    <path d="M4 52 H176" strokeWidth="1.4" />
    <path d="M12 52 V28 L28 18 V28 L44 18 V28 L60 18 V52" />
    <rect x="68" y="14" width="24" height="38" />
    <path d="M72 22 H88 M72 28 H88 M72 34 H88 M72 40 H88" />
    <path d="M100 52 V10 H112 V52" />
    <path d="M103 10 V4 M109 10 V4" />
    <path d="M120 52 V26 H152 V52" />
    <path d="M126 32 H134 V40 H126 Z M138 32 H146 V40 H138 Z" />
    <path d="M158 52 V34 H170 V52" />
    <path d="M18 36 H26 M34 36 H42 M50 36 H56" />
  </svg>
);

const FactoryEngravingRight: React.FC = () => (
  <svg
    viewBox="0 0 180 56"
    className="w-36 md:w-44 h-12 text-[#334155] opacity-80 hidden lg:block"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.1"
    aria-hidden="true"
  >
    <path d="M4 52 H176" strokeWidth="1.4" />
    <path d="M14 52 V24 H54 V52" />
    <path d="M20 32 H30 V42 H20 Z M36 32 H46 V42 H36 Z" />
    <path d="M62 52 V16 L82 24 V52" />
    <path d="M88 52 V8 H98 V52" />
    <path d="M106 52 V22 H144 V52" />
    <path d="M112 30 H122 V38 H112 Z M128 30 H138 V38 H128 Z" />
    <path d="M152 52 V18 H166 V52" />
    <path d="M155 18 V11 H163 V18" />
  </svg>
);

export const VendorDailyPage: React.FC = () => {
  const {
    vendors,
    issues,
    articles,
    aiInsights,
    lines,
    equipment,
    materials,
    newModels,
    ncrs,
    setActivePage,
    setSelectedVendorFilter,
    selectedVendorFilter,
    setActiveArticle,
    setInspectVendorId,
    openNewsComposer,
    currentUser,
    isVendorLocked,
    setBriefingMode,
    dateRange,
    setDateRange,
    language,
  } = usePlatform();

  const [archiveOpen, setArchiveOpen] = useState(false);
  const isKo = language === 'ko';
  const effectiveVendorFilter: VendorId | 'ALL' = isVendorLocked
    ? (currentUser.vendorScope as VendorId)
    : selectedVendorFilter;
  const canApproveNews =
    currentUser.role === 'Central Group Admin' ||
    (currentUser.vendorScope === 'ALL' && currentUser.canApproveAI);

  const scopedVendors = isVendorLocked
    ? vendors.filter((v) => v.id === currentUser.vendorScope)
    : vendors;

  const displayedVendors =
    effectiveVendorFilter === 'ALL'
      ? scopedVendors
      : scopedVendors.filter((v) => v.id === effectiveVendorFilter);

  const avgHealth = Math.round(
    displayedVendors.reduce((acc, v) => acc + v.healthScore, 0) /
      Math.max(1, displayedVendors.length)
  );
  const totalLines = displayedVendors.reduce((acc, v) => acc + v.linesCount, 0);
  const runningLinesCount = lines.filter(
    (l) =>
      l.status === 'Running' &&
      (!isVendorLocked || l.vendorId === currentUser.vendorScope) &&
      (effectiveVendorFilter === 'ALL' || l.vendorId === effectiveVendorFilter)
  ).length;
  const openIssues = issues.filter(
    (i) =>
      i.status !== 'Đã giải quyết' &&
      (!isVendorLocked || i.vendorId === currentUser.vendorScope) &&
      (effectiveVendorFilter === 'ALL' || i.vendorId === effectiveVendorFilter)
  );

  const stableCount = displayedVendors.filter((v) => v.status === 'ỔN ĐỊNH').length;
  const warnCount = displayedVendors.filter((v) => v.status === 'CẢNH BÁO').length;
  const riskCount = displayedVendors.filter((v) => v.status === 'RỦI RO').length;

  const statusDistribution = [
    { name: isKo ? '안정' : 'Ổn định', value: stableCount, color: '#16A34A' },
    { name: isKo ? '경고' : 'Cảnh báo', value: warnCount, color: '#D97706' },
    { name: isKo ? '위험' : 'Rủi ro', value: riskCount, color: '#DC2626' },
  ];

  const avgOee = Math.round(
    displayedVendors.reduce((acc, v) => acc + v.oee, 0) /
      Math.max(1, displayedVendors.length)
  );
  const trendData = getTrendSeriesByRange(dateRange, avgHealth, avgOee, isKo);

  const prodRate = Math.round(
    (displayedVendors.reduce((a, v) => a + v.actualOutput, 0) /
      Math.max(1, displayedVendors.reduce((a, v) => a + v.plannedOutput, 0))) *
      100
  );
  const eqmRate = Math.round(
    (displayedVendors.reduce((a, v) => a + v.runningEquipment, 0) /
      Math.max(1, displayedVendors.reduce((a, v) => a + v.totalEquipment, 0))) *
      100
  );
  const avgDefectRate =
    displayedVendors.reduce((a, v) => a + v.defectRate, 0) /
    Math.max(1, displayedVendors.length);
  const qualityScore = Math.max(45, Math.min(99, Math.round(100 - avgDefectRate * 12)));
  const manpowerRate = Math.round(
    (displayedVendors.reduce((a, v) => a + v.manpowerActual, 0) /
      Math.max(1, displayedVendors.reduce((a, v) => a + v.manpowerPlanned, 0))) *
      100
  );
  const materialRate = Math.round(
    displayedVendors.reduce((a, v) => a + v.materialReadiness, 0) /
      Math.max(1, displayedVendors.length)
  );
  const newModelRate = Math.round(
    displayedVendors.reduce((a, v) => a + v.newModelProgress, 0) /
      Math.max(1, displayedVendors.length)
  );

  const groupKpis: {
    id: PageId;
    label: string;
    value: number;
    icon: React.ReactNode;
    tone: 'good' | 'warn';
  }[] = [
    { id: 'production', label: isKo ? '생산' : 'Sản xuất', value: prodRate, icon: <Factory className="w-4 h-4 text-[#0B192C]" />, tone: prodRate >= 85 ? 'good' : 'warn' },
    { id: 'eqm', label: isKo ? '설비' : 'Thiết bị', value: eqmRate, icon: <Wrench className="w-4 h-4 text-[#0B192C]" />, tone: eqmRate >= 85 ? 'good' : 'warn' },
    { id: 'quality', label: isKo ? '품질' : 'Chất lượng', value: qualityScore, icon: <ShieldCheck className="w-4 h-4 text-[#0B192C]" />, tone: qualityScore >= 85 ? 'good' : 'warn' },
    { id: 'manpower', label: isKo ? '인력' : 'Nhân lực', value: manpowerRate, icon: <Users className="w-4 h-4 text-[#0B192C]" />, tone: manpowerRate >= 90 ? 'good' : 'warn' },
    { id: 'material', label: isKo ? '자재' : 'Vật tư', value: materialRate, icon: <Package className="w-4 h-4 text-[#0B192C]" />, tone: materialRate >= 85 ? 'good' : 'warn' },
    { id: 'new-model', label: isKo ? '신모델' : 'Model mới', value: newModelRate, icon: <Layers className="w-4 h-4 text-[#0B192C]" />, tone: newModelRate >= 82 ? 'good' : 'warn' },
  ];

  const scopedAiInsights = aiInsights.filter(
    (w) =>
      (!isVendorLocked || w.affectedVendor === currentUser.vendorScope) &&
      (effectiveVendorFilter === 'ALL' || w.affectedVendor === effectiveVendorFilter)
  );
  const pendingAiCount = scopedAiInsights.filter((a) => a.approvalStatus === 'Pending Approval').length;
  const pendingWarnings = scopedAiInsights.slice(0, 3).map((w) => trAiInsight(w, language));

  const publishedArticles = articles
    .filter((a) => (a.publishStatus ?? 'Published') === 'Published')
    .filter((a) => !isVendorLocked || a.vendorId === currentUser.vendorScope)
    .filter((a) => effectiveVendorFilter === 'ALL' || a.vendorId === effectiveVendorFilter)
    .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
  const pendingReviewCount = canApproveNews
    ? articles.filter((a) => a.publishStatus === 'Pending Review').length
    : 0;
  const topNews = publishedArticles.slice(0, 3).map((a) => ({ raw: a, tr: trArticle(a, language) }));
  const leadArticle = publishedArticles[0] || null;
  const leadTranslated = leadArticle ? trArticle(leadArticle, language) : null;

  const dynamicAlerts = publishedArticles
    .filter((a) => a.sourceType === 'Auto-Dispatch' || a.pinned)
    .slice(0, 3)
    .map((a) => {
      const trA = trArticle(a, language);
      return { label: trA.headline, page: a.linkedPage, vendor: a.vendorId as VendorId | 'ALL' };
    });

  const scopedModels = newModels.filter(
    (m) =>
      (!isVendorLocked || m.vendorId === currentUser.vendorScope) &&
      (effectiveVendorFilter === 'ALL' || m.vendorId === effectiveVendorFilter)
  );
  const onTrackModels = scopedModels.filter(
    (m) => m.overallStatus === 'On Schedule' || m.overallStatus === 'Completed'
  ).length;
  const breakdownEqm = equipment.filter(
    (e) =>
      e.status === 'Breakdown' &&
      (!isVendorLocked || e.vendorId === currentUser.vendorScope) &&
      (effectiveVendorFilter === 'ALL' || e.vendorId === effectiveVendorFilter)
  );
  const criticalMaterials = materials.filter(
    (m) =>
      (m.shortageQty > 0 || m.purchaseStatus === 'Delayed') &&
      (!isVendorLocked || m.vendorId === currentUser.vendorScope) &&
      (effectiveVendorFilter === 'ALL' || m.vendorId === effectiveVendorFilter)
  );
  const openNcrs = ncrs.filter(
    (n) =>
      n.status !== 'Closed' &&
      (!isVendorLocked || n.vendorId === currentUser.vendorScope) &&
      (effectiveVendorFilter === 'ALL' || n.vendorId === effectiveVendorFilter)
  );
  const topVendor = [...displayedVendors].sort((a, b) => b.healthScore - a.healthScore)[0];

  const liveTickerItems: { label: string; page: PageId; vendor: VendorId | 'ALL' }[] = [];
  if (scopedModels.length > 0) {
    liveTickerItems.push({
      label: isKo
        ? `신모델 프로젝트 진행 현황: ${onTrackModels}/${scopedModels.length}건 정상 일정`
        : `Triển khai Model mới: ${onTrackModels}/${scopedModels.length} dự án đúng kế hoạch`,
      page: 'new-model',
      vendor: effectiveVendorFilter,
    });
  }
  if (breakdownEqm.length > 0) {
    const firstEqm = breakdownEqm[0];
    liveTickerItems.push({
      label: isKo
        ? `${firstEqm.vendorId} 설비 ${firstEqm.machineCode} 긴급 보전 대기 (총 ${breakdownEqm.length}대 고장)`
        : `${firstEqm.vendorId}: ${firstEqm.machineCode} đang dừng sự cố (${breakdownEqm.length} thiết bị Breakdown)`,
      page: 'eqm',
      vendor: firstEqm.vendorId,
    });
  }
  if (criticalMaterials.length > 0) {
    const firstMat = criticalMaterials[0];
    liveTickerItems.push({
      label: isKo
        ? `${firstMat.vendorId} 자재 ${firstMat.materialCode} 부족 주의 (${criticalMaterials.length}건)`
        : `${firstMat.vendorId}: Cảnh báo vật tư ${firstMat.materialCode} (${criticalMaterials.length} mã thiếu/nguy cơ)`,
      page: 'material',
      vendor: firstMat.vendorId,
    });
  }
  if (openNcrs.length > 0) {
    const firstNcr = openNcrs[0];
    liveTickerItems.push({
      label: isKo
        ? `품질 NCR 미결 ${openNcrs.length}건 모니터링 중 (${firstNcr.vendorId} ${firstNcr.id})`
        : `Chất lượng: ${openNcrs.length} phiếu NCR đang xử lý (ưu tiên ${firstNcr.vendorId} · ${firstNcr.id})`,
      page: 'quality',
      vendor: firstNcr.vendorId,
    });
  }
  if (topVendor) {
    liveTickerItems.push({
      label: isKo
        ? `${topVendor.id} 건강도 ${topVendor.healthScore}% · OEE ${topVendor.oee}% 안정 가동`
        : `${topVendor.id} đạt Health ${topVendor.healthScore}% · OEE ${topVendor.oee}%`,
      page: 'production',
      vendor: topVendor.id,
    });
  }

  const tickerItems = [...dynamicAlerts, ...liveTickerItems];

  return (
    <div className="space-y-4">
      {/* NEWSPAPER MASTHEAD */}
      <section className="border-b-2 border-[#14181F] pb-3">
        <div className="flex flex-wrap items-center justify-between gap-4 py-2">
          <div className="flex items-center gap-3">
            <div>
              <div className="text-[11px] font-bold tracking-wider uppercase text-[#14181F] leading-tight">
                OUTSOURCING GROUP
              </div>
              <div className="text-[11px] font-semibold tracking-widest uppercase text-[#475569]">
                VIETNAM
              </div>
            </div>
            <FactoryEngravingLeft />
          </div>

          <div className="text-center flex-1 min-w-[260px]">
            <h1 className="font-serif-editorial text-4xl sm:text-5xl md:text-[52px] font-black tracking-tight text-[#14181F] leading-none">
              VENDOR DAILY
            </h1>
            <div className="mt-1.5 flex items-center justify-center gap-3 text-[11px] font-semibold tracking-[0.22em] uppercase text-[#334155]">
              <span className="h-[1px] w-8 bg-[#14181F] hidden sm:inline-block" />
              <span>THE 7-VENDOR BUSINESS CHRONICLE</span>
              <span className="h-[1px] w-8 bg-[#14181F] hidden sm:inline-block" />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <FactoryEngravingRight />
            <div className="text-right text-xs text-[#334155] space-y-0.5">
              <div className="flex items-center justify-end gap-1.5 font-semibold text-[#14181F]">
                <Calendar className="w-3.5 h-3.5 text-[#475569]" />
                <span>{isKo ? '화요일, 2026.12.08' : 'Thứ Ba, 08 Dec 2026'}</span>
              </div>
              <div className="font-mono-data text-[11px] text-[#475569]">
                {isKo ? '제018호' : 'Số 018'} ·{' '}
                <span className="font-bold text-[#B45309]">DEMO DATA</span>
              </div>
              <div className="flex items-center justify-end gap-1 text-[11px] text-[#475569]">
                <Sun className="w-3.5 h-3.5 text-[#D97706]" />
                <span>{isKo ? '28°C 하노이' : '28°C Hà Nội'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Masthead Utility & Filter Strip */}
        <div className="newspaper-rule-double mt-1 px-2 py-1.5 bg-[#F2EDE1] flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold uppercase tracking-wider text-[11px] text-[#0B192C]">
              {isKo ? '경영 데일리 제018호' : 'Ấn bản điều hành số 018'}
            </span>
            <span className="text-[#94A3B8]">·</span>
            <span className="text-[#475569]">
              {isKo
                ? '테스트용 데모 데이터 (DEMO DATA) — VOMS PRO / ETMS PRO / GMES 연동 지원'
                : 'Số liệu mô phỏng kiểm thử (DEMO DATA) — Sẵn sàng đồng bộ VOMS PRO / ETMS PRO / GMES'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {pendingReviewCount > 0 && (
              <button
                type="button"
                onClick={() => setActivePage('control-tower')}
                className="px-2 py-0.5 bg-[#FEF3C7] border border-[#D97706] text-[#B45309] text-xs font-bold cursor-pointer"
              >
                {pendingReviewCount} {isKo ? '건 승인 대기' : 'tin chờ duyệt'}
              </button>
            )}
            {currentUser.canCreate && (
              <button
                type="button"
                onClick={() => openNewsComposer()}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-[#B91C1C] text-white text-xs font-bold hover:bg-[#991B1B] cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>{isKo ? '뉴스 발행' : 'Đăng bản tin'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setBriefingMode(true)}
              className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-[#0B192C] text-[#FDE68A] text-xs font-bold hover:bg-[#1E3A5F] cursor-pointer"
            >
              <Tv className="w-3 h-3" />
              <span>{isKo ? 'TV 브리핑' : 'Giao ban TV'}</span>
            </button>
            <select
              aria-label={isKo ? '벤더 선택' : 'Lọc theo Vendor trên trang nhất'}
              disabled={isVendorLocked}
              value={effectiveVendorFilter}
              onChange={(e) => setSelectedVendorFilter(e.target.value as VendorId | 'ALL')}
              className="bg-[#FAF7F0] border border-[#D4CCB8] px-2 py-0.5 text-xs font-semibold text-[#14181F] cursor-pointer disabled:bg-[#FEF3C7] disabled:cursor-not-allowed"
            >
              {!isVendorLocked && (
                <option value="ALL">
                  {isKo ? `전체 ${vendors.length}개 벤더` : `Tất cả ${vendors.length} Vendor`}
                </option>
              )}
              {scopedVendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.id}
                </option>
              ))}
            </select>
            <select
              aria-label={isKo ? '조회 기간' : 'Khoảng thời gian'}
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as typeof dateRange)}
              className="bg-[#FAF7F0] border border-[#D4CCB8] px-2 py-0.5 text-xs font-semibold text-[#14181F] cursor-pointer"
            >
              <option value="today">08 Dec 2026</option>
              <option value="7d">{isKo ? '7일' : '7 ngày'}</option>
              <option value="30d">{isKo ? '30일' : '30 ngày'}</option>
              <option value="q4">{isKo ? '2026 4분기' : 'Quý IV 2026'}</option>
            </select>
          </div>
        </div>
      </section>

      {/* MAIN HEADLINE + TOP GRID */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 border-b border-[#D4CCB8] pb-5">
        {/* LEFT + CENTER (8 cols) */}
        <div className="lg:col-span-8 lg:pr-5 lg:border-r lg:border-[#D4CCB8] space-y-4">
          <div>
            <span className="inline-block bg-[#B91C1C] text-white text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 mb-2">
              {isKo ? '주요 뉴스' : 'TIN NỔI BẬT'}
            </span>
            <h2 className="editorial-headline text-3xl sm:text-4xl font-black text-[#14181F] tracking-tight leading-[1.1]">
              {isKo
                ? `${vendors.length}개 벤더 종합 현황: 지금 무슨 일이 일어나고 있는가?`
                : `TOÀN CẢNH ${vendors.length} VENDOR: ĐIỀU GÌ ĐANG DIỄN RA?`}
            </h2>
            <p className="mt-1.5 text-sm md:text-[15px] text-[#334155]">
              {isKo
                ? '생산, 설비(EQM), 품질, 인력, 자재 및 신모델 개발 현황을 통합 제공하는 일일 경영 브리핑.'
                : 'Bản tin điều hành tổng hợp tình hình sản xuất, thiết bị, chất lượng, nhân lực và phát triển Model mới.'}
            </p>
          </div>

          {/* Photo + 4 Hero KPI Cards */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
            <div
              onClick={() => leadArticle && setActiveArticle(leadArticle)}
              className="md:col-span-5 cursor-pointer group"
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && leadArticle && setActiveArticle(leadArticle)}
            >
              <EditorialImage
                src={leadArticle?.imageUrl || IMAGE_ASSETS.heroSmt}
                alt={
                  leadTranslated?.headline ||
                  (isKo
                    ? `${vendors.length}개 벤더 자동화 SMT 및 정밀 생산 라인 전경`
                    : `Toàn cảnh dây chuyền SMT và gia công CNC tại ${vendors.length} Vendor`)
                }
                caption={
                  leadTranslated
                    ? `${leadTranslated.vendorId} · ${leadTranslated.headline}`
                    : isKo
                      ? '현장 리포트: 자동화 SMT 라인 및 설비 텔레메트리 모니터링 (DEMO)'
                      : 'Bản tin hiện trường: Dây chuyền tự động & kiểm tra thông số vận hành (DEMO)'
                }
                className="w-full h-44 md:h-full min-h-[168px] object-cover group-hover:opacity-95 transition-opacity"
              />
            </div>

            <div className="md:col-span-7 flex flex-col justify-between gap-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <button
                  type="button"
                  onClick={() => setInspectVendorId(displayedVendors[0]?.id || 'KHV')}
                  className="bg-white border border-[#D4CCB8] p-2.5 text-center hover:border-[#0B192C] transition-colors cursor-pointer"
                >
                  <div className="text-2xl font-black font-mono-data text-[#14181F]">
                    {String(displayedVendors.length).padStart(2, '0')}
                  </div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#475569] mt-0.5">
                    {isKo ? '벤더 수' : 'VENDORS'}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setActivePage('production')}
                  className="bg-white border border-[#D4CCB8] p-2.5 text-center hover:border-[#0B192C] transition-colors cursor-pointer"
                >
                  <div className="text-2xl font-black font-mono-data text-[#14181F]">
                    {totalLines}
                  </div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#475569] mt-0.5">
                    LINES ({runningLinesCount} {isKo ? '가동' : 'chạy'})
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setActivePage('reports')}
                  className="bg-white border border-[#D4CCB8] p-2.5 text-center hover:border-[#0B192C] transition-colors cursor-pointer"
                >
                  <div className="text-2xl font-black font-mono-data text-[#15803D]">
                    {avgHealth}%
                  </div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#475569] mt-0.5">
                    HEALTH
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setActivePage('control-tower')}
                  className="bg-white border border-[#D4CCB8] p-2.5 text-center hover:border-[#0B192C] transition-colors cursor-pointer"
                >
                  <div className="text-2xl font-black font-mono-data text-[#B91C1C]">
                    {openIssues.length}
                  </div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#475569] mt-0.5">
                    ISSUES
                  </div>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 bg-white border border-[#D4CCB8] p-3">
                <div className="sm:col-span-7">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-[#14181F]">
                      {isKo ? '그룹 건강도 추이' : 'Xu hướng sức khỏe Group'} ({getDateRangeLabel(dateRange, isKo)})
                    </span>
                    <span className="px-1.5 py-0.5 bg-[#15803D] text-white text-[11px] font-bold font-mono-data">
                      {avgHealth}%
                    </span>
                  </div>
                  <div className="h-28 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={trendData} margin={{ top: 8, right: 12, left: -24, bottom: 0 }}>
                        <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#475569' }} />
                        <YAxis domain={[60, 100]} tick={{ fontSize: 10, fill: '#475569' }} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#FAF7F0',
                            border: '1px solid #14181F',
                            fontSize: '12px',
                          }}
                        />
                        <Line
                          type="monotone"
                          dataKey="health"
                          name="Health Score (%)"
                          stroke="#16A34A"
                          strokeWidth={2.5}
                          dot={{ r: 3.5, fill: '#16A34A' }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="sm:col-span-5 flex items-center gap-2 sm:border-l sm:border-[#E5DEC9] sm:pl-3">
                  <div className="relative w-24 h-24 shrink-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={statusDistribution}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={27}
                          outerRadius={40}
                          paddingAngle={2}
                        >
                          {statusDistribution.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="text-sm font-black font-mono-data text-[#14181F] leading-none">
                        {avgHealth}%
                      </span>
                      <span className="text-[10px] text-[#64748B]">Health</span>
                    </div>
                  </div>
                  <div className="space-y-1.5 text-xs flex-1">
                    {statusDistribution.map((item) => (
                      <div key={item.name} className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-2.5 h-2.5 inline-block shrink-0"
                            style={{ backgroundColor: item.color }}
                          />
                          <span className="text-[#334155]">{item.name}</span>
                        </div>
                        <span className="font-mono-data font-bold text-[#14181F]">{item.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: 7 VENDOR AT A GLANCE */}
        <div className="lg:col-span-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b-2 border-[#14181F] pb-1.5 mb-2">
              <h3 className="font-serif-editorial text-lg font-extrabold tracking-tight uppercase text-[#14181F]">
                {isVendorLocked
                  ? `${currentUser.vendorScope} AT A GLANCE`
                  : isKo
                    ? `${vendors.length}개 벤더 한눈에 보기`
                    : `${vendors.length} VENDOR AT A GLANCE`}
              </h3>
              <span className="text-[11px] font-mono-data text-[#64748B]">
                {isKo ? '클릭하여 상세 보기' : 'Nhấp để xem hồ sơ'}
              </span>
            </div>

            <div className="bg-white border border-[#D4CCB8]">
              <div className="grid grid-cols-12 px-3 py-1.5 bg-[#F2EDE1] border-b border-[#D4CCB8] text-[11px] font-bold uppercase text-[#475569]">
                <div className="col-span-4">{isKo ? '벤더' : 'Vendor'}</div>
                <div className="col-span-4 text-center">Health</div>
                <div className="col-span-4 text-right">{isKo ? '상태' : 'Trạng thái'}</div>
              </div>
              <div className="divide-y divide-[#E5DEC9]">
                {scopedVendors.map((v) => {
                  const vendorIssueCount = issues.filter(
                    (i) => i.vendorId === v.id && i.status !== 'Đã giải quyết'
                  ).length;
                  const barColor =
                    v.status === 'RỦI RO'
                      ? '#DC2626'
                      : v.status === 'CẢNH BÁO'
                        ? '#D97706'
                        : '#16A34A';
                  const isHighlighted = effectiveVendorFilter === v.id;

                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setInspectVendorId(v.id)}
                      className={`w-full grid grid-cols-12 items-center px-3 py-2 text-left hover:bg-[#FAF7F0] transition-colors cursor-pointer ${
                        isHighlighted ? 'bg-[#FEF3C7]/40' : ''
                      }`}
                    >
                      <div className="col-span-4 pr-1">
                        <div className="text-xs font-bold text-[#14181F] truncate">{v.id}</div>
                        <div className="text-[10px] font-mono-data text-[#64748B]">
                          {vendorIssueCount} {isKo ? '미결 이슈' : 'vấn đề mở'}
                        </div>
                      </div>
                      <div className="col-span-4 flex items-center gap-2 pr-1">
                        <div className="flex-1 h-2 bg-[#E2E8F0] overflow-hidden">
                          <div
                            className="h-full"
                            style={{ width: `${v.healthScore}%`, backgroundColor: barColor }}
                          />
                        </div>
                        <span className="text-xs font-bold font-mono-data text-[#14181F] w-8 text-right">
                          {v.healthScore}%
                        </span>
                      </div>
                      <div className="col-span-4 flex justify-end">
                        <StatusLabel status={v.status} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-2 text-[11px] text-[#64748B] flex items-center justify-between">
            <span>{isKo ? '연동 소스:' : 'Nguồn đồng bộ:'} VOMS PRO · ETMS PRO · GMES</span>
            <button
              type="button"
              onClick={() => setActivePage('control-tower')}
              className="font-semibold text-[#0B192C] hover:underline cursor-pointer"
            >
              {isKo ? '이슈 보기 →' : 'Xem vấn đề →'}
            </button>
          </div>
        </div>
      </section>

      {/* LOWER BROADSHEET ROW */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 pb-2">
        {/* BẢN TIN DOANH NGHIỆP */}
        <div className="lg:col-span-5 lg:pr-5 lg:border-r lg:border-[#D4CCB8]">
          <div className="flex items-center justify-between border-b-2 border-[#14181F] pb-1.5 mb-3">
            <h3 className="font-serif-editorial text-lg font-extrabold tracking-tight uppercase text-[#14181F]">
              {isKo ? '비즈니스 뉴스' : 'BẢN TIN DOANH NGHIỆP'}
            </h3>
            <div className="flex items-center gap-3">
              {currentUser.canCreate && (
                <button
                  type="button"
                  onClick={() => openNewsComposer()}
                  className="text-xs font-bold text-[#B91C1C] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Newspaper className="w-3.5 h-3.5" />
                  {isKo ? '기사 쓰기' : 'Viết bài'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setArchiveOpen(true)}
                className="text-xs font-semibold text-[#0B192C] hover:underline cursor-pointer"
              >
                {isKo ? `전체 (${publishedArticles.length}) →` : `Kho tin (${publishedArticles.length}) →`}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {topNews.map(({ raw, tr: art }) => {
              const tagBg =
                raw.category === 'RỦI RO'
                  ? 'bg-[#B91C1C]'
                  : raw.category === 'TÍCH CỰC'
                    ? 'bg-[#15803D]'
                    : 'bg-[#D97706]';

              return (
                <article
                  key={art.id}
                  onClick={() => setActiveArticle(raw)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && setActiveArticle(raw)}
                  className="bg-white border border-[#D4CCB8] hover:border-[#0B192C] transition-colors flex flex-col cursor-pointer group"
                >
                  <div className="relative">
                    <EditorialImage
                      src={art.imageUrl}
                      alt={art.headline}
                      className="w-full h-24 object-cover border-none"
                    />
                    <span
                      className={`absolute top-1.5 left-1.5 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white ${tagBg}`}
                    >
                      {trArticleCategory(art.category, language)}
                    </span>
                  </div>
                  <div className="p-2.5 flex-1 flex flex-col justify-between">
                    <div>
                      <h4 className="font-serif-editorial text-sm font-bold text-[#14181F] leading-snug group-hover:text-[#B91C1C] transition-colors">
                        {art.headline}
                      </h4>
                      <p className="mt-1 text-[11px] text-[#475569] line-clamp-3 leading-relaxed">
                        {art.summary}
                      </p>
                    </div>
                    <div className="mt-2 pt-1.5 border-t border-[#E5DEC9] text-[10px] font-mono-data text-[#64748B] flex items-center justify-between">
                      <span>{art.date}</span>
                      <span className="font-bold text-[#14181F]">{art.vendorId}</span>
                    </div>
                  </div>
                </article>
              );
            })}
            {topNews.length === 0 && (
              <div className="sm:col-span-3 bg-white border border-[#D4CCB8] p-6 text-center text-xs text-[#64748B]">
                {isKo
                  ? '선택한 벤더에 발행된 기사가 아직 없습니다.'
                  : 'Chưa có bản tin nào được xuất bản cho phạm vi nhà máy này.'}
              </div>
            )}
          </div>
        </div>

        {/* GROUP KPI HÔM NAY */}
        <div className="lg:col-span-3 lg:pr-5 lg:border-r lg:border-[#D4CCB8]">
          <div className="border-b-2 border-[#14181F] pb-1.5 mb-3">
            <h3 className="font-serif-editorial text-lg font-extrabold tracking-tight uppercase text-[#14181F]">
              {isKo ? '오늘의 그룹 KPI' : 'GROUP KPI HÔM NAY'}
            </h3>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2.5">
            {groupKpis.map((kpi) => (
              <button
                key={kpi.id}
                type="button"
                onClick={() => setActivePage(kpi.id)}
                className="bg-white border border-[#D4CCB8] hover:border-[#0B192C] p-2.5 text-center flex flex-col items-center justify-center transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#334155]">
                  {kpi.icon}
                  <span>{kpi.label}</span>
                </div>
                <div
                  className={`mt-1 text-xl font-black font-mono-data ${
                    kpi.tone === 'good' ? 'text-[#15803D]' : 'text-[#D97706]'
                  }`}
                >
                  {kpi.value}%
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* AI WARNING CENTER */}
        <div className="lg:col-span-4">
          <div className="flex items-center justify-between border-b-2 border-[#14181F] pb-1.5 mb-3">
            <div className="flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-[#B91C1C]" />
              <h3 className="font-serif-editorial text-lg font-extrabold tracking-tight uppercase text-[#14181F]">
                {isKo ? 'AI 경보 센터' : 'AI WARNING CENTER'}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setActivePage('ai-advisor')}
              className="px-2 py-0.5 bg-[#B91C1C] text-white text-[11px] font-bold cursor-pointer hover:bg-[#991B1B]"
            >
              {pendingAiCount} {isKo ? '건 경보' : 'cảnh báo'}
            </button>
          </div>

          <div className="bg-white border border-[#D4CCB8] divide-y divide-[#E5DEC9]">
            {pendingWarnings.map((warn) => (
              <button
                key={warn.id}
                type="button"
                onClick={() => setActivePage('ai-advisor')}
                className="w-full px-3 py-2.5 text-left hover:bg-[#FAF7F0] transition-colors flex items-start justify-between gap-2 cursor-pointer"
              >
                <div className="flex items-start gap-2.5">
                  {warn.riskLevel === 'Cao' ? (
                    <AlertTriangle className="w-4 h-4 text-[#B91C1C] mt-0.5 shrink-0" />
                  ) : warn.approvalStatus === 'Approved' ? (
                    <CheckCircle2 className="w-4 h-4 text-[#15803D] mt-0.5 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-[#D97706] mt-0.5 shrink-0" />
                  )}
                  <div>
                    <div className="text-xs font-bold text-[#14181F]">{warn.title}</div>
                    <div className="text-[11px] text-[#475569] mt-0.5 line-clamp-1">
                      {warn.recommendedAction}
                    </div>
                    <div className="text-[10px] font-mono-data text-[#64748B] mt-0.5">
                      {isKo ? '담당:' : 'Phụ trách:'} {warn.responsiblePerson} ·{' '}
                      {isKo ? '기한:' : 'Hạn:'} {warn.deadline}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#64748B] mt-1 shrink-0" />
              </button>
            ))}
            {pendingWarnings.length === 0 && (
              <div className="px-3 py-4 text-xs text-[#64748B] text-center">
                {isKo ? '해당 벤더에 대기 중인 AI 경보가 없습니다.' : 'Không có cảnh báo AI nào cho phạm vi đang chọn.'}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* BOTTOM BREAKING NEWS TICKER */}
      <section className="no-print border border-[#14181F] bg-white flex items-center overflow-hidden">
        <div className="bg-[#B91C1C] text-white px-3 py-2 text-xs font-bold uppercase tracking-wider shrink-0 flex items-center gap-1.5">
          <span>{isKo ? '속보 (BREAKING)' : 'BREAKING NEWS'}</span>
        </div>

        <div className="flex-1 overflow-hidden relative py-2">
          <div className="animate-ticker flex items-center gap-6 whitespace-nowrap px-4">
            {[...tickerItems, ...tickerItems].map((item, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  if (!isVendorLocked) {
                    setSelectedVendorFilter(item.vendor);
                  }
                  setActivePage(item.page);
                }}
                className="text-xs font-medium text-[#14181F] hover:text-[#B91C1C] inline-flex items-center gap-4 cursor-pointer"
              >
                <span>{item.label}</span>
                <span className="text-[#94A3B8]" aria-hidden="true">
                  |
                </span>
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setArchiveOpen(true)}
          className="px-3 py-2 text-xs font-bold text-[#0B192C] hover:bg-[#F2EDE1] border-l border-[#D4CCB8] shrink-0 inline-flex items-center gap-1 cursor-pointer"
        >
          <span>{isKo ? '전체 뉴스 보기' : 'Xem tất cả tin tức'}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </section>

      <NewsArchiveModal open={archiveOpen} onClose={() => setArchiveOpen(false)} />
    </div>
  );
};
