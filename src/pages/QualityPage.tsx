import React, { useState } from 'react';
import {
  CheckCircle2,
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
import { SeverityLevel, VendorId } from '../types/platform';

const QUALITY_TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'ncr', label: 'Defect & NCR' },
  { id: 'trend', label: 'Quality Trend' },
  { id: 'iso', label: 'ISO & Compliance' },
  { id: 'capa', label: 'CAPA' },
  { id: 'audit', label: 'Audit' },
  { id: 'reports', label: 'Reports' },
];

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
    updateCapa,
    setActivePage,
    currentUser,
  } = usePlatform();

  const [subTab, setSubTab] = useState('overview');
  const [showNewNcr, setShowNewNcr] = useState(false);
  const [ncrVendor, setNcrVendor] = useState<VendorId>('KTECH');
  const [ncrLine, setNcrLine] = useState('KTC-L01');
  const [ncrDefect, setNcrDefect] = useState('');
  const [ncrQty, setNcrQty] = useState(150);
  const [ncrSeverity, setNcrSeverity] = useState<SeverityLevel>('Trung bình');
  const [ncrCause, setNcrCause] = useState('');
  const [ncrAction, setNcrAction] = useState('');

  const filteredVendors =
    selectedVendorFilter === 'ALL'
      ? vendors
      : vendors.filter((v) => v.id === selectedVendorFilter);
  const filteredNcrs =
    selectedVendorFilter === 'ALL'
      ? ncrs
      : ncrs.filter((n) => n.vendorId === selectedVendorFilter);
  const filteredCapas =
    selectedVendorFilter === 'ALL'
      ? capas
      : capas.filter((c) => c.vendorId === selectedVendorFilter);
  const filteredIso =
    selectedVendorFilter === 'ALL'
      ? isoRecords
      : isoRecords.filter((i) => i.vendorId === selectedVendorFilter);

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

  const rankingData = [...vendors]
    .sort((a, b) => a.defectRate - b.defectRate)
    .map((v) => ({
      vendor: v.id === 'HOJEONG VINA' ? 'HJVN' : v.id,
      defectRate: v.defectRate,
      ppm: v.ppm,
    }));

  const isoPieData = [
    { name: 'Tuân thủ', value: 98, color: '#16A34A' },
    { name: 'Cần khắc phục', value: 2, color: '#E2E8F0' },
  ];

  const handleAddNcr = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ncrDefect.trim()) return;
    addNcr({
      vendorId: ncrVendor,
      lineCode: ncrLine,
      defectType: ncrDefect.trim(),
      defectQty: ncrQty,
      severity: ncrSeverity,
      rootCause: ncrCause.trim() || 'Đang phân tích 5-Why',
      correctiveAction: ncrAction.trim() || 'Khoanh vùng & sàng lọc lô hàng',
      owner: currentUser.name,
      deadline: '2026-12-12',
      status: 'Open',
    });
    setNcrDefect('');
    setNcrCause('');
    setNcrAction('');
    setShowNewNcr(false);
  };

  return (
    <div className="space-y-5">
      <DepartmentHeader
        editionTitle="QUALITY MANAGEMENT"
        headline="QUALITY WATCH – CHẤT LƯỢNG TOÀN GROUP"
        subtitle="Giám sát tỷ lệ lỗi (PPM), báo cáo NCR, tiến độ khắc phục CAPA và mức độ tuân thủ chuẩn ISO across 7 Vendors."
        subTabs={QUALITY_TABS}
        activeSubTab={subTab}
        onSubTabChange={(t) => {
          if (t === 'reports') setActivePage('reports');
          else setSubTab(t);
        }}
        rightActions={
          currentUser.canCreate && (
            <button
              type="button"
              onClick={() => setShowNewNcr(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#B91C1C] text-white text-xs font-semibold hover:bg-[#991B1B] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Lập phiếu NCR
            </button>
          )
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiEditorialBox
          label="Tỷ lệ lỗi (Defect Rate)"
          value={`${avgDefectRate}%`}
          tone={Number(avgDefectRate) <= 1.0 ? 'good' : 'risk'}
          sublabel="Mục tiêu ≤ 1.00%"
        />
        <KpiEditorialBox label="PPM Trung bình" value={avgPpm.toLocaleString()} sublabel="Parts per million" />
        <KpiEditorialBox label="NCR đang mở" value={openNcrCount} tone={openNcrCount > 2 ? 'warn' : 'good'} />
        <KpiEditorialBox label="CAPA đang xử lý" value={openCapaCount} tone="warn" />
        <KpiEditorialBox label="CAPA hoàn thành" value={`${completedCapaPct}%`} tone="good" />
        <KpiEditorialBox label="Tuân thủ Audit / ISO" value="98%" tone="good" sublabel="ISO 9001/14001/45001" />
      </div>

      {subTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Editorial Column */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white border border-[#D4CCB8] p-4 space-y-3">
              <span className="inline-block bg-[#15803D] text-white text-[10px] font-bold uppercase tracking-wider px-2 py-0.5">
                BẢN TIN CHẤT LƯỢNG
              </span>
              <h2 className="font-serif-editorial text-xl font-bold text-[#14181F] leading-snug">
                Chất lượng Group duy trì ổn định ở mức 0.82% (đạt mục tiêu ≤ 1.0%), KTECH cần xử lý NCR-408
              </h2>
              <EditorialImage
                src={IMAGE_ASSETS.qualityLab}
                alt="Phòng thí nghiệm kiểm tra chất lượng mạch điện tử chuẩn ISO"
                caption="Kiểm tra ngoại quan và kích thước mẫu tại phòng QA Lab (DEMO DATA)"
                className="w-full h-44 object-cover"
              />
              <p className="text-xs text-[#475569] leading-relaxed">
                5/7 Vendor duy trì tỷ lệ lỗi dưới ngưỡng 1.0%, dẫn đầu là DREAM TECH (0.41%) và KHV
                (0.54%). Riêng KTECH ghi nhận 1.48% do sự cố độ đảo trục chính trên Line KTC-L03.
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
                  <span className="text-base font-black font-mono-data">98%</span>
                  <span className="text-[10px] text-[#64748B]">Tuân thủ</span>
                </div>
              </div>
              <div className="flex-1 text-xs space-y-1.5">
                <div className="font-bold uppercase text-[#14181F]">Chứng nhận Hệ thống ISO</div>
                <div className="flex items-center justify-between">
                  <span>ISO 9001:2015</span>
                  <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
                </div>
                <div className="flex items-center justify-between">
                  <span>ISO 14001:2015</span>
                  <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
                </div>
                <div className="flex items-center justify-between">
                  <span>ISO 45001:2018</span>
                  <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
                </div>
              </div>
            </div>
          </div>

          {/* Right Vendor Comparison + Trend */}
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-white border border-[#D4CCB8]">
              <div className="px-4 py-2.5 bg-[#F2EDE1] border-b border-[#D4CCB8]">
                <h3 className="font-serif-editorial text-base font-bold text-[#14181F]">
                  A. Hiệu suất Chất lượng theo 7 Vendor
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                      <th className="py-2 px-3 text-left">Vendor</th>
                      <th className="py-2 px-3 text-right">Sản lượng</th>
                      <th className="py-2 px-3 text-right">Số lỗi</th>
                      <th className="py-2 px-3 text-right">Defect Rate</th>
                      <th className="py-2 px-3 text-right">PPM</th>
                      <th className="py-2 px-3 text-right">NCR mở</th>
                      <th className="py-2 px-3 text-right">Đánh giá</th>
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
                              ? 'Xuất sắc'
                              : v.defectRate <= 1.0
                                ? 'Đạt chuẩn'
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
                B. Xu hướng tỷ lệ lỗi 4 tuần (%) & Xếp hạng Vendor
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={WEEKLY_HEALTH_TREND} margin={{ top: 5, right: 10, left: -24, bottom: 0 }}>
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
            Xu hướng Tỷ lệ lỗi theo Tuần & Bảng xếp hạng 7 Vendor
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

      {/* NCR MANAGEMENT */}
      {subTab === 'ncr' && (
        <div className="bg-white border border-[#D4CCB8]">
          <div className="px-4 py-3 bg-[#F2EDE1] border-b border-[#D4CCB8] flex items-center justify-between">
            <h3 className="font-serif-editorial text-base font-bold">
              D. Quản lý Báo cáo Sự không phù hợp (NCR Management)
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                  <th className="py-2 px-3 text-left">NCR ID</th>
                  <th className="py-2 px-3 text-left">Vendor / Line</th>
                  <th className="py-2 px-3 text-left">Loại lỗi</th>
                  <th className="py-2 px-3 text-left">Mức độ</th>
                  <th className="py-2 px-3 text-left">Nguyên nhân gốc</th>
                  <th className="py-2 px-3 text-left">Hành động khắc phục</th>
                  <th className="py-2 px-3 text-left">Owner / Hạn</th>
                  <th className="py-2 px-3 text-left">Trạng thái</th>
                  <th className="py-2 px-3 text-right">Xóa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DEC9]">
                {filteredNcrs.map((n) => (
                  <tr key={n.id} className="hover:bg-[#FAF7F0]">
                    <td className="py-2.5 px-3 font-mono-data font-bold">{n.id}</td>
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
                    <td className="py-2.5 px-3">
                      <select
                        aria-label={`Status for ${n.id}`}
                        disabled={!currentUser.canEdit}
                        value={n.status}
                        onChange={(e) =>
                          updateNcr(n.id, { status: e.target.value as typeof n.status })
                        }
                        className="border border-[#D4CCB8] bg-[#FAF7F0] px-2 py-0.5 text-xs font-semibold cursor-pointer"
                      >
                        <option value="Open">Open</option>
                        <option value="Investigating">Investigating</option>
                        <option value="Verified">Verified</option>
                        <option value="Closed">Closed</option>
                      </select>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      {currentUser.canDelete && (
                        <button
                          type="button"
                          onClick={() => deleteNcr(n.id)}
                          className="text-[#B91C1C] hover:text-[#7F1D1D] p-1 cursor-pointer"
                          title="Xóa NCR"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CAPA TAB */}
      {subTab === 'capa' && (
        <div className="bg-white border border-[#D4CCB8]">
          <div className="px-4 py-3 bg-[#F2EDE1] border-b border-[#D4CCB8]">
            <h3 className="font-serif-editorial text-base font-bold">
              E. Theo dõi Hành động Khắc phục & Phòng ngừa (CAPA Management)
            </h3>
          </div>
          <div className="divide-y divide-[#E5DEC9]">
            {filteredCapas.map((c) => (
              <div key={c.id} className="p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1 max-w-2xl">
                  <div className="flex items-center gap-2 text-xs font-mono-data">
                    <span className="font-bold text-[#0B192C]">{c.id}</span>
                    <span>·</span>
                    <span>Liên kết {c.ncrId}</span>
                    <span>·</span>
                    <span className="font-bold">{c.vendorId}</span>
                  </div>
                  <div className="font-serif-editorial text-base font-bold text-[#14181F]">
                    {c.title}
                  </div>
                  <p className="text-xs text-[#475569]">{c.preventiveAction}</p>
                  <div className="text-[11px] text-[#64748B]">
                    Owner: {c.owner} · Hạn: {c.dueDate}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-32">
                    <div className="flex justify-between text-[11px] font-mono-data mb-1">
                      <span>Tiến độ</span>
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
                    disabled={!currentUser.canEdit}
                    value={c.status}
                    onChange={(e) => {
                      const nextStatus = e.target.value as typeof c.status;
                      updateCapa(c.id, {
                        status: nextStatus,
                        completionPct: nextStatus === 'Completed' ? 100 : c.completionPct,
                      });
                    }}
                    className="border border-[#D4CCB8] bg-[#FAF7F0] px-2 py-1 text-xs font-semibold cursor-pointer"
                  >
                    <option value="In Progress">In Progress</option>
                    <option value="Verification">Verification</option>
                    <option value="Completed">Completed</option>
                    <option value="Overdue">Overdue</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ISO & AUDIT TAB */}
      {(subTab === 'iso' || subTab === 'audit') && (
        <div className="bg-white border border-[#D4CCB8]">
          <div className="px-4 py-3 bg-[#F2EDE1] border-b border-[#D4CCB8]">
            <h3 className="font-serif-editorial text-base font-bold">
              F. Tuân thủ Tiêu chuẩn ISO & Lịch Đánh giá Nội bộ (ISO & Audit Compliance)
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                  <th className="py-2 px-3 text-left">Vendor</th>
                  <th className="py-2 px-3 text-left">Tiêu chuẩn ISO</th>
                  <th className="py-2 px-3 text-left">Tình trạng hồ sơ</th>
                  <th className="py-2 px-3 text-left">Ngày hết hạn</th>
                  <th className="py-2 px-3 text-left">Kết quả Audit</th>
                  <th className="py-2 px-3 text-right">Điểm chưa tuân thủ</th>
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
              <span className="text-sm font-bold">Lập Phiếu Sự không phù hợp (NCR)</span>
              <button type="button" onClick={() => setShowNewNcr(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold mb-1">Vendor</label>
                  <select
                    value={ncrVendor}
                    onChange={(e) => setNcrVendor(e.target.value as VendorId)}
                    className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5"
                  >
                    {vendors.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.id}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">Production Line</label>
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
                  <label className="block font-bold mb-1">Số lượng lỗi</label>
                  <input
                    type="number"
                    min={1}
                    value={ncrQty}
                    onChange={(e) => setNcrQty(Number(e.target.value))}
                    className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Mức độ</label>
                  <select
                    value={ncrSeverity}
                    onChange={(e) => setNcrSeverity(e.target.value as SeverityLevel)}
                    className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5"
                  >
                    <option value="Cao">Cao</option>
                    <option value="Trung bình">Trung bình</option>
                    <option value="Thấp">Thấp</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-bold mb-1">Mô tả lỗi (Defect Type)</label>
                <input
                  required
                  type="text"
                  value={ncrDefect}
                  onChange={(e) => setNcrDefect(e.target.value)}
                  placeholder="Ví dụ: Bong lớp mạ chân pin..."
                  className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Nguyên nhân gốc</label>
                <input
                  type="text"
                  value={ncrCause}
                  onChange={(e) => setNcrCause(e.target.value)}
                  className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Hành động khắc phục tạm thời</label>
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
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#0B192C] text-white font-semibold cursor-pointer"
                >
                  Lưu phiếu NCR
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
