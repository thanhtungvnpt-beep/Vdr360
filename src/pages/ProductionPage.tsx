import React, { useState } from 'react';
import { ChevronRight, X } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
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
} from '../components/EditorialPrimitives';
import { ProductionLine } from '../types/platform';

const PROD_TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'plan', label: 'Production Plan' },
  { id: 'actual', label: 'Actual Output' },
  { id: 'lines', label: 'Line Performance' },
  { id: 'oee', label: 'OEE' },
  { id: 'test-run', label: 'Test Run' },
  { id: 'issues', label: 'Production Issues' },
  { id: 'reports', label: 'Reports' },
];

export const ProductionPage: React.FC = () => {
  const {
    vendors,
    lines,
    issues,
    selectedVendorFilter,
    setSelectedVendorFilter,
    updateLineOutput,
    setActivePage,
    currentUser,
  } = usePlatform();

  const [subTab, setSubTab] = useState('overview');
  const [drillLine, setDrillLine] = useState<ProductionLine | null>(null);
  const [editQty, setEditQty] = useState<number>(0);
  const [editStatus, setEditStatus] = useState<ProductionLine['status']>('Running');

  const filteredVendors =
    selectedVendorFilter === 'ALL'
      ? vendors
      : vendors.filter((v) => v.id === selectedVendorFilter);
  const filteredLines =
    selectedVendorFilter === 'ALL'
      ? lines
      : lines.filter((l) => l.vendorId === selectedVendorFilter);

  const plannedTotal = filteredVendors.reduce((a, v) => a + v.plannedOutput, 0);
  const actualTotal = filteredVendors.reduce((a, v) => a + v.actualOutput, 0);
  const achievementPct = plannedTotal ? Math.round((actualTotal / plannedTotal) * 100) : 0;
  const activeLinesCount = filteredLines.filter((l) => l.status === 'Running').length;
  const stoppedLinesCount = filteredLines.filter((l) => l.status === 'Stopped').length;
  const testLinesCount = filteredLines.filter((l) => l.status === 'Test / Setup').length;
  const avgOee = Math.round(
    filteredVendors.reduce((a, v) => a + v.oee, 0) / Math.max(1, filteredVendors.length)
  );

  const oeeChartData = vendors.map((v) => ({
    vendor: v.id === 'HOJEONG VINA' ? 'HJVN' : v.id,
    oee: v.oee,
    planned: Math.round(v.plannedOutput / 1000),
    actual: Math.round(v.actualOutput / 1000),
  }));

  const openLineDrill = (line: ProductionLine) => {
    setDrillLine(line);
    setEditQty(line.actualQty);
    setEditStatus(line.status);
  };

  const prodIssues = issues.filter(
    (i) =>
      (i.department === 'Production' || i.department === 'New Model') &&
      (selectedVendorFilter === 'ALL' || i.vendorId === selectedVendorFilter)
  );

  return (
    <div className="space-y-5">
      <DepartmentHeader
        editionTitle="PRODUCTION MANAGEMENT"
        headline="PRODUCTION JOURNAL – TÌNH HÌNH SẢN XUẤT"
        subtitle="Theo dõi sản lượng Kế hoạch vs Thực tế, hiệu suất OEE theo từng Vendor, trạng thái 24 dây chuyền và tiến độ Test Run Model mới."
        subTabs={PROD_TABS}
        activeSubTab={subTab}
        onSubTabChange={(t) => {
          if (t === 'reports') setActivePage('reports');
          else setSubTab(t);
        }}
      />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiEditorialBox label="Kế hoạch (Planned)" value={plannedTotal.toLocaleString()} sublabel="pcs / tuần" />
        <KpiEditorialBox label="Thực tế (Actual)" value={actualTotal.toLocaleString()} tone="good" sublabel="pcs hoàn thành" />
        <KpiEditorialBox
          label="Đạt kế hoạch"
          value={`${achievementPct}%`}
          tone={achievementPct >= 85 ? 'good' : 'warn'}
        />
        <KpiEditorialBox label="Line đang chạy" value={activeLinesCount} tone="good" sublabel={`${testLinesCount} Test/Setup`} />
        <KpiEditorialBox label="Line dừng (Stopped)" value={stoppedLinesCount} tone={stoppedLinesCount > 0 ? 'risk' : 'good'} />
        <KpiEditorialBox label="OEE Trung bình" value={`${avgOee}%`} tone={avgOee >= 85 ? 'good' : 'warn'} />
      </div>

      {subTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Featured Story + Line Status */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white border border-[#D4CCB8] p-4 space-y-3">
              <span className="inline-block bg-[#0B192C] text-white text-[10px] font-bold uppercase tracking-wider px-2 py-0.5">
                BẢN TIN SẢN XUẤT
              </span>
              <h2 className="font-serif-editorial text-xl font-bold text-[#14181F] leading-snug">
                Sản xuất Group đạt {achievementPct}% kế hoạch, {testLinesCount} Line đang Test Model mới
              </h2>
              <EditorialImage
                src={IMAGE_ASSETS.heroSmt}
                alt="Dây chuyền sản xuất SMT tự động tại nhà máy"
                caption="Hoạt động sản xuất tại các Vendor đạt 1,032,000 / 1,200,000 sản phẩm (DEMO DATA)"
                className="w-full h-44 object-cover"
              />
              <p className="text-xs text-[#475569] leading-relaxed">
                DREAM TECH (95% OEE) và KHV (92% OEE) giữ vững nhịp xuất hàng. Line KTC-L03 tại
                KTECH tạm dừng phục vụ sửa chữa vòng bi máy CNC-KTC-014.
              </p>
            </div>

            <div className="bg-white border border-[#D4CCB8] p-4">
              <div className="text-xs font-bold uppercase tracking-wider text-[#14181F] mb-3">
                Trạng thái Line ({filteredLines.length} Line)
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between py-1.5 border-b border-[#E5DEC9]">
                  <span className="font-medium text-[#15803D]">Đang chạy (Running)</span>
                  <span className="font-mono-data font-bold text-sm">{activeLinesCount}</span>
                </div>
                <div className="flex items-center justify-between py-1.5 border-b border-[#E5DEC9]">
                  <span className="font-medium text-[#B45309]">Test / Setup Model mới</span>
                  <span className="font-mono-data font-bold text-sm">{testLinesCount}</span>
                </div>
                <div className="flex items-center justify-between py-1.5">
                  <span className="font-medium text-[#B91C1C]">Dừng (Stopped)</span>
                  <span className="font-mono-data font-bold text-sm">{stoppedLinesCount}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right OEE Chart & Vendor Table */}
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-white border border-[#D4CCB8] p-4">
              <div className="text-xs font-bold uppercase tracking-wider text-[#14181F] mb-2">
                Hiệu suất OEE theo Vendor (%)
              </div>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={oeeChartData} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5DEC9" />
                    <XAxis dataKey="vendor" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="oee" name="OEE (%)">
                      {oeeChartData.map((entry) => (
                        <Cell
                          key={entry.vendor}
                          fill={
                            entry.oee < 70 ? '#DC2626' : entry.oee < 85 ? '#D97706' : '#16A34A'
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white border border-[#D4CCB8]">
              <div className="px-4 py-2.5 bg-[#F2EDE1] border-b border-[#D4CCB8] flex items-center justify-between">
                <h3 className="font-serif-editorial text-base font-bold">
                  Sản lượng & OEE theo Vendor (Nhấp để xem từng Line)
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                      <th className="py-2 px-3 text-left">Vendor</th>
                      <th className="py-2 px-3 text-right">Kế hoạch</th>
                      <th className="py-2 px-3 text-right">Thực tế</th>
                      <th className="py-2 px-3 text-right">Đạt %</th>
                      <th className="py-2 px-3 text-right">OEE %</th>
                      <th className="py-2 px-3 text-right">Lines</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5DEC9]">
                    {filteredVendors.map((v) => {
                      const pct = Math.round((v.actualOutput / v.plannedOutput) * 100);
                      return (
                        <tr
                          key={v.id}
                          onClick={() => {
                            setSelectedVendorFilter(v.id);
                            setSubTab('lines');
                          }}
                          className="hover:bg-[#FAF7F0] cursor-pointer"
                        >
                          <td className="py-2.5 px-3 font-bold">{v.id}</td>
                          <td className="py-2.5 px-3 text-right font-mono-data">
                            {v.plannedOutput.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-data font-semibold">
                            {v.actualOutput.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-data">{pct}%</td>
                          <td
                            className={`py-2.5 px-3 text-right font-mono-data font-bold ${
                              v.oee < 70
                                ? 'text-[#B91C1C]'
                                : v.oee < 85
                                  ? 'text-[#B45309]'
                                  : 'text-[#15803D]'
                            }`}
                          >
                            {v.oee}%
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-data">
                            {v.activeLines}/{v.linesCount}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PLAN VS ACTUAL & OEE CHARTS */}
      {(subTab === 'plan' || subTab === 'actual' || subTab === 'oee') && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white border border-[#D4CCB8] p-4">
            <h3 className="font-serif-editorial text-base font-bold mb-3">
              So sánh Kế hoạch vs Thực tế (nghìn sản phẩm)
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={oeeChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5DEC9" />
                  <XAxis dataKey="vendor" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="planned" name="Kế hoạch (k pcs)" fill="#94A3B8" />
                  <Bar dataKey="actual" name="Thực tế (k pcs)" fill="#0B192C" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="bg-white border border-[#D4CCB8] p-4">
            <h3 className="font-serif-editorial text-base font-bold mb-3">
              Xu hướng OEE Group 5 tuần gần nhất (%)
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={WEEKLY_HEALTH_TREND}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5DEC9" />
                  <XAxis dataKey="week" />
                  <YAxis domain={[70, 100]} />
                  <Tooltip />
                  <Line type="monotone" dataKey="oee" name="OEE %" stroke="#15803D" strokeWidth={2.5} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* LINE PERFORMANCE & TEST RUN DRILL-DOWN */}
      {(subTab === 'lines' || subTab === 'test-run' || subTab === 'plan' || subTab === 'actual') && (
        <div className="bg-white border border-[#D4CCB8]">
          <div className="px-4 py-3 bg-[#F2EDE1] border-b border-[#D4CCB8] flex items-center justify-between">
            <div>
              <h3 className="font-serif-editorial text-base font-bold">
                Chi tiết 24 Dây chuyền (Nhấp từng Line để xem Nhật ký ngày & cập nhật sản lượng)
              </h3>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                  <th className="py-2 px-3 text-left">Line Code</th>
                  <th className="py-2 px-3 text-left">Vendor</th>
                  <th className="py-2 px-3 text-left">Model</th>
                  <th className="py-2 px-3 text-right">Kế hoạch</th>
                  <th className="py-2 px-3 text-right">Thực tế</th>
                  <th className="py-2 px-3 text-right">OEE</th>
                  <th className="py-2 px-3 text-right">Downtime</th>
                  <th className="py-2 px-3 text-left">Trạng thái</th>
                  <th className="py-2 px-3 text-right">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DEC9]">
                {filteredLines
                  .filter((l) => (subTab === 'test-run' ? l.status === 'Test / Setup' : true))
                  .map((line) => (
                    <tr
                      key={line.id}
                      onClick={() => openLineDrill(line)}
                      className="hover:bg-[#FAF7F0] cursor-pointer"
                    >
                      <td className="py-2.5 px-3 font-mono-data font-bold text-[#0B192C]">
                        {line.lineCode}
                      </td>
                      <td className="py-2.5 px-3 font-bold">{line.vendorId}</td>
                      <td className="py-2.5 px-3">{line.modelName}</td>
                      <td className="py-2.5 px-3 text-right font-mono-data">
                        {line.plannedQty.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-data font-semibold">
                        {line.actualQty.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-data font-bold">{line.oee}%</td>
                      <td className="py-2.5 px-3 text-right font-mono-data text-[#B91C1C]">
                        {line.downtimeMinutes} phút
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`px-2 py-0.5 text-[10px] font-bold uppercase ${
                            line.status === 'Running'
                              ? 'bg-[#DCFCE7] text-[#15803D]'
                              : line.status === 'Stopped'
                                ? 'bg-[#FEE2E2] text-[#B91C1C]'
                                : 'bg-[#FEF3C7] text-[#B45309]'
                          }`}
                        >
                          {line.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <ChevronRight className="w-4 h-4 inline text-[#475569]" />
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PRODUCTION ISSUES TAB */}
      {subTab === 'issues' && (
        <div className="bg-white border border-[#D4CCB8] divide-y divide-[#E5DEC9]">
          {prodIssues.map((iss) => (
            <div key={iss.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <div className="font-mono-data font-bold text-[#0B192C]">
                  {iss.id} · {iss.vendorId} · {iss.department}
                </div>
                <div className="font-serif-editorial text-base font-bold text-[#14181F] mt-0.5">
                  {iss.title}
                </div>
                <div className="text-[#475569] mt-0.5">{iss.description}</div>
              </div>
              <button
                type="button"
                onClick={() => setActivePage('control-tower')}
                className="px-3 py-1.5 bg-[#0B192C] text-white font-semibold cursor-pointer"
              >
                Xử lý tại Control Tower →
              </button>
            </div>
          ))}
        </div>
      )}

      {/* LINE DRILL-DOWN MODAL */}
      {drillLine && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setDrillLine(null)}
        >
          <div
            className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-lg w-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#0B192C] text-white px-5 py-3 flex items-center justify-between">
              <span className="text-sm font-bold font-mono-data">
                {drillLine.lineCode} ({drillLine.vendorId}) — {drillLine.modelName}
              </span>
              <button type="button" onClick={() => setDrillLine(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <div className="bg-white border border-[#D4CCB8] p-3">
                <div className="font-bold uppercase text-[#475569] mb-2">Nhật ký sản lượng theo ngày</div>
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[#D4CCB8] text-[#64748B]">
                      <th className="py-1 text-left">Ngày</th>
                      <th className="py-1 text-right">Kế hoạch</th>
                      <th className="py-1 text-right">Thực tế</th>
                      <th className="py-1 text-right">Downtime</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5DEC9]">
                    {drillLine.dailyLogs.map((log, i) => (
                      <tr key={i}>
                        <td className="py-1.5 font-mono-data">{log.date}</td>
                        <td className="py-1.5 text-right font-mono-data">{log.planned.toLocaleString()}</td>
                        <td className="py-1.5 text-right font-mono-data font-bold">{log.actual.toLocaleString()}</td>
                        <td className="py-1.5 text-right font-mono-data text-[#B91C1C]">{log.downtimeMin}p</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {currentUser.canEdit && (
                <div className="bg-white border border-[#D4CCB8] p-3 space-y-2">
                  <div className="font-bold uppercase text-[#475569]">Cập nhật sản lượng & trạng thái Line</div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block mb-1 font-semibold">Sản lượng thực tế</label>
                      <input
                        type="number"
                        value={editQty}
                        onChange={(e) => setEditQty(Number(e.target.value))}
                        className="w-full border border-[#D4CCB8] px-2 py-1 font-mono-data"
                      />
                    </div>
                    <div>
                      <label className="block mb-1 font-semibold">Trạng thái</label>
                      <select
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value as ProductionLine['status'])}
                        className="w-full border border-[#D4CCB8] px-2 py-1"
                      >
                        <option value="Running">Running</option>
                        <option value="Test / Setup">Test / Setup</option>
                        <option value="Stopped">Stopped</option>
                      </select>
                    </div>
                  </div>
                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        updateLineOutput(drillLine.id, editQty, editStatus);
                        setDrillLine(null);
                      }}
                      className="px-4 py-1.5 bg-[#0B192C] text-white font-semibold cursor-pointer"
                    >
                      Lưu cập nhật
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
