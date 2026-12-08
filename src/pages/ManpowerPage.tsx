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

export const ManpowerPage: React.FC = () => {
  const {
    vendors,
    manpowerDepts,
    skillShortages,
    selectedVendorFilter,
    updateManpowerDept,
    setActivePage,
    currentUser,
    language,
  } = usePlatform();

  const isKo = language === 'ko';

  const MANPOWER_TABS = [
    { id: 'overview', label: isKo ? '개요 (Overview)' : 'Overview' },
    { id: 'weekly-plan', label: isKo ? '주간 인력 계획' : 'Weekly Plan' },
    { id: 'actual', label: isKo ? '실투입 인력' : 'Actual Manpower' },
    { id: 'shortage', label: isKo ? '인력 부족' : 'Shortage' },
    { id: 'skills', label: isKo ? '숙련도 매트릭스' : 'Skills Matrix' },
    { id: 'allocation', label: isKo ? '인원 배치' : 'Allocation' },
    { id: 'reports', label: isKo ? '보고서' : 'Reports' },
  ];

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

  const weeklyTrend = WEEKLY_HEALTH_TREND.map((w) => ({
    ...w,
    week: isKo && w.week === 'Tuần này' ? '금주' : w.week,
  }));

  return (
    <div className="space-y-5">
      <DepartmentHeader
        editionTitle={isKo ? 'MANPOWER – 인력 관리' : 'MANPOWER – QUẢN LÝ NHÂN LỰC'}
        headline={isKo ? 'WORKFORCE CHRONICLE – 그룹 전체 인력 현황' : 'WORKFORCE CHRONICLE – TOÀN CẢNH NHÂN LỰC'}
        subtitle={
          isKo
            ? '7개 벤더의 인력 정원(T/O), 주간 계획, 핵심 숙련공 부족 현황 및 공장 간 인력 지원을 모니터링합니다.'
            : 'Giám sát định biên nhân lực, kế hoạch tuần, mức độ thiếu hụt theo kỹ năng và điều phối lực lượng giữa 7 Vendor.'
        }
        subTabs={MANPOWER_TABS}
        activeSubTab={subTab}
        onSubTabChange={(t) => {
          if (t === 'reports') setActivePage('reports');
          else setSubTab(t);
        }}
      />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiEditorialBox
          label={isKo ? '총 인력' : 'Tổng nhân lực'}
          value={actualTotal.toLocaleString()}
          sublabel={isKo ? '출근 실인원' : 'Nhân sự hiện diện'}
        />
        <KpiEditorialBox label={isKo ? '계획 정원 (Planned)' : 'Kế hoạch (Planned)'} value={plannedTotal.toLocaleString()} />
        <KpiEditorialBox label={isKo ? '실투입 (Actual)' : 'Thực tế (Actual)'} value={actualTotal.toLocaleString()} tone="good" />
        <KpiEditorialBox
          label={isKo ? '계획 충족률' : 'Đạt kế hoạch'}
          value={`${achievementPct}%`}
          tone={Number(achievementPct) >= 95 ? 'good' : 'warn'}
        />
        <KpiEditorialBox
          label={isKo ? '부족 인원 (Shortage)' : 'Thiếu hụt (Shortage)'}
          value={shortageTotal}
          tone={shortageTotal > 30 ? 'risk' : 'warn'}
        />
        <KpiEditorialBox label={isKo ? '숙련도 커버리지' : 'Độ phủ kỹ năng'} value={`${avgSkillCoverage}%`} tone="good" />
      </div>

      {subTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white border border-[#D4CCB8] p-4 space-y-3">
              <span className="inline-block bg-[#D97706] text-white text-[10px] font-bold uppercase tracking-wider px-2 py-0.5">
                {isKo ? '인력 핵심 이슈' : 'TIÊU ĐIỂM NHÂN LỰC'}
              </span>
              <h2 className="font-serif-editorial text-xl font-bold text-[#14181F] leading-snug">
                {isKo
                  ? `그룹 인력 충족률 ${achievementPct}%; DAAL·KTECH CNC 및 셋업 기술자 긴급 보충 필요`
                  : `Nhân lực toàn Group đạt ${achievementPct}%; DAAL và KTECH cần bổ sung kỹ thuật viên CNC & Setup`}
              </h2>
              <EditorialImage
                src={IMAGE_ASSETS.manpowerTeam}
                alt={isKo ? '자동화 조립 라인 및 로봇 공정' : 'Dây chuyền lắp ráp tự động tại phân xưởng'}
                caption={
                  isKo
                    ? '조립 라인 자동화 공정 및 작업 스테이션 운영 현황 (DEMO DATA)'
                    : 'Hệ thống dây chuyền lắp ráp tự động tại phân xưởng (DEMO DATA)'
                }
                className="w-full h-44 object-cover"
              />
              <p className="text-xs text-[#475569] leading-relaxed">
                {isKo
                  ? 'HOJEONG VINA는 정원 대비 +30명 여유 인력을 확보하여 W49 기간 중 DAAL CNC 가공팀의 8% 인력 부족을 해소하기 위해 숙련 기술자 14명을 임시 파견했습니다.'
                  : 'HOJEONG VINA đang vượt định biên 30 nhân sự và đã cử 14 kỹ thuật viên hỗ trợ tạm thời cho DAAL trong tuần W49 nhằm bù đắp mức thiếu hụt 8% tại tổ gia công CNC.'}
              </p>
            </div>

            <div className="bg-white border border-[#D4CCB8] p-4">
              <div className="text-xs font-bold uppercase tracking-wider text-[#14181F] mb-2">
                {isKo ? '핵심 직무별 인력 부족 현황' : 'Thiếu hụt theo nhóm kỹ năng trọng yếu'}
              </div>
              <div className="divide-y divide-[#E5DEC9]">
                {skillShortages.map((sk) => (
                  <div key={sk.skill} className="py-2 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-semibold text-[#14181F]">{sk.skill}</div>
                      <div className="text-[11px] text-[#64748B]">
                        {isKo ? '영향 벤더' : 'Ảnh hưởng'}: {sk.affectedVendors.join(', ')}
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
                {isKo ? '벤더별 실투입 인력 현황' : 'Nhân lực thực tế theo Vendor'}
              </div>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5DEC9" />
                    <XAxis dataKey="vendor" tick={{ fontSize: 11 }} />
                    <YAxis domain={[300, 500]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="actual" name={isKo ? '실투입 (명)' : 'Thực tế (người)'}>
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
                {isKo ? '주간 인력 충족률 추이 (%)' : 'Xu hướng tỷ lệ đáp ứng nhân lực tuần (%)'}
              </div>
              <div className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={weeklyTrend} margin={{ top: 5, right: 12, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5DEC9" />
                    <XAxis dataKey="week" tick={{ fontSize: 11 }} />
                    <YAxis domain={[90, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="manpowerPct" name={isKo ? '충족률 (%)' : 'Đáp ứng (%)'} stroke="#0B192C" strokeWidth={2.5} />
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
              {isKo
                ? '인력 배치, 근속연수 및 숙련도 커버리지 (직접 인원 조정 가능)'
                : 'Bảng phân bổ Nhân lực, Thâm niên & Độ phủ Kỹ năng (Có thể điều chỉnh quân số trực tiếp)'}
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                  <th className="py-2 px-3 text-left">{isKo ? '벤더' : 'Vendor'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '핵심 공정 부서' : 'Bộ phận trọng tâm'}</th>
                  <th className="py-2 px-3 text-right">{isKo ? '계획' : 'Kế hoạch'}</th>
                  <th className="py-2 px-3 text-right">{isKo ? '실투입' : 'Thực tế'}</th>
                  <th className="py-2 px-3 text-right">{isKo ? '과부족' : 'Thiếu hụt'}</th>
                  <th className="py-2 px-3 text-right">{isKo ? '숙련도 커버리지' : 'Skill Coverage'}</th>
                  <th className="py-2 px-3 text-right">{isKo ? '평균 근속' : 'Thâm niên TB'}</th>
                  <th className="py-2 px-3 text-right">{isKo ? '인원 조정' : 'Điều phối'}</th>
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
                      <td className="py-2.5 px-3 text-right font-mono-data">
                        {row.seniorityAvgMonths} {isKo ? '개월' : 'tháng'}
                      </td>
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
