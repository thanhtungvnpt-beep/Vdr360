import React, { useState } from 'react';
import { Download, FileSpreadsheet, Printer, Send } from 'lucide-react';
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
  StatusLabel,
} from '../components/EditorialPrimitives';
import {
  getDateRangeLabel,
  getDateRangeMultiplier,
  getTrendSeriesByRange,
} from '../utils/kpiRollup';

export const ReportsPage: React.FC = () => {
  const { vendors, issues, selectedVendorFilter, dateRange, dispatchOutboundAlert, language } =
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
        <div className="bg-[#DCFCE7] border border-[#BBF7D0] text-[#15803D] px-4 py-2 text-xs font-semibold">
          {exportNotice}
        </div>
      )}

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
    </div>
  );
};
