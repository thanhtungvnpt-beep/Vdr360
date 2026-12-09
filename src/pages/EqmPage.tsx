import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Newspaper,
  Plus,
  Wrench,
  X,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { usePlatform } from '../context/PlatformContext';
import { IMAGE_ASSETS } from '../data/demoData';
import {
  DepartmentHeader,
  EditorialImage,
  KpiEditorialBox,
} from '../components/EditorialPrimitives';
import { EquipmentItem, MaintenanceEvent } from '../types/platform';

export const EqmPage: React.FC = () => {
  const {
    vendors,
    equipment,
    maintenanceEvents,
    mroParts,
    transfers,
    selectedVendorFilter,
    setSelectedVendorFilter,
    addMaintenanceEvent,
    updateMaintenanceEvent,
    updateEquipment,
    updateMroPart,
    addTransfer,
    openNewsComposer,
    setActivePage,
    currentUser,
    language,
  } = usePlatform();

  const isKo = language === 'ko';

  const EQM_TABS = [
    { id: 'overview', label: isKo ? '개요 (Overview)' : 'Overview' },
    { id: 'registry', label: isKo ? '설비 대장' : 'Equipment Registry' },
    { id: 'pm', label: isKo ? '예방보전 (PM)' : 'Preventive Maintenance' },
    { id: 'cm', label: isKo ? '사후보전 (CM)' : 'Corrective Maintenance' },
    { id: 'mro', label: 'MRO' },
    { id: 'setup', label: isKo ? '셋업 현황' : 'Setup Progress' },
    { id: 'transfer', label: isKo ? '설비 이관' : 'Equipment Transfer' },
    { id: 'reports', label: isKo ? '보고서' : 'Reports' },
  ];

  const EQM_AVAILABILITY_TREND = [
    { week: 'W-4', availability: 88.2, utilization: 84.0 },
    { week: 'W-3', availability: 89.4, utilization: 85.2 },
    { week: 'W-2', availability: 90.1, utilization: 86.5 },
    { week: 'W-1', availability: 90.8, utilization: 87.9 },
    { week: isKo ? '금주' : 'Tuần này', availability: 91.5, utilization: 88.6 },
  ];

  const [subTab, setSubTab] = useState('overview');
  const [selectedMachineId, setSelectedMachineId] = useState<string | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [showNewCmModal, setShowNewCmModal] = useState(false);
  const [newCmDesc, setNewCmDesc] = useState('');
  const [newCmCause, setNewCmCause] = useState('');
  const [newCmTech, setNewCmTech] = useState('Nguyễn Văn Thắng');
  const [newCmMachineId, setNewCmMachineId] = useState(equipment[0]?.id || '');

  // Event drawer edit state
  const [editCause, setEditCause] = useState('');
  const [editTech, setEditTech] = useState('');
  const [editStatus, setEditStatus] = useState<MaintenanceEvent['repairStatus']>('In Progress');

  const selectedMachine = selectedMachineId
    ? equipment.find((e) => e.id === selectedMachineId) || null
    : null;
  const selectedEvent = selectedEventId
    ? maintenanceEvents.find((ev) => ev.id === selectedEventId) || null
    : null;

  const openEventModal = (ev: MaintenanceEvent) => {
    setSelectedEventId(ev.id);
    setEditCause(ev.rootCause);
    setEditTech(ev.technician);
    setEditStatus(ev.repairStatus);
  };

  const filteredVendors =
    selectedVendorFilter === 'ALL'
      ? vendors
      : vendors.filter((v) => v.id === selectedVendorFilter);
  const filteredEquipment =
    selectedVendorFilter === 'ALL'
      ? equipment
      : equipment.filter((e) => e.vendorId === selectedVendorFilter);
  const filteredEvents =
    selectedVendorFilter === 'ALL'
      ? maintenanceEvents
      : maintenanceEvents.filter((m) => m.vendorId === selectedVendorFilter);
  const filteredMro =
    selectedVendorFilter === 'ALL'
      ? mroParts
      : mroParts.filter((p) => p.vendorId === selectedVendorFilter);

  const totalEqm = filteredVendors.reduce((a, v) => a + v.totalEquipment, 0);
  const runningEqm = filteredVendors.reduce((a, v) => a + v.runningEquipment, 0);
  const breakdownEqm = filteredVendors.reduce((a, v) => a + v.breakdownEquipment, 0);
  const pmDueEqm = filteredVendors.reduce((a, v) => a + v.maintenanceEquipment, 0);
  const availabilityPct = totalEqm ? ((runningEqm / totalEqm) * 100).toFixed(1) : '0.0';
  const utilizationPct = (Number(availabilityPct) - 2.9).toFixed(1);

  const handleCreateCm = (e: React.FormEvent) => {
    e.preventDefault();
    const machine = equipment.find((m) => m.id === newCmMachineId) || equipment[0];
    if (!machine || !newCmDesc.trim()) return;
    addMaintenanceEvent({
      type: 'CM',
      machineId: machine.id,
      machineCode: machine.machineCode,
      vendorId: machine.vendorId,
      description: newCmDesc.trim(),
      rootCause: newCmCause.trim() || (isKo ? '근본 원인 점검 중' : 'Đang kiểm tra nguyên nhân gốc'),
      technician: newCmTech.trim(),
      startTime: '2026-12-08 ' + new Date().toTimeString().slice(0, 5),
      endTime: 'Pending',
      repairStatus: 'In Progress',
      downtimeHours: 1.0,
    });
    setNewCmDesc('');
    setNewCmCause('');
    setShowNewCmModal(false);
  };

  const trEqStatus = (s: EquipmentItem['status']) => {
    if (!isKo) return s;
    if (s === 'Running') return '가동 중';
    if (s === 'Breakdown') return '고장 정지';
    if (s === 'Setup') return '셋업 중';
    return '보전 중';
  };

  const trRepairStatus = (s: MaintenanceEvent['repairStatus']) => {
    if (!isKo) return s;
    if (s === 'Completed') return '완료';
    if (s === 'Waiting Spare Parts') return '부품 대기';
    if (s === 'In Progress') return '진행 중';
    return '예정';
  };

  const trPmStatus = (s: EquipmentItem['pmStatus']) => {
    if (!isKo) return s;
    if (s === 'Overdue') return '기한 초과';
    if (s === 'Upcoming') return '예정됨';
    return '완료';
  };

  // Machine-specific 5-week availability chart inside Machine Detail Modal
  const machineTrend = selectedMachine
    ? [
        { wk: 'W-4', avail: Math.max(60, Math.round(selectedMachine.availabilityPct - 3)), util: Math.max(55, Math.round(selectedMachine.utilizationPct - 4)) },
        { wk: 'W-3', avail: Math.max(60, Math.round(selectedMachine.availabilityPct - 2)), util: Math.max(55, Math.round(selectedMachine.utilizationPct - 2)) },
        { wk: 'W-2', avail: Math.max(60, Math.round(selectedMachine.availabilityPct - 1)), util: Math.max(55, Math.round(selectedMachine.utilizationPct - 1)) },
        { wk: 'W-1', avail: Math.min(100, Math.round(selectedMachine.availabilityPct + 1)), util: Math.round(selectedMachine.utilizationPct) },
        { wk: isKo ? '금주' : 'Nay', avail: selectedMachine.availabilityPct, util: selectedMachine.utilizationPct },
      ]
    : [];

  return (
    <div className="space-y-5">
      <DepartmentHeader
        editionTitle={isKo ? 'EQM – 설비 관리' : 'EQM – EQUIPMENT MANAGEMENT'}
        headline={
          isKo
            ? 'EQUIPMENT INTELLIGENCE – 그룹 전체 설비 현황'
            : 'EQUIPMENT INTELLIGENCE – TÌNH TRẠNG THIẾT BỊ TOÀN GROUP'
        }
        subtitle={
          isKo
            ? '설비 가동 효율, 예방보전(PM), 고장 수리(CM), MRO 예비품 및 공장 간 설비 이관을 통합 모니터링합니다.'
            : 'Chuyên trang giám sát hiệu suất máy, bảo dưỡng phòng ngừa (PM), sửa chữa sự cố (CM), vật tư MRO và điều chuyển thiết bị.'
        }
        subTabs={EQM_TABS}
        activeSubTab={subTab}
        onSubTabChange={(t) => {
          if (t === 'reports') setActivePage('reports');
          else setSubTab(t);
        }}
        rightActions={
          currentUser.canCreate && (
            <button
              type="button"
              onClick={() => setShowNewCmModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#B91C1C] text-white text-xs font-semibold hover:bg-[#991B1B] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {isKo ? '고장 신고 (CM)' : 'Báo hỏng (CM)'}
            </button>
          )
        }
      />

      {/* 6 Top KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiEditorialBox
          label={isKo ? '총 보유 설비' : 'Tổng thiết bị'}
          value={totalEqm.toLocaleString()}
          sublabel={isKo ? '7개 벤더' : '7 Vendor'}
        />
        <KpiEditorialBox
          label={isKo ? '가동 설비' : 'Đang vận hành'}
          value={runningEqm.toLocaleString()}
          tone="good"
          sublabel={`${availabilityPct}%`}
        />
        <KpiEditorialBox
          label={isKo ? '고장 정지 (CM)' : 'Dừng hỏng (CM)'}
          value={breakdownEqm}
          tone="risk"
          sublabel={isKo ? '즉시 조치 필요' : 'Cần xử lý ngay'}
        />
        <KpiEditorialBox
          label={isKo ? 'PM 도래 설비' : 'Đến hạn PM'}
          value={pmDueEqm}
          tone="warn"
          sublabel={isKo ? '금주 보전 일정' : 'Trong lịch tuần'}
        />
        <KpiEditorialBox
          label={isKo ? '설비 가용률 (Avail.)' : 'Equipment Availability'}
          value={`${availabilityPct}%`}
          tone="good"
          sublabel={isKo ? '목표 ≥ 90%' : 'Mục tiêu ≥ 90%'}
        />
        <KpiEditorialBox
          label={isKo ? '설비 가동률 (Util.)' : 'Equipment Utilization'}
          value={`${utilizationPct}%`}
          sublabel={isKo ? '실질 활용률' : 'Hiệu suất khai thác'}
        />
      </div>

      {/* OVERVIEW */}
      {subTab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Editorial Machine Story + Trend */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-white border border-[#D4CCB8] p-4 space-y-3">
                <span className="inline-block bg-[#0B192C] text-white text-[10px] font-bold uppercase tracking-wider px-2 py-0.5">
                  {isKo ? '설비 핵심 뉴스' : 'TIÊU ĐIỂM THIẾT BỊ'}
                </span>
                <h2 className="font-serif-editorial text-xl font-bold text-[#14181F] leading-snug">
                  {isKo
                    ? '7개 벤더 설비 가용률 91.5% 유지; CNC/프레스 3대 MRO 부품 교체 대기'
                    : 'Tình trạng thiết bị 7 Vendor duy trì 91.5%; 3 máy CNC/Press cần thay thế linh kiện MRO'}
                </h2>
                <EditorialImage
                  src={IMAGE_ASSETS.eqmCnc}
                  alt={isKo ? 'CNC 정밀 가공 자동화 머시닝 센터' : 'Máy CNC tự động hóa tại phân xưởng gia công'}
                  caption={
                    isKo
                      ? '정밀 가공 라인 CNC 설비 가동 모니터링 (DEMO DATA)'
                      : 'Kiểm tra thông số trục chính tại phân xưởng gia công (DEMO DATA)'
                  }
                  className="w-full h-44 object-cover"
                />
                <p className="text-xs text-[#475569] leading-relaxed">
                  {isKo
                    ? '핵심 점검 대상은 KTECH(CNC-KTC-014 스핀들 베어링 손상)와 DAAL(CNC-DAL-005 공구교환 공압밸브 이상)입니다. MRO팀이 7014C 베어링 긴급 발주를 가동했습니다.'
                    : 'Tâm điểm chú ý nằm tại KTECH (máy CNC-KTC-014 hỏng vòng bi trục chính) và DAAL (máy CNC-DAL-005 lỗi van khí nén đổi dao). Bộ phận MRO đã kích hoạt đơn hàng khẩn cho vòng bi 7014C.'}
                </p>
              </div>

              <div className="bg-white border border-[#D4CCB8] p-4">
                <div className="text-xs font-bold uppercase tracking-wider text-[#14181F] mb-2">
                  {isKo ? '가용률 및 가동률 추이 (%)' : 'Xu hướng Availability & Utilization (%)'}
                </div>
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={EQM_AVAILABILITY_TREND} margin={{ top: 5, right: 12, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5DEC9" />
                      <XAxis dataKey="week" tick={{ fontSize: 11 }} />
                      <YAxis domain={[75, 100]} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Line type="monotone" dataKey="availability" name="Availability %" stroke="#15803D" strokeWidth={2.5} />
                      <Line type="monotone" dataKey="utilization" name="Utilization %" stroke="#0B192C" strokeWidth={2} strokeDasharray="4 4" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* 7-Vendor Comparison Table */}
            <div className="lg:col-span-7 space-y-4">
              <div className="bg-white border border-[#D4CCB8]">
                <div className="px-4 py-2.5 bg-[#F2EDE1] border-b border-[#D4CCB8] flex items-center justify-between">
                  <h3 className="font-serif-editorial text-base font-bold text-[#14181F]">
                    {isKo
                      ? 'A. 벤더별 설비 현황 (클릭 시 설비 목록 필터링)'
                      : 'A. Tình trạng thiết bị theo Vendor (Nhấp để lọc danh sách máy)'}
                  </h3>
                  <span className="text-[11px] font-mono-data text-[#64748B]">ETMS PRO Sync</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                        <th className="py-2 px-3 text-left">{isKo ? '벤더' : 'Vendor'}</th>
                        <th className="py-2 px-3 text-right">{isKo ? '총 설비' : 'Tổng TB'}</th>
                        <th className="py-2 px-3 text-right">{isKo ? '가동' : 'Vận hành'}</th>
                        <th className="py-2 px-3 text-right">{isKo ? '보전' : 'Bảo dưỡng'}</th>
                        <th className="py-2 px-3 text-right">{isKo ? '고장 수리' : 'Sửa chữa'}</th>
                        <th className="py-2 px-3 text-right">{isKo ? '가용률 %' : 'Availability %'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5DEC9]">
                      {vendors.map((v) => {
                        const avail = ((v.runningEquipment / v.totalEquipment) * 100).toFixed(1);
                        const isLow = Number(avail) < 88;
                        return (
                          <tr
                            key={v.id}
                            onClick={() => {
                              setSelectedVendorFilter(v.id);
                              setSubTab('registry');
                            }}
                            className="hover:bg-[#FAF7F0] cursor-pointer transition-colors"
                          >
                            <td className="py-2.5 px-3 font-bold text-[#14181F]">{v.id}</td>
                            <td className="py-2.5 px-3 text-right font-mono-data">{v.totalEquipment}</td>
                            <td className="py-2.5 px-3 text-right font-mono-data text-[#15803D] font-semibold">
                              {v.runningEquipment}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono-data text-[#B45309] font-semibold">
                              {v.maintenanceEquipment}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono-data text-[#B91C1C] font-semibold">
                              {v.breakdownEquipment}
                            </td>
                            <td
                              className={`py-2.5 px-3 text-right font-mono-data font-bold ${
                                isLow ? 'text-[#B91C1C]' : 'text-[#15803D]'
                              }`}
                            >
                              {avail}%
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Equipment Critical News Cards */}
              <div>
                <h3 className="font-serif-editorial text-base font-bold text-[#14181F] border-b border-[#14181F] pb-1 mb-2.5">
                  {isKo ? 'C. 설비·보전 주요 속보' : 'C. Tin nóng Thiết bị & Bảo trì'}
                </h3>
                <div className="grid sm:grid-cols-2 gap-3">
                  {[
                    {
                      tag: isKo ? '중대 고장' : 'SỰ CỐ NGHIÊM TRỌNG',
                      color: 'text-[#B91C1C]',
                      title: isKo
                        ? 'CNC-KTC-014 (KTECH) 스핀들 베어링 과열 정지'
                        : 'CNC-KTC-014 (KTECH) dừng do nhiệt độ vòng bi trục chính',
                      desc: isKo
                        ? 'KTC-L03 라인 정지; MRO 창고에서 7014C 베어링 5세트 조달 대기 중.'
                        : 'Dừng Line KTC-L03; đang chờ 5 bộ vòng bi 7014C từ kho MRO.',
                      actionTab: 'cm',
                    },
                    {
                      tag: isKo ? '보전 기한 초과' : 'QUÁ HẠN BẢO DƯỠNG',
                      color: 'text-[#B45309]',
                      title: isKo
                        ? 'KTECH, DAAL, HOJEONG 설비 3대 12월 초 PM 기한 초과'
                        : '3 máy tại KTECH, DAAL và HOJEONG quá hạn PM đầu tháng 12',
                      desc: isKo
                        ? '반복 고장 방지를 위해 48시간 내 보충 PM 완료 필요.'
                        : 'Cần hoàn tất PM bù trong 48 giờ để tránh lặp lỗi breakdown.',
                      actionTab: 'pm',
                    },
                    {
                      tag: isKo ? 'MRO 부품 대기' : 'CHỜ PHỤ TÙNG MRO',
                      color: 'text-[#B45309]',
                      title: isKo
                        ? '7014C 베어링 5세트 및 SMC 24VDC 전자밸브 6개 부족'
                        : 'Thiếu 5 bộ vòng bi 7014C & 6 van điện từ SMC 24VDC',
                      desc: isKo
                        ? '긴급 발주분 12월 9~10일 입고 예정.'
                        : 'Đơn hàng giao nhanh dự kiến về ngày 09–10/12.',
                      actionTab: 'mro',
                    },
                    {
                      tag: isKo ? '설비 이관' : 'ĐIỀU CHUYỂN THIẾT BỊ',
                      color: 'text-[#0B192C]',
                      title: isKo
                        ? 'DREAM TECH → KTECH 레이저 정렬 장비 긴급 이관'
                        : 'Điều chuyển Laser Alignment Rig từ DREAM TECH sang KTECH',
                      desc: isKo
                        ? '신모델 CNC ON3 라인 셋업 일정 준수를 위한 정렬 지원.'
                        : 'Hỗ trợ căn chỉnh Line Model mới CNC ON3 kịp tiến độ.',
                      actionTab: 'transfer',
                    },
                  ].map((card, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setSubTab(card.actionTab)}
                      className="bg-white border border-[#D4CCB8] hover:border-[#0B192C] p-3 text-left transition-colors cursor-pointer"
                    >
                      <div className={`text-[10px] font-bold uppercase tracking-wider ${card.color}`}>
                        {card.tag}
                      </div>
                      <div className="font-serif-editorial text-sm font-bold text-[#14181F] mt-1">
                        {card.title}
                      </div>
                      <p className="text-xs text-[#475569] mt-1">{card.desc}</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DEDICATED SETUP PROGRESS SCREEN */}
      {subTab === 'setup' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#D4CCB8] p-4">
            <h3 className="font-serif-editorial text-base font-bold text-[#14181F] mb-3">
              {isKo
                ? '신규 라인·모델 설비 셋업 마일스톤 (Setup Buy-off Tracker)'
                : 'Tiến độ Lắp đặt & Hiệu chuẩn Thiết bị Line mới (Setup Buy-off Tracker)'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredEquipment.map((eq) => {
                const basePct = eq.status === 'Running' ? 100 : eq.status === 'Setup' ? 68 : eq.status === 'Maintenance' ? 84 : 52;
                const steps = [
                  { label: isKo ? '1. 기초/반입' : '1. Định vị', pct: 100 },
                  { label: isKo ? '2. 전원/공압' : '2. Điện/Khí', pct: basePct >= 65 ? 100 : 80 },
                  { label: isKo ? '3. 정밀 교정' : '3. Hiệu chuẩn', pct: basePct },
                  { label: isKo ? '4. Dry Run' : '4. Chạy thử', pct: basePct === 100 ? 100 : Math.max(20, basePct - 20) },
                  { label: '5. QA Buy-off', pct: eq.status === 'Running' ? 100 : 0 },
                ];
                return (
                  <div
                    key={eq.id}
                    onClick={() => setSelectedMachineId(eq.id)}
                    className="border border-[#D4CCB8] bg-[#FAF7F0] hover:border-[#0B192C] p-3.5 space-y-2.5 cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-mono-data font-bold text-[#0B192C] text-xs">
                          {eq.machineCode}
                        </span>
                        <span className="text-xs text-[#64748B] mx-1.5">·</span>
                        <span className="text-xs font-semibold text-[#14181F]">{eq.vendorId}</span>
                      </div>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-bold uppercase ${
                          eq.status === 'Running'
                            ? 'bg-[#DCFCE7] text-[#15803D]'
                            : 'bg-[#FEF3C7] text-[#B45309]'
                        }`}
                      >
                        {trEqStatus(eq.status)}
                      </span>
                    </div>
                    <div className="text-xs font-medium text-[#334155]">
                      {eq.name} ({eq.lineCode})
                    </div>
                    <div className="grid grid-cols-5 gap-1.5 text-[10px]">
                      {steps.map((st) => (
                        <div key={st.label} className="bg-white border border-[#E5DEC9] p-1.5">
                          <div className="truncate text-[#475569]">{st.label}</div>
                          <div className="font-mono-data font-bold mt-0.5">{st.pct}%</div>
                          <div className="h-1 bg-[#E2E8F0] mt-1">
                            <div
                              className="h-full"
                              style={{
                                width: `${st.pct}%`,
                                backgroundColor: st.pct === 100 ? '#15803D' : '#D97706',
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* REGISTRY DRILL-DOWN */}
      {subTab === 'registry' && (
        <div className="bg-white border border-[#D4CCB8]">
          <div className="px-4 py-3 bg-[#F2EDE1] border-b border-[#D4CCB8] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-serif-editorial text-base font-bold text-[#14181F]">
                {isKo
                  ? '핵심 설비 대장 (설비 클릭 시 텔레메트리 및 보전 이력 상세 조회)'
                  : 'Danh mục Thiết bị trọng yếu (Nhấp từng máy để xem Hồ sơ & Lịch sử bảo trì)'}
              </h3>
              <p className="text-xs text-[#475569]">
                {isKo
                  ? '조회 흐름: 벤더 → 설비 → 보전 이력 → 작업 상세'
                  : 'Luồng tra cứu: Vendor → Machine → Maintenance History → Maintenance Event Detail'}
              </p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                  <th className="py-2 px-3 text-left">{isKo ? '설비 코드' : 'Mã máy'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '설비명' : 'Tên thiết bị'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '벤더 / 라인' : 'Vendor / Line'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '구분' : 'Loại'}</th>
                  <th className="py-2 px-3 text-right">{isKo ? '가용률' : 'Availability'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '차기 PM 일정' : 'Lịch PM kế tiếp'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '상태' : 'Trạng thái'}</th>
                  <th className="py-2 px-3 text-right">{isKo ? '상세' : 'Chi tiết'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DEC9]">
                {filteredEquipment.map((eq) => (
                  <tr
                    key={eq.id}
                    onClick={() => setSelectedMachineId(eq.id)}
                    className="hover:bg-[#FAF7F0] cursor-pointer"
                  >
                    <td className="py-2.5 px-3 font-mono-data font-bold text-[#0B192C]">{eq.machineCode}</td>
                    <td className="py-2.5 px-3 font-medium text-[#14181F]">{eq.name}</td>
                    <td className="py-2.5 px-3">
                      <span className="font-bold">{eq.vendorId}</span> ·{' '}
                      <span className="font-mono-data text-[#475569]">{eq.lineCode}</span>
                    </td>
                    <td className="py-2.5 px-3 text-[#475569]">{eq.category}</td>
                    <td className="py-2.5 px-3 text-right font-mono-data font-bold">{eq.availabilityPct}%</td>
                    <td className="py-2.5 px-3 font-mono-data">
                      {eq.nextPmDate}{' '}
                      <span
                        className={
                          eq.pmStatus === 'Overdue'
                            ? 'text-[#B91C1C] font-bold'
                            : eq.pmStatus === 'Upcoming'
                              ? 'text-[#B45309] font-semibold'
                              : 'text-[#15803D]'
                        }
                      >
                        ({trPmStatus(eq.pmStatus)})
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`px-2 py-0.5 text-[10px] font-bold uppercase ${
                          eq.status === 'Running'
                            ? 'bg-[#DCFCE7] text-[#15803D]'
                            : eq.status === 'Breakdown'
                              ? 'bg-[#FEE2E2] text-[#B91C1C]'
                              : 'bg-[#FEF3C7] text-[#B45309]'
                        }`}
                      >
                        {trEqStatus(eq.status)}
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

      {/* PM & CM TABS */}
      {(subTab === 'pm' || subTab === 'cm') && (
        <div className="bg-white border border-[#D4CCB8]">
          <div className="px-4 py-3 bg-[#F2EDE1] border-b border-[#D4CCB8] flex items-center justify-between">
            <h3 className="font-serif-editorial text-base font-bold text-[#14181F]">
              {subTab === 'pm'
                ? isKo
                  ? 'D. 예방보전 일정 (Preventive Maintenance)'
                  : 'D. Lịch Bảo dưỡng Phòng ngừa (Preventive Maintenance)'
                : isKo
                  ? 'E. 사후보전 및 고장 수리 관리 (Corrective Maintenance)'
                  : 'E. Quản lý Sửa chữa Sự cố (Corrective Maintenance)'}
            </h3>
            <span className="text-xs font-mono-data text-[#475569]">
              {isKo ? '각 항목 클릭 시 상세 조회 및 상태 변경' : 'Nhấp từng sự kiện để cập nhật hoặc xem chi tiết'}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                  <th className="py-2 px-3 text-left">{isKo ? '이벤트 ID' : 'Event ID'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '설비 코드' : 'Machine ID'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '벤더' : 'Vendor'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '내용 / 작업 항목' : 'Mô tả sự cố / hạng mục'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '근본 원인' : 'Nguyên nhân gốc'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '담당 엔지니어' : 'Kỹ thuật viên'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '시작 / 종료' : 'Bắt đầu / Kết thúc'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '상태' : 'Trạng thái'}</th>
                  <th className="py-2 px-3 text-right">{isKo ? '작업' : 'Thao tác'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DEC9]">
                {filteredEvents
                  .filter((ev) => (subTab === 'pm' ? ev.type === 'PM' : ev.type === 'CM'))
                  .map((ev) => (
                    <tr
                      key={ev.id}
                      onClick={() => openEventModal(ev)}
                      className="hover:bg-[#FAF7F0] cursor-pointer"
                    >
                      <td className="py-2.5 px-3 font-mono-data font-bold text-[#0B192C]">{ev.id}</td>
                      <td className="py-2.5 px-3 font-mono-data font-semibold">{ev.machineCode}</td>
                      <td className="py-2.5 px-3 font-bold">{ev.vendorId}</td>
                      <td className="py-2.5 px-3 max-w-xs">{ev.description}</td>
                      <td className="py-2.5 px-3 text-[#475569] max-w-xs">{ev.rootCause}</td>
                      <td className="py-2.5 px-3">{ev.technician}</td>
                      <td className="py-2.5 px-3 font-mono-data text-[11px]">
                        <div>{ev.startTime}</div>
                        <div className="text-[#64748B]">→ {ev.endTime}</div>
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`px-2 py-0.5 text-[10px] font-bold uppercase ${
                            ev.repairStatus === 'Completed'
                              ? 'bg-[#DCFCE7] text-[#15803D]'
                              : ev.repairStatus === 'Waiting Spare Parts'
                                ? 'bg-[#FEE2E2] text-[#B91C1C]'
                                : 'bg-[#FEF3C7] text-[#B45309]'
                          }`}
                        >
                          {trRepairStatus(ev.repairStatus)}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right" onClick={(e) => e.stopPropagation()}>
                        {ev.repairStatus !== 'Completed' && currentUser.canEdit && (
                          <button
                            type="button"
                            onClick={() =>
                              updateMaintenanceEvent(ev.id, {
                                repairStatus: 'Completed',
                                endTime: '2026-12-08 ' + new Date().toTimeString().slice(0, 5),
                              })
                            }
                            className="inline-flex items-center gap-1 px-2 py-1 bg-[#15803D] text-white text-[11px] font-semibold hover:bg-[#166534] cursor-pointer"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            {isKo ? '완료' : 'Hoàn tất'}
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

      {/* MRO TAB */}
      {subTab === 'mro' && (
        <div className="bg-white border border-[#D4CCB8]">
          <div className="px-4 py-3 bg-[#F2EDE1] border-b border-[#D4CCB8]">
            <h3 className="font-serif-editorial text-base font-bold text-[#14181F]">
              {isKo
                ? 'F. 예비품 및 교체 부품 관리 (MRO Management)'
                : 'F. Quản lý Vật tư Dự phòng & Phụ tùng Thay thế (MRO Management)'}
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                  <th className="py-2 px-3 text-left">{isKo ? '부품 코드' : 'Mã phụ tùng'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '부품명' : 'Tên phụ tùng'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '벤더' : 'Vendor'}</th>
                  <th className="py-2 px-3 text-right">{isKo ? '소요량' : 'Cần'}</th>
                  <th className="py-2 px-3 text-right">{isKo ? '재고' : 'Tồn kho'}</th>
                  <th className="py-2 px-3 text-right">{isKo ? '부족' : 'Thiếu'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '구매 상태' : 'Trạng thái mua'}</th>
                  <th className="py-2 px-3 text-left">ETA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DEC9]">
                {filteredMro.map((part) => (
                  <tr key={part.id} className="hover:bg-[#FAF7F0]">
                    <td className="py-2.5 px-3 font-mono-data font-bold">{part.partCode}</td>
                    <td className="py-2.5 px-3 font-medium">{part.partName}</td>
                    <td className="py-2.5 px-3 font-bold">{part.vendorId}</td>
                    <td className="py-2.5 px-3 text-right font-mono-data">{part.requiredQty}</td>
                    <td className="py-2.5 px-3 text-right font-mono-data">{part.availableQty}</td>
                    <td
                      className={`py-2.5 px-3 text-right font-mono-data font-bold ${
                        part.shortageQty > 0 ? 'text-[#B91C1C]' : 'text-[#15803D]'
                      }`}
                    >
                      {part.shortageQty}
                    </td>
                    <td className="py-2.5 px-3">
                      <select
                        aria-label={`Purchase status for ${part.partCode}`}
                        disabled={!currentUser.canEdit}
                        value={part.purchaseStatus}
                        onChange={(e) =>
                          updateMroPart(part.id, {
                            purchaseStatus: e.target.value as typeof part.purchaseStatus,
                          })
                        }
                        className="border border-[#D4CCB8] bg-[#FAF7F0] px-2 py-0.5 text-xs font-semibold cursor-pointer"
                      >
                        <option value="In Stock">{isKo ? '재고 보유 (In Stock)' : 'In Stock'}</option>
                        <option value="PO Issued">{isKo ? '발주 완료 (PO Issued)' : 'PO Issued'}</option>
                        <option value="In Transit">{isKo ? '운송 중 (In Transit)' : 'In Transit'}</option>
                        <option value="Urgent Reorder">{isKo ? '긴급 재발주 (Urgent Reorder)' : 'Urgent Reorder'}</option>
                      </select>
                    </td>
                    <td className="py-2.5 px-3 font-mono-data">{part.etaDate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TRANSFER TAB */}
      {subTab === 'transfer' && (
        <div className="bg-white border border-[#D4CCB8]">
          <div className="px-4 py-3 bg-[#F2EDE1] border-b border-[#D4CCB8] flex items-center justify-between">
            <h3 className="font-serif-editorial text-base font-bold text-[#14181F]">
              {isKo
                ? 'G. 공장 및 벤더 간 설비 이관 현황'
                : 'G. Điều chuyển Thiết bị giữa các Nhà máy / Vendor'}
            </h3>
            {currentUser.canCreate && (
              <button
                type="button"
                onClick={() =>
                  addTransfer({
                    machineCode: 'CNC-BACKUP-02',
                    machineName: 'Brother Speedio S500X1',
                    fromVendor: 'KHV',
                    toVendor: 'KTECH',
                    reason: isKo
                      ? '베어링 교체 기간 중 CNC ON3 라인 생산능력 보전'
                      : 'Bù công suất Line CNC ON3 trong thời gian thay vòng bi',
                    transferDate: '2026-12-09',
                    status: 'Approved',
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-1 bg-[#0B192C] text-white text-xs font-semibold hover:bg-[#1E3A5F] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {isKo ? '샘플 이관 지시 생성' : 'Tạo lệnh điều chuyển mẫu'}
              </button>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                  <th className="py-2 px-3 text-left">{isKo ? '이관 ID' : 'Transfer ID'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '설비 코드 / 명칭' : 'Mã máy / Thiết bị'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '반출 벤더' : 'Từ Vendor'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '반입 벤더' : 'Đến Vendor'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '이관 사유' : 'Lý do điều chuyển'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '예정일' : 'Ngày dự kiến'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '상태' : 'Trạng thái'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DEC9]">
                {transfers.map((tr) => (
                  <tr key={tr.id} className="hover:bg-[#FAF7F0]">
                    <td className="py-2.5 px-3 font-mono-data font-bold">{tr.id}</td>
                    <td className="py-2.5 px-3">
                      <span className="font-mono-data font-semibold">{tr.machineCode}</span> —{' '}
                      {tr.machineName}
                    </td>
                    <td className="py-2.5 px-3 font-bold">{tr.fromVendor}</td>
                    <td className="py-2.5 px-3 font-bold text-[#0B192C]">{tr.toVendor}</td>
                    <td className="py-2.5 px-3 text-[#475569]">{tr.reason}</td>
                    <td className="py-2.5 px-3 font-mono-data">{tr.transferDate}</td>
                    <td className="py-2.5 px-3 font-bold text-[#15803D]">{tr.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* DEEP MACHINE DOSSIER & TELEMETRY MODAL */}
      {selectedMachine && (
        <div
          className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4"
          onClick={() => setSelectedMachineId(null)}
        >
          <div
            className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#0B192C] text-white px-5 py-3.5 flex items-center justify-between sticky top-0 z-10">
              <div className="flex items-center gap-2 text-sm font-bold">
                <Wrench className="w-4 h-4" />
                <span>
                  {isKo ? '설비 정밀 프로필' : 'Hồ sơ Thiết bị Chuyên sâu'}: {selectedMachine.machineCode} (
                  {selectedMachine.vendorId})
                </span>
              </div>
              <button type="button" onClick={() => setSelectedMachineId(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <div className="bg-white border border-[#D4CCB8] p-3.5 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <div>
                  <span className="text-[#64748B] block text-[10px] uppercase">{isKo ? '설비명' : 'Tên máy'}</span>
                  <strong>{selectedMachine.name}</strong>
                </div>
                <div>
                  <span className="text-[#64748B] block text-[10px] uppercase">{isKo ? '라인 / 분류' : 'Line / Phân loại'}</span>
                  <strong className="font-mono-data">{selectedMachine.lineCode}</strong> · {selectedMachine.category}
                </div>
                <div>
                  <span className="text-[#64748B] block text-[10px] uppercase">{isKo ? '시리얼 번호' : 'Serial'}</span>
                  <strong className="font-mono-data">{selectedMachine.serialNumber}</strong>
                </div>
                <div>
                  <span className="text-[#64748B] block text-[10px] uppercase">Availability / Util</span>
                  <strong className="font-mono-data text-[#15803D]">
                    {selectedMachine.availabilityPct}% / {selectedMachine.utilizationPct}%
                  </strong>
                </div>
                <div>
                  <span className="text-[#64748B] block text-[10px] uppercase">{isKo ? '최근 PM / 차기 PM' : 'PM gần nhất / Kế tiếp'}</span>
                  <strong className="font-mono-data">
                    {selectedMachine.lastPmDate} → {selectedMachine.nextPmDate}
                  </strong>
                </div>
                <div>
                  <span className="text-[#64748B] block text-[10px] uppercase">{isKo ? 'PM 상태' : 'Tình trạng PM'}</span>
                  <strong className={selectedMachine.pmStatus === 'Overdue' ? 'text-[#B91C1C]' : 'text-[#15803D]'}>
                    {trPmStatus(selectedMachine.pmStatus)}
                  </strong>
                </div>
              </div>

              {/* 5-Week Availability Telemetry Chart inside Modal */}
              <div className="bg-white border border-[#D4CCB8] p-3.5">
                <div className="text-[11px] font-bold uppercase text-[#475569] mb-2">
                  {isKo ? '설비 5주 가용률 · 가동률 추이 (%)' : 'Biểu đồ Availability & Utilization 5 tuần (%)'}
                </div>
                <div className="h-36">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={machineTrend} margin={{ top: 5, right: 10, left: -24, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5DEC9" />
                      <XAxis dataKey="wk" tick={{ fontSize: 10 }} />
                      <YAxis domain={[50, 100]} tick={{ fontSize: 10 }} />
                      <Tooltip />
                      <Line type="monotone" dataKey="avail" name="Availability %" stroke="#15803D" strokeWidth={2} />
                      <Line type="monotone" dataKey="util" name="Utilization %" stroke="#0B192C" strokeWidth={2} strokeDasharray="3 3" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Interactive Controls inside Modal */}
              {currentUser.canEdit && (
                <div className="bg-white border border-[#D4CCB8] p-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[#475569]">{isKo ? '상태 전환:' : 'Chuyển trạng thái:'}</span>
                    <select
                      aria-label="Machine Status"
                      value={selectedMachine.status}
                      onChange={(e) =>
                        updateEquipment(selectedMachine.id, {
                          status: e.target.value as EquipmentItem['status'],
                        })
                      }
                      className="border border-[#D4CCB8] bg-[#FAF7F0] px-2 py-1 font-semibold cursor-pointer"
                    >
                      <option value="Running">{isKo ? '가동 중 (Running)' : 'Running'}</option>
                      <option value="Maintenance">{isKo ? '보전 중 (Maintenance)' : 'Maintenance'}</option>
                      <option value="Setup">{isKo ? '셋업 중 (Setup)' : 'Setup'}</option>
                      <option value="Breakdown">{isKo ? '고장 (Breakdown)' : 'Breakdown'}</option>
                    </select>
                  </div>
                  <div className="flex items-center gap-2">
                    {selectedMachine.pmStatus !== 'Completed' && (
                      <button
                        type="button"
                        onClick={() =>
                          updateEquipment(selectedMachine.id, {
                            pmStatus: 'Completed',
                            lastPmDate: '2026-12-08',
                            status: 'Running',
                          })
                        }
                        className="px-2.5 py-1 bg-[#15803D] text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {isKo ? 'PM 완료 처리' : 'Hoàn tất PM'}
                      </button>
                    )}
                    {currentUser.canCreate && (
                      <button
                        type="button"
                        onClick={() => {
                          setNewCmMachineId(selectedMachine.id);
                          setSelectedMachineId(null);
                          setShowNewCmModal(true);
                        }}
                        className="px-2.5 py-1 bg-[#B91C1C] text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <AlertTriangle className="w-3.5 h-3.5" />
                        {isKo ? 'CM 고장 접수' : 'Báo hỏng CM'}
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div>
                <h4 className="font-bold uppercase tracking-wider text-[#475569] mb-2">
                  {isKo ? '보전 및 수리 이력 (클릭 시 이벤트 상세 편집)' : 'Lịch sử bảo trì & sửa chữa (Nhấp để cập nhật sự kiện)'}
                </h4>
                <div className="space-y-2">
                  {maintenanceEvents
                    .filter((ev) => ev.machineId === selectedMachine.id)
                    .map((ev) => (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => openEventModal(ev)}
                        className="w-full bg-white border border-[#D4CCB8] hover:border-[#0B192C] p-3 text-left cursor-pointer"
                      >
                        <div className="flex items-center justify-between font-bold">
                          <span className="font-mono-data">
                            {ev.id} ({ev.type})
                          </span>
                          <span>{trRepairStatus(ev.repairStatus)}</span>
                        </div>
                        <div className="mt-1 text-[#14181F]">{ev.description}</div>
                        <div className="mt-1 text-[#64748B]">
                          {isKo ? '담당' : 'KTV'}: {ev.technician} · Downtime: {ev.downtimeHours}h
                        </div>
                      </button>
                    ))}
                  {maintenanceEvents.filter((ev) => ev.machineId === selectedMachine.id).length ===
                    0 && (
                    <div className="bg-white border border-[#D4CCB8] p-3 text-[#64748B]">
                      {isKo ? '해당 기간 내 특이 고장 이력이 없습니다.' : 'Chưa ghi nhận sự cố bất thường trong kỳ.'}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DEEP EVENT DETAIL & REPAIR EDITOR MODAL */}
      {selectedEvent && (
        <div
          className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4"
          onClick={() => setSelectedEventId(null)}
        >
          <div
            className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-xl w-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#0B192C] text-white px-5 py-3 flex items-center justify-between">
              <span className="text-sm font-bold font-mono-data">
                {isKo ? '보전 작업 상세' : 'Chi tiết sự kiện'} {selectedEvent.id} · {selectedEvent.machineCode}
              </span>
              <button type="button" onClick={() => setSelectedEventId(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <div className="bg-white border border-[#D4CCB8] p-3.5 space-y-1.5">
                <div>
                  <strong>{isKo ? '벤더:' : 'Vendor:'}</strong> {selectedEvent.vendorId} ({selectedEvent.type})
                </div>
                <div>
                  <strong>{isKo ? '내용:' : 'Mô tả:'}</strong> {selectedEvent.description}
                </div>
                <div>
                  <strong>{isKo ? '소요 시간:' : 'Thời gian:'}</strong> {selectedEvent.startTime} →{' '}
                  {selectedEvent.endTime} ({selectedEvent.downtimeHours} {isKo ? '시간' : 'giờ'})
                </div>
              </div>

              {currentUser.canEdit ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    updateMaintenanceEvent(selectedEvent.id, {
                      rootCause: editCause,
                      technician: editTech,
                      repairStatus: editStatus,
                      endTime:
                        editStatus === 'Completed'
                          ? '2026-12-08 ' + new Date().toTimeString().slice(0, 5)
                          : selectedEvent.endTime,
                    });
                    setSelectedEventId(null);
                  }}
                  className="bg-white border border-[#D4CCB8] p-3.5 space-y-2.5"
                >
                  <div className="font-bold uppercase text-[#475569]">
                    {isKo ? '조치 결과 및 근본 원인 업데이트' : 'Cập nhật Nguyên nhân gốc & Trạng thái sửa chữa'}
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">{isKo ? '근본 원인' : 'Nguyên nhân gốc'}</label>
                    <input
                      type="text"
                      value={editCause}
                      onChange={(e) => setEditCause(e.target.value)}
                      className="w-full border border-[#D4CCB8] px-2.5 py-1.5 bg-white"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-semibold mb-1">{isKo ? '담당 엔지니어' : 'Kỹ thuật viên'}</label>
                      <input
                        type="text"
                        value={editTech}
                        onChange={(e) => setEditTech(e.target.value)}
                        className="w-full border border-[#D4CCB8] px-2.5 py-1.5 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">{isKo ? '수리 상태' : 'Trạng thái'}</label>
                      <select
                        value={editStatus}
                        onChange={(e) =>
                          setEditStatus(e.target.value as MaintenanceEvent['repairStatus'])
                        }
                        className="w-full border border-[#D4CCB8] px-2.5 py-1.5 bg-white"
                      >
                        <option value="In Progress">{trRepairStatus('In Progress')}</option>
                        <option value="Waiting Spare Parts">{trRepairStatus('Waiting Spare Parts')}</option>
                        <option value="Scheduled">{trRepairStatus('Scheduled')}</option>
                        <option value="Completed">{trRepairStatus('Completed')}</option>
                      </select>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    {currentUser.canCreate ? (
                      <button
                        type="button"
                        onClick={() => {
                          openNewsComposer({
                            category: 'THIẾT BỊ',
                            vendorId: selectedEvent.vendorId,
                            department: 'EQM',
                            linkedPage: 'eqm',
                            imageUrl: IMAGE_ASSETS.eqmCnc,
                            sourceType: 'Escalated Record',
                            headline: `EQM (${selectedEvent.vendorId}): ${selectedEvent.id} — ${selectedEvent.machineCode}`,
                            summary: `${selectedEvent.description} (${selectedEvent.repairStatus})`,
                            fullText: [
                              `Cập nhật từ hồ sơ bảo trì ${selectedEvent.id} đối với thiết bị ${selectedEvent.machineCode} tại ${selectedEvent.vendorId}.`,
                              `Nguyên nhân: ${editCause || selectedEvent.rootCause}. Kỹ thuật viên: ${editTech || selectedEvent.technician}.`,
                            ],
                          });
                          setSelectedEventId(null);
                        }}
                        className="px-2.5 py-1 bg-[#F2EDE1] border border-[#0B192C] text-[#0B192C] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Newspaper className="w-3 h-3" />
                        {isKo ? '뉴스 발행' : 'Phát hành bản tin EQM'}
                      </button>
                    ) : (
                      <span />
                    )}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedEventId(null)}
                        className="px-3 py-1 border border-[#D4CCB8] bg-[#FAF7F0] font-semibold cursor-pointer"
                      >
                        {isKo ? '닫기' : 'Đóng'}
                      </button>
                      <button
                        type="submit"
                        className="px-3.5 py-1 bg-[#0B192C] text-white font-semibold cursor-pointer"
                      >
                        {isKo ? '저장' : 'Lưu cập nhật'}
                      </button>
                    </div>
                  </div>
                </form>
              ) : (
                <div className="bg-white border border-[#D4CCB8] p-3.5 space-y-1">
                  <div><strong>{isKo ? '근본 원인:' : 'Nguyên nhân gốc:'}</strong> {selectedEvent.rootCause}</div>
                  <div><strong>{isKo ? '담당:' : 'KTV:'}</strong> {selectedEvent.technician}</div>
                  <div><strong>{isKo ? '상태:' : 'Trạng thái:'}</strong> {trRepairStatus(selectedEvent.repairStatus)}</div>
                </div>
              )}

              {/* Linked MRO parts for this vendor */}
              <div className="bg-white border border-[#D4CCB8] p-3">
                <div className="font-bold uppercase text-[#475569] mb-1.5">
                  {isKo ? `${selectedEvent.vendorId} MRO 예비품 현황` : `Phụ tùng MRO liên quan tại ${selectedEvent.vendorId}`}
                </div>
                <div className="space-y-1">
                  {mroParts
                    .filter((p) => p.vendorId === selectedEvent.vendorId)
                    .map((p) => (
                      <div key={p.id} className="flex items-center justify-between border-t border-[#E5DEC9] pt-1">
                        <span className="font-mono-data font-semibold">
                          {p.partCode} — {p.partName}
                        </span>
                        <span className={p.shortageQty > 0 ? 'text-[#B91C1C] font-bold' : 'text-[#15803D]'}>
                          {p.availableQty}/{p.requiredQty} ({p.purchaseStatus})
                        </span>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CREATE NEW CM EVENT MODAL */}
      {showNewCmModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setShowNewCmModal(false)}
        >
          <form
            onSubmit={handleCreateCm}
            className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-md w-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#B91C1C] text-white px-5 py-3 flex items-center justify-between">
              <span className="text-sm font-bold">
                {isKo ? '설비 고장 접수 (Corrective Maintenance)' : 'Ghi nhận sự cố thiết bị (Corrective Maintenance)'}
              </span>
              <button type="button" onClick={() => setShowNewCmModal(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1">{isKo ? '대상 설비' : 'Thiết bị'}</label>
                <select
                  value={newCmMachineId}
                  onChange={(e) => setNewCmMachineId(e.target.value)}
                  className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5"
                >
                  {equipment.map((eq) => (
                    <option key={eq.id} value={eq.id}>
                      {eq.machineCode} ({eq.vendorId}) — {eq.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">{isKo ? '고장 / 정지 내용' : 'Mô tả lỗi / Breakdown'}</label>
                <textarea
                  required
                  rows={2}
                  value={newCmDesc}
                  onChange={(e) => setNewCmDesc(e.target.value)}
                  placeholder={isKo ? '예: Z축 센서 이상으로 설비 정지...' : 'Ví dụ: Lỗi cảm biến trục Z dừng máy...'}
                  className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">{isKo ? '추정 원인' : 'Nguyên nhân dự kiến'}</label>
                <input
                  type="text"
                  value={newCmCause}
                  onChange={(e) => setNewCmCause(e.target.value)}
                  placeholder={isKo ? '센서 및 신호 배선 점검 필요' : 'Kiểm tra cảm biến hoặc dây tín hiệu'}
                  className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">{isKo ? '담당 엔지니어' : 'Kỹ thuật viên xử lý'}</label>
                <input
                  type="text"
                  value={newCmTech}
                  onChange={(e) => setNewCmTech(e.target.value)}
                  className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewCmModal(false)}
                  className="px-3 py-1.5 border border-[#D4CCB8] bg-white font-semibold cursor-pointer"
                >
                  {isKo ? '취소' : 'Hủy'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#0B192C] text-white font-semibold cursor-pointer"
                >
                  {isKo ? 'CM 티켓 저장' : 'Lưu phiếu CM'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
