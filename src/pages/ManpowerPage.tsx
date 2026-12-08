import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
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
  SeverityStamp,
} from '../components/EditorialPrimitives';

const MANPOWER_TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'weekly-plan', label: 'Weekly Plan' },
  { id: 'actual', label: 'Actual Manpower' },
  { id: 'shortage', label: 'Shortage' },
  { id: 'skills', label: 'Skills Matrix' },
  { id: 'allocation', label: 'Allocation' },
  { id: 'reports', label: 'Reports' },
];

export const ManpowerPage: React.FC = () => {
  const {
    vendors,
    manpowerDepts,
    skillShortages,
    selectedVendorFilter,
    updateManpowerDept,
    setActivePage,
    currentUser,
  } = usePlatform();

  const [subTab, setSubTab] = useState('overview');

  const filteredVendors =
    selectedVendorFilter === 'ALL'
      ? vendors
      : vendors.filter((v) => v.id === selectedVendorFilter);
  const filteredDepts =
    selectedVendorFilter === 'ALL'
      ? manpowerDepts
      : manpowerDepts.filter((d) => d.vendorId === selectedVendorFilter);

  const plannedTotal = filteredVendors.reduce((a, v) => a + v.manpowerPlanned, 0);
  const actualTotal = filteredVendors.reduce((a, v) => a + v.manpowerActual, 0);
  const shortageTotal = Math.max(0, plannedTotal - actualTotal);
  const achievementPct = plannedTotal ? ((actualTotal / plannedTotal) * 100).toFixed(1) : '0.0';
  const avgSkillCoverage = Math.round(
    filteredDepts.reduce((a, d) => a + d.skillCoveragePct, 0) / Math.max(1, filteredDepts.length)
  );

  const barData = vendors.map((v) => ({
    vendor: v.id === 'HOJEONG VINA' ? 'HJVN' : v.id,
    actual: v.manpowerActual,
    planned: v.manpowerPlanned,
  }));

  return (
    <div className="space-y-5">
      <DepartmentHeader
        editionTitle="MANPOWER – QUẢN LÝ NHÂN LỰC"
        headline="WORKFORCE CHRONICLE – TOÀN CẢNH NHÂN LỰC"
        subtitle="Giám sát định biên nhân lực, kế hoạch tuần, mức độ thiếu hụt theo kỹ năng và điều phối lực lượng giữa 7 Vendor."
        subTabs={MANPOWER_TABS}
        activeSubTab={subTab}
        onSubTabChange={(t) => {
          if (t === 'reports') setActivePage('reports');
          else setSubTab(t);
        }}
      />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiEditorialBox label="Tổng nhân lực" value={actualTotal.toLocaleString()} sublabel="Nhân sự hiện diện" />
        <KpiEditorialBox label="Kế hoạch (Planned)" value={plannedTotal.toLocaleString()} />
        <KpiEditorialBox label="Thực tế (Actual)" value={actualTotal.toLocaleString()} tone="good" />
        <KpiEditorialBox
          label="Đạt kế hoạch"
          value={`${achievementPct}%`}
          tone={Number(achievementPct) >= 95 ? 'good' : 'warn'}
        />
        <KpiEditorialBox label="Thiếu hụt (Shortage)" value={shortageTotal} tone={shortageTotal > 30 ? 'risk' : 'warn'} />
        <KpiEditorialBox label="Độ phủ kỹ năng" value={`${avgSkillCoverage}%`} tone="good" />
      </div>

      {subTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white border border-[#D4CCB8] p-4 space-y-3">
              <span className="inline-block bg-[#D97706] text-white text-[10px] font-bold uppercase tracking-wider px-2 py-0.5">
                TIÊU ĐIỂM NHÂN LỰC
              </span>
              <h2 className="font-serif-editorial text-xl font-bold text-[#14181F] leading-snug">
                Nhân lực toàn Group đạt {achievementPct}%; DAAL và KTECH cần bổ sung kỹ thuật viên CNC & Setup
              </h2>
              <EditorialImage
                src={IMAGE_ASSETS.manpowerTeam}
                alt="Nhân sự vận hành dây chuyền họp giao ca đầu giờ"
                caption="Giao ban ca sáng tại phân xưởng lắp ráp (DEMO DATA)"
                className="w-full h-44 object-cover"
              />
              <p className="text-xs text-[#475569] leading-relaxed">
                HOJEONG VINA đang vượt định biên 30 nhân sự và đã cử 14 kỹ thuật viên hỗ trợ tạm thời
                cho DAAL trong tuần W49 nhằm bù đắp mức thiếu hụt 8% tại tổ gia công CNC.
              </p>
            </div>

            <div className="bg-white border border-[#D4CCB8] p-4">
              <div className="text-xs font-bold uppercase tracking-wider text-[#14181F] mb-2">
                Thiếu hụt theo nhóm kỹ năng trọng yếu
              </div>
              <div className="divide-y divide-[#E5DEC9]">
                {skillShortages.map((sk) => (
                  <div key={sk.skill} className="py-2 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-semibold text-[#14181F]">{sk.skill}</div>
                      <div className="text-[11px] text-[#64748B]">
                        Ảnh hưởng: {sk.affectedVendors.join(', ')}
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <SeverityStamp severity={sk.criticality} />
                      <span className="font-mono-data text-base font-black text-[#B91C1C]">
                        {sk.shortageCount}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="bg-white border border-[#D4CCB8] p-4">
              <div className="text-xs font-bold uppercase tracking-wider text-[#14181F] mb-2">
                Nhân lực thực tế theo Vendor
              </div>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5DEC9" />
                    <XAxis dataKey="vendor" tick={{ fontSize: 11 }} />
                    <YAxis domain={[300, 500]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="actual" name="Thực tế (người)">
                      {barData.map((entry) => (
                        <Cell
                          key={entry.vendor}
                          fill={entry.actual < entry.planned - 20 ? '#D97706' : '#16A34A'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white border border-[#D4CCB8] p-4">
              <div className="text-xs font-bold uppercase tracking-wider text-[#14181F] mb-2">
                Xu hướng tỷ lệ đáp ứng nhân lực tuần (%)
              </div>
              <div className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={WEEKLY_HEALTH_TREND} margin={{ top: 5, right: 12, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5DEC9" />
                    <XAxis dataKey="week" tick={{ fontSize: 11 }} />
                    <YAxis domain={[90, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="manpowerPct" name="Đáp ứng (%)" stroke="#0B192C" strokeWidth={2.5} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DETAILED TABLES & ALLOCATION */}
      {subTab !== 'overview' && (
        <div className="bg-white border border-[#D4CCB8]">
          <div className="px-4 py-3 bg-[#F2EDE1] border-b border-[#D4CCB8]">
            <h3 className="font-serif-editorial text-base font-bold">
              Bảng phân bổ Nhân lực, Thâm niên & Độ phủ Kỹ năng (Có thể điều chỉnh quân số trực tiếp)
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                  <th className="py-2 px-3 text-left">Vendor</th>
                  <th className="py-2 px-3 text-left">Bộ phận trọng tâm</th>
                  <th className="py-2 px-3 text-right">Kế hoạch</th>
                  <th className="py-2 px-3 text-right">Thực tế</th>
                  <th className="py-2 px-3 text-right">Thiếu hụt</th>
                  <th className="py-2 px-3 text-right">Skill Coverage</th>
                  <th className="py-2 px-3 text-right">Thâm niên TB</th>
                  <th className="py-2 px-3 text-right">Điều phối</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DEC9]">
                {filteredDepts.map((row) => {
                  const vendor = vendors.find((v) => v.id === row.vendorId);
                  const planned = vendor?.manpowerPlanned ?? row.planned;
                  const actual = vendor?.manpowerActual ?? row.actual;
                  const gap = planned - actual;
                  return (
                    <tr key={row.vendorId} className="hover:bg-[#FAF7F0]">
                      <td className="py-2.5 px-3 font-bold">{row.vendorId}</td>
                      <td className="py-2.5 px-3">{row.department}</td>
                      <td className="py-2.5 px-3 text-right font-mono-data">{planned}</td>
                      <td className="py-2.5 px-3 text-right font-mono-data font-bold">{actual}</td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono-data font-bold ${
                          gap > 15 ? 'text-[#B91C1C]' : gap > 0 ? 'text-[#B45309]' : 'text-[#15803D]'
                        }`}
                      >
                        {gap > 0 ? `-${gap}` : `+${Math.abs(gap)}`}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-data">{row.skillCoveragePct}%</td>
                      <td className="py-2.5 px-3 text-right font-mono-data">{row.seniorityAvgMonths} tháng</td>
                      <td className="py-2.5 px-3 text-right">
                        {currentUser.canEdit && (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => updateManpowerDept(row.vendorId, actual + 5)}
                              className="px-2 py-0.5 bg-[#0B192C] text-white text-[11px] font-bold cursor-pointer"
                            >
                              +5
                            </button>
                            <button
                              type="button"
                              onClick={() => updateManpowerDept(row.vendorId, Math.max(0, actual - 5))}
                              className="px-2 py-0.5 border border-[#D4CCB8] bg-[#FAF7F0] text-[11px] font-bold cursor-pointer"
                            >
                              -5
                            </button>
                          </div>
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
    </div>
  );
};
