import React, { useState } from 'react';
import { Download, FileSpreadsheet, Languages, Printer, Send } from 'lucide-react';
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
import { DEPT_LABELS_I18N, trArticle, trIssue, trStatus } from '../i18n/translations';

export const ReportsPage: React.FC = () => {
  const { vendors, issues, articles, selectedVendorFilter, dateRange, dispatchOutboundAlert, language } =
    usePlatform();
  const isKo = language === 'ko';

  const REPORT_TABS = [
    { id: 'daily', label: isKo ? '일일 보고서' : 'Daily Report' },
    { id: 'weekly', label: isKo ? '주간 보고서' : 'Weekly Report' },
    { id: 'monthly', label: isKo ? '월간 보고서' : 'Monthly Report' },
    { id: 'vendor-comp', label: isKo ? '벤더 비교' : 'Vendor Comparison' },
    { id: 'dept-perf', label: isKo ? '부서 성과' : 'Department Performance' },
    { id: 'kpi-trends', label: isKo ? 'KPI 추이' : 'KPI Trends' },
    { id: 'issue-analysis', label: isKo ? '이슈 분석' : 'Issue Analysis' },
  ];

  const [subTab, setSubTab] = useState('daily');
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [bilingualPrint, setBilingualPrint] = useState(false);

  const filteredVendors =
    selectedVendorFilter === 'ALL'
      ? vendors
      : vendors.filter((v) => v.id === selectedVendorFilter);
  const filteredIssues =
    selectedVendorFilter === 'ALL'
      ? issues
      : issues.filter((i) => i.vendorId === selectedVendorFilter);
  const rangeMultiplier = getDateRangeMultiplier(dateRange);
  const rangeLabel = getDateRangeLabel(dateRange, isKo);
  const avgHealth = Math.round(
    filteredVendors.reduce((a, v) => a + v.healthScore, 0) / Math.max(1, filteredVendors.length)
  );
  const avgOee = Math.round(
    filteredVendors.reduce((a, v) => a + v.oee, 0) / Math.max(1, filteredVendors.length)
  );
  const rangeTrend = getTrendSeriesByRange(dateRange, avgHealth, avgOee, isKo);

  const exportExcel = () => {
    const rowsXml = filteredVendors
      .map(
        (v) => `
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
      </Row>`
      )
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
    ].join(',');
    const lines = filteredVendors.map((v) =>
      [
        `"${v.id}"`,
        v.healthScore,
        `"${v.status}"`,
        v.oee,
        v.plannedOutput,
        v.actualOutput,
        v.defectRate,
        v.ppm,
        v.manpowerActual,
        v.manpowerPlanned,
        v.materialReadiness,
        v.newModelProgress,
      ].join(',')
    );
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

  const compChartData = filteredVendors.map((v) => ({
    vendor: v.id === 'HOJEONG VINA' ? 'HJVN' : v.id,
    Health: v.healthScore,
    OEE: v.oee,
    Material: v.materialReadiness,
  }));

  const deptIssueCounts = ['Production', 'EQM', 'Quality', 'Manpower', 'Material', 'New Model'].map(
    (dept) => ({
      department: dept,
      open: filteredIssues.filter((i) => i.department === dept && i.status !== 'Đã giải quyết').length,
      resolved: filteredIssues.filter((i) => i.department === dept && i.status === 'Đã giải quyết').length,
    })
  );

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
            ? '일일·주간·월간 리포트, 7개 벤더 성과 비교 및 PDF/Excel 내보내기 (DEMO DATA).'
            : 'Tổng hợp báo cáo Ngày / Tuần / Tháng, so sánh 7 Vendor, hiệu suất 6 phòng ban và xuất bản in PDF / Excel (DEMO DATA).'
        }
        subTabs={REPORT_TABS}
        activeSubTab={subTab}
        onSubTabChange={setSubTab}
        rightActions={
          <div className="no-print flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={async () => {
                const log = await dispatchOutboundAlert(
                  'Email Digest',
                  `Executive Report (${rangeLabel}) — Avg Health ${avgHealth}%`,
                  selectedVendorFilter,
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
                {REPORT_TABS.find((t) => t.id === subTab)?.label} · {rangeLabel} · Scope: {selectedVendorFilter} · DEMO DATA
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
              1. Bảng Tổng hợp 7 Vendor / 7개 벤더 운영 스코어카드 ({avgHealth}% Avg Health · {avgOee}% Avg OEE)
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
              {articles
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
        </div>
      ) : (
        <>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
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
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-[#D4CCB8] p-4">
          <h3 className="font-serif-editorial text-base font-bold mb-3">
            {isKo ? '7개 벤더 종합 지표 비교 (%)' : 'So sánh Chỉ số Tổng hợp across 7 Vendors (%)'}
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={compChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5DEC9" />
                <XAxis dataKey="vendor" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Health" fill="#15803D" />
                <Bar dataKey="OEE" fill="#0B192C" />
                <Bar dataKey="Material" fill="#D97706" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-[#D4CCB8] p-4">
          <h3 className="font-serif-editorial text-base font-bold mb-3">
            {subTab === 'issue-analysis'
              ? isKo
                ? '부서별 이슈 현황 분석'
                : 'Phân tích Vấn đề theo Bộ phận'
              : isKo
                ? '최근 5주 KPI 추이 (Health & OEE %)'
                : 'Xu hướng KPI 5 tuần (Health & OEE %)'}
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              {subTab === 'issue-analysis' ? (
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
            {isKo ? '7개 벤더 경영 스코어카드' : 'Bảng Tổng hợp Điều hành 7 Vendor'} (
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
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5DEC9]">
              {filteredVendors.map((v) => (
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
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
        </>
      )}
    </div>
  );
};
