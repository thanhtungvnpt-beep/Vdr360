import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Lock,
  Newspaper,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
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
import { IMAGE_ASSETS, WEEKLY_HEALTH_TREND } from '../data/demoData';
import {
  DepartmentHeader,
  EditorialImage,
  KpiEditorialBox,
  SeverityStamp,
} from '../components/EditorialPrimitives';
import { CapaRecord, IsoComplianceRecord, NcrRecord, SeverityLevel, VendorId } from '../types/platform';

export const QualityPage: React.FC = () => {
  const {
    vendors,
    ncrs,
    capas,
    isoRecords,
    selectedVendorFilter,
    addNcr,
    updateNcr,
    deleteNcr,
    addCapa,
    updateCapa,
    updateIsoRecord,
    openNewsComposer,
    setActivePage,
    currentUser,
    isVendorLocked,
    language,
  } = usePlatform();

  const isKo = language === 'ko';

  const QUALITY_TABS = [
    { id: 'overview', label: isKo ? '개요 (Overview)' : 'Overview' },
    { id: 'ncr', label: isKo ? '불량 및 NCR' : 'Defect & NCR' },
    { id: 'trend', label: isKo ? '품질 추이' : 'Quality Trend' },
    { id: 'iso', label: isKo ? 'ISO 및 준수' : 'ISO & Compliance' },
    { id: 'capa', label: 'CAPA' },
    { id: 'audit', label: isKo ? '감사 (Audit)' : 'Audit' },
    { id: 'reports', label: isKo ? '보고서' : 'Reports' },
  ];

  const canReportNcr = currentUser.canEdit;
  const canApproveQuality = currentUser.canCreate && currentUser.canEdit;
  const canEditVendor = (vId: VendorId) =>
    currentUser.canEdit && (currentUser.vendorScope === 'ALL' || currentUser.vendorScope === vId);

  const [subTab, setSubTab] = useState('overview');
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  // Create NCR Modal
  const [showNewNcr, setShowNewNcr] = useState(false);
  const [ncrVendor, setNcrVendor] = useState<VendorId>(
    currentUser.vendorScope === 'ALL' ? 'KTECH' : currentUser.vendorScope
  );
  const [ncrLine, setNcrLine] = useState('KTC-L01');
  const [ncrDefect, setNcrDefect] = useState('');
  const [ncrQty, setNcrQty] = useState(150);
  const [ncrSeverity, setNcrSeverity] = useState<SeverityLevel>('Trung bình');
  const [ncrCause, setNcrCause] = useState('');
  const [ncrAction, setNcrAction] = useState('');

  // Create CAPA Modal
  const [showNewCapa, setShowNewCapa] = useState(false);
  const [capaNcrId, setCapaNcrId] = useState('');
  const [capaTitle, setCapaTitle] = useState('');
  const [capaAction, setCapaAction] = useState('');
  const [capaOwner, setCapaOwner] = useState(currentUser.name);
  const [capaDue, setCapaDue] = useState('2026-12-20');

  // Deep NCR 8D Modal & CAPA Modal
  const [selectedNcrId, setSelectedNcrId] = useState<string | null>(null);
  const [ncrEditQty, setNcrEditQty] = useState(0);
  const [ncrEditSeverity, setNcrEditSeverity] = useState<SeverityLevel>('Trung bình');
  const [ncrEditCause, setNcrEditCause] = useState('');
  const [ncrEditAction, setNcrEditAction] = useState('');
  const [ncrEditStatus, setNcrEditStatus] = useState<NcrRecord['status']>('Open');

  const [selectedCapaId, setSelectedCapaId] = useState<string | null>(null);
  const [capaEditAction, setCapaEditAction] = useState('');
  const [capaEditPct, setCapaEditPct] = useState(0);
  const [capaEditStatus, setCapaEditStatus] = useState<CapaRecord['status']>('In Progress');

  const notify = (msg: string) => {
    setSaveNotice(msg);
    setTimeout(() => setSaveNotice(null), 3500);
  };

  const selectedNcr = selectedNcrId ? ncrs.find((n) => n.id === selectedNcrId) || null : null;
  const selectedCapa = selectedCapaId ? capas.find((c) => c.id === selectedCapaId) || null : null;

  const openNcrModal = (n: NcrRecord) => {
    setSelectedNcrId(n.id);
    setNcrEditQty(n.defectQty);
    setNcrEditSeverity(n.severity);
    setNcrEditCause(n.rootCause);
    setNcrEditAction(n.correctiveAction);
    setNcrEditStatus(n.status);
  };

  const openCapaModal = (c: CapaRecord) => {
    setSelectedCapaId(c.id);
    setCapaEditAction(c.preventiveAction);
    setCapaEditPct(c.completionPct);
    setCapaEditStatus(c.status);
  };

  const effectiveVendorFilter: VendorId | 'ALL' =
    isVendorLocked && currentUser.vendorScope !== 'ALL'
      ? currentUser.vendorScope
      : selectedVendorFilter;

  const scopedNcrsForCapa =
    effectiveVendorFilter === 'ALL'
      ? ncrs
      : ncrs.filter((n) => n.vendorId === effectiveVendorFilter);

  const openCreateCapaModal = () => {
    const firstNcr = scopedNcrsForCapa[0];
    setCapaNcrId(firstNcr?.id || '');
    setCapaTitle('');
    setCapaAction('');
    setCapaOwner(currentUser.name);
    setCapaDue('2026-12-20');
    setShowNewCapa(true);
  };

  const filteredVendors =
    effectiveVendorFilter === 'ALL'
      ? vendors
      : vendors.filter((v) => v.id === effectiveVendorFilter);
  const filteredNcrs =
    effectiveVendorFilter === 'ALL'
      ? ncrs
      : ncrs.filter((n) => n.vendorId === effectiveVendorFilter);
  const filteredCapas =
    effectiveVendorFilter === 'ALL'
      ? capas
      : capas.filter((c) => c.vendorId === effectiveVendorFilter);
  const filteredIso =
    effectiveVendorFilter === 'ALL'
      ? isoRecords
      : isoRecords.filter((i) => i.vendorId === effectiveVendorFilter);

  const avgDefectRate = (
    filteredVendors.reduce((a, v) => a + v.defectRate, 0) /
    Math.max(1, filteredVendors.length)
  ).toFixed(2);
  const avgPpm = Math.round(
    filteredVendors.reduce((a, v) => a + v.ppm, 0) / Math.max(1, filteredVendors.length)
  );
  const openNcrCount = filteredNcrs.filter((n) => n.status !== 'Closed').length;
  const openCapaCount = filteredCapas.filter((c) => c.status !== 'Completed').length;
  const completedCapaPct = Math.round(
    (filteredCapas.filter((c) => c.status === 'Completed').length /
      Math.max(1, filteredCapas.length)) *
      100
  );

  // Live ISO & Audit compliance score computed directly from filteredIso
  const isoCompliancePct =
    filteredIso.length > 0
      ? Math.round(
          filteredIso.reduce((acc, r) => {
            if (r.auditStatus === 'Passed' && r.documentStatus === 'Valid' && r.nonComplianceCount === 0) {
              return acc + 100;
            }
            if (r.auditStatus === 'Minor NC' || r.documentStatus === 'Renewal Pending') {
              return acc + 75;
            }
            return acc + 50;
          }, 0) / filteredIso.length
        )
      : 100;

  const isIsoStandardClear = (std: IsoComplianceRecord['standard']) => {
    const rows = filteredIso.filter((r) => r.standard === std);
    if (rows.length === 0) return true;
    return rows.every(
      (r) => r.auditStatus === 'Passed' && r.documentStatus === 'Valid' && r.nonComplianceCount === 0
    );
  };

  // Live Overview narrative helpers
  const bestVendor = [...filteredVendors].sort((a, b) => a.defectRate - b.defectRate)[0];
  const worstVendor = [...filteredVendors].sort((a, b) => b.defectRate - a.defectRate)[0];
  const passThresholdCount = filteredVendors.filter((v) => v.defectRate <= 1.0).length;
  const topOpenNcr = filteredNcrs.find((n) => n.status !== 'Closed');

  const rankingData = [...filteredVendors]
    .sort((a, b) => a.defectRate - b.defectRate)
    .map((v) => ({
      vendor: v.id === 'HOJEONG VINA' ? 'HJVN' : v.id,
      defectRate: v.defectRate,
      ppm: v.ppm,
    }));

  const weeklyTrend = WEEKLY_HEALTH_TREND.map((w, idx) => ({
    ...w,
    defectRate:
      idx === WEEKLY_HEALTH_TREND.length - 1 ? Number(avgDefectRate) : w.defectRate,
    week: isKo && w.week === 'Tuần này' ? '금주' : w.week,
  }));

  const isoPieData = [
    { name: isKo ? '준수' : 'Tuân thủ', value: isoCompliancePct, color: '#16A34A' },
    { name: isKo ? '개선 필요' : 'Cần khắc phục', value: Math.max(0, 100 - isoCompliancePct), color: '#E2E8F0' },
  ];

  const handleAddNcr = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canReportNcr || !ncrDefect.trim()) return;
    const effectiveVendor =
      currentUser.vendorScope === 'ALL' ? ncrVendor : currentUser.vendorScope;
    addNcr({
      vendorId: effectiveVendor,
      lineCode: ncrLine.trim().toUpperCase() || 'L01',
      defectType: ncrDefect.trim(),
      defectQty: Math.max(1, Math.round(ncrQty)),
      severity: ncrSeverity,
      rootCause: ncrCause.trim() || (isKo ? '5-Why 원인 분석 중' : 'Đang phân tích 5-Why'),
      correctiveAction: ncrAction.trim() || (isKo ? '로트 격리 및 전수 선별' : 'Khoanh vùng & sàng lọc lô hàng'),
      owner: currentUser.name,
      deadline: '2026-12-12',
      status: 'Open',
    });
    setNcrDefect('');
    setNcrCause('');
    setNcrAction('');
    setShowNewNcr(false);
    notify(
      isKo
        ? `${effectiveVendor} 신규 NCR 등록 완료`
        : `Đã lập phiếu NCR mới tại ${effectiveVendor} (đã ghi Audit Log).`
    );
  };

  const handleAddCapa = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canApproveQuality || !capaTitle.trim() || !capaNcrId) return;
    const linkedNcr = ncrs.find((n) => n.id === capaNcrId);
    if (!linkedNcr) return;
    addCapa({
      ncrId: linkedNcr.id,
      vendorId: linkedNcr.vendorId,
      title: capaTitle.trim(),
      preventiveAction: capaAction.trim() || (isKo ? '표준 작업 및 검사 강화' : 'Chuẩn hóa thao tác & tăng cường kiểm soát'),
      owner: capaOwner.trim() || currentUser.name,
      dueDate: capaDue || '2026-12-20',
      completionPct: 0,
      status: 'In Progress',
    });
    setShowNewCapa(false);
    notify(
      isKo
        ? `${linkedNcr.id} 연계 CAPA 등록 완료`
        : `Đã tạo CAPA mới liên kết với ${linkedNcr.id} (${linkedNcr.vendorId}).`
    );
  };

  // Linked incomplete CAPAs for selected NCR in 8D modal
  const selectedNcrIncompleteCapas = selectedNcr
    ? capas.filter((c) => c.ncrId === selectedNcr.id && c.status !== 'Completed')
    : [];

  return (
    <div className="space-y-5">
      <DepartmentHeader
        editionTitle={isKo ? 'QUALITY – 품질 관리' : 'QUALITY MANAGEMENT'}
        headline={isKo ? 'QUALITY WATCH – 그룹 전체 품질 현황' : 'QUALITY WATCH – CHẤT LƯỢNG TOÀN GROUP'}
        subtitle={
          isKo
            ? '7개 벤더의 불량률(PPM), NCR 부적합 보고서, CAPA 시정조치 진행률 및 ISO 인증 준수 현황을 모니터링합니다.'
            : 'Giám sát tỷ lệ lỗi (PPM), báo cáo NCR, tiến độ khắc phục CAPA và mức độ tuân thủ chuẩn ISO across 7 Vendors.'
        }
        subTabs={QUALITY_TABS}
        activeSubTab={subTab}
        onSubTabChange={(t) => {
          if (t === 'reports') setActivePage('reports');
          else setSubTab(t);
        }}
        rightActions={
          canReportNcr ? (
            <button
              type="button"
              onClick={() => {
                setNcrVendor(
                  currentUser.vendorScope === 'ALL'
                    ? effectiveVendorFilter === 'ALL'
                      ? 'KTECH'
                      : effectiveVendorFilter
                    : currentUser.vendorScope
                );
                setShowNewNcr(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#B91C1C] text-white text-xs font-semibold hover:bg-[#991B1B] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {isKo ? 'NCR 등록' : 'Lập phiếu NCR'}
            </button>
          ) : undefined
        }
      />

      {/* Governance & Permission Notice */}
      <div className="bg-[#F2EDE1] border border-[#D4CCB8] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-[#14181F]">
          {!canApproveQuality && <Lock className="w-3.5 h-3.5 text-[#B91C1C] shrink-0" />}
          <span>
            {canApproveQuality
              ? isKo
                ? `권한 확인 (${currentUser.role}): NCR 종결(Verified/Closed), CAPA 등록·완료 및 ISO/Audit 판정 승인 가능.`
                : `Phân quyền (${currentUser.role}): Được nghiệm thu đóng NCR (Verified/Closed), tạo & chốt CAPA 100% và xác nhận Audit ISO.`
              : isKo
                ? `권한 제한 (${currentUser.role}): 자사 불량 NCR 신고·8D 초동 조사·CAPA 진척(0~99%) 입력 가능; NCR 종결·CAPA 100%·Audit 판정은 QA Lead/Manager 전용입니다.`
                : `Phân quyền (${currentUser.role}): Được lập NCR, cập nhật số lỗi & điều tra 8D / CAPA (0–99%) trong Vendor; quyền chốt Verified/Closed, CAPA 100% & Audit ISO thuộc Manager / QA Lead.`}
          </span>
        </div>
        {saveNotice && (
          <span className="font-semibold text-[#15803D] bg-[#DCFCE7] px-2.5 py-0.5">
            {saveNotice}
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiEditorialBox
          label={isKo ? '불량률 (Defect Rate)' : 'Tỷ lệ lỗi (Defect Rate)'}
          value={`${avgDefectRate}%`}
          tone={Number(avgDefectRate) <= 1.0 ? 'good' : 'risk'}
          sublabel={isKo ? '목표 ≤ 1.00%' : 'Mục tiêu ≤ 1.00%'}
        />
        <KpiEditorialBox label={isKo ? '평균 PPM' : 'PPM Trung bình'} value={avgPpm.toLocaleString()} sublabel="Parts per million" />
        <KpiEditorialBox label={isKo ? '미결 NCR' : 'NCR đang mở'} value={openNcrCount} tone={openNcrCount > 2 ? 'warn' : 'good'} />
        <KpiEditorialBox label={isKo ? '진행 중 CAPA' : 'CAPA đang xử lý'} value={openCapaCount} tone={openCapaCount > 0 ? 'warn' : 'good'} />
        <KpiEditorialBox label={isKo ? 'CAPA 완료율' : 'CAPA hoàn thành'} value={`${completedCapaPct}%`} tone="good" />
        <KpiEditorialBox
          label={isKo ? 'Audit / ISO 준수율' : 'Tuân thủ Audit / ISO'}
          value={`${isoCompliancePct}%`}
          tone={isoCompliancePct >= 90 ? 'good' : 'warn'}
          sublabel="ISO 9001/14001/45001"
        />
      </div>

      {subTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Editorial Column */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white border border-[#D4CCB8] p-4 space-y-3">
              <span className="inline-block bg-[#15803D] text-white text-[10px] font-bold uppercase tracking-wider px-2 py-0.5">
                {isKo ? '품질 리포트' : 'BẢN TIN CHẤT LƯỢNG'}
              </span>
              <h2 className="font-serif-editorial text-xl font-bold text-[#14181F] leading-snug">
                {isKo
                  ? `${effectiveVendorFilter === 'ALL' ? '그룹' : effectiveVendorFilter} 불량률 ${avgDefectRate}% (${Number(avgDefectRate) <= 1.0 ? '목표 ≤1.0% 달성' : '기준 초과 주의'})${topOpenNcr ? `; ${topOpenNcr.id} 집중 관리` : ''}`
                  : `Chất lượng ${effectiveVendorFilter === 'ALL' ? 'Group' : effectiveVendorFilter} đạt ${avgDefectRate}% (${Number(avgDefectRate) <= 1.0 ? 'đạt mục tiêu ≤ 1.0%' : 'vượt ngưỡng 1.0%'})${topOpenNcr ? `, cần xử lý ${topOpenNcr.id}` : ''}`}
              </h2>
              <EditorialImage
                src={IMAGE_ASSETS.qualityLab}
                alt={isKo ? '자동 광학 검사(AOI) 및 정밀 품질 계측 설비' : 'Hệ thống kiểm tra quang học tự động AOI và thiết bị đo lường chất lượng'}
                caption={
                  isKo
                    ? `3D AOI 검사 기준 — 미결 NCR ${openNcrCount}건 · 진행 중 CAPA ${openCapaCount}건`
                    : `Kiểm tra AOI & QA Lab — Đang mở ${openNcrCount} phiếu NCR · ${openCapaCount} CAPA`
                }
                className="w-full h-44 object-cover"
              />
              <p className="text-xs text-[#475569] leading-relaxed">
                {bestVendor && worstVendor
                  ? isKo
                    ? `${filteredVendors.length}개 중 ${passThresholdCount}개 벤더가 1.0% 미만을 유지 중이며 ${bestVendor.id}(${bestVendor.defectRate.toFixed(2)}%)가 가장 양호합니다. 중점 모니터링 대상은 ${worstVendor.id}(${worstVendor.defectRate.toFixed(2)}%)입니다.`
                    : `${passThresholdCount}/${filteredVendors.length} Vendor giữ tỷ lệ lỗi dưới 1.0%, dẫn đầu là ${bestVendor.id} (${bestVendor.defectRate.toFixed(2)}%). Trọng tâm kiểm soát hiện đặt tại ${worstVendor.id} (${worstVendor.defectRate.toFixed(2)}%).`
                  : ''}
              </p>
            </div>

            <div className="bg-white border border-[#D4CCB8] p-4 flex items-center gap-4">
              <div className="relative w-28 h-28 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={isoPieData} dataKey="value" innerRadius={34} outerRadius={48}>
                      {isoPieData.map((d) => (
                        <Cell key={d.name} fill={d.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-base font-black font-mono-data">{isoCompliancePct}%</span>
                  <span className="text-[10px] text-[#64748B]">{isKo ? '준수' : 'Tuân thủ'}</span>
                </div>
              </div>
              <div className="flex-1 text-xs space-y-1.5">
                <div className="font-bold uppercase text-[#14181F]">
                  {isKo ? 'ISO 시스템 인증 현황' : 'Chứng nhận Hệ thống ISO'}
                </div>
                {(['ISO 9001:2015', 'ISO 14001:2015', 'ISO 45001:2018'] as const).map((std) => {
                  const ok = isIsoStandardClear(std);
                  return (
                    <div key={std} className="flex items-center justify-between">
                      <span>{std}</span>
                      {ok ? (
                        <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-[#B45309]" />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Vendor Comparison + Trend */}
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-white border border-[#D4CCB8]">
              <div className="px-4 py-2.5 bg-[#F2EDE1] border-b border-[#D4CCB8]">
                <h3 className="font-serif-editorial text-base font-bold text-[#14181F]">
                  {isKo
                    ? `A. ${filteredVendors.length}개 벤더별 품질 성과 비교`
                    : `A. Hiệu suất Chất lượng theo ${filteredVendors.length} Vendor`}
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                      <th className="py-2 px-3 text-left">{isKo ? '벤더' : 'Vendor'}</th>
                      <th className="py-2 px-3 text-right">{isKo ? '생산량' : 'Sản lượng'}</th>
                      <th className="py-2 px-3 text-right">{isKo ? '불량 수량' : 'Số lỗi'}</th>
                      <th className="py-2 px-3 text-right">{isKo ? '불량률' : 'Defect Rate'}</th>
                      <th className="py-2 px-3 text-right">PPM</th>
                      <th className="py-2 px-3 text-right">{isKo ? '미결 NCR' : 'NCR mở'}</th>
                      <th className="py-2 px-3 text-right">{isKo ? '평가' : 'Đánh giá'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5DEC9]">
                    {filteredVendors.map((v) => {
                      const defectQty = Math.round((v.actualOutput * v.defectRate) / 100);
                      const vNcr = ncrs.filter((n) => n.vendorId === v.id && n.status !== 'Closed').length;
                      return (
                        <tr key={v.id} className="hover:bg-[#FAF7F0]">
                          <td className="py-2.5 px-3 font-bold">{v.id}</td>
                          <td className="py-2.5 px-3 text-right font-mono-data">
                            {v.actualOutput.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-data">{defectQty.toLocaleString()}</td>
                          <td
                            className={`py-2.5 px-3 text-right font-mono-data font-bold ${
                              v.defectRate > 1.0 ? 'text-[#B91C1C]' : 'text-[#15803D]'
                            }`}
                          >
                            {v.defectRate.toFixed(2)}%
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-data">{v.ppm}</td>
                          <td className="py-2.5 px-3 text-right font-mono-data">{vNcr}</td>
                          <td className="py-2.5 px-3 text-right font-semibold">
                            {v.defectRate <= 0.6
                              ? isKo
                                ? '우수'
                                : 'Xuất sắc'
                              : v.defectRate <= 1.0
                                ? isKo
                                  ? '적합'
                                  : 'Đạt chuẩn'
                                : isKo
                                  ? '경고'
                                  : 'Cảnh báo'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-white border border-[#D4CCB8] p-4">
              <div className="text-xs font-bold uppercase tracking-wider text-[#14181F] mb-2">
                {isKo ? 'B. 4주간 불량률 추이 (%) 및 벤더 순위' : 'B. Xu hướng tỷ lệ lỗi 4 tuần (%) & Xếp hạng Vendor'}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={weeklyTrend} margin={{ top: 5, right: 10, left: -24, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5DEC9" />
                    <XAxis dataKey="week" tick={{ fontSize: 10 }} />
                    <YAxis domain={[0.4, 1.4]} tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="defectRate" name="Defect %" stroke="#B91C1C" strokeWidth={2.5} />
                  </LineChart>
                </ResponsiveContainer>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={rankingData} margin={{ top: 5, right: 10, left: -24, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5DEC9" />
                    <XAxis dataKey="vendor" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Bar dataKey="defectRate" name="Defect Rate %">
                      {rankingData.map((entry) => (
                        <Cell
                          key={entry.vendor}
                          fill={entry.defectRate > 1.0 ? '#DC2626' : '#16A34A'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* QUALITY TREND DEDICATED VIEW */}
      {subTab === 'trend' && (
        <div className="bg-white border border-[#D4CCB8] p-5 space-y-4">
          <h3 className="font-serif-editorial text-lg font-bold">
            {isKo
              ? `주간 불량률 추이 및 ${filteredVendors.length}개 벤더 PPM 비교`
              : `Xu hướng Tỷ lệ lỗi theo Tuần & Bảng xếp hạng ${filteredVendors.length} Vendor`}
          </h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rankingData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5DEC9" />
                <XAxis dataKey="vendor" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="ppm" name="PPM">
                  {rankingData.map((entry) => (
                    <Cell key={entry.vendor} fill={entry.ppm > 1000 ? '#B91C1C' : '#0B192C'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* NCR MANAGEMENT (Row click -> 8D Modal) */}
      {subTab === 'ncr' && (
        <div className="bg-white border border-[#D4CCB8]">
          <div className="px-4 py-3 bg-[#F2EDE1] border-b border-[#D4CCB8] flex items-center justify-between">
            <h3 className="font-serif-editorial text-base font-bold">
              {isKo
                ? 'D. 부적합 보고서 관리 (행 클릭 시 8D 정밀 조사 모달 열림)'
                : 'D. Quản lý Báo cáo Sự không phù hợp (Nhấp từng dòng để mở Hồ sơ điều tra 8D)'}
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                  <th className="py-2 px-3 text-left">NCR ID</th>
                  <th className="py-2 px-3 text-left">{isKo ? '벤더 / 라인' : 'Vendor / Line'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '불량 유형' : 'Loại lỗi'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '심각도' : 'Mức độ'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '근본 원인' : 'Nguyên nhân gốc'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '시정 조치' : 'Hành động khắc phục'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '담당자 / 기한' : 'Owner / Hạn'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '상태' : 'Trạng thái'}</th>
                  <th className="py-2 px-3 text-right">{isKo ? '상세/삭제' : 'Chi tiết'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DEC9]">
                {filteredNcrs.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-6 text-center text-[#64748B] italic">
                      {isKo ? '선택 범위 내 NCR 기록이 없습니다.' : 'Không có phiếu NCR nào trong phạm vi đang lọc.'}
                    </td>
                  </tr>
                ) : (
                  filteredNcrs.map((n) => {
                  const editable = canEditVendor(n.vendorId);
                  return (
                    <tr
                      key={n.id}
                      onClick={() => openNcrModal(n)}
                      className="hover:bg-[#FAF7F0] cursor-pointer"
                    >
                      <td className="py-2.5 px-3 font-mono-data font-bold text-[#0B192C]">{n.id}</td>
                      <td className="py-2.5 px-3">
                        <strong>{n.vendorId}</strong> · {n.lineCode}
                      </td>
                      <td className="py-2.5 px-3 font-medium">
                        {n.defectType}{' '}
                        <span className="font-mono-data text-[#B91C1C]">({n.defectQty})</span>
                      </td>
                      <td className="py-2.5 px-3">
                        <SeverityStamp severity={n.severity} />
                      </td>
                      <td className="py-2.5 px-3 text-[#475569] max-w-xs">{n.rootCause}</td>
                      <td className="py-2.5 px-3 max-w-xs">{n.correctiveAction}</td>
                      <td className="py-2.5 px-3 font-mono-data text-[11px]">
                        <div>{n.owner}</div>
                        <div className="text-[#64748B]">{n.deadline}</div>
                      </td>
                      <td className="py-2.5 px-3" onClick={(e) => e.stopPropagation()}>
                        <select
                          aria-label={`Status for ${n.id}`}
                          disabled={!editable}
                          value={n.status}
                          onChange={(e) =>
                            updateNcr(n.id, { status: e.target.value as typeof n.status })
                          }
                          className="border border-[#D4CCB8] bg-[#FAF7F0] px-2 py-0.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
                        >
                          <option value="Open">{isKo ? '접수 (Open)' : 'Open'}</option>
                          <option value="Investigating">{isKo ? '조사 중 (Investigating)' : 'Investigating'}</option>
                          <option value="Verified" disabled={!canApproveQuality}>
                            {isKo ? '검증 완료 (Verified)' : 'Verified'}
                          </option>
                          <option value="Closed" disabled={!canApproveQuality}>
                            {isKo ? '종결 (Closed)' : 'Closed'}
                          </option>
                        </select>
                      </td>
                      <td className="py-2.5 px-3 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-1">
                          {currentUser.canDelete && canEditVendor(n.vendorId) && (
                            <button
                              type="button"
                              onClick={() => deleteNcr(n.id)}
                              className="text-[#B91C1C] hover:text-[#7F1D1D] p-1 cursor-pointer"
                              title={isKo ? 'NCR 삭제' : 'Xóa NCR'}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <ChevronRight
                            onClick={() => openNcrModal(n)}
                            className="w-4 h-4 text-[#475569] cursor-pointer"
                          />
                        </div>
                      </td>
                    </tr>
                  );
                }))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CAPA TAB (Clickable to open CAPA Deep Modal + Create New CAPA) */}
      {subTab === 'capa' && (
        <div className="bg-white border border-[#D4CCB8]">
          <div className="px-4 py-3 bg-[#F2EDE1] border-b border-[#D4CCB8] flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-serif-editorial text-base font-bold">
              {isKo
                ? 'E. 시정 및 예방 조치 추적 (카드 클릭 시 진척률·방안 수정)'
                : 'E. Theo dõi Hành động Khắc phục & Phòng ngừa (Nhấp từng mục để cập nhật chi tiết)'}
            </h3>
            {canApproveQuality && scopedNcrsForCapa.length > 0 && (
              <button
                type="button"
                onClick={openCreateCapaModal}
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#0B192C] text-white text-xs font-semibold hover:bg-[#1E3A5F] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {isKo ? '신규 CAPA 등록' : 'Tạo CAPA từ NCR'}
              </button>
            )}
          </div>
          <div className="divide-y divide-[#E5DEC9]">
            {filteredCapas.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#64748B] italic">
                {isKo ? '선택 범위 내 CAPA 항목이 없습니다.' : 'Chưa có hồ sơ CAPA trong phạm vi đang lọc.'}
              </div>
            ) : (
              filteredCapas.map((c) => {
              const editable = canEditVendor(c.vendorId);
              return (
                <div
                  key={c.id}
                  onClick={() => openCapaModal(c)}
                  className="p-4 flex flex-wrap items-center justify-between gap-4 hover:bg-[#FAF7F0] cursor-pointer"
                >
                  <div className="space-y-1 max-w-2xl">
                    <div className="flex items-center gap-2 text-xs font-mono-data">
                      <span className="font-bold text-[#0B192C]">{c.id}</span>
                      <span>·</span>
                      <span>{isKo ? '연계' : 'Liên kết'} {c.ncrId}</span>
                      <span>·</span>
                      <span className="font-bold">{c.vendorId}</span>
                    </div>
                    <div className="font-serif-editorial text-base font-bold text-[#14181F]">
                      {c.title}
                    </div>
                    <p className="text-xs text-[#475569]">{c.preventiveAction}</p>
                    <div className="text-[11px] text-[#64748B]">
                      {isKo ? '담당' : 'Owner'}: {c.owner} · {isKo ? '기한' : 'Hạn'}: {c.dueDate}
                    </div>
                  </div>
                  <div className="flex items-center gap-3" onClick={(e) => e.stopPropagation()}>
                    <div className="w-32">
                      <div className="flex justify-between text-[11px] font-mono-data mb-1">
                        <span>{isKo ? '진행률' : 'Tiến độ'}</span>
                        <span className="font-bold">{c.completionPct}%</span>
                      </div>
                      <div className="h-2 bg-[#E2E8F0]">
                        <div
                          className="h-full bg-[#15803D]"
                          style={{ width: `${c.completionPct}%` }}
                        />
                      </div>
                    </div>
                    <select
                      aria-label={`CAPA status ${c.id}`}
                      disabled={!editable}
                      value={c.status}
                      onChange={(e) => {
                        const nextStatus = e.target.value as typeof c.status;
                        updateCapa(c.id, {
                          status: nextStatus,
                          completionPct: nextStatus === 'Completed' ? 100 : c.completionPct,
                        });
                      }}
                      className="border border-[#D4CCB8] bg-[#FAF7F0] px-2 py-1 text-xs font-semibold cursor-pointer disabled:opacity-60"
                    >
                      <option value="In Progress">{isKo ? '진행 중 (In Progress)' : 'In Progress'}</option>
                      <option value="Verification">{isKo ? '검증 중 (Verification)' : 'Verification'}</option>
                      <option value="Completed" disabled={!canApproveQuality}>
                        {isKo ? '완료 (Completed)' : 'Completed'}
                      </option>
                      <option value="Overdue">{isKo ? '기한 초과 (Overdue)' : 'Overdue'}</option>
                    </select>
                  </div>
                </div>
              );
            })
            )}
          </div>
        </div>
      )}

      {/* ISO TAB */}
      {subTab === 'iso' && (
        <div className="bg-white border border-[#D4CCB8]">
          <div className="px-4 py-3 bg-[#F2EDE1] border-b border-[#D4CCB8]">
            <h3 className="font-serif-editorial text-base font-bold">
              {isKo
                ? 'F. ISO 표준 인증 및 유효기간 관리'
                : 'F. Quản lý Hồ sơ & Hiệu lực Chứng nhận ISO'}
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                  <th className="py-2 px-3 text-left">{isKo ? '벤더' : 'Vendor'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? 'ISO 표준' : 'Tiêu chuẩn ISO'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '인증 문서 상태' : 'Tình trạng hồ sơ'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '만료일' : 'Ngày hết hạn'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '감사 결과' : 'Kết quả Audit'}</th>
                  <th className="py-2 px-3 text-right">{isKo ? '지적 건수' : 'Điểm chưa tuân thủ'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DEC9]">
                {filteredIso.map((row) => (
                  <tr key={row.id} className="hover:bg-[#FAF7F0]">
                    <td className="py-2.5 px-3 font-bold">{row.vendorId}</td>
                    <td className="py-2.5 px-3 font-mono-data font-semibold">{row.standard}</td>
                    <td className="py-2.5 px-3">
                      <span
                        className={
                          row.documentStatus === 'Valid'
                            ? 'text-[#15803D] font-bold'
                            : row.documentStatus === 'Action Required'
                              ? 'text-[#B91C1C] font-bold'
                              : 'text-[#B45309] font-bold'
                        }
                      >
                        {row.documentStatus}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono-data">{row.expiryDate}</td>
                    <td className="py-2.5 px-3">{row.auditStatus}</td>
                    <td className="py-2.5 px-3 text-right font-mono-data font-bold">
                      {row.nonComplianceCount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* DEDICATED AUDIT FINDINGS & VERIFICATION SCREEN (Locked to Manager / QA Lead / Admin) */}
      {subTab === 'audit' && (
        <div className="space-y-4">
          {!canApproveQuality && (
            <div className="bg-[#FEF3C7] border border-[#F59E0B] px-3.5 py-2 text-xs text-[#92400E] flex items-center gap-2">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>
                {isKo
                  ? 'Audit 판정 변경 및 Passed 승인은 Vendor Manager 또는 QA Lead / Group Admin 전용입니다.'
                  : 'Chỉ Vendor Manager, QA Lead hoặc Group Admin mới được thay đổi kết quả Audit & xác nhận Passed.'}
              </span>
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredIso.map((row) => {
              const canApproveThisAudit = canApproveQuality && canEditVendor(row.vendorId);
              return (
                <div key={row.id} className="bg-white border border-[#D4CCB8] p-4 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between border-b border-[#E5DEC9] pb-2">
                    <div className="flex items-center gap-1.5 font-bold text-[#0B192C]">
                      <ClipboardCheck className="w-4 h-4" />
                      <span>
                        {row.vendorId} · {row.standard}
                      </span>
                    </div>
                    <span className="font-mono-data text-[11px] text-[#64748B]">Exp: {row.expiryDate}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <div className="text-[10px] uppercase text-[#64748B]">{isKo ? '지적 사항 수' : 'Số điểm NC'}</div>
                      <div
                        className={`text-lg font-black font-mono-data ${
                          row.nonComplianceCount > 0 ? 'text-[#B91C1C]' : 'text-[#15803D]'
                        }`}
                      >
                        {row.nonComplianceCount}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase text-[#64748B]">{isKo ? '감사 판정' : 'Kết quả Audit'}</div>
                      <select
                        aria-label={`Audit status ${row.id}`}
                        disabled={!canApproveThisAudit}
                        value={row.auditStatus}
                        onChange={(e) => {
                          const nextAudit = e.target.value as IsoComplianceRecord['auditStatus'];
                          updateIsoRecord(row.id, {
                            auditStatus: nextAudit,
                            documentStatus: nextAudit === 'Passed' ? 'Valid' : 'Action Required',
                            nonComplianceCount: nextAudit === 'Passed' ? 0 : Math.max(1, row.nonComplianceCount),
                          });
                        }}
                        className="mt-0.5 w-full border border-[#D4CCB8] bg-[#FAF7F0] px-2 py-1 font-semibold cursor-pointer disabled:opacity-60"
                      >
                        <option value="Passed">Passed</option>
                        <option value="Minor NC">Minor NC</option>
                        <option value="Scheduled">Scheduled</option>
                      </select>
                    </div>
                  </div>
                  {canApproveThisAudit && row.nonComplianceCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        updateIsoRecord(row.id, {
                          auditStatus: 'Passed',
                          documentStatus: 'Valid',
                          nonComplianceCount: 0,
                        });
                        notify(
                          isKo
                            ? `${row.vendorId} ${row.standard} Audit Passed 확정`
                            : `Đã xác nhận Đạt Audit ${row.standard} cho ${row.vendorId}.`
                        );
                      }}
                      className="w-full py-1.5 bg-[#15803D] text-white font-semibold hover:bg-[#166534] cursor-pointer"
                    >
                      {isKo ? '시정조치 확인 및 Passed 처리' : 'Xác nhận khắc phục & Đạt Audit'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* DEEP NCR 8D INVESTIGATION MODAL */}
      {selectedNcr && (
        <div
          className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4"
          onClick={() => setSelectedNcrId(null)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateNcr(selectedNcr.id, {
                defectQty: ncrEditQty,
                severity: ncrEditSeverity,
                rootCause: ncrEditCause,
                correctiveAction: ncrEditAction,
                status: ncrEditStatus,
              });
              setSelectedNcrId(null);
              notify(
                isKo
                  ? `${selectedNcr.id} 8D 보고서 저장 완료`
                  : `Đã lưu hồ sơ 8D cho ${selectedNcr.id}.`
              );
            }}
            className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-xl w-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#0B192C] text-white px-5 py-3 flex items-center justify-between">
              <span className="text-sm font-bold font-mono-data">
                {isKo ? 'NCR 8D 정밀 조사 보고서' : 'Hồ sơ điều tra 8D'} · {selectedNcr.id} ({selectedNcr.vendorId})
              </span>
              <button type="button" onClick={() => setSelectedNcrId(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="bg-white border border-[#D4CCB8] p-3 grid grid-cols-3 gap-2">
                <div>
                  <div className="text-[10px] uppercase text-[#64748B]">{isKo ? '불량 유형' : 'Loại lỗi'}</div>
                  <div className="font-bold text-[#14181F]">{selectedNcr.defectType}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-[#64748B]">{isKo ? '라인 / 불량 수' : 'Line / Số lỗi'}</div>
                  <div className="font-mono-data font-bold text-[#B91C1C]">
                    {selectedNcr.lineCode} · {ncrEditQty} pcs
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-[#64748B]">{isKo ? '심각도 / 기한' : 'Mức độ / Hạn'}</div>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <SeverityStamp severity={ncrEditSeverity} />
                    <span className="font-mono-data">{selectedNcr.deadline}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold mb-1">{isKo ? '불량 수량 (재집계)' : 'Số lượng lỗi thực tế (pcs)'}</label>
                  <input
                    type="number"
                    min={0}
                    disabled={!canEditVendor(selectedNcr.vendorId)}
                    value={ncrEditQty}
                    onChange={(e) => setNcrEditQty(Math.max(0, Math.round(Number(e.target.value) || 0)))}
                    className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5 font-mono-data font-bold disabled:bg-[#F2EDE1]"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">{isKo ? '심각도' : 'Mức độ nghiêm trọng'}</label>
                  <select
                    disabled={!canEditVendor(selectedNcr.vendorId)}
                    value={ncrEditSeverity}
                    onChange={(e) => setNcrEditSeverity(e.target.value as SeverityLevel)}
                    className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5 disabled:opacity-60"
                  >
                    <option value="Cao">{isKo ? '높음 (Cao)' : 'Cao'}</option>
                    <option value="Trung bình">{isKo ? '보통 (Trung bình)' : 'Trung bình'}</option>
                    <option value="Thấp">{isKo ? '낮음 (Thấp)' : 'Thấp'}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1">{isKo ? '5-Why 근본 원인' : 'Nguyên nhân gốc (5-Why)'}</label>
                <textarea
                  rows={2}
                  disabled={!canEditVendor(selectedNcr.vendorId)}
                  value={ncrEditCause}
                  onChange={(e) => setNcrEditCause(e.target.value)}
                  className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5 disabled:bg-[#F2EDE1]"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">{isKo ? '봉쇄 및 시정 조치' : 'Khoanh vùng & Hành động khắc phục'}</label>
                <textarea
                  rows={2}
                  disabled={!canEditVendor(selectedNcr.vendorId)}
                  value={ncrEditAction}
                  onChange={(e) => setNcrEditAction(e.target.value)}
                  className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5 disabled:bg-[#F2EDE1]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2 items-end">
                <div>
                  <label className="block font-bold mb-1">{isKo ? '검증 상태' : 'Trạng thái xử lý'}</label>
                  <select
                    disabled={!canEditVendor(selectedNcr.vendorId)}
                    value={ncrEditStatus}
                    onChange={(e) => setNcrEditStatus(e.target.value as NcrRecord['status'])}
                    className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5 disabled:opacity-60"
                  >
                    <option value="Open">{isKo ? '접수 (Open)' : 'Open'}</option>
                    <option value="Investigating">{isKo ? '조사 중 (Investigating)' : 'Investigating'}</option>
                    <option value="Verified" disabled={!canApproveQuality}>
                      {isKo ? '검증 완료 (Verified)' : 'Verified'}
                    </option>
                    <option value="Closed" disabled={!canApproveQuality}>
                      {isKo ? '종결 (Closed)' : 'Closed'}
                    </option>
                  </select>
                </div>
                <div className="text-right font-mono-data text-[#64748B]">
                  Owner: <strong>{selectedNcr.owner}</strong>
                </div>
              </div>

              {ncrEditStatus === 'Closed' && selectedNcrIncompleteCapas.length > 0 && (
                <div className="bg-[#FEF3C7] border border-[#F59E0B] px-3 py-2 text-[11px] text-[#92400E] flex items-center gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {isKo
                      ? `주의: 연계된 CAPA(${selectedNcrIncompleteCapas.map((c) => c.id).join(', ')})가 아직 미완료 상태입니다.`
                      : `Lưu ý: Phiếu CAPA liên kết (${selectedNcrIncompleteCapas.map((c) => c.id).join(', ')}) vẫn chưa hoàn thành (Completed).`}
                  </span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                {currentUser.canCreate ? (
                  <button
                    type="button"
                    onClick={() => {
                      openNewsComposer({
                        category: 'CHẤT LƯỢNG',
                        vendorId: selectedNcr.vendorId,
                        department: 'Quality',
                        linkedPage: 'quality',
                        imageUrl: IMAGE_ASSETS.qualityLab,
                        sourceType: 'Escalated Record',
                        headline: `Chất lượng (${selectedNcr.vendorId}): ${selectedNcr.id} — ${selectedNcr.defectType}`,
                        summary: `Phát hiện ${ncrEditQty} sản phẩm lỗi trên ${selectedNcr.lineCode}. Tình trạng: ${ncrEditStatus}.`,
                        fullText: [
                          `Báo cáo 8D cho phiếu ${selectedNcr.id} tại ${selectedNcr.vendorId} (Line ${selectedNcr.lineCode}).`,
                          `Nguyên nhân gốc: ${ncrEditCause}. Hành động khắc phục: ${ncrEditAction}.`,
                        ],
                      });
                      setSelectedNcrId(null);
                    }}
                    className="px-3 py-1.5 bg-[#F2EDE1] border border-[#0B192C] text-[#0B192C] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Newspaper className="w-3.5 h-3.5" />
                    {isKo ? '품질 뉴스 발행' : 'Phát hành bản tin QA'}
                  </button>
                ) : (
                  <span />
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedNcrId(null)}
                    className="px-3 py-1.5 border border-[#D4CCB8] bg-white font-semibold cursor-pointer"
                  >
                    {isKo ? '닫기' : 'Đóng'}
                  </button>
                  {canEditVendor(selectedNcr.vendorId) && (
                    <button
                      type="submit"
                      className="px-4 py-1.5 bg-[#0B192C] text-white font-semibold cursor-pointer"
                    >
                      {isKo ? '8D 저장' : 'Lưu hồ sơ 8D'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* DEEP CAPA DETAIL MODAL */}
      {selectedCapa && (
        <div
          className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4"
          onClick={() => setSelectedCapaId(null)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateCapa(selectedCapa.id, {
                preventiveAction: capaEditAction,
                completionPct: capaEditStatus === 'Completed' && canApproveQuality ? 100 : capaEditPct,
                status: capaEditStatus,
              });
              setSelectedCapaId(null);
              notify(
                isKo
                  ? `${selectedCapa.id} CAPA 업데이트 완료`
                  : `Đã lưu cập nhật ${selectedCapa.id}.`
              );
            }}
            className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-lg w-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#0B192C] text-white px-5 py-3 flex items-center justify-between">
              <span className="text-sm font-bold font-mono-data">
                {selectedCapa.id} · {selectedCapa.vendorId} ({selectedCapa.ncrId})
              </span>
              <button type="button" onClick={() => setSelectedCapaId(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="font-serif-editorial text-base font-bold text-[#14181F]">
                {selectedCapa.title}
              </div>
              <div>
                <label className="block font-bold mb-1">{isKo ? '예방 조치 계획' : 'Hành động phòng ngừa'}</label>
                <textarea
                  rows={2}
                  disabled={!canEditVendor(selectedCapa.vendorId)}
                  value={capaEditAction}
                  onChange={(e) => setCapaEditAction(e.target.value)}
                  className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5 disabled:bg-[#F2EDE1]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">{isKo ? '진행률 (%)' : 'Tiến độ hoàn thành (%)'}</label>
                  <input
                    type="number"
                    min={0}
                    max={canApproveQuality ? 100 : 99}
                    disabled={!canEditVendor(selectedCapa.vendorId)}
                    value={capaEditPct}
                    onChange={(e) => {
                      const maxAllowed = canApproveQuality ? 100 : 99;
                      setCapaEditPct(Math.max(0, Math.min(maxAllowed, Number(e.target.value))));
                    }}
                    className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5 font-mono-data font-bold disabled:bg-[#F2EDE1]"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">{isKo ? '상태' : 'Trạng thái'}</label>
                  <select
                    disabled={!canEditVendor(selectedCapa.vendorId)}
                    value={capaEditStatus}
                    onChange={(e) => setCapaEditStatus(e.target.value as CapaRecord['status'])}
                    className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5 disabled:opacity-60"
                  >
                    <option value="In Progress">{isKo ? '진행 중 (In Progress)' : 'In Progress'}</option>
                    <option value="Verification">{isKo ? '검증 중 (Verification)' : 'Verification'}</option>
                    <option value="Completed" disabled={!canApproveQuality}>
                      {isKo ? '완료 (Completed)' : 'Completed'}
                    </option>
                    <option value="Overdue">{isKo ? '기한 초과 (Overdue)' : 'Overdue'}</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedCapaId(null)}
                  className="px-3 py-1.5 border border-[#D4CCB8] bg-white font-semibold cursor-pointer"
                >
                  {isKo ? '취소' : 'Hủy'}
                </button>
                {canEditVendor(selectedCapa.vendorId) && (
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-[#0B192C] text-white font-semibold cursor-pointer"
                  >
                    {isKo ? 'CAPA 저장' : 'Lưu cập nhật CAPA'}
                  </button>
                )}
              </div>
            </div>
          </form>
        </div>
      )}

      {/* CREATE NEW CAPA MODAL */}
      {showNewCapa && canApproveQuality && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setShowNewCapa(false)}
        >
          <form
            onSubmit={handleAddCapa}
            className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-md w-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#0B192C] text-white px-5 py-3 flex items-center justify-between">
              <span className="text-sm font-bold">
                {isKo ? '신규 시정·예방 조치(CAPA) 등록' : 'Tạo Phiếu CAPA Liên Kết NCR'}
              </span>
              <button type="button" onClick={() => setShowNewCapa(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1">{isKo ? '연계 NCR 선택 *' : 'Chọn phiếu NCR liên kết *'}</label>
                <select
                  value={capaNcrId}
                  onChange={(e) => setCapaNcrId(e.target.value)}
                  className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5 font-mono-data"
                >
                  {scopedNcrsForCapa.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.id} ({n.vendorId}) — {n.defectType}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">{isKo ? 'CAPA 제목 *' : 'Tiêu đề hành động phòng ngừa *'}</label>
                <input
                  required
                  type="text"
                  value={capaTitle}
                  onChange={(e) => setCapaTitle(e.target.value)}
                  placeholder={isKo ? '예: 스핀들 런아웃 자동 인터록 센서 추가' : 'VD: Bổ sung cảm biến kiểm tra độ đảo tự động'}
                  className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">{isKo ? '세부 예방 대책' : 'Biện pháp phòng ngừa chi tiết'}</label>
                <textarea
                  rows={2}
                  value={capaAction}
                  onChange={(e) => setCapaAction(e.target.value)}
                  className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">{isKo ? '담당자' : 'Người phụ trách'}</label>
                  <input
                    type="text"
                    value={capaOwner}
                    onChange={(e) => setCapaOwner(e.target.value)}
                    className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">{isKo ? '완료 기한' : 'Hạn hoàn thành'}</label>
                  <input
                    type="date"
                    value={capaDue}
                    onChange={(e) => setCapaDue(e.target.value)}
                    className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5 font-mono-data"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewCapa(false)}
                  className="px-3 py-1.5 border border-[#D4CCB8] bg-white font-semibold cursor-pointer"
                >
                  {isKo ? '취소' : 'Hủy'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#0B192C] text-white font-semibold cursor-pointer"
                >
                  {isKo ? 'CAPA 저장' : 'Lưu phiếu CAPA'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* CREATE NCR MODAL */}
      {showNewNcr && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setShowNewNcr(false)}
        >
          <form
            onSubmit={handleAddNcr}
            className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-md w-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#B91C1C] text-white px-5 py-3 flex items-center justify-between">
              <span className="text-sm font-bold">
                {isKo ? '부적합 보고서(NCR) 등록' : 'Lập Phiếu Sự không phù hợp (NCR)'}
              </span>
              <button type="button" onClick={() => setShowNewNcr(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold mb-1">{isKo ? '벤더' : 'Vendor'}</label>
                  <select
                    value={ncrVendor}
                    disabled={currentUser.vendorScope !== 'ALL'}
                    onChange={(e) => setNcrVendor(e.target.value as VendorId)}
                    className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5 disabled:bg-[#F2EDE1]"
                  >
                    {vendors.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.id}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">{isKo ? '생산 라인' : 'Production Line'}</label>
                  <input
                    type="text"
                    value={ncrLine}
                    onChange={(e) => setNcrLine(e.target.value)}
                    className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold mb-1">{isKo ? '불량 수량' : 'Số lượng lỗi'}</label>
                  <input
                    type="number"
                    min={1}
                    value={ncrQty}
                    onChange={(e) => setNcrQty(Number(e.target.value))}
                    className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">{isKo ? '심각도' : 'Mức độ'}</label>
                  <select
                    value={ncrSeverity}
                    onChange={(e) => setNcrSeverity(e.target.value as SeverityLevel)}
                    className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5"
                  >
                    <option value="Cao">{isKo ? '높음 (Cao)' : 'Cao'}</option>
                    <option value="Trung bình">{isKo ? '보통 (Trung bình)' : 'Trung bình'}</option>
                    <option value="Thấp">{isKo ? '낮음 (Thấp)' : 'Thấp'}</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-bold mb-1">{isKo ? '불량 유형 (Defect Type)' : 'Mô tả lỗi (Defect Type)'}</label>
                <input
                  required
                  type="text"
                  value={ncrDefect}
                  onChange={(e) => setNcrDefect(e.target.value)}
                  placeholder={isKo ? '예: 핀 도금 박리 불량...' : 'Ví dụ: Bong lớp mạ chân pin...'}
                  className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">{isKo ? '근본 원인' : 'Nguyên nhân gốc'}</label>
                <input
                  type="text"
                  value={ncrCause}
                  onChange={(e) => setNcrCause(e.target.value)}
                  className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">{isKo ? '임시 시정 조치' : 'Hành động khắc phục tạm thời'}</label>
                <input
                  type="text"
                  value={ncrAction}
                  onChange={(e) => setNcrAction(e.target.value)}
                  className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewNcr(false)}
                  className="px-3 py-1.5 border border-[#D4CCB8] bg-white font-semibold cursor-pointer"
                >
                  {isKo ? '취소' : 'Hủy'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#0B192C] text-white font-semibold cursor-pointer"
                >
                  {isKo ? 'NCR 저장' : 'Lưu phiếu NCR'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
