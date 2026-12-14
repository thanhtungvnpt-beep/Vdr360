import React, { useMemo, useState } from 'react';
import { Award, Download, FileSpreadsheet, Languages, Printer, Send } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { usePlatform } from '../context/PlatformContext';
import {
  DepartmentHeader,
  KpiEditorialBox,
  SeverityStamp,
  StatusLabel,
} from '../components/EditorialPrimitives';
import {
  getDateRangeLabel,
  getDateRangeMultiplier,
  getTrendSeriesByRange,
} from '../utils/kpiRollup';
import { DEPT_LABELS_I18N, trArticle, trIssue, trKaizen, trStatus } from '../i18n/translations';
import { DateRangePreset } from '../types/platform';

export const ReportsPage: React.FC = () => {
  const {
    vendors,
    issues,
    articles,
    shipments,
    auditLogs,
    ncrs,
    equipment,
    materials,
    newModels,
    kaizens,
    selectedVendorFilter,
    isVendorLocked,
    currentUser,
    dateRange,
    dispatchOutboundAlert,
    setInspectVendorId,
    language,
  } = usePlatform();
  const isKo = language === 'ko';
  const activeScope =
    isVendorLocked && currentUser.vendorScope !== 'ALL'
      ? currentUser.vendorScope
      : selectedVendorFilter;
  const canDispatchDigest = currentUser.canCreate && currentUser.canEdit;
  const canExportAudit =
    currentUser.role === 'Central Group Admin' || (currentUser.canCreate && currentUser.canEdit);

  const REPORT_TABS = [
    { id: 'daily', label: isKo ? '일일 보고서' : 'Daily Report' },
    { id: 'scorecard', label: isKo ? '벤더 스코어카드 · SLA' : 'Scorecard & SLA' },
    { id: 'weekly', label: isKo ? '주간 보고서' : 'Weekly Report' },
    { id: 'monthly', label: isKo ? '월간 보고서' : 'Monthly Report' },
    { id: 'vendor-comp', label: isKo ? '벤더 비교' : 'Vendor Comparison' },
    { id: 'dept-perf', label: isKo ? '부서 성과' : 'Department Performance' },
    { id: 'kpi-trends', label: isKo ? 'KPI 추이' : 'KPI Trends' },
    { id: 'issue-analysis', label: isKo ? '이슈 분석' : 'Issue Analysis' },
  ];

  const [subTab, setSubTab] = useState('daily');
  const [weightPreset, setWeightPreset] = useState<'standard' | 'delivery' | 'quality'>('standard');
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [bilingualPrint, setBilingualPrint] = useState(false);

  const filteredVendors =
    activeScope === 'ALL' ? vendors : vendors.filter((v) => v.id === activeScope);
  const filteredIssues =
    activeScope === 'ALL' ? issues : issues.filter((i) => i.vendorId === activeScope);
  const filteredArticles =
    activeScope === 'ALL' ? articles : articles.filter((a) => a.vendorId === activeScope);
  const filteredKaizens =
    activeScope === 'ALL' ? kaizens : kaizens.filter((k) => k.vendorId === activeScope);
  const totalKaizenMonthlySavings = filteredKaizens.reduce((s, k) => s + k.monthlySavingsUsd, 0);
  const certifiedBestPracticesCount = filteredKaizens.filter((k) => k.isBestPractice).length;
  const scopedAuditLogs = useMemo(() => {
    if (activeScope === 'ALL') return auditLogs;
    const token = activeScope.toUpperCase();
    return auditLogs.filter(
      (log) =>
        log.target.toUpperCase().includes(token) ||
        log.action.toUpperCase().includes(token) ||
        log.role.toUpperCase().includes(token)
    );
  }, [auditLogs, activeScope]);

  const effectiveRange: DateRangePreset =
    subTab === 'daily'
      ? 'today'
      : subTab === 'weekly'
        ? '7d'
        : subTab === 'monthly'
          ? '30d'
          : dateRange;
  const rangeMultiplier = getDateRangeMultiplier(effectiveRange);
  const rangeLabel = getDateRangeLabel(effectiveRange, isKo);
  const avgHealth = Math.round(
    filteredVendors.reduce((a, v) => a + v.healthScore, 0) / Math.max(1, filteredVendors.length)
  );
  const avgOee = Math.round(
    filteredVendors.reduce((a, v) => a + v.oee, 0) / Math.max(1, filteredVendors.length)
  );
  const rangeTrend = getTrendSeriesByRange(effectiveRange, avgHealth, avgOee, isKo);

  const exportExcel = () => {
    const rowsXml = filteredVendors
      .map((v) => {
        const vKaizens = kaizens.filter((k) => k.vendorId === v.id);
        const vKaizenSavings = vKaizens.reduce((sum, k) => sum + k.monthlySavingsUsd, 0);
        return `
      <Row>
        <Cell><Data ss:Type="String">${v.id}</Data></Cell>
        <Cell><Data ss:Type="String">${v.name}</Data></Cell>
        <Cell><Data ss:Type="Number">${v.healthScore}</Data></Cell>
        <Cell><Data ss:Type="String">${v.status}</Data></Cell>
        <Cell><Data ss:Type="Number">${v.oee}</Data></Cell>
        <Cell><Data ss:Type="Number">${v.plannedOutput * rangeMultiplier}</Data></Cell>
        <Cell><Data ss:Type="Number">${v.actualOutput * rangeMultiplier}</Data></Cell>
        <Cell><Data ss:Type="Number">${v.defectRate}</Data></Cell>
        <Cell><Data ss:Type="Number">${v.manpowerActual}</Data></Cell>
        <Cell><Data ss:Type="Number">${v.manpowerPlanned}</Data></Cell>
        <Cell><Data ss:Type="Number">${v.materialReadiness}</Data></Cell>
        <Cell><Data ss:Type="Number">${v.newModelProgress}</Data></Cell>
        <Cell><Data ss:Type="Number">${vKaizens.length}</Data></Cell>
        <Cell><Data ss:Type="Number">${vKaizenSavings}</Data></Cell>
      </Row>`;
      })
      .join('');

    const workbookXml = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Worksheet ss:Name="VENDOR_360_REPORT">
  <Table>
   <Row>
    <Cell><Data ss:Type="String">VENDOR 360 - DEMO DATA REPORT (${subTab.toUpperCase()}) - 08 Dec 2026</Data></Cell>
   </Row>
   <Row>
    <Cell><Data ss:Type="String">Vendor</Data></Cell>
    <Cell><Data ss:Type="String">Factory Name</Data></Cell>
    <Cell><Data ss:Type="String">Health %</Data></Cell>
    <Cell><Data ss:Type="String">Status</Data></Cell>
    <Cell><Data ss:Type="String">OEE %</Data></Cell>
    <Cell><Data ss:Type="String">Planned Output</Data></Cell>
    <Cell><Data ss:Type="String">Actual Output</Data></Cell>
    <Cell><Data ss:Type="String">Defect Rate %</Data></Cell>
    <Cell><Data ss:Type="String">Manpower Actual</Data></Cell>
    <Cell><Data ss:Type="String">Manpower Planned</Data></Cell>
    <Cell><Data ss:Type="String">Material %</Data></Cell>
    <Cell><Data ss:Type="String">New Model %</Data></Cell>
    <Cell><Data ss:Type="String">Kaizen Proposals</Data></Cell>
    <Cell><Data ss:Type="String">Kaizen Savings USD/mo</Data></Cell>
   </Row>
   ${rowsXml}
  </Table>
 </Worksheet>
</Workbook>`;

    const blob = new Blob([workbookXml], { type: 'application/vnd.ms-excel;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `VENDOR_360_${subTab}_2026-12-08_DEMO.xls`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setExportNotice(
      isKo
        ? `Excel 파일 (${a.download}) 내보내기 완료!`
        : `Đã xuất tệp Excel (${a.download}) thành công!`
    );
    setTimeout(() => setExportNotice(null), 3500);
  };

  const exportCsv = () => {
    const header = [
      'Vendor',
      'HealthScore',
      'Status',
      'OEE',
      'PlannedOutput',
      'ActualOutput',
      'DefectRate',
      'PPM',
      'ManpowerActual',
      'ManpowerPlanned',
      'MaterialReadiness',
      'NewModelProgress',
      'KaizenProposals',
      'KaizenSavingsUsdMonth',
    ].join(',');
    const lines = filteredVendors.map((v) => {
      const vKaizens = kaizens.filter((k) => k.vendorId === v.id);
      const vKaizenSavings = vKaizens.reduce((sum, k) => sum + k.monthlySavingsUsd, 0);
      return [
        `"${v.id}"`,
        v.healthScore,
        `"${v.status}"`,
        v.oee,
        v.plannedOutput * rangeMultiplier,
        v.actualOutput * rangeMultiplier,
        v.defectRate,
        v.ppm,
        v.manpowerActual,
        v.manpowerPlanned,
        v.materialReadiness,
        v.newModelProgress,
        vKaizens.length,
        vKaizenSavings,
      ].join(',');
    });
    const csv = '\uFEFF' + [header, ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `VENDOR_360_${subTab}_2026-12-08_DEMO.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setExportNotice(
      isKo
        ? `CSV 파일 (${a.download}) 내보내기 완료!`
        : `Đã xuất tệp CSV (${a.download}) thành công!`
    );
    setTimeout(() => setExportNotice(null), 3500);
  };

  const exportAuditCsv = () => {
    if (!canExportAudit) return;
    const header = ['Timestamp', 'User', 'Role', 'Action', 'Target'].join(',');
    const lines = scopedAuditLogs.map((log) =>
      [
        `"${log.timestamp.replace(/"/g, '""')}"`,
        `"${log.user.replace(/"/g, '""')}"`,
        `"${log.role.replace(/"/g, '""')}"`,
        `"${log.action.replace(/"/g, '""')}"`,
        `"${log.target.replace(/"/g, '""')}"`,
      ].join(',')
    );
    const csv = '\uFEFF' + [header, ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `VENDOR_360_AUDIT_LOG_${activeScope}_2026-12-08.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setExportNotice(
      isKo
        ? `감사 로그 CSV (${a.download}) 내보내기 완료!`
        : `Đã xuất Nhật ký Audit (${a.download}) thành công!`
    );
    setTimeout(() => setExportNotice(null), 3500);
  };

  const weights =
    weightPreset === 'delivery'
      ? { oee: 20, quality: 20, otd: 35, manpower: 10, newModel: 15 }
      : weightPreset === 'quality'
        ? { oee: 20, quality: 35, otd: 20, manpower: 15, newModel: 10 }
        : { oee: 25, quality: 25, otd: 20, manpower: 15, newModel: 15 };

  const scorecardRows = useMemo(() => {
    return filteredVendors
      .map((v) => {
        const vShipments = shipments.filter((s) => s.vendorId === v.id);
        const otdScore =
          vShipments.length > 0
            ? Math.round(vShipments.reduce((acc, s) => acc + s.otdPct, 0) / vShipments.length)
            : Math.min(100, Math.round((v.actualOutput / Math.max(1, v.plannedOutput)) * 100));
        const qualityScore = Math.min(99, Math.max(45, Math.round(100 - v.defectRate * 12)));
        const manpowerScore = Math.min(
          100,
          Math.round((v.manpowerActual / Math.max(1, v.manpowerPlanned)) * 100)
        );
        const newModelScore = v.newModelProgress;
        const openNcrCount = ncrs.filter((n) => n.vendorId === v.id && n.status !== 'Closed').length;
        const openCriticalIssues = issues.filter(
          (i) => i.vendorId === v.id && i.status !== 'Đã giải quyết' && i.severity === 'Cao'
        ).length;
        const totalScore = Math.round(
          (v.oee * weights.oee +
            qualityScore * weights.quality +
            otdScore * weights.otd +
            manpowerScore * weights.manpower +
            newModelScore * weights.newModel) /
            100
        );
        const tier: 'A' | 'B' | 'C' = totalScore >= 87 ? 'A' : totalScore >= 76 ? 'B' : 'C';
        return {
          vendor: v,
          otdScore,
          qualityScore,
          manpowerScore,
          newModelScore,
          openNcrCount,
          openCriticalIssues,
          totalScore,
          tier,
        };
      })
      .sort((a, b) => b.totalScore - a.totalScore);
  }, [filteredVendors, shipments, ncrs, issues, weights]);

  const compChartData = filteredVendors.map((v) => ({
    vendor: v.shortCode || (v.id === 'HOJEONG VINA' ? 'HJVN' : v.id),
    Health: v.healthScore,
    OEE: v.oee,
    Quality: Math.min(99, Math.max(45, Math.round(100 - v.defectRate * 12))),
    Material: v.materialReadiness,
  }));

  const deptIssueCounts = ['Production', 'EQM', 'Quality', 'Manpower', 'Material', 'New Model'].map(
    (dept) => ({
      department: dept,
      open: filteredIssues.filter((i) => i.department === dept && i.status !== 'Đã giải quyết').length,
      resolved: filteredIssues.filter((i) => i.department === dept && i.status === 'Đã giải quyết').length,
    })
  );

  const deptPerformanceRows = useMemo(() => {
    const scopedEqm = activeScope === 'ALL' ? equipment : equipment.filter((e) => e.vendorId === activeScope);
    const scopedMats = activeScope === 'ALL' ? materials : materials.filter((m) => m.vendorId === activeScope);
    const scopedNms = activeScope === 'ALL' ? newModels : newModels.filter((nm) => nm.vendorId === activeScope);
    const scopedNcrs = activeScope === 'ALL' ? ncrs : ncrs.filter((n) => n.vendorId === activeScope);
    const totalPlannedMp = filteredVendors.reduce((s, v) => s + v.manpowerPlanned, 0);
    const totalActualMp = filteredVendors.reduce((s, v) => s + v.manpowerActual, 0);
    const eqmAvail =
      scopedEqm.length > 0
        ? Math.round(scopedEqm.reduce((s, e) => s + e.availabilityPct, 0) / scopedEqm.length)
        : 0;
    const avgDefect =
      filteredVendors.reduce((s, v) => s + v.defectRate, 0) / Math.max(1, filteredVendors.length);
    const avgQualityScore = Math.min(99, Math.max(45, Math.round(100 - avgDefect * 12)));
    const avgMaterial = Math.round(
      filteredVendors.reduce((s, v) => s + v.materialReadiness, 0) / Math.max(1, filteredVendors.length)
    );
    const avgNewModel = Math.round(
      filteredVendors.reduce((s, v) => s + v.newModelProgress, 0) / Math.max(1, filteredVendors.length)
    );

    return [
      {
        dept: 'Production' as const,
        score: avgOee,
        detail: `${filteredVendors.reduce((s, v) => s + v.actualOutput * rangeMultiplier, 0).toLocaleString()} / ${filteredVendors.reduce((s, v) => s + v.plannedOutput * rangeMultiplier, 0).toLocaleString()} pcs`,
        openIssues: filteredIssues.filter((i) => i.department === 'Production' && i.status !== 'Đã giải quyết').length,
      },
      {
        dept: 'EQM' as const,
        score: eqmAvail,
        detail: `${scopedEqm.filter((e) => e.status === 'Running').length}/${scopedEqm.length} Running (${scopedEqm.filter((e) => e.status === 'Breakdown').length} Breakdown)`,
        openIssues: filteredIssues.filter((i) => i.department === 'EQM' && i.status !== 'Đã giải quyết').length,
      },
      {
        dept: 'Quality' as const,
        score: avgQualityScore,
        detail: `Avg Defect ${avgDefect.toFixed(2)}% · ${scopedNcrs.filter((n) => n.status !== 'Closed').length} open NCR`,
        openIssues: filteredIssues.filter((i) => i.department === 'Quality' && i.status !== 'Đã giải quyết').length,
      },
      {
        dept: 'Manpower' as const,
        score: totalPlannedMp > 0 ? Math.min(100, Math.round((totalActualMp / totalPlannedMp) * 100)) : 0,
        detail: `${totalActualMp.toLocaleString()}/${totalPlannedMp.toLocaleString()} HC`,
        openIssues: filteredIssues.filter((i) => i.department === 'Manpower' && i.status !== 'Đã giải quyết').length,
      },
      {
        dept: 'Material' as const,
        score: avgMaterial,
        detail: `${scopedMats.filter((m) => m.shortageQty > 0).length} SKU thiếu vật tư`,
        openIssues: filteredIssues.filter((i) => i.department === 'Material' && i.status !== 'Đã giải quyết').length,
      },
      {
        dept: 'New Model' as const,
        score: avgNewModel,
        detail: `${scopedNms.filter((nm) => nm.overallStatus === 'On Schedule' || nm.overallStatus === 'Completed').length}/${scopedNms.length} đúng tiến độ`,
        openIssues: filteredIssues.filter((i) => i.department === 'New Model' && i.status !== 'Đã giải quyết').length,
      },
    ];
  }, [activeScope, equipment, materials, newModels, ncrs, filteredVendors, filteredIssues, avgOee, rangeMultiplier]);

  return (
    <div className="space-y-5">
      <DepartmentHeader
        editionTitle={isKo ? '보고서 및 경영 분석' : 'REPORTS & EXECUTIVE ANALYSIS'}
        headline={
          isKo
            ? 'EXECUTIVE REPORTS – 통합 경영 분석 보고서'
            : 'EXECUTIVE REPORTS – BÁO CÁO ĐIỀU HÀNH TỔNG HỢP'
        }
        subtitle={
          isKo
            ? `일일·주간·월간 리포트, ${vendors.length}개 벤더 성과 비교 및 PDF/Excel 내보내기 (DEMO DATA).`
            : `Tổng hợp báo cáo Ngày / Tuần / Tháng, so sánh ${vendors.length} Vendor, hiệu suất 6 phòng ban và xuất bản in PDF / Excel (DEMO DATA).`
        }
        subTabs={REPORT_TABS}
        activeSubTab={subTab}
        onSubTabChange={setSubTab}
        rightActions={
          <div className="no-print flex flex-wrap items-center gap-2">
            {canDispatchDigest && (
              <button
                type="button"
                onClick={async () => {
                  const log = await dispatchOutboundAlert(
                    'Email Digest',
                    `Executive Report (${rangeLabel}) — Avg Health ${avgHealth}%`,
                    activeScope,
                    `${filteredVendors.length} vendors · ${filteredIssues.filter((i) => i.status !== 'Đã giải quyết').length} open issues`
                  );
                  setExportNotice(
                    isKo
                      ? `[${log.channel}] 경영 보고서 발송 완료 (${log.status})`
                      : `Đã phát hành Executive Digest qua [${log.channel}] (${log.status})!`
                  );
                  setTimeout(() => setExportNotice(null), 3500);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#1E3A5F] text-white text-xs font-semibold hover:bg-[#0B192C] cursor-pointer"
              >
                <Send className="w-3.5 h-3.5 text-[#FDE68A]" />
                {isKo ? 'Digest 발송' : 'Gửi Digest'}
              </button>
            )}
            <button
              type="button"
              onClick={exportExcel}
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#15803D] text-white text-xs font-semibold hover:bg-[#166534] cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              {isKo ? 'Excel 내보내기' : 'Xuất Excel (.xls)'}
            </button>
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#0B192C] text-white text-xs font-semibold hover:bg-[#1E3A5F] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </button>
            {canExportAudit && (
              <button
                type="button"
                onClick={exportAuditCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1 border border-[#0B192C] bg-white text-[#0B192C] text-xs font-semibold hover:bg-[#F2EDE1] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                {isKo ? '감사 로그 CSV' : 'Audit Log (.csv)'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setBilingualPrint((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold border cursor-pointer ${
                bilingualPrint
                  ? 'bg-[#0B192C] text-white border-[#0B192C]'
                  : 'bg-white text-[#0B192C] border-[#0B192C] hover:bg-[#F2EDE1]'
              }`}
            >
              <Languages className="w-3.5 h-3.5" />
              {isKo ? '한·베 병렬 인쇄 (VI|KO)' : 'Bản in Song ngữ (VI | KO)'}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#B91C1C] text-white text-xs font-semibold hover:bg-[#991B1B] cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              {isKo ? 'PDF / 인쇄' : 'Xuất PDF / In'}
            </button>
          </div>
        }
      />

      {exportNotice && (
        <div className="no-print bg-[#DCFCE7] border border-[#BBF7D0] text-[#15803D] px-4 py-2 text-xs font-semibold">
          {exportNotice}
        </div>
      )}

      {bilingualPrint ? (
        <div className="bg-white border-2 border-[#14181F] p-5 space-y-6">
          {/* Bilingual Masthead */}
          <div className="border-b-2 border-[#14181F] pb-3 flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#475569]">
                OUTSOURCING OPERATIONS · VENDOR 360° BILINGUAL EXECUTIVE EDITION
              </div>
              <h2 className="font-serif-editorial text-2xl font-black text-[#14181F] mt-0.5">
                BÁO CÁO GIAO BAN SONG NGỮ (VI | KO) — 한·베 병렬 일일 경영 브리핑
              </h2>
              <div className="text-xs font-mono-data text-[#475569] mt-1">
                {REPORT_TABS.find((t) => t.id === subTab)?.label} · {rangeLabel} · Scope: {activeScope} · DEMO DATA
              </div>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#B91C1C] text-white text-xs font-bold hover:bg-[#991B1B] cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              {isKo ? '인쇄 / PDF 저장' : 'In / Lưu PDF Song ngữ'}
            </button>
          </div>

          {/* Bilingual Scorecard */}
          <div className="print-avoid-break">
            <h3 className="font-serif-editorial text-sm font-bold uppercase tracking-wider text-[#0B192C] border-b border-[#14181F] pb-1.5 mb-2">
              1. Bảng Tổng hợp {filteredVendors.length} Vendor / {filteredVendors.length}개 벤더 운영 스코어카드 ({avgHealth}% Avg Health · {avgOee}% Avg OEE)
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-[11px] border border-[#D4CCB8]">
                <thead>
                  <tr className="bg-[#FAF7F0] border-b border-[#D4CCB8] text-[#334155]">
                    <th className="py-1.5 px-2 text-left">Vendor</th>
                    <th className="py-1.5 px-2 text-right">Health</th>
                    <th className="py-1.5 px-2 text-left">Trạng thái / 상태</th>
                    <th className="py-1.5 px-2 text-right">OEE</th>
                    <th className="py-1.5 px-2 text-right">Defect %</th>
                    <th className="py-1.5 px-2 text-right">Nhân lực / 인력</th>
                    <th className="py-1.5 px-2 text-right">Vật tư / 자재</th>
                    <th className="py-1.5 px-2 text-right">Model mới / 신모델</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5DEC9]">
                  {filteredVendors.map((v) => (
                    <tr key={v.id}>
                      <td className="py-1.5 px-2 font-bold">{v.id}</td>
                      <td className="py-1.5 px-2 text-right font-mono-data font-bold">{v.healthScore}%</td>
                      <td className="py-1.5 px-2 font-semibold">
                        {v.status} / {trStatus(v.status, 'ko')}
                      </td>
                      <td className="py-1.5 px-2 text-right font-mono-data">{v.oee}%</td>
                      <td className="py-1.5 px-2 text-right font-mono-data">{v.defectRate.toFixed(2)}%</td>
                      <td className="py-1.5 px-2 text-right font-mono-data">
                        {v.manpowerActual}/{v.manpowerPlanned}
                      </td>
                      <td className="py-1.5 px-2 text-right font-mono-data">{v.materialReadiness}%</td>
                      <td className="py-1.5 px-2 text-right font-mono-data">{v.newModelProgress}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Side-by-Side Open Issues (VI | KO) */}
          <div className="space-y-3">
            <h3 className="font-serif-editorial text-sm font-bold uppercase tracking-wider text-[#0B192C] border-b border-[#14181F] pb-1.5">
              2. Vấn đề Trọng tâm & Hành động Khắc phục / 주요 미결 이슈 및 시정 조치 (VI | KO)
            </h3>
            <div className="grid grid-cols-2 gap-4 text-[11px] font-bold uppercase tracking-wider text-[#475569] border-b border-[#E5DEC9] pb-1">
              <div>TIẾNG VIỆT (VIETNAMESE)</div>
              <div>한국어 (KOREAN)</div>
            </div>
            <div className="divide-y divide-[#D4CCB8]">
              {filteredIssues
                .filter((i) => i.status !== 'Đã giải quyết')
                .slice(0, 6)
                .map((raw) => {
                  const vi = trIssue(raw, 'vi');
                  const ko = trIssue(raw, 'ko');
                  return (
                    <div
                      key={raw.id}
                      className="py-3 grid grid-cols-1 md:grid-cols-2 print:grid-cols-2 gap-4 print-avoid-break text-xs"
                    >
                      <div className="md:border-r md:border-[#E5DEC9] md:pr-4 print:border-r print:border-[#E5DEC9] print:pr-4 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-data font-bold text-[#0B192C]">
                            {vi.id} · {vi.vendorId} · {DEPT_LABELS_I18N.vi[vi.department]}
                          </span>
                          <SeverityStamp severity={vi.severity} />
                        </div>
                        <div className="font-bold text-[#14181F]">{vi.title}</div>
                        <div className="text-[#475569] text-[11px]">
                          <strong>Nguyên nhân:</strong> {vi.rootCause}
                        </div>
                        <div className="text-[#15803D] text-[11px]">
                          <strong>Hành động:</strong> {vi.action} ({vi.owner} · {vi.deadline})
                        </div>
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-data font-bold text-[#B91C1C]">
                            {ko.id} · {ko.vendorId} · {DEPT_LABELS_I18N.ko[ko.department]}
                          </span>
                          <span className="font-mono-data text-[10px] text-[#64748B]">
                            기한 {ko.deadline}
                          </span>
                        </div>
                        <div className="font-bold text-[#14181F]">{ko.title}</div>
                        <div className="text-[#475569] text-[11px]">
                          <strong>원인:</strong> {ko.rootCause}
                        </div>
                        <div className="text-[#0B192C] text-[11px]">
                          <strong>조치:</strong> {ko.action} ({ko.owner})
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Side-by-Side Top News Dispatches (VI | KO) */}
          <div className="space-y-3">
            <h3 className="font-serif-editorial text-sm font-bold uppercase tracking-wider text-[#0B192C] border-b border-[#14181F] pb-1.5">
              3. Điểm tin VENDOR DAILY / VENDOR DAILY 주요 단신 (VI | KO)
            </h3>
            <div className="divide-y divide-[#D4CCB8]">
              {filteredArticles
                .filter((a) => (a.publishStatus ?? 'Published') === 'Published')
                .slice(0, 4)
                .map((raw) => {
                  const vi = trArticle(raw, 'vi');
                  const ko = trArticle(raw, 'ko');
                  return (
                    <div
                      key={raw.id}
                      className="py-2.5 grid grid-cols-1 md:grid-cols-2 print:grid-cols-2 gap-4 print-avoid-break text-xs"
                    >
                      <div className="md:border-r md:border-[#E5DEC9] md:pr-4 print:border-r print:border-[#E5DEC9] print:pr-4">
                        <div className="text-[10px] font-mono-data uppercase text-[#64748B]">
                          [{vi.vendorId}] {vi.category}
                        </div>
                        <div className="font-serif-editorial font-bold text-[#14181F] mt-0.5">
                          {vi.headline}
                        </div>
                        <p className="text-[11px] text-[#475569] mt-0.5">{vi.summary}</p>
                      </div>
                      <div>
                        <div className="text-[10px] font-mono-data uppercase text-[#64748B]">
                          [{ko.vendorId}] {ko.date}
                        </div>
                        <div className="font-serif-editorial font-bold text-[#14181F] mt-0.5">
                          {ko.headline}
                        </div>
                        <p className="text-[11px] text-[#475569] mt-0.5">{ko.summary}</p>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Side-by-Side Kaizen & Best Practice Highlights (VI | KO) */}
          <div className="space-y-3">
            <h3 className="font-serif-editorial text-sm font-bold uppercase tracking-wider text-[#0B192C] border-b border-[#14181F] pb-1.5">
              4. Tổng hợp Cải tiến Kaizen & Best Practice / 카이젠 개선 및 우수사례 확산 현황 (${totalKaizenMonthlySavings.toLocaleString()} USD/tháng · ${certifiedBestPracticesCount} BP)
            </h3>
            <div className="divide-y divide-[#D4CCB8]">
              {filteredKaizens.slice(0, 5).map((raw) => {
                const vi = trKaizen(raw, 'vi');
                const ko = trKaizen(raw, 'ko');
                const scoreSum = raw.scores.totalScore;
                return (
                  <div
                    key={raw.id}
                    className="py-2.5 grid grid-cols-1 md:grid-cols-2 print:grid-cols-2 gap-4 print-avoid-break text-xs"
                  >
                    <div className="md:border-r md:border-[#E5DEC9] md:pr-4 print:border-r print:border-[#E5DEC9] print:pr-4 space-y-0.5">
                      <div className="text-[10px] font-mono-data uppercase text-[#0B192C] font-bold">
                        {vi.id} · {vi.vendorId} · {vi.lineCode} · {scoreSum}/100 {vi.isBestPractice ? '· ★ Best Practice' : ''}
                      </div>
                      <div className="font-bold text-[#14181F]">{vi.title}</div>
                      <div className="text-[11px] text-[#475569] font-mono-data">
                        Before: {vi.beforeValue} → After: {vi.afterValue} {vi.metricUnit} · Tiết kiệm ${vi.monthlySavingsUsd.toLocaleString()}/tháng
                      </div>
                    </div>
                    <div className="space-y-0.5">
                      <div className="text-[10px] font-mono-data uppercase text-[#15803D] font-bold">
                        {ko.id} · {ko.stage} · {ko.owner}
                      </div>
                      <div className="font-bold text-[#14181F]">{ko.title}</div>
                      <div className="text-[11px] text-[#475569] font-mono-data">
                        개선 전 {ko.beforeValue} → 후 {ko.afterValue} {ko.metricUnit} · 월 ${ko.monthlySavingsUsd.toLocaleString()} 절감
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <>

      {subTab === 'scorecard' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#D4CCB8] p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Award className="w-5 h-5 text-[#B91C1C] shrink-0 mt-0.5" />
              <div>
                <h3 className="font-serif-editorial text-lg font-bold text-[#14181F]">
                  {isKo
                    ? 'QBR 월간·분기 벤더 종합 스코어카드 & SLA 등급 평가'
                    : 'VENDOR SCORECARD & XẾP HẠNG SLA ĐỊNH KỲ (QBR)'}
                </h3>
                <p className="text-xs text-[#475569] mt-0.5">
                  {isKo
                    ? `가중치 기준: OEE ${weights.oee}% · 품질 ${weights.quality}% · OTD 출하 ${weights.otd}% · 인력 ${weights.manpower}% · 신모델 ${weights.newModel}%`
                    : `Trọng số đánh giá: OEE ${weights.oee}% · Chất lượng ${weights.quality}% · Giao hàng OTD ${weights.otd}% · Nhân lực ${weights.manpower}% · Model mới ${weights.newModel}%`}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              {(
                [
                  { id: 'standard', label: isKo ? '표준 QBR' : 'Chuẩn QBR' },
                  { id: 'delivery', label: isKo ? '납기 OTD 우선 (35%)' : 'Ưu tiên OTD (35%)' },
                  { id: 'quality', label: isKo ? '품질 Zero-Defect (35%)' : 'Ưu tiên Chất lượng (35%)' },
                ] as const
              ).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setWeightPreset(preset.id)}
                  className={`px-3 py-1.5 font-semibold border cursor-pointer ${
                    weightPreset === preset.id
                      ? 'bg-[#0B192C] text-white border-[#0B192C]'
                      : 'bg-[#FAF7F0] text-[#14181F] border-[#D4CCB8] hover:border-[#0B192C]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {(['A', 'B', 'C'] as const).map((tierKey) => {
              const list = scorecardRows.filter((r) => r.tier === tierKey);
              return (
                <div key={tierKey} className="bg-white border border-[#D4CCB8] p-3.5 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold uppercase tracking-wider text-[#0B192C]">
                      Tier {tierKey} {tierKey === 'A' ? '(≥ 87)' : tierKey === 'B' ? '(76–86)' : '(< 76)'}
                    </span>
                    <span
                      className={`px-2 py-0.5 font-mono-data font-bold ${
                        tierKey === 'A'
                          ? 'bg-[#DCFCE7] text-[#15803D]'
                          : tierKey === 'B'
                            ? 'bg-[#FEF3C7] text-[#B45309]'
                            : 'bg-[#FEE2E2] text-[#B91C1C]'
                      }`}
                    >
                      {list.length} {isKo ? '개사' : 'Vendor'}
                    </span>
                  </div>
                  <div className="text-[#475569]">
                    {tierKey === 'A'
                      ? isKo
                        ? '신규 물량(+15%) 우선 배정 및 우수 협력사 포상 대상'
                        : 'Ưu tiên tăng +15% sản lượng PO & thưởng đối tác chiến lược'
                      : tierKey === 'B'
                        ? isKo
                          ? '현행 물량 유지, 병목 공정 주간 점검'
                          : 'Duy trì phân bổ PO hiện tại, rà soát điểm nghẽn hàng tuần'
                        : isKo
                          ? '신규 PO 동결 권고 — 긴급 CAPA 개선 회의 소집'
                          : 'Khuyến nghị tạm dừng tăng PO — Họp CAPA khắc phục SLA khẩn'}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="bg-white border border-[#D4CCB8]">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                    <th className="py-2 px-3 text-left">{isKo ? '순위' : 'Hạng'}</th>
                    <th className="py-2 px-3 text-left">Vendor</th>
                    <th className="py-2 px-3 text-center">Tier</th>
                    <th className="py-2 px-3 text-right">{isKo ? '종합 점수' : 'Điểm QBR'}</th>
                    <th className="py-2 px-3 text-right">OEE ({weights.oee}%)</th>
                    <th className="py-2 px-3 text-right">{isKo ? '품질' : 'CL'} ({weights.quality}%)</th>
                    <th className="py-2 px-3 text-right">OTD ({weights.otd}%)</th>
                    <th className="py-2 px-3 text-right">{isKo ? '인력' : 'NL'} ({weights.manpower}%)</th>
                    <th className="py-2 px-3 text-right">{isKo ? '신모델' : 'NM'} ({weights.newModel}%)</th>
                    <th className="py-2 px-3 text-left">{isKo ? 'PO 배정 권고' : 'Khuyến nghị điều phối PO'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5DEC9]">
                  {scorecardRows.map((row, idx) => (
                    <tr
                      key={row.vendor.id}
                      onClick={() => setInspectVendorId(row.vendor.id)}
                      className="hover:bg-[#FAF7F0] cursor-pointer"
                    >
                      <td className="py-2.5 px-3 font-mono-data font-bold text-[#64748B]">#{idx + 1}</td>
                      <td className="py-2.5 px-3 font-bold text-[#0B192C]">{row.vendor.id}</td>
                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`px-2 py-0.5 text-[10px] font-bold uppercase ${
                            row.tier === 'A'
                              ? 'bg-[#DCFCE7] text-[#15803D]'
                              : row.tier === 'B'
                                ? 'bg-[#FEF3C7] text-[#B45309]'
                                : 'bg-[#FEE2E2] text-[#B91C1C]'
                          }`}
                        >
                          TIER {row.tier}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-data font-black text-sm text-[#14181F]">
                        {row.totalScore}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-data">{row.vendor.oee}%</td>
                      <td className="py-2.5 px-3 text-right font-mono-data">{row.qualityScore}%</td>
                      <td className="py-2.5 px-3 text-right font-mono-data">{row.otdScore}%</td>
                      <td className="py-2.5 px-3 text-right font-mono-data">{row.manpowerScore}%</td>
                      <td className="py-2.5 px-3 text-right font-mono-data">{row.newModelScore}%</td>
                      <td className="py-2.5 px-3 text-[#475569]">
                        {row.tier === 'A'
                          ? isKo
                            ? '+15% 물량 배정 적합'
                            : 'Tăng +15% đơn hàng mới'
                          : row.tier === 'B'
                            ? isKo
                              ? `유지 (NCR ${row.openNcrCount}건 추적)`
                              : `Giữ mức ổn định (${row.openNcrCount} NCR mở)`
                            : isKo
                              ? `CAPA 시정 필수 (긴급 ${row.openCriticalIssues}건)`
                              : `Yêu cầu CAPA khẩn (${row.openCriticalIssues} sự cố Cao)`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <KpiEditorialBox
          label={isKo ? '보고서 유형' : 'Loại báo cáo'}
          value={REPORT_TABS.find((t) => t.id === subTab)?.label || ''}
          sublabel={rangeLabel}
        />
        <KpiEditorialBox label={isKo ? '대상 벤더 수' : 'Vendor trong phạm vi'} value={filteredVendors.length} sublabel="DEMO DATA" />
        <KpiEditorialBox
          label={isKo ? '그룹 평균 건강도' : 'Health TB Group'}
          value={`${Math.round(
            filteredVendors.reduce((a, v) => a + v.healthScore, 0) /
              Math.max(1, filteredVendors.length)
          )}%`}
          tone="good"
        />
        <KpiEditorialBox
          label={isKo ? '미결 이슈' : 'Vấn đề đang theo dõi'}
          value={filteredIssues.filter((i) => i.status !== 'Đã giải quyết').length}
          tone="warn"
        />
        <KpiEditorialBox
          label={isKo ? '카이젠 월 절감액' : 'Tiết kiệm Kaizen/tháng'}
          value={`$${totalKaizenMonthlySavings.toLocaleString()}`}
          sublabel={`${filteredKaizens.length} ${isKo ? '제안' : 'đề xuất'} · ${certifiedBestPracticesCount} BP`}
          tone="good"
        />
      </div>

      {subTab === 'dept-perf' && (
        <div className="bg-white border border-[#D4CCB8] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5DEC9] pb-2">
            <h3 className="font-serif-editorial text-base font-bold text-[#14181F]">
              {isKo
                ? `6개 부서 성과 분석 (${activeScope} · ${rangeLabel})`
                : `Hiệu suất 6 Phòng ban (${activeScope} · ${rangeLabel})`}
            </h3>
            <span className="text-[11px] font-mono-data text-[#64748B]">
              {isKo ? '실시간 데이터 집계' : 'Tổng hợp dữ liệu trực tiếp'}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {deptPerformanceRows.map((d) => (
              <div key={d.dept} className="bg-[#FAF7F0] border border-[#D4CCB8] p-3 space-y-1">
                <div className="text-[11px] font-bold uppercase text-[#0B192C]">
                  {DEPT_LABELS_I18N[language][d.dept]}
                </div>
                <div
                  className={`text-xl font-black font-mono-data ${
                    d.score >= 88
                      ? 'text-[#15803D]'
                      : d.score >= 75
                        ? 'text-[#B45309]'
                        : 'text-[#B91C1C]'
                  }`}
                >
                  {d.score}%
                </div>
                <div className="text-[11px] text-[#475569] leading-snug">{d.detail}</div>
                <div className="text-[10px] font-mono-data text-[#B91C1C]">
                  {d.openIssues} {isKo ? '미결 이슈' : 'vấn đề mở'}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-[#D4CCB8] p-4">
          <h3 className="font-serif-editorial text-base font-bold mb-3">
            {subTab === 'dept-perf'
              ? isKo
                ? '부서별 달성률 (%)'
                : 'Chỉ số Hiệu suất theo Bộ phận (%)'
              : isKo
                ? `${filteredVendors.length}개 벤더 종합 지표 비교 (%)`
                : `So sánh Chỉ số Tổng hợp (${filteredVendors.length} Vendor) (%)`}
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              {subTab === 'dept-perf' ? (
                <BarChart data={deptPerformanceRows.map((d) => ({ dept: DEPT_LABELS_I18N[language][d.dept], Score: d.score }))}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5DEC9" />
                  <XAxis dataKey="dept" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="Score" name={isKo ? '달성률 %' : 'Hiệu suất %'} fill="#0B192C" />
                </BarChart>
              ) : (
                <BarChart data={compChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5DEC9" />
                  <XAxis dataKey="vendor" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="Health" fill="#15803D" />
                  <Bar dataKey="OEE" fill="#0B192C" />
                  {subTab === 'vendor-comp' && <Bar dataKey="Quality" fill="#B91C1C" />}
                  <Bar dataKey="Material" fill="#D97706" />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-[#D4CCB8] p-4">
          <h3 className="font-serif-editorial text-base font-bold mb-3">
            {subTab === 'issue-analysis' || subTab === 'dept-perf'
              ? isKo
                ? '부서별 이슈 현황 분석'
                : 'Phân tích Vấn đề theo Bộ phận'
              : isKo
                ? `KPI 추이 — ${rangeLabel} (Health & OEE %)`
                : `Xu hướng KPI — ${rangeLabel} (Health & OEE %)`}
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              {subTab === 'issue-analysis' || subTab === 'dept-perf' ? (
                <BarChart data={deptIssueCounts}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5DEC9" />
                  <XAxis dataKey="department" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="open" name={isKo ? '미해결' : 'Đang mở'} fill="#B91C1C" />
                  <Bar dataKey="resolved" name={isKo ? '해결됨' : 'Đã xử lý'} fill="#15803D" />
                </BarChart>
              ) : (
                <LineChart data={rangeTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5DEC9" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis domain={[60, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="health" name="Group Health %" stroke="#15803D" strokeWidth={2.5} />
                  <Line type="monotone" dataKey="oee" name="OEE %" stroke="#0B192C" strokeWidth={2} />
                </LineChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#D4CCB8]">
        <div className="px-4 py-3 bg-[#F2EDE1] border-b border-[#D4CCB8] flex items-center justify-between">
          <h3 className="font-serif-editorial text-base font-bold">
            {isKo ? `${filteredVendors.length}개 벤더 경영 스코어카드` : `Bảng Tổng hợp Điều hành ${filteredVendors.length} Vendor`} (
            {REPORT_TABS.find((t) => t.id === subTab)?.label})
          </h3>
          <span className="text-[11px] font-mono-data text-[#64748B]">DEMO DATA · {rangeLabel}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                <th className="py-2 px-3 text-left">Vendor</th>
                <th className="py-2 px-3 text-right">Health</th>
                <th className="py-2 px-3 text-left">{isKo ? '상태' : 'Trạng thái'}</th>
                <th className="py-2 px-3 text-right">OEE %</th>
                <th className="py-2 px-3 text-right">{isKo ? '생산량 (실적/계획)' : 'Sản lượng (Thực tế/KH)'}</th>
                <th className="py-2 px-3 text-right">{isKo ? '불량률 %' : 'Defect %'}</th>
                <th className="py-2 px-3 text-right">{isKo ? '인력' : 'Nhân lực'}</th>
                <th className="py-2 px-3 text-right">{isKo ? '자재 %' : 'Vật tư %'}</th>
                <th className="py-2 px-3 text-right">{isKo ? '신모델 %' : 'Model mới %'}</th>
                <th className="py-2 px-3 text-right">{isKo ? '카이젠 절감' : 'Kaizen ($/tháng)'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5DEC9]">
              {filteredVendors.map((v) => {
                const vKaizens = kaizens.filter((k) => k.vendorId === v.id);
                const vSavings = vKaizens.reduce((s, k) => s + k.monthlySavingsUsd, 0);
                return (
                <tr key={v.id} className="hover:bg-[#FAF7F0]">
                  <td className="py-2.5 px-3 font-bold">{v.id}</td>
                  <td className="py-2.5 px-3 text-right font-mono-data font-bold">{v.healthScore}%</td>
                  <td className="py-2.5 px-3">
                    <StatusLabel status={v.status} />
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono-data">{v.oee}%</td>
                  <td className="py-2.5 px-3 text-right font-mono-data">
                    {(v.actualOutput * rangeMultiplier).toLocaleString()} /{' '}
                    {(v.plannedOutput * rangeMultiplier).toLocaleString()}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono-data">{v.defectRate.toFixed(2)}%</td>
                  <td className="py-2.5 px-3 text-right font-mono-data">
                    {v.manpowerActual}/{v.manpowerPlanned}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono-data">{v.materialReadiness}%</td>
                  <td className="py-2.5 px-3 text-right font-mono-data">{v.newModelProgress}%</td>
                  <td className="py-2.5 px-3 text-right font-mono-data font-bold text-[#15803D]">
                    ${vSavings.toLocaleString()} <span className="text-[#64748B] font-normal">({vKaizens.length})</span>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
        </>
      )}
    </div>
  );
};
