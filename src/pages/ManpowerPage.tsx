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
  IngestionModeBanner,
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
    isVendorLocked,
    canManualInputForModule,
    language,
  } = usePlatform();

  const isKo = language === 'ko';
  const effectiveVendorFilter: VendorId | 'ALL' =
    isVendorLocked && currentUser.vendorScope !== 'ALL'
      ? currentUser.vendorScope
      : selectedVendorFilter;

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
  const [draftPlanned, setDraftPlanned] = useState<Record<string, string>>({});
  const [draftShifts, setDraftShifts] = useState<Record<string, { day: string; night: string }>>({});
  const [editingSkillCell, setEditingSkillCell] = useState<{
    vendorId: VendorId;
    idx: number;
    val: string;
  } | null>(null);
  const [modalActual, setModalActual] = useState<string>('');
  const [dispatchCounts, setDispatchCounts] = useState<Record<string, number>>({});
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const canManualManpower = canManualInputForModule('manpower');
  const canUpdateHeadcount = currentUser.canCreate && currentUser.canEdit && canManualManpower;
  const canEditVendorHeadcount = (vId: VendorId) =>
    canUpdateHeadcount &&
    (currentUser.vendorScope === 'ALL' || currentUser.vendorScope === vId);
  const canDispatchCrossVendor =
    currentUser.role === 'Central Group Admin' ||
    (currentUser.vendorScope === 'ALL' && currentUser.canApproveAI);

  const openVendorModal = (vId: VendorId) => {
    const target = vendors.find((v) => v.id === vId);
    setModalActual(String(target?.manpowerActual ?? 0));
    setInspectVendor(vId);
  };

  const showToast = (msg: string) => {
    setSaveNotice(msg);
    setTimeout(() => setSaveNotice(null), 3500);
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
    showToast(
      isKo
        ? `${vId} 일일 실투입 총원 ${parsed}명 저장 완료 (감사 로그 기록됨)`
        : `Đã chốt tổng quân số ngày cho ${vId}: ${parsed} nhân sự (đã ghi Audit Log).`
    );
  };

  const commitWeeklyPlanned = (vId: VendorId, actualVal: number, rawPlanned: string) => {
    const parsed = Math.max(10, Math.min(5000, Math.round(Number(rawPlanned))));
    if (Number.isNaN(parsed)) return;
    updateManpowerDept(vId, actualVal, { planned: parsed });
    setDraftPlanned((prev) => {
      const next = { ...prev };
      delete next[vId];
      return next;
    });
    showToast(
      isKo
        ? `${vId} 주간 정원(Planned) ${parsed}명 저장 완료`
        : `Đã cập nhật định biên tuần ${vId}: ${parsed} nhân sự.`
    );
  };

  const commitShiftAllocation = (vId: VendorId, dayStr: string, nightStr: string) => {
    const day = Math.max(0, Math.min(5000, Math.round(Number(dayStr))));
    const night = Math.max(0, Math.min(5000, Math.round(Number(nightStr))));
    if (Number.isNaN(day) || Number.isNaN(night)) return;
    updateManpowerDept(vId, day + night, { dayShiftActual: day, nightShiftActual: night });
    setDraftShifts((prev) => {
      const next = { ...prev };
      delete next[vId];
      return next;
    });
    showToast(
      isKo
        ? `${vId} 주간 ${day}명 / 야간 ${night}명 (총 ${day + night}명) 저장 완료`
        : `Đã cập nhật phân ca ${vId}: Ngày ${day} / Đêm ${night} (Tổng ${day + night}).`
    );
  };

  const filteredVendors =
    effectiveVendorFilter === 'ALL'
      ? vendors
      : vendors.filter((v) => v.id === effectiveVendorFilter);
  const filteredDepts =
    effectiveVendorFilter === 'ALL'
      ? manpowerDepts
      : manpowerDepts.filter((d) => d.vendorId === effectiveVendorFilter);
  const filteredShortages =
    effectiveVendorFilter === 'ALL'
      ? skillShortages
      : skillShortages.filter((sk) => sk.affectedVendors.includes(effectiveVendorFilter));

  const plannedTotal = filteredVendors.reduce((a, v) => a + v.manpowerPlanned, 0);
  const actualTotal = filteredVendors.reduce((a, v) => a + v.manpowerActual, 0);
  const shortageTotal = Math.max(0, plannedTotal - actualTotal);
  const achievementPct = plannedTotal ? ((actualTotal / plannedTotal) * 100).toFixed(1) : '0.0';
  const avgSkillCoverage = Math.round(
    filteredDepts.reduce((a, d) => a + d.skillCoveragePct, 0) / Math.max(1, filteredDepts.length)
  );

  const barData = filteredVendors.map((v) => ({
    vendor: v.shortCode || (v.id === 'HOJEONG VINA' ? 'HJVN' : v.id),
    actual: v.manpowerActual,
    planned: v.manpowerPlanned,
  }));

  const weeklyTrend = WEEKLY_HEALTH_TREND.map((w, idx) => ({
    ...w,
    manpowerPct:
      idx === WEEKLY_HEALTH_TREND.length - 1 ? Number(achievementPct) : w.manpowerPct,
    week: isKo && w.week === 'Tuần này' ? '금주' : w.week,
  }));

  const surplusVendors = filteredVendors.filter((v) => v.manpowerActual > v.manpowerPlanned);
  const deficitVendors = filteredVendors.filter((v) => v.manpowerActual < v.manpowerPlanned);

  const topDeficitVendor = [...filteredVendors].sort(
    (a, b) => (b.manpowerPlanned - b.manpowerActual) - (a.manpowerPlanned - a.manpowerActual)
  )[0];
  const topSurplusVendor = [...filteredVendors].sort(
    (a, b) => (b.manpowerActual - b.manpowerPlanned) - (a.manpowerActual - a.manpowerPlanned)
  )[0];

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
            ? `${vendors.length}개 벤더의 인력 정원(T/O), 주간 계획, 핵심 숙련공 부족 현황 및 공장 간 인력 지원을 모니터링합니다.`
            : `Giám sát định biên nhân lực, kế hoạch tuần, mức độ thiếu hụt theo kỹ năng và điều phối lực lượng giữa ${vendors.length} Vendor.`
        }
        subTabs={MANPOWER_TABS}
        activeSubTab={subTab}
        onSubTabChange={(t) => {
          if (t === 'reports') setActivePage('reports');
          else setSubTab(t);
        }}
      />

      <IngestionModeBanner
        moduleId="manpower"
        departmentNoteVi="Số liệu nhân lực đầu ca, định biên tuần & ma trận kỹ năng đang đồng bộ từ HR/ERP Local. Chuyển sang Song song hoặc Nhập tay nếu cần sửa trực tiếp."
        departmentNoteKo="일일 출근 인원, 주간 정원 및 숙련도 매트릭스는 로컬 HR/ERP API에서 자동 수신 중입니다."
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
                  ? `${effectiveVendorFilter === 'ALL' ? '그룹' : effectiveVendorFilter} 인력 충족률 ${achievementPct}% — ${shortageTotal > 0 ? `부족 ${shortageTotal}명 집중 보충` : '정원 대비 안정 충족'}`
                  : `Nhân lực ${effectiveVendorFilter === 'ALL' ? 'toàn Group' : effectiveVendorFilter} đạt ${achievementPct}% — ${shortageTotal > 0 ? `thiếu ${shortageTotal} nhân sự cần bổ sung` : 'đáp ứng ổn định định biên'}`}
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
                {topDeficitVendor && topDeficitVendor.manpowerActual < topDeficitVendor.manpowerPlanned
                  ? isKo
                    ? `${topDeficitVendor.id}는 현재 정원 대비 ${topDeficitVendor.manpowerPlanned - topDeficitVendor.manpowerActual}명(${topDeficitVendor.manpowerActual}/${topDeficitVendor.manpowerPlanned}) 부족 상태입니다.${topSurplusVendor && topSurplusVendor.manpowerActual > topSurplusVendor.manpowerPlanned ? ` ${topSurplusVendor.id}(+${topSurplusVendor.manpowerActual - topSurplusVendor.manpowerPlanned}명) 등 여유 인력 지원 조정을 권장합니다.` : ''}`
                    : `${topDeficitVendor.id} đang thiếu ${topDeficitVendor.manpowerPlanned - topDeficitVendor.manpowerActual} nhân sự (${topDeficitVendor.manpowerActual}/${topDeficitVendor.manpowerPlanned}).${topSurplusVendor && topSurplusVendor.manpowerActual > topSurplusVendor.manpowerPlanned ? ` Có thể xem xét điều phối chi viện từ ${topSurplusVendor.id} (+${topSurplusVendor.manpowerActual - topSurplusVendor.manpowerPlanned}).` : ''}`
                  : isKo
                    ? `선택 범위 내 전체 정원 충족(${actualTotal.toLocaleString()}/${plannedTotal.toLocaleString()}명), 숙련도 커버리지 ${avgSkillCoverage}%입니다.`
                    : `Phạm vi đang lọc đáp ứng đủ định biên (${actualTotal.toLocaleString()}/${plannedTotal.toLocaleString()} nhân sự), độ phủ kỹ năng đạt ${avgSkillCoverage}%.`}
              </p>
            </div>

            <div className="bg-white border border-[#D4CCB8] p-4">
              <div className="text-xs font-bold uppercase tracking-wider text-[#14181F] mb-2">
                {isKo ? '핵심 직무별 인력 부족 현황' : 'Thiếu hụt theo nhóm kỹ năng trọng yếu'}
              </div>
              <div className="divide-y divide-[#E5DEC9]">
                {filteredShortages.length === 0 ? (
                  <div className="py-4 text-center text-xs text-[#64748B]">
                    {isKo ? '해당 범위 내 중점 직무 부족 경고가 없습니다.' : 'Không ghi nhận cảnh báo thiếu hụt kỹ năng trọng yếu trong phạm vi.'}
                  </div>
                ) : (
                  filteredShortages.map((sk) => (
                    <div key={sk.skill} className="py-2 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-semibold text-[#14181F]">{sk.skill}</div>
                        <div className="text-[11px] text-[#64748B]">
                          {isKo ? '영향 벤더' : 'Ảnh hưởng'}:{' '}
                          {effectiveVendorFilter === 'ALL'
                            ? sk.affectedVendors.join(', ')
                            : effectiveVendorFilter}
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <SeverityStamp severity={sk.criticality} />
                        <span className="font-mono-data text-base font-black text-[#B91C1C]">
                          {sk.shortageCount}
                        </span>
                      </div>
                    </div>
                  ))
                )}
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
                    <YAxis domain={[0, 'auto']} tick={{ fontSize: 11 }} />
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

      {/* DEDICATED SKILLS MATRIX HEATMAP (Interactive click-to-edit per cell) */}
      {subTab === 'skills' && (
        <div className="bg-white border border-[#D4CCB8]">
          <div className="px-4 py-3 bg-[#F2EDE1] border-b border-[#D4CCB8] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-serif-editorial text-base font-bold">
                {isKo
                  ? `${vendors.length}개 벤더 핵심 공정별 숙련도 커버리지 매트릭스 (%)`
                  : 'Ma trận Độ phủ Kỹ năng Vận hành theo Công đoạn (%)'}
              </h3>
              <p className="text-[11px] text-[#475569]">
                {canUpdateHeadcount
                  ? isKo
                    ? '각 셀(%)을 클릭하면 공정별 숙련도를 직접 수정할 수 있으며, 평균 커버리지가 자동 재계산됩니다.'
                    : 'Nhấp trực tiếp vào từng ô % để cập nhật điểm tay nghề; tỷ lệ trung bình Vendor tự động tính lại.'
                  : isKo
                    ? '조회 전용: Vendor Manager 또는 Group Admin만 숙련도 수치를 수정할 수 있습니다.'
                    : 'Chế độ xem: Cần quyền Vendor Manager / Admin để chỉnh điểm ma trận kỹ năng.'}
              </p>
            </div>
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
                  <th className="py-2 px-3 text-right">{isKo ? '평균' : 'TB (%) '}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DEC9]">
                {filteredDepts.map((d) => {
                  const rowAllowed = canEditVendorHeadcount(d.vendorId);
                  const cells =
                    d.skillScores && d.skillScores.length === 5
                      ? d.skillScores
                      : [
                          Math.min(100, d.skillCoveragePct + 2),
                          Math.max(0, d.skillCoveragePct - 4),
                          Math.min(100, d.skillCoveragePct + 1),
                          Math.max(0, d.skillCoveragePct - 6),
                          Math.max(0, d.skillCoveragePct - 2),
                        ];
                  return (
                    <tr key={d.vendorId} className="hover:bg-[#FAF7F0]">
                      <td
                        onClick={() => openVendorModal(d.vendorId)}
                        className="py-2.5 px-3 font-bold text-[#0B192C] hover:underline cursor-pointer"
                      >
                        {d.vendorId}
                      </td>
                      {cells.map((val, idx) => {
                        const isEditing =
                          editingSkillCell?.vendorId === d.vendorId &&
                          editingSkillCell.idx === idx;
                        return (
                          <td key={idx} className="py-2 px-3 text-center font-mono-data font-bold">
                            {isEditing && rowAllowed ? (
                              <form
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  const nextScore = Math.max(
                                    0,
                                    Math.min(100, Math.round(Number(editingSkillCell.val)))
                                  );
                                  if (!Number.isNaN(nextScore)) {
                                    const updated = cells.map((c, cIdx) =>
                                      cIdx === idx ? nextScore : c
                                    );
                                    updateManpowerDept(d.vendorId, d.actual, {
                                      skillScores: updated,
                                    });
                                    showToast(
                                      isKo
                                        ? `${d.vendorId} 숙련도 ${nextScore}% 업데이트 완료`
                                        : `Đã cập nhật điểm kỹ năng ${d.vendorId}: ${nextScore}%.`
                                    );
                                  }
                                  setEditingSkillCell(null);
                                }}
                                className="inline-flex items-center gap-1"
                              >
                                <input
                                  type="number"
                                  min={0}
                                  max={100}
                                  autoFocus
                                  value={editingSkillCell.val}
                                  onChange={(e) =>
                                    setEditingSkillCell({
                                      vendorId: d.vendorId,
                                      idx,
                                      val: e.target.value,
                                    })
                                  }
                                  onBlur={() => setEditingSkillCell(null)}
                                  className="w-14 border border-[#0B192C] bg-white px-1 py-0.5 text-center font-mono-data font-bold"
                                />
                              </form>
                            ) : (
                              <button
                                type="button"
                                disabled={!rowAllowed}
                                onClick={() =>
                                  rowAllowed &&
                                  setEditingSkillCell({
                                    vendorId: d.vendorId,
                                    idx,
                                    val: String(val),
                                  })
                                }
                                title={
                                  rowAllowed
                                    ? isKo
                                      ? '클릭하여 수정'
                                      : 'Nhấp để sửa %'
                                    : undefined
                                }
                                className={`inline-block w-14 py-1 ${
                                  rowAllowed ? 'cursor-pointer hover:ring-1 hover:ring-[#0B192C]' : 'cursor-default'
                                } ${
                                  val >= 90
                                    ? 'bg-[#DCFCE7] text-[#15803D]'
                                    : val >= 80
                                      ? 'bg-[#FEF3C7] text-[#B45309]'
                                      : 'bg-[#FEE2E2] text-[#B91C1C]'
                                }`}
                              >
                                {val}%
                              </button>
                            )}
                          </td>
                        );
                      })}
                      <td className="py-2.5 px-3 text-right font-mono-data font-black text-[#0B192C]">
                        {d.skillCoveragePct}%
                      </td>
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
              {surplusVendors.length === 0 ? (
                <div className="bg-white border border-[#E5DEC9] p-3 text-[#64748B]">
                  {isKo ? '현재 범위 내 여유 인력 벤더가 없습니다.' : 'Không có Vendor dư định biên trong phạm vi.'}
                </div>
              ) : (
                surplusVendors.map((v) => (
                  <div key={v.id} className="bg-white border border-[#E5DEC9] p-2.5 flex items-center justify-between">
                    <div>
                      <strong>{v.id}</strong>
                      <div className="font-mono-data text-[#475569]">
                        {v.manpowerActual} / {v.manpowerPlanned} (+{v.manpowerActual - v.manpowerPlanned})
                      </div>
                    </div>
                    <span className="font-mono-data font-bold text-[#15803D]">SURPLUS</span>
                  </div>
                ))
              )}
            </div>

            <div className="border border-[#D4CCB8] bg-[#FAF7F0] p-3.5 space-y-2">
              <div className="font-bold uppercase text-[#B91C1C]">
                {isKo ? '인력 부족 벤더 (지원 필요)' : 'Vendor đang thiếu hụt (Cần bổ sung)'}
              </div>
              {deficitVendors.length === 0 ? (
                <div className="bg-white border border-[#E5DEC9] p-3 text-[#15803D]">
                  {isKo ? '현재 범위 내 정원 미달 벤더가 없습니다.' : 'Không có Vendor thiếu hụt định biên trong phạm vi.'}
                </div>
              ) : (
                deficitVendors.map((v) => {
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
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* WEEKLY PLAN TAB: Adjust Weekly T/O Headcount & See Week-over-Week Delta */}
      {subTab === 'weekly-plan' && (
        <div className="bg-white border border-[#D4CCB8]">
          <div className="px-4 py-3 bg-[#F2EDE1] border-b border-[#D4CCB8] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-serif-editorial text-base font-bold">
                {isKo
                  ? '주간 인력 정원(Planned T/O) 편성 및 전주 대비 증감'
                  : 'Kế hoạch Định biên Tuần (Planned T/O) & Biến động so với Tuần trước'}
              </h3>
              <p className="text-[11px] text-[#475569]">
                {isKo
                  ? 'Vendor Manager 및 Admin은 주간 정원(Planned)을 직접 조정할 수 있습니다.'
                  : 'Vendor Manager / Admin có thể điều chỉnh định biên tuần (Planned) để hệ thống tự tính thiếu hụt.'}
              </p>
            </div>
            <span className="text-[11px] font-mono-data text-[#64748B]">
              {filteredDepts.length} {isKo ? '개 벤더' : 'Vendor'}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                  <th className="py-2 px-3 text-left">{isKo ? '벤더' : 'Vendor'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '핵심 공정' : 'Bộ phận'}</th>
                  <th className="py-2 px-3 text-right">{isKo ? '전주 정원' : 'KH Tuần trước'}</th>
                  <th className="py-2 px-3 text-right">{isKo ? '금주 정원 (수정)' : 'KH Tuần này (Chỉnh)'}</th>
                  <th className="py-2 px-3 text-right">{isKo ? '주간 증감 Δ' : 'Biến động Δ'}</th>
                  <th className="py-2 px-3 text-right">{isKo ? '현재 실인원' : 'Thực tế'}</th>
                  <th className="py-2 px-3 text-right">{isKo ? '충족률' : 'Đáp ứng %'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DEC9]">
                {filteredDepts.map((row) => {
                  const vendor = vendors.find((v) => v.id === row.vendorId);
                  const planned = vendor?.manpowerPlanned ?? row.planned;
                  const actual = vendor?.manpowerActual ?? row.actual;
                  const prevPlanned = row.weeklyPrevPlanned ?? planned;
                  const delta = planned - prevPlanned;
                  const fillPct = planned ? Math.round((actual / planned) * 100) : 0;
                  const rowAllowed = canEditVendorHeadcount(row.vendorId);
                  const draftVal = draftPlanned[row.vendorId] ?? String(planned);
                  const dirty = Number(draftVal) !== planned && draftVal.trim() !== '';

                  return (
                    <tr key={row.vendorId} className="hover:bg-[#FAF7F0]">
                      <td
                        onClick={() => openVendorModal(row.vendorId)}
                        className="py-2.5 px-3 font-bold text-[#0B192C] hover:underline cursor-pointer"
                      >
                        {row.vendorId}
                      </td>
                      <td className="py-2.5 px-3">{row.department}</td>
                      <td className="py-2.5 px-3 text-right font-mono-data text-[#64748B]">
                        {prevPlanned}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        {rowAllowed ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              commitWeeklyPlanned(row.vendorId, actual, draftVal);
                            }}
                            className="inline-flex items-center gap-1 justify-end"
                          >
                            <input
                              type="number"
                              min={10}
                              max={5000}
                              aria-label={`Planned headcount ${row.vendorId}`}
                              value={draftVal}
                              onChange={(e) =>
                                setDraftPlanned((prev) => ({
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
                              {isKo ? '저장' : 'Lưu KH'}
                            </button>
                          </form>
                        ) : (
                          <span className="font-mono-data font-bold">{planned}</span>
                        )}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono-data font-bold ${
                          delta > 0 ? 'text-[#B45309]' : delta < 0 ? 'text-[#15803D]' : 'text-[#64748B]'
                        }`}
                      >
                        {delta > 0 ? `+${delta}` : delta}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-data font-semibold">
                        {actual}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono-data font-bold ${
                          fillPct >= 95
                            ? 'text-[#15803D]'
                            : fillPct >= 90
                              ? 'text-[#B45309]'
                              : 'text-[#B91C1C]'
                        }`}
                      >
                        {fillPct}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ACTUAL MANPOWER TAB: Daily Attendance Check-in */}
      {subTab === 'actual' && (
        <div className="bg-white border border-[#D4CCB8]">
          <div className="px-4 py-3 bg-[#F2EDE1] border-b border-[#D4CCB8] flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-serif-editorial text-base font-bold">
              {isKo
                ? '일일 실투입 총원 점검 및 현장 입력'
                : 'Kiểm kê Quân số Thực tế Ngày & Chốt tổng đầu ca'}
            </h3>
            <span className="text-[11px] font-mono-data text-[#64748B]">
              {filteredDepts.length} {isKo ? '개 벤더' : 'Vendor'}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                  <th className="py-2 px-3 text-left">{isKo ? '벤더' : 'Vendor'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '부서' : 'Bộ phận'}</th>
                  <th className="py-2 px-3 text-right">{isKo ? '계획' : 'Kế hoạch'}</th>
                  <th className="py-2 px-3 text-right">{isKo ? '실투입' : 'Thực tế'}</th>
                  <th className="py-2 px-3 text-right">{isKo ? '과부족' : 'Chênh lệch'}</th>
                  <th className="py-2 px-3 text-right">{isKo ? '출근율' : 'Chuyên cần %'}</th>
                  <th className="py-2 px-3 text-right">{isKo ? '일일 실인원 입력' : 'Nhập số tổng ngày'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DEC9]">
                {filteredDepts.map((row) => {
                  const vendor = vendors.find((v) => v.id === row.vendorId);
                  const planned = vendor?.manpowerPlanned ?? row.planned;
                  const actual = vendor?.manpowerActual ?? row.actual;
                  const gap = planned - actual;
                  const attendancePct = planned ? Math.round((actual / planned) * 100) : 0;
                  const rowAllowed = canEditVendorHeadcount(row.vendorId);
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
                      <td className="py-2.5 px-3 text-right font-mono-data font-semibold">
                        {attendancePct}%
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

      {/* ALLOCATION TAB: Day / Night Shift Split & Seniority */}
      {subTab === 'allocation' && (
        <div className="bg-white border border-[#D4CCB8]">
          <div className="px-4 py-3 bg-[#F2EDE1] border-b border-[#D4CCB8] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-serif-editorial text-base font-bold">
                {isKo
                  ? '주간조 / 야간조 인원 배분 및 숙련·근속 현황'
                  : 'Phân bổ Ca Ngày / Ca Đêm, Thâm niên & Độ phủ Kỹ năng'}
              </h3>
              <p className="text-[11px] text-[#475569]">
                {isKo
                  ? '주·야간 교대 인원 수정 시 벤더 총 실투입 인원이 자동 합산됩니다.'
                  : 'Cập nhật quân số Ca Ngày / Ca Đêm sẽ tự động cộng tổng quân số thực tế toàn nhà máy.'}
              </p>
            </div>
            <span className="text-[11px] font-mono-data text-[#64748B]">
              {filteredDepts.length} {isKo ? '개 벤더' : 'Vendor'}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                  <th className="py-2 px-3 text-left">{isKo ? '벤더 / 부서' : 'Vendor / Bộ phận'}</th>
                  <th className="py-2 px-3 text-right">{isKo ? '주간조 (Day)' : 'Ca Ngày'}</th>
                  <th className="py-2 px-3 text-right">{isKo ? '야간조 (Night)' : 'Ca Đêm'}</th>
                  <th className="py-2 px-3 text-right">{isKo ? '총원' : 'Tổng ca'}</th>
                  <th className="py-2 px-3 text-center">{isKo ? '주/야 비율' : 'Tỷ lệ Ngày/Đêm'}</th>
                  <th className="py-2 px-3 text-right">{isKo ? '평균 근속' : 'Thâm niên TB'}</th>
                  <th className="py-2 px-3 text-right">{isKo ? '저장' : 'Lưu ca'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DEC9]">
                {filteredDepts.map((row) => {
                  const vendor = vendors.find((v) => v.id === row.vendorId);
                  const actual = vendor?.manpowerActual ?? row.actual;
                  const baseDay = row.dayShiftActual ?? Math.round(actual * 0.62);
                  const baseNight = row.nightShiftActual ?? Math.max(0, actual - baseDay);
                  const draft = draftShifts[row.vendorId] ?? {
                    day: String(baseDay),
                    night: String(baseNight),
                  };
                  const draftDayNum = Math.max(0, Math.round(Number(draft.day) || 0));
                  const draftNightNum = Math.max(0, Math.round(Number(draft.night) || 0));
                  const totalShift = draftDayNum + draftNightNum;
                  const dayPct = totalShift ? Math.round((draftDayNum / totalShift) * 100) : 60;
                  const dirty =
                    draftShifts[row.vendorId] !== undefined &&
                    (draftDayNum !== baseDay || draftNightNum !== baseNight);
                  const rowAllowed = canEditVendorHeadcount(row.vendorId);

                  return (
                    <tr key={row.vendorId} className="hover:bg-[#FAF7F0]">
                      <td className="py-2.5 px-3">
                        <div
                          onClick={() => openVendorModal(row.vendorId)}
                          className="font-bold text-[#0B192C] hover:underline cursor-pointer"
                        >
                          {row.vendorId}
                        </div>
                        <div className="text-[11px] text-[#64748B]">{row.department}</div>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        {rowAllowed ? (
                          <input
                            type="number"
                            min={0}
                            max={5000}
                            aria-label={`Day shift ${row.vendorId}`}
                            value={draft.day}
                            onChange={(e) =>
                              setDraftShifts((prev) => ({
                                ...prev,
                                [row.vendorId]: { day: e.target.value, night: draft.night },
                              }))
                            }
                            className="w-16 border border-[#D4CCB8] bg-white px-1.5 py-0.5 text-right font-mono-data font-bold"
                          />
                        ) : (
                          <span className="font-mono-data font-semibold">{baseDay}</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        {rowAllowed ? (
                          <input
                            type="number"
                            min={0}
                            max={5000}
                            aria-label={`Night shift ${row.vendorId}`}
                            value={draft.night}
                            onChange={(e) =>
                              setDraftShifts((prev) => ({
                                ...prev,
                                [row.vendorId]: { day: draft.day, night: e.target.value },
                              }))
                            }
                            className="w-16 border border-[#D4CCB8] bg-white px-1.5 py-0.5 text-right font-mono-data font-bold"
                          />
                        ) : (
                          <span className="font-mono-data font-semibold">{baseNight}</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-data font-black text-[#0B192C]">
                        {totalShift}
                      </td>
                      <td className="py-2.5 px-3 min-w-[110px]">
                        <div className="flex justify-between text-[10px] font-mono-data text-[#475569] mb-0.5">
                          <span>{dayPct}%</span>
                          <span>{100 - dayPct}%</span>
                        </div>
                        <div className="h-1.5 bg-[#0B192C] flex overflow-hidden">
                          <div className="bg-[#D97706]" style={{ width: `${dayPct}%` }} />
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-data">
                        {row.seniorityAvgMonths} {isKo ? '개월' : 'tháng'}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        {rowAllowed ? (
                          <button
                            type="button"
                            disabled={!dirty}
                            onClick={() =>
                              commitShiftAllocation(row.vendorId, draft.day, draft.night)
                            }
                            className={`px-2 py-0.5 text-[11px] font-bold ${
                              dirty
                                ? 'bg-[#0B192C] text-white hover:bg-[#1E3A5F] cursor-pointer'
                                : 'bg-[#E2E8F0] text-[#64748B] cursor-not-allowed'
                            }`}
                          >
                            {isKo ? '저장' : 'Lưu ca'}
                          </button>
                        ) : (
                          <Lock className="w-3.5 h-3.5 inline text-[#64748B]" />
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
                    {modalDept.dayShiftActual ?? Math.round(modalVendor.manpowerActual * 0.62)} /{' '}
                    {modalDept.nightShiftActual ??
                      Math.max(
                        0,
                        modalVendor.manpowerActual -
                          (modalDept.dayShiftActual ?? Math.round(modalVendor.manpowerActual * 0.62))
                      )}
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
                {canEditVendorHeadcount(modalVendor.id) ? (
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
