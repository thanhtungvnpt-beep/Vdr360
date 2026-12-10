import React, { useState } from 'react';
import { ArrowRightLeft, Lock, Users, X } from 'lucide-react';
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
import { VendorId } from '../types/platform';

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
  const [inspectVendor, setInspectVendor] = useState<VendorId | null>(null);
  const [draftActuals, setDraftActuals] = useState<Record<string, string>>({});
  const [modalActual, setModalActual] = useState<string>('');
  const [dispatchCounts, setDispatchCounts] = useState<Record<string, number>>({});
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const canUpdateHeadcount = currentUser.canCreate && currentUser.canEdit;
  const canDispatchCrossVendor =
    currentUser.role === 'Central Group Admin' ||
    (currentUser.vendorScope === 'ALL' && currentUser.canApproveAI);

  const openVendorModal = (vId: VendorId) => {
    const target = vendors.find((v) => v.id === vId);
    setModalActual(String(target?.manpowerActual ?? 0));
    setInspectVendor(vId);
  };

  const commitDailyTotal = (vId: VendorId, rawValue: string) => {
    const parsed = Math.max(0, Math.min(5000, Math.round(Number(rawValue))));
    if (Number.isNaN(parsed)) return;
    updateManpowerDept(vId, parsed);
    setDraftActuals((prev) => {
      const next = { ...prev };
      delete next[vId];
      return next;
    });
    setSaveNotice(
      isKo
        ? `${vId} 일일 실투입 총원 ${parsed}명 저장 완료 (감사 로그 기록됨)`
        : `Đã chốt tổng quân số ngày cho ${vId}: ${parsed} nhân sự (đã ghi Audit Log).`
    );
    setTimeout(() => setSaveNotice(null), 3500);
  };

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

  const surplusVendors = vendors.filter((v) => v.manpowerActual > v.manpowerPlanned);
  const deficitVendors = vendors.filter((v) => v.manpowerActual < v.manpowerPlanned);

  const handleDispatchSupport = (fromId: VendorId, toId: VendorId, headcount: number) => {
    if (!canDispatchCrossVendor) return;
    const safeCount = Math.max(1, Math.min(100, Math.round(headcount)));
    const fromVendor = vendors.find((v) => v.id === fromId);
    const toVendor = vendors.find((v) => v.id === toId);
    if (!fromVendor || !toVendor || fromVendor.manpowerActual < safeCount) return;
    updateManpowerDept(fromId, fromVendor.manpowerActual - safeCount);
    updateManpowerDept(toId, toVendor.manpowerActual + safeCount);
    setSaveNotice(
      isKo
        ? `${fromId} → ${toId} ${safeCount}명 지원 조정 완료`
        : `Đã điều phối ${safeCount} nhân sự từ ${fromId} sang ${toId}.`
    );
    setTimeout(() => setSaveNotice(null), 3500);
  };

  const modalVendor = inspectVendor ? vendors.find((v) => v.id === inspectVendor) || null : null;
  const modalDept = inspectVendor ? manpowerDepts.find((d) => d.vendorId === inspectVendor) || null : null;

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

      {saveNotice && (
        <div className="bg-[#DCFCE7] border border-[#BBF7D0] text-[#15803D] px-4 py-2 text-xs font-semibold">
          {saveNotice}
        </div>
      )}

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

      {/* DEDICATED SKILLS MATRIX HEATMAP */}
      {subTab === 'skills' && (
        <div className="bg-white border border-[#D4CCB8]">
          <div className="px-4 py-3 bg-[#F2EDE1] border-b border-[#D4CCB8]">
            <h3 className="font-serif-editorial text-base font-bold">
              {isKo
                ? '7개 벤더 핵심 공정별 숙련도 커버리지 히트맵 (%)'
                : 'Ma trận Độ phủ Kỹ năng Vận hành across 7 Vendors (%)'}
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                  <th className="py-2 px-3 text-left">{isKo ? '벤더' : 'Vendor'}</th>
                  <th className="py-2 px-3 text-center">SMT / Auto</th>
                  <th className="py-2 px-3 text-center">CNC Level 2</th>
                  <th className="py-2 px-3 text-center">QA / QC</th>
                  <th className="py-2 px-3 text-center">Setup / Test</th>
                  <th className="py-2 px-3 text-center">Maintenance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DEC9]">
                {filteredDepts.map((d) => {
                  const cells = [
                    Math.min(100, d.skillCoveragePct + 2),
                    d.skillCoveragePct - 4,
                    Math.min(100, d.skillCoveragePct + 1),
                    d.skillCoveragePct - 6,
                    d.skillCoveragePct - 2,
                  ];
                  return (
                      <tr
                        key={d.vendorId}
                        onClick={() => openVendorModal(d.vendorId)}
                        className="hover:bg-[#FAF7F0] cursor-pointer"
                      >
                      <td className="py-2.5 px-3 font-bold text-[#14181F]">{d.vendorId}</td>
                      {cells.map((val, idx) => (
                        <td key={idx} className="py-2 px-3 text-center font-mono-data font-bold">
                          <span
                            className={`inline-block w-14 py-1 ${
                              val >= 90
                                ? 'bg-[#DCFCE7] text-[#15803D]'
                                : val >= 80
                                  ? 'bg-[#FEF3C7] text-[#B45309]'
                                  : 'bg-[#FEE2E2] text-[#B91C1C]'
                            }`}
                          >
                            {val}%
                          </span>
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* DEDICATED SHORTAGE & CROSS-VENDOR DISPATCH */}
      {subTab === 'shortage' && (
        <div className="bg-white border border-[#D4CCB8] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D4CCB8] pb-2">
            <div>
              <h3 className="font-serif-editorial text-base font-bold text-[#14181F]">
                {isKo
                  ? '벤더 간 인력 파견 및 긴급 충원 조정 보드'
                  : 'Điều phối Chi viện Nhân lực giữa các Vendor (Thừa → Thiếu)'}
              </h3>
              <p className="text-xs text-[#475569]">
                {isKo
                  ? '여유 인력 보유 벤더에서 부족 벤더로 5명 단위로 즉시 파견 조정이 가능합니다.'
                  : 'Điều chuyển trực tiếp từng nhóm 5 nhân sự từ Vendor dư định biên sang Vendor đang thiếu hụt.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="border border-[#D4CCB8] bg-[#FAF7F0] p-3.5 space-y-2">
              <div className="font-bold uppercase text-[#15803D]">
                {isKo ? '여유 정원 벤더 (지원 가능)' : 'Vendor dư định biên (Có thể chi viện)'}
              </div>
              {surplusVendors.map((v) => (
                <div key={v.id} className="bg-white border border-[#E5DEC9] p-2.5 flex items-center justify-between">
                  <div>
                    <strong>{v.id}</strong>
                    <div className="font-mono-data text-[#475569]">
                      {v.manpowerActual} / {v.manpowerPlanned} (+{v.manpowerActual - v.manpowerPlanned})
                    </div>
                  </div>
                  <span className="font-mono-data font-bold text-[#15803D]">SURPLUS</span>
                </div>
              ))}
            </div>

            <div className="border border-[#D4CCB8] bg-[#FAF7F0] p-3.5 space-y-2">
              <div className="font-bold uppercase text-[#B91C1C]">
                {isKo ? '인력 부족 벤더 (지원 필요)' : 'Vendor đang thiếu hụt (Cần bổ sung)'}
              </div>
              {deficitVendors.map((v) => {
                const gap = v.manpowerPlanned - v.manpowerActual;
                const donor = surplusVendors[0];
                const qty = dispatchCounts[v.id] ?? 5;
                return (
                  <div key={v.id} className="bg-white border border-[#E5DEC9] p-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <strong>{v.id}</strong>
                      <div className="font-mono-data text-[#B91C1C]">
                        {v.manpowerActual} / {v.manpowerPlanned} (-{gap})
                      </div>
                    </div>
                    {canDispatchCrossVendor && donor ? (
                      <div className="inline-flex items-center gap-1.5">
                        <input
                          type="number"
                          min={1}
                          max={50}
                          value={qty}
                          onChange={(e) =>
                            setDispatchCounts((prev) => ({
                              ...prev,
                              [v.id]: Math.max(1, Number(e.target.value) || 1),
                            }))
                          }
                          aria-label={`Support headcount for ${v.id}`}
                          className="w-14 border border-[#D4CCB8] px-1.5 py-1 text-right font-mono-data bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => handleDispatchSupport(donor.id, v.id, qty)}
                          className="px-2.5 py-1 bg-[#0B192C] text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <ArrowRightLeft className="w-3 h-3" />
                          {isKo ? `${donor.id}에서 파견` : `Điều từ ${donor.id}`}
                        </button>
                      </div>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] text-[#64748B]">
                        <Lock className="w-3 h-3" />
                        {isKo ? 'Group Admin 전용' : 'Chỉ Group Admin điều phối'}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* DETAILED TABLES & ALLOCATION */}
      {subTab !== 'overview' && subTab !== 'skills' && (
        <div className="bg-white border border-[#D4CCB8]">
          <div className="px-4 py-3 bg-[#F2EDE1] border-b border-[#D4CCB8]">
            <h3 className="font-serif-editorial text-base font-bold">
              {isKo
                ? '인력 배치, 근속연수 및 숙련도 커버리지 (행 클릭 시 교대조 상세 보기)'
                : 'Bảng phân bổ Nhân lực, Thâm niên & Độ phủ Kỹ năng (Nhấp từng dòng để xem chi tiết ca)'}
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
                  <th className="py-2 px-3 text-right">{isKo ? '일일 실인원 입력' : 'Nhập số tổng ngày'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DEC9]">
                {filteredDepts.map((row) => {
                  const vendor = vendors.find((v) => v.id === row.vendorId);
                  const planned = vendor?.manpowerPlanned ?? row.planned;
                  const actual = vendor?.manpowerActual ?? row.actual;
                  const gap = planned - actual;
                  const rowAllowed =
                    canUpdateHeadcount &&
                    (currentUser.vendorScope === 'ALL' || currentUser.vendorScope === row.vendorId);
                  const draftVal = draftActuals[row.vendorId] ?? String(actual);
                  const dirty = Number(draftVal) !== actual && draftVal.trim() !== '';
                  return (
                    <tr
                      key={row.vendorId}
                      onClick={() => openVendorModal(row.vendorId)}
                      className="hover:bg-[#FAF7F0] cursor-pointer"
                    >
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
                      <td className="py-2.5 px-3 text-right" onClick={(e) => e.stopPropagation()}>
                        {rowAllowed ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              commitDailyTotal(row.vendorId, draftVal);
                            }}
                            className="inline-flex items-center gap-1"
                          >
                            <input
                              type="number"
                              min={0}
                              max={5000}
                              aria-label={`Total headcount ${row.vendorId}`}
                              value={draftVal}
                              onChange={(e) =>
                                setDraftActuals((prev) => ({
                                  ...prev,
                                  [row.vendorId]: e.target.value,
                                }))
                              }
                              className="w-16 border border-[#D4CCB8] bg-white px-1.5 py-0.5 text-right font-mono-data font-bold"
                            />
                            <button
                              type="submit"
                              disabled={!dirty}
                              className={`px-2 py-0.5 text-[11px] font-bold ${
                                dirty
                                  ? 'bg-[#0B192C] text-white hover:bg-[#1E3A5F] cursor-pointer'
                                  : 'bg-[#E2E8F0] text-[#64748B] cursor-not-allowed'
                              }`}
                            >
                              {isKo ? '저장' : 'Lưu'}
                            </button>
                          </form>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] text-[#64748B]">
                            <Lock className="w-3 h-3" />
                            {isKo ? 'Manager 전용' : 'Chỉ Mgr / Admin'}
                          </span>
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

      {/* VENDOR WORKFORCE SHIFT DETAIL MODAL */}
      {modalVendor && modalDept && (
        <div
          className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4"
          onClick={() => setInspectVendor(null)}
        >
          <div
            className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-lg w-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#0B192C] text-white px-5 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold">
                <Users className="w-4 h-4" />
                <span>
                  {isKo ? '인력 및 교대조 상세' : 'Hồ sơ Nhân lực & Chia ca'} · {modalVendor.id}
                </span>
              </div>
              <button type="button" onClick={() => setInspectVendor(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="bg-white border border-[#D4CCB8] p-3 grid grid-cols-2 gap-3">
                <div>
                  <div className="text-[10px] uppercase text-[#64748B]">{isKo ? '주간조 / 야간조' : 'Ca Ngày / Ca Đêm'}</div>
                  <div className="font-mono-data font-bold text-sm mt-0.5">
                    {Math.round(modalVendor.manpowerActual * 0.62)} /{' '}
                    {Math.round(modalVendor.manpowerActual * 0.38)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-[#64748B]">{isKo ? '출근율 / 근속' : 'Chuyên cần / Thâm niên'}</div>
                  <div className="font-mono-data font-bold text-sm mt-0.5">
                    {Math.round((modalVendor.manpowerActual / modalVendor.manpowerPlanned) * 100)}% ·{' '}
                    {modalDept.seniorityAvgMonths} {isKo ? '개월' : 'tháng'}
                  </div>
                </div>
              </div>
              <div className="bg-white border border-[#D4CCB8] p-3 space-y-2">
                <div className="font-bold uppercase text-[#475569]">
                  {isKo ? '핵심 직무 배정 현황' : 'Phân bổ theo Bộ phận & Kỹ năng'}
                </div>
                <div className="flex justify-between">
                  <span>{modalDept.department}</span>
                  <span className="font-mono-data font-bold">
                    Skill {modalDept.skillCoveragePct}%
                  </span>
                </div>
                {canUpdateHeadcount &&
                (currentUser.vendorScope === 'ALL' || currentUser.vendorScope === modalVendor.id) ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      commitDailyTotal(modalVendor.id, modalActual);
                      setInspectVendor(null);
                    }}
                    className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5DEC9] pt-2.5"
                  >
                    <span className="font-semibold text-[#14181F]">
                      {isKo ? '일일 실투입 총원 직접 입력:' : 'Nhập số tổng quân số thực tế/ngày:'}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={0}
                        max={5000}
                        required
                        value={modalActual}
                        onChange={(e) => setModalActual(e.target.value)}
                        className="w-24 border border-[#D4CCB8] bg-[#FAF7F0] px-2.5 py-1 text-right font-mono-data font-bold"
                      />
                      <button
                        type="submit"
                        className="px-3 py-1 bg-[#0B192C] text-white font-bold cursor-pointer"
                      >
                        {isKo ? '총원 저장' : 'Chốt số tổng'}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="flex items-center gap-1.5 border-t border-[#E5DEC9] pt-2 text-[#64748B]">
                    <Lock className="w-3.5 h-3.5" />
                    <span>
                      {isKo
                        ? '직접 수정은 Vendor Manager 및 Group Admin 전용입니다.'
                        : 'Chức năng sửa số tổng được khóa cho Vendor Manager & Group Admin (hoặc nhập qua CSV).'}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
