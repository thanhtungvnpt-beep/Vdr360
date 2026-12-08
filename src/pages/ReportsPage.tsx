import React, { useState } from 'react';
import { Download, FileSpreadsheet, Printer } from 'lucide-react';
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
import { WEEKLY_HEALTH_TREND } from '../data/demoData';
import {
  DepartmentHeader,
  KpiEditorialBox,
  StatusLabel,
} from '../components/EditorialPrimitives';

const REPORT_TABS = [
  { id: 'daily', label: 'Daily Report' },
  { id: 'weekly', label: 'Weekly Report' },
  { id: 'monthly', label: 'Monthly Report' },
  { id: 'vendor-comp', label: 'Vendor Comparison' },
  { id: 'dept-perf', label: 'Department Performance' },
  { id: 'kpi-trends', label: 'KPI Trends' },
  { id: 'issue-analysis', label: 'Issue Analysis' },
];

export const ReportsPage: React.FC = () => {
  const { vendors, issues, selectedVendorFilter } = usePlatform();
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

  const exportExcel = () => {
    // Generate valid Excel-compatible SpreadsheetML (.xls) XML so Excel opens it cleanly with UTF-8 Vietnamese support
    const rowsXml = filteredVendors
      .map(
        (v) => `
      <Row>
        <Cell><Data ss:Type="String">${v.id}</Data></Cell>
        <Cell><Data ss:Type="String">${v.name}</Data></Cell>
        <Cell><Data ss:Type="Number">${v.healthScore}</Data></Cell>
        <Cell><Data ss:Type="String">${v.status}</Data></Cell>
        <Cell><Data ss:Type="Number">${v.oee}</Data></Cell>
        <Cell><Data ss:Type="Number">${v.plannedOutput}</Data></Cell>
        <Cell><Data ss:Type="Number">${v.actualOutput}</Data></Cell>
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
    setExportNotice(`Đã xuất tệp Excel (${a.download}) thành công!`);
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
    setExportNotice(`Đã xuất tệp CSV (${a.download}) thành công!`);
    setTimeout(() => setExportNotice(null), 3500);
  };

  const exportPdfPrint = () => {
    window.print();
  };

  const compChartData = filteredVendors.map((v) => ({
    vendor: v.id === 'HOJEONG VINA' ? 'HJVN' : v.id,
    Health: v.healthScore,
    OEE: v.oee,
    Material: v.materialReadiness,
    NewModel: v.newModelProgress,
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
        editionTitle="REPORTS & EXECUTIVE ANALYSIS"
        headline="EXECUTIVE REPORTS – BÁO CÁO ĐIỀU HÀNH TỔNG HỢP"
        subtitle="Tổng hợp báo cáo Ngày / Tuần / Tháng, so sánh 7 Vendor, hiệu suất 6 phòng ban và xuất bản in PDF / Excel (DEMO DATA)."
        subTabs={REPORT_TABS}
        activeSubTab={subTab}
        onSubTabChange={setSubTab}
        rightActions={
          <div className="no-print flex items-center gap-2">
            <button
              type="button"
              onClick={exportExcel}
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#15803D] text-white text-xs font-semibold hover:bg-[#166534] cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Xuất Excel (.xls)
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
              onClick={exportPdfPrint}
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#B91C1C] text-white text-xs font-semibold hover:bg-[#991B1B] cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Xuất PDF / In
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
          label="Loại báo cáo"
          value={REPORT_TABS.find((t) => t.id === subTab)?.label || 'Daily Report'}
          sublabel="Kỳ 08 Dec 2026"
        />
        <KpiEditorialBox
          label="Vendor trong phạm vi"
          value={filteredVendors.length}
          sublabel="DEMO DATA"
        />
        <KpiEditorialBox
          label="Health TB Group"
          value={`${Math.round(
            filteredVendors.reduce((a, v) => a + v.healthScore, 0) /
              Math.max(1, filteredVendors.length)
          )}%`}
          tone="good"
        />
        <KpiEditorialBox
          label="Vấn đề đang theo dõi"
          value={filteredIssues.filter((i) => i.status !== 'Đã giải quyết').length}
          tone="warn"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-[#D4CCB8] p-4">
          <h3 className="font-serif-editorial text-base font-bold mb-3">
            So sánh Chỉ số Tổng hợp across 7 Vendors (%)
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
              ? 'Phân tích Vấn đề theo Bộ phận'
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
                  <Bar dataKey="open" name="Đang mở" fill="#B91C1C" />
                  <Bar dataKey="resolved" name="Đã xử lý" fill="#15803D" />
                </BarChart>
              ) : (
                <LineChart data={WEEKLY_HEALTH_TREND}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5DEC9" />
                  <XAxis dataKey="week" tick={{ fontSize: 11 }} />
                  <YAxis domain={[70, 100]} tick={{ fontSize: 11 }} />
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

      {/* MASTER EXECUTIVE SCORECARD TABLE */}
      <div className="bg-white border border-[#D4CCB8]">
        <div className="px-4 py-3 bg-[#F2EDE1] border-b border-[#D4CCB8] flex items-center justify-between">
          <h3 className="font-serif-editorial text-base font-bold">
            Bảng Tổng hợp Điều hành 7 Vendor ({REPORT_TABS.find((t) => t.id === subTab)?.label})
          </h3>
          <span className="text-[11px] font-mono-data text-[#64748B]">DEMO DATA · 08 Dec 2026</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                <th className="py-2 px-3 text-left">Vendor</th>
                <th className="py-2 px-3 text-right">Health</th>
                <th className="py-2 px-3 text-left">Trạng thái</th>
                <th className="py-2 px-3 text-right">OEE %</th>
                <th className="py-2 px-3 text-right">Sản lượng (Thực tế/KH)</th>
                <th className="py-2 px-3 text-right">Defect %</th>
                <th className="py-2 px-3 text-right">Nhân lực</th>
                <th className="py-2 px-3 text-right">Vật tư %</th>
                <th className="py-2 px-3 text-right">Model mới %</th>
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
                    {v.actualOutput.toLocaleString()} / {v.plannedOutput.toLocaleString()}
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
