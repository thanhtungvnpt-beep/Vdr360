import React, { useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ChevronRight,
  Lock,
  Newspaper,
  Plus,
  Upload,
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
  IngestionModeBanner,
  KpiEditorialBox,
} from '../components/EditorialPrimitives';
import { EquipmentItem, EquipmentTransfer, MaintenanceEvent, VendorId } from '../types/platform';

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
    updateTransferStatus,
    uploadEvidenceFile,
    openNewsComposer,
    setActivePage,
    currentUser,
    isVendorLocked,
    canManualInputForModule,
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

  const canManualEqm = canManualInputForModule('eqm');
  const canReportCm = currentUser.canEdit && canManualEqm;
  const canApproveEqm = currentUser.canCreate && currentUser.canEdit && canManualEqm;
  const canManageTransfer =
    currentUser.role === 'Central Group Admin' ||
    currentUser.role === 'EQM Department Lead' ||
    (currentUser.vendorScope === 'ALL' && currentUser.canApproveAI);

  const canEditVendor = (vId: VendorId) =>
    canManualEqm &&
    currentUser.canEdit &&
    (currentUser.vendorScope === 'ALL' || currentUser.vendorScope === vId);

  const scopedEquipment =
    currentUser.vendorScope === 'ALL'
      ? selectedVendorFilter === 'ALL'
        ? equipment
        : equipment.filter((e) => e.vendorId === selectedVendorFilter)
      : equipment.filter((e) => e.vendorId === currentUser.vendorScope);

  const [subTab, setSubTab] = useState('overview');
  const [selectedMachineId, setSelectedMachineId] = useState<string | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  // CM Ticket Modal
  const [showNewCmModal, setShowNewCmModal] = useState(false);
  const [newCmDesc, setNewCmDesc] = useState('');
  const [newCmCause, setNewCmCause] = useState('');
  const [newCmTech, setNewCmTech] = useState(currentUser.name);
  const [newCmMachineId, setNewCmMachineId] = useState('');

  // PM Schedule Modal
  const [showNewPmModal, setShowNewPmModal] = useState(false);
  const [newPmMachineId, setNewPmMachineId] = useState('');
  const [newPmDesc, setNewPmDesc] = useState('');
  const [newPmTech, setNewPmTech] = useState(currentUser.name);
  const [newPmDate, setNewPmDate] = useState('2026-12-10');

  // Equipment Transfer Modal
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [trMachineCode, setTrMachineCode] = useState('');
  const [trMachineName, setTrMachineName] = useState('');
  const [trFromVendor, setTrFromVendor] = useState<VendorId>(vendors[0]?.id || 'KHV');
  const [trToVendor, setTrToVendor] = useState<VendorId>(vendors[1]?.id || vendors[0]?.id || 'KTECH');
  const [trDate, setTrDate] = useState('2026-12-10');
  const [trReason, setTrReason] = useState('');

  // MRO Stock inline drafts
  const [mroDraftQty, setMroDraftQty] = useState<Record<string, string>>({});

  // Event drawer edit state
  const [editCause, setEditCause] = useState('');
  const [editTech, setEditTech] = useState('');
  const [editStatus, setEditStatus] = useState<MaintenanceEvent['repairStatus']>('In Progress');
  const [editChecklist, setEditChecklist] = useState<
    NonNullable<MaintenanceEvent['pmChecklist']>
  >([]);
  const [editAfterPhotoUrl, setEditAfterPhotoUrl] = useState('');
  const [uploadingAfterPhoto, setUploadingAfterPhoto] = useState(false);

  const getDefaultChecklist = (
    ev: MaintenanceEvent
  ): NonNullable<MaintenanceEvent['pmChecklist']> => {
    if (ev.pmChecklist && ev.pmChecklist.length > 0) {
      return ev.pmChecklist.map((it) => ({ ...it }));
    }
    const completed = ev.repairStatus === 'Completed';
    if (ev.type === 'PM') {
      return [
        { label: 'Kiểm tra nguồn, áp suất khí/chân không', koLabel: '전원 및 공압/진공 압력 점검', checked: completed },
        { label: 'Vệ sinh & bôi trơn trục dẫn hướng', koLabel: '가이드 레일 청소 및 윤활', checked: completed },
        { label: 'Hiệu chuẩn thông số & cảm biến an toàn', koLabel: '파라미터 및 안전 센서 교정', checked: completed },
        { label: 'Chạy thử nghiệm thu & bàn giao Line', koLabel: '시운전 검수 및 라인 인계', checked: completed },
      ];
    }
    return [
      { label: 'Cô lập nguồn LOTO & khoanh vùng lỗi', koLabel: 'LOTO 전원 차단 및 고장 부위 격리', checked: true },
      { label: 'Thay thế / sửa chữa cụm linh kiện lỗi', koLabel: '결함 부품 교체 및 수리 완료', checked: completed },
      { label: 'Kiểm tra chạy không tải & độ rung/nhiệt', koLabel: '무부하 시운전 및 진동/온도 점검', checked: completed },
      { label: 'Xác nhận an toàn & mở lại sản xuất', koLabel: '안전 확인 및 생산 가동 복귀', checked: completed },
    ];
  };

  const notify = (msg: string) => {
    setSaveNotice(msg);
    setTimeout(() => setSaveNotice(null), 3500);
  };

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
    setEditChecklist(getDefaultChecklist(ev));
    setEditAfterPhotoUrl(ev.afterPhotoUrl || '');
  };

  const openCmModal = (preferredMachineId?: string) => {
    const fallbackId = preferredMachineId || scopedEquipment[0]?.id || '';
    setNewCmMachineId(fallbackId);
    setNewCmTech(currentUser.name);
    setShowNewCmModal(true);
  };

  const openPmModal = () => {
    setNewPmMachineId(scopedEquipment[0]?.id || '');
    setNewPmTech(currentUser.name);
    setNewPmDesc('');
    setNewPmDate('2026-12-10');
    setShowNewPmModal(true);
  };

  const effectiveVendorFilter: VendorId | 'ALL' =
    isVendorLocked && currentUser.vendorScope !== 'ALL'
      ? currentUser.vendorScope
      : selectedVendorFilter;

  const filteredVendors =
    effectiveVendorFilter === 'ALL'
      ? vendors
      : vendors.filter((v) => v.id === effectiveVendorFilter);
  const filteredEquipment =
    effectiveVendorFilter === 'ALL'
      ? equipment
      : equipment.filter((e) => e.vendorId === effectiveVendorFilter);
  const filteredEvents =
    effectiveVendorFilter === 'ALL'
      ? maintenanceEvents
      : maintenanceEvents.filter((m) => m.vendorId === effectiveVendorFilter);
  const filteredMro =
    effectiveVendorFilter === 'ALL'
      ? mroParts
      : mroParts.filter((p) => p.vendorId === effectiveVendorFilter);
  const filteredTransfers =
    effectiveVendorFilter === 'ALL'
      ? transfers
      : transfers.filter(
          (t) => t.fromVendor === effectiveVendorFilter || t.toVendor === effectiveVendorFilter
        );

  const totalEqm = filteredVendors.reduce((a, v) => a + v.totalEquipment, 0);
  const runningEqm = filteredVendors.reduce((a, v) => a + v.runningEquipment, 0);
  const breakdownEqm = filteredVendors.reduce((a, v) => a + v.breakdownEquipment, 0);
  const pmDueEqm = filteredVendors.reduce((a, v) => a + v.maintenanceEquipment, 0);
  const availabilityPct = totalEqm ? ((runningEqm / totalEqm) * 100).toFixed(1) : '0.0';
  const utilizationPct = Math.max(0, Number(availabilityPct) - 2.9).toFixed(1);

  const availNum = Number(availabilityPct);
  const utilNum = Number(utilizationPct);
  const EQM_AVAILABILITY_TREND = [
    { week: 'W-4', availability: Math.max(50, Number((availNum - 2.6).toFixed(1))), utilization: Math.max(45, Number((utilNum - 3.9).toFixed(1))) },
    { week: 'W-3', availability: Math.max(50, Number((availNum - 1.4).toFixed(1))), utilization: Math.max(45, Number((utilNum - 2.7).toFixed(1))) },
    { week: 'W-2', availability: Math.max(50, Number((availNum - 0.7).toFixed(1))), utilization: Math.max(45, Number((utilNum - 1.4).toFixed(1))) },
    { week: 'W-1', availability: Math.max(50, Number((availNum - 0.2).toFixed(1))), utilization: Math.max(45, Number((utilNum - 0.5).toFixed(1))) },
    { week: isKo ? '금주' : 'Tuần này', availability: availNum, utilization: utilNum },
  ];

  // Live operational summary metrics for Overview
  const liveBreakdowns = filteredEquipment.filter((e) => e.status === 'Breakdown');
  const liveOverduePm = filteredEquipment.filter((e) => e.pmStatus === 'Overdue');
  const liveShortMro = filteredMro.filter((p) => p.shortageQty > 0);
  const liveActiveTransfers = filteredTransfers.filter((t) => t.status !== 'Completed');

  const handleCreateCm = (e: React.FormEvent) => {
    e.preventDefault();
    const machine = scopedEquipment.find((m) => m.id === newCmMachineId) || scopedEquipment[0];
    if (!machine || !newCmDesc.trim() || !canEditVendor(machine.vendorId)) return;
    addMaintenanceEvent({
      type: 'CM',
      machineId: machine.id,
      machineCode: machine.machineCode,
      vendorId: machine.vendorId,
      description: newCmDesc.trim(),
      rootCause: newCmCause.trim() || (isKo ? '근본 원인 점검 중' : 'Đang kiểm tra nguyên nhân gốc'),
      technician: newCmTech.trim() || currentUser.name,
      startTime: '2026-12-08 ' + new Date().toTimeString().slice(0, 5),
      endTime: 'Pending',
      repairStatus: 'In Progress',
      downtimeHours: 1.0,
    });
    setNewCmDesc('');
    setNewCmCause('');
    setShowNewCmModal(false);
    notify(
      isKo
        ? `${machine.machineCode} CM 고장 신고 완료 (생산 라인 ${machine.lineCode} → 정지 연동)`
        : `Đã báo hỏng CM ${machine.machineCode} — Line ${machine.lineCode} (${machine.vendorId}) tự động chuyển Stopped.`
    );
  };

  const handleCreatePm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canApproveEqm) return;
    const machine = scopedEquipment.find((m) => m.id === newPmMachineId) || scopedEquipment[0];
    if (!machine || !newPmDesc.trim() || !canEditVendor(machine.vendorId)) return;
    addMaintenanceEvent({
      type: 'PM',
      machineId: machine.id,
      machineCode: machine.machineCode,
      vendorId: machine.vendorId,
      description: newPmDesc.trim(),
      rootCause: isKo ? '정기 예방보전 계획' : 'Kế hoạch bảo dưỡng định kỳ',
      technician: newPmTech.trim() || currentUser.name,
      startTime: `${newPmDate} 08:00`,
      endTime: `${newPmDate} 11:00`,
      repairStatus: 'Scheduled',
      downtimeHours: 3.0,
    });
    setShowNewPmModal(false);
    notify(
      isKo
        ? `${machine.machineCode} PM 일정 등록 완료`
        : `Đã lập lịch PM mới cho ${machine.machineCode} (${newPmDate}).`
    );
  };

  const handleCreateTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageTransfer || !trMachineCode.trim() || !trMachineName.trim() || trFromVendor === trToVendor) {
      return;
    }
    addTransfer({
      machineCode: trMachineCode.trim().toUpperCase(),
      machineName: trMachineName.trim(),
      fromVendor: trFromVendor,
      toVendor: trToVendor,
      reason: trReason.trim() || (isKo ? '생산능력 보전 및 라인 지원' : 'Hỗ trợ công suất dây chuyền'),
      transferDate: trDate,
      status: 'Approved',
    });
    setShowTransferModal(false);
    setTrMachineCode('');
    setTrMachineName('');
    setTrReason('');
    notify(
      isKo
        ? `${trMachineCode.trim().toUpperCase()} (${trFromVendor} → ${trToVendor}) 이관 지시 생성 완료`
        : `Đã tạo lệnh điều chuyển ${trMachineCode.trim().toUpperCase()} (${trFromVendor} → ${trToVendor}).`
    );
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
          canReportCm && scopedEquipment.length > 0 ? (
            <button
              type="button"
              onClick={() => openCmModal()}
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#B91C1C] text-white text-xs font-semibold hover:bg-[#991B1B] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {isKo ? '고장 신고 (CM)' : 'Báo hỏng (CM)'}
            </button>
          ) : undefined
        }
      />

      <IngestionModeBanner
        moduleId="eqm"
        departmentNoteVi="Trạng thái máy, PM/CM và tồn kho MRO đang nhận tự động từ hệ thống CMMS/ERP Local. Chuyển sang Song song hoặc Nhập tay nếu cần cập nhật trực tiếp."
        departmentNoteKo="설비 가동 상태, PM/CM 및 MRO 재고는 로컬 CMMS/ERP API에서 자동 수신 중입니다."
      />

      {/* Governance & Permission Notice */}
      <div className="bg-[#F2EDE1] border border-[#D4CCB8] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-[#14181F]">
          {(!canApproveEqm || !canManageTransfer) && (
            <Lock className="w-3.5 h-3.5 text-[#B91C1C] shrink-0" />
          )}
          <span>
            {canManageTransfer
              ? isKo
                ? `권한 확인 (${currentUser.role}): CM/PM 승인, MRO 재고 조정 및 공장 간 설비 이관 지시 전권 보유.`
                : `Phân quyền (${currentUser.role}): Toàn quyền nghiệm thu CM/PM, chốt tồn MRO và điều chuyển thiết bị liên nhà máy.`
              : canApproveEqm
                ? isKo
                  ? `권한 확인 (${currentUser.role}): 자사 설비 CM/PM 승인 및 MRO 관리 가능 (공장 간 이관은 EQM Lead / Group Admin 전용).`
                  : `Phân quyền (${currentUser.role}): Nghiệm thu đóng CM/PM & cập nhật MRO trong Vendor (Điều chuyển liên Vendor thuộc EQM Lead / Group Admin).`
                : isKo
                  ? `권한 제한 (${currentUser.role}): 자사 설비 고장 신고(CM)·수리 현황·MRO 재고 입력만 가능하며, 완료 승인(Completed)은 관리자 전용입니다.`
                  : `Phân quyền (${currentUser.role}): Được báo hỏng CM, cập nhật tiến độ sửa & tồn MRO tại Vendor; quyền chốt Hoàn tất CM/PM thuộc Vendor Manager / EQM Lead.`}
          </span>
        </div>
        {saveNotice && (
          <span className="font-semibold text-[#15803D] bg-[#DCFCE7] px-2.5 py-0.5">
            {saveNotice}
          </span>
        )}
      </div>

      {/* 6 Top KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiEditorialBox
          label={isKo ? '총 보유 설비' : 'Tổng thiết bị'}
          value={totalEqm.toLocaleString()}
          sublabel={
            effectiveVendorFilter === 'ALL'
              ? isKo
                ? `${vendors.length}개 벤더`
                : `${vendors.length} Vendor`
              : effectiveVendorFilter
          }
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
          tone={breakdownEqm > 0 ? 'risk' : 'good'}
          sublabel={breakdownEqm > 0 ? (isKo ? '즉시 조치 필요' : 'Cần xử lý ngay') : (isKo ? '안정' : 'Ổn định')}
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
          tone={Number(availabilityPct) >= 90 ? 'good' : 'warn'}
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
                    ? `${effectiveVendorFilter === 'ALL' ? `${vendors.length}개 벤더` : effectiveVendorFilter} 설비 가용률 ${availabilityPct}% — 고장 ${breakdownEqm}대 · PM 초과 ${liveOverduePm.length}대`
                    : `Khả dụng thiết bị ${effectiveVendorFilter === 'ALL' ? `${vendors.length} Vendor` : effectiveVendorFilter} đạt ${availabilityPct}% — ${breakdownEqm} máy dừng CM · ${liveOverduePm.length} máy quá hạn PM`}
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
                  {liveBreakdowns.length > 0
                    ? isKo
                      ? `즉시 복구 대상: ${liveBreakdowns.map((b) => `${b.machineCode} (${b.vendorId})`).join(', ')}. MRO 부족 품목 ${liveShortMro.length}건을 연계 추적 중입니다.`
                      : `Trọng tâm phục hồi hiện tại: ${liveBreakdowns.map((b) => `${b.machineCode} (${b.vendorId})`).join(', ')}. Đang theo dõi đồng bộ ${liveShortMro.length} mã vật tư MRO thiếu hụt.`
                    : isKo
                      ? `현재 선택 범위 내 중대 고장 정지 설비가 없으며 가동률 ${utilizationPct}%로 안정 유지 중입니다.`
                      : `Hiện không có máy trọng yếu nào dừng Breakdown trong phạm vi đang lọc; hiệu suất khai thác đạt ${utilizationPct}%.`}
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
                      {filteredVendors.map((v) => {
                        const avail = ((v.runningEquipment / v.totalEquipment) * 100).toFixed(1);
                        const isLow = Number(avail) < 88;
                        return (
                          <tr
                            key={v.id}
                            onClick={() => {
                              if (!isVendorLocked) {
                                setSelectedVendorFilter(v.id);
                              }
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

              {/* Live Equipment Critical Cards */}
              <div>
                <h3 className="font-serif-editorial text-base font-bold text-[#14181F] border-b border-[#14181F] pb-1 mb-2.5">
                  {isKo ? 'C. 설비·보전 실시간 경보' : 'C. Điểm nóng Thiết bị & Bảo trì (Trực tiếp)'}
                </h3>
                <div className="grid sm:grid-cols-2 gap-3">
                  {[
                    {
                      tag: isKo ? '고장 정지 (CM)' : 'SỰ CỐ BREAKDOWN (CM)',
                      color: liveBreakdowns.length > 0 ? 'text-[#B91C1C]' : 'text-[#15803D]',
                      title:
                        liveBreakdowns.length > 0
                          ? isKo
                            ? `${liveBreakdowns.length}대 고장 정지 (${liveBreakdowns[0].machineCode})`
                            : `${liveBreakdowns.length} máy đang dừng (${liveBreakdowns[0].machineCode})`
                          : isKo
                            ? '핵심 설비 고장 정지 0건'
                            : 'Không có máy trọng yếu dừng CM',
                      desc:
                        liveBreakdowns.length > 0
                          ? isKo
                            ? `${liveBreakdowns[0].vendorId} · ${liveBreakdowns[0].lineCode} 라인 복구 조치 중`
                            : `Tại ${liveBreakdowns[0].vendorId} · Line ${liveBreakdowns[0].lineCode} đang xử lý.`
                          : isKo
                            ? '모든 모니터링 대상 설비가 가동 중입니다.'
                            : 'Tất cả máy trọng yếu đang vận hành bình thường.',
                      actionTab: 'cm',
                    },
                    {
                      tag: isKo ? '예방보전 (PM)' : 'LỊCH BẢO DƯỠNG (PM)',
                      color: liveOverduePm.length > 0 ? 'text-[#B45309]' : 'text-[#15803D]',
                      title: isKo
                        ? `PM 기한 초과 ${liveOverduePm.length}대`
                        : `${liveOverduePm.length} máy quá hạn PM định kỳ`,
                      desc:
                        liveOverduePm.length > 0
                          ? isKo
                            ? `대상: ${liveOverduePm.map((m) => m.machineCode).join(', ')}`
                            : `Danh sách: ${liveOverduePm.map((m) => m.machineCode).join(', ')}`
                          : isKo
                            ? '모든 설비 PM 일정이 기한 내 완료되었습니다.'
                            : 'Toàn bộ thiết bị đã hoàn tất PM đúng hạn.',
                      actionTab: 'pm',
                    },
                    {
                      tag: isKo ? 'MRO 예비품' : 'PHỤ TÙNG MRO',
                      color: liveShortMro.length > 0 ? 'text-[#B45309]' : 'text-[#15803D]',
                      title: isKo
                        ? `재고 부족 부품 ${liveShortMro.length}건`
                        : `${liveShortMro.length} mã phụ tùng MRO đang thiếu`,
                      desc:
                        liveShortMro.length > 0
                          ? isKo
                            ? `${liveShortMro[0].partCode} (${liveShortMro[0].vendorId}) 부족 ${liveShortMro[0].shortageQty}개`
                            : `${liveShortMro[0].partCode} (${liveShortMro[0].vendorId}) thiếu ${liveShortMro[0].shortageQty} chiếc`
                          : isKo
                            ? '주요 MRO 예비품 안전 재고 충족.'
                            : 'Kho phụ tùng dự phòng đang đủ định mức.',
                      actionTab: 'mro',
                    },
                    {
                      tag: isKo ? '설비 이관' : 'ĐIỀU CHUYỂN THIẾT BỊ',
                      color: 'text-[#0B192C]',
                      title: isKo
                        ? `진행 중 설비 이관 ${liveActiveTransfers.length}건`
                        : `${liveActiveTransfers.length} lệnh điều chuyển đang hiệu lực`,
                      desc:
                        liveActiveTransfers.length > 0
                          ? `${liveActiveTransfers[0].machineCode}: ${liveActiveTransfers[0].fromVendor} → ${liveActiveTransfers[0].toVendor}`
                          : isKo
                            ? '현재 대기 중인 공장 간 이관 건이 없습니다.'
                            : 'Hiện chưa có lệnh điều chuyển nào đang mở.',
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

      {/* DEDICATED SETUP PROGRESS SCREEN (Interactive 5-Step Milestones & QA Buy-off) */}
      {subTab === 'setup' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#D4CCB8] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="font-serif-editorial text-base font-bold text-[#14181F]">
                  {isKo
                    ? '신규 라인·모델 설비 셋업 체크리스트 (단계 클릭으로 직접 체크)'
                    : 'Tiến độ Lắp đặt & Nghiệm thu Thiết bị 5 bước (Nhấp từng bước để đánh dấu)'}
                </h3>
                <p className="text-[11px] text-[#475569]">
                  {isKo
                    ? '1~4단계는 현장 엔지니어가 체크하고, 최종 5단계 QA Buy-off는 Vendor Manager/Lead가 승인합니다.'
                    : 'Bước 1–4 do kỹ thuật viên xác nhận; Bước 5 (QA Buy-off) do Vendor Manager / EQM Lead chốt đưa máy vào chạy.'}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredEquipment.map((eq) => {
                const defaultSteps: boolean[] =
                  eq.setupSteps && eq.setupSteps.length === 5
                    ? eq.setupSteps
                    : eq.status === 'Running'
                      ? [true, true, true, true, true]
                      : eq.status === 'Maintenance'
                        ? [true, true, true, true, false]
                        : eq.status === 'Setup'
                          ? [true, true, true, false, false]
                          : [true, true, false, false, false];
                const completedSteps = defaultSteps.filter(Boolean).length;
                const overallPct = Math.round((completedSteps / 5) * 100);
                const editable = canEditVendor(eq.vendorId);
                const stepLabels = [
                  isKo ? '1. 기초/반입' : '1. Định vị',
                  isKo ? '2. 전원/공압' : '2. Điện/Khí',
                  isKo ? '3. 정밀 교정' : '3. Hiệu chuẩn',
                  isKo ? '4. Dry Run' : '4. Chạy thử',
                  '5. QA Buy-off',
                ];

                return (
                  <div
                    key={eq.id}
                    className="border border-[#D4CCB8] bg-[#FAF7F0] p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedMachineId(eq.id)}
                        className="text-left hover:underline cursor-pointer"
                      >
                        <span className="font-mono-data font-bold text-[#0B192C] text-xs">
                          {eq.machineCode}
                        </span>
                        <span className="text-xs text-[#64748B] mx-1.5">·</span>
                        <span className="text-xs font-semibold text-[#14181F]">{eq.vendorId}</span>
                      </button>
                      <div className="flex items-center gap-2">
                        <span className="font-mono-data text-[11px] font-bold text-[#0B192C]">
                          {completedSteps}/5 ({overallPct}%)
                        </span>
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
                    </div>
                    <div className="text-xs font-medium text-[#334155]">
                      {eq.name} ({eq.lineCode})
                    </div>
                    <div className="grid grid-cols-5 gap-1.5 text-[10px]">
                      {stepLabels.map((label, idx) => {
                        const done = defaultSteps[idx];
                        const canTickStep = editable && (idx < 4 || canApproveEqm);
                        return (
                          <button
                            key={label}
                            type="button"
                            disabled={!canTickStep}
                            onClick={() => {
                              if (!canTickStep) return;
                              const nextSteps = defaultSteps.map((s, i) => (i === idx ? !s : s));
                              const allFiveDone = nextSteps.every(Boolean);
                              updateEquipment(eq.id, {
                                setupSteps: nextSteps,
                                ...(idx === 4 && allFiveDone && canApproveEqm
                                  ? { status: 'Running' }
                                  : {}),
                              });
                              notify(
                                isKo
                                  ? `${eq.machineCode} "${label}" 체크 상태 변경됨`
                                  : `Đã cập nhật "${label}" cho ${eq.machineCode}.`
                              );
                            }}
                            className={`text-left border p-1.5 transition-colors ${
                              done
                                ? 'bg-[#DCFCE7] border-[#86EFAC] text-[#14532D]'
                                : 'bg-white border-[#E5DEC9] text-[#475569]'
                            } ${canTickStep ? 'hover:border-[#0B192C] cursor-pointer' : 'opacity-75 cursor-default'}`}
                          >
                            <div className="truncate font-semibold">{label}</div>
                            <div className="font-mono-data font-bold mt-1 flex items-center justify-between">
                              <span>{done ? 'DONE' : 'WAIT'}</span>
                              {idx === 4 && !canApproveEqm && <Lock className="w-2.5 h-2.5" />}
                            </div>
                          </button>
                        );
                      })}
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
          <div className="px-4 py-3 bg-[#F2EDE1] border-b border-[#D4CCB8] flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-serif-editorial text-base font-bold text-[#14181F]">
              {subTab === 'pm'
                ? isKo
                  ? 'D. 예방보전 일정 (Preventive Maintenance)'
                  : 'D. Lịch Bảo dưỡng Phòng ngừa (Preventive Maintenance)'
                : isKo
                  ? 'E. 사후보전 및 고장 수리 관리 (Corrective Maintenance)'
                  : 'E. Quản lý Sửa chữa Sự cố (Corrective Maintenance)'}
            </h3>
            <div className="flex items-center gap-2">
              {subTab === 'pm' && canApproveEqm && scopedEquipment.length > 0 && (
                <button
                  type="button"
                  onClick={openPmModal}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#0B192C] text-white text-xs font-semibold hover:bg-[#1E3A5F] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {isKo ? '신규 PM 일정' : 'Lập lịch PM mới'}
                </button>
              )}
              {subTab === 'cm' && canReportCm && scopedEquipment.length > 0 && (
                <button
                  type="button"
                  onClick={() => openCmModal()}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#B91C1C] text-white text-xs font-semibold hover:bg-[#991B1B] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {isKo ? '고장 신고 (CM)' : 'Báo hỏng CM'}
                </button>
              )}
            </div>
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
                  <th className="py-2 px-3 text-right">{isKo ? '승인/완료' : 'Nghiệm thu'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DEC9]">
                {filteredEvents
                  .filter((ev) => (subTab === 'pm' ? ev.type === 'PM' : ev.type === 'CM'))
                  .map((ev) => {
                    const editable = canEditVendor(ev.vendorId);
                    return (
                      <tr
                        key={ev.id}
                        onClick={() => openEventModal(ev)}
                        className="hover:bg-[#FAF7F0] cursor-pointer"
                      >
                        <td className="py-2.5 px-3 font-mono-data font-bold text-[#0B192C]">
                          <div className="inline-flex items-center gap-1.5">
                            <span>{ev.id}</span>
                            {ev.afterPhotoUrl && (
                              <span title={isKo ? '작업 완료 사진 있음' : 'Có ảnh nghiệm thu'}>
                                <Camera className="w-3.5 h-3.5 text-[#0F766E]" />
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 font-mono-data font-semibold">{ev.machineCode}</td>
                        <td className="py-2.5 px-3 font-bold">{ev.vendorId}</td>
                        <td className="py-2.5 px-3 max-w-xs">
                          <div>{ev.description}</div>
                          {ev.pmChecklist && ev.pmChecklist.length > 0 && (
                            <div className="text-[10px] font-mono-data text-[#0F766E] mt-0.5">
                              Checklist: {ev.pmChecklist.filter((c) => c.checked).length}/{ev.pmChecklist.length}
                            </div>
                          )}
                        </td>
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
                          {ev.repairStatus !== 'Completed' && editable && canApproveEqm && (
                            <button
                              type="button"
                              onClick={() => {
                                updateMaintenanceEvent(ev.id, {
                                  repairStatus: 'Completed',
                                  endTime: '2026-12-08 ' + new Date().toTimeString().slice(0, 5),
                                });
                                notify(
                                  isKo
                                    ? `${ev.id} 완료 처리 및 설비 가동 복귀 완료`
                                    : `Đã nghiệm thu ${ev.id}, thiết bị ${ev.machineCode} đã chạy lại.`
                                );
                              }}
                              className="inline-flex items-center gap-1 px-2 py-1 bg-[#15803D] text-white text-[11px] font-semibold hover:bg-[#166534] cursor-pointer"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              {isKo ? '완료' : 'Hoàn tất'}
                            </button>
                          )}
                          {ev.repairStatus !== 'Completed' && editable && !canApproveEqm && (
                            <span className="text-[10px] text-[#64748B] inline-flex items-center gap-1">
                              <Lock className="w-3 h-3" />
                              {isKo ? '관리자 승인' : 'Chờ QL chốt'}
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

      {/* MRO TAB */}
      {subTab === 'mro' && (
        <div className="bg-white border border-[#D4CCB8]">
          <div className="px-4 py-3 bg-[#F2EDE1] border-b border-[#D4CCB8] flex items-center justify-between">
            <h3 className="font-serif-editorial text-base font-bold text-[#14181F]">
              {isKo
                ? 'F. 예비품 및 교체 부품 관리 (MRO Management)'
                : 'F. Quản lý Vật tư Dự phòng & Phụ tùng Thay thế (MRO Management)'}
            </h3>
            <span className="text-[11px] text-[#475569]">
              {isKo ? '실재고 입력 시 부족 수량 자동 계산' : 'Nhập số tồn kho thực tế để tự động trừ lượng thiếu'}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                  <th className="py-2 px-3 text-left">{isKo ? '부품 코드' : 'Mã phụ tùng'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '부품명' : 'Tên phụ tùng'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '벤더' : 'Vendor'}</th>
                  <th className="py-2 px-3 text-right">{isKo ? '소요량' : 'Cần'}</th>
                  <th className="py-2 px-3 text-right">{isKo ? '재고 (입력)' : 'Tồn kho (Chốt)'}</th>
                  <th className="py-2 px-3 text-right">{isKo ? '부족' : 'Thiếu'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '구매 상태' : 'Trạng thái mua'}</th>
                  <th className="py-2 px-3 text-left">ETA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DEC9]">
                {filteredMro.map((part) => {
                  const editable = canEditVendor(part.vendorId);
                  const draftVal = mroDraftQty[part.id] ?? String(part.availableQty);
                  const hasPendingChange =
                    mroDraftQty[part.id] !== undefined && Number(mroDraftQty[part.id]) !== part.availableQty;
                  return (
                    <tr key={part.id} className="hover:bg-[#FAF7F0]">
                      <td className="py-2.5 px-3 font-mono-data font-bold">{part.partCode}</td>
                      <td className="py-2.5 px-3 font-medium">{part.partName}</td>
                      <td className="py-2.5 px-3 font-bold">{part.vendorId}</td>
                      <td className="py-2.5 px-3 text-right font-mono-data">{part.requiredQty}</td>
                      <td className="py-2.5 px-3 text-right">
                        {editable ? (
                          <div className="inline-flex items-center gap-1 justify-end">
                            <input
                              type="number"
                              min={0}
                              max={99999}
                              aria-label={`Stock for ${part.partCode}`}
                              value={draftVal}
                              onChange={(e) =>
                                setMroDraftQty((prev) => ({ ...prev, [part.id]: e.target.value }))
                              }
                              className="w-16 border border-[#D4CCB8] bg-white px-1.5 py-0.5 text-right font-mono-data font-bold"
                            />
                            {hasPendingChange && (
                              <button
                                type="button"
                                onClick={() => {
                                  const qty = Math.max(0, Math.round(Number(draftVal)));
                                  if (Number.isNaN(qty)) return;
                                  updateMroPart(part.id, { availableQty: qty });
                                  setMroDraftQty((prev) => {
                                    const next = { ...prev };
                                    delete next[part.id];
                                    return next;
                                  });
                                  notify(
                                    isKo
                                      ? `${part.partCode} 재고 ${qty}개 업데이트 완료`
                                      : `Đã cập nhật tồn kho ${part.partCode}: ${qty}.`
                                  );
                                }}
                                className="px-2 py-0.5 bg-[#0B192C] text-white text-[10px] font-bold cursor-pointer"
                              >
                                {isKo ? '저장' : 'Lưu'}
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="font-mono-data">{part.availableQty}</span>
                        )}
                      </td>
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
                          disabled={!editable}
                          value={part.purchaseStatus}
                          onChange={(e) =>
                            updateMroPart(part.id, {
                              purchaseStatus: e.target.value as typeof part.purchaseStatus,
                            })
                          }
                          className="border border-[#D4CCB8] bg-[#FAF7F0] px-2 py-0.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
                        >
                          <option value="In Stock">{isKo ? '재고 보유 (In Stock)' : 'In Stock'}</option>
                          <option value="PO Issued">{isKo ? '발주 완료 (PO Issued)' : 'PO Issued'}</option>
                          <option value="In Transit">{isKo ? '운송 중 (In Transit)' : 'In Transit'}</option>
                          <option value="Urgent Reorder">{isKo ? '긴급 재발주 (Urgent Reorder)' : 'Urgent Reorder'}</option>
                        </select>
                      </td>
                      <td className="py-2.5 px-3 font-mono-data">{part.etaDate}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TRANSFER TAB */}
      {subTab === 'transfer' && (
        <div className="bg-white border border-[#D4CCB8]">
          <div className="px-4 py-3 bg-[#F2EDE1] border-b border-[#D4CCB8] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-serif-editorial text-base font-bold text-[#14181F]">
                {isKo
                  ? 'G. 공장 및 벤더 간 설비 이관 현황'
                  : 'G. Điều chuyển Thiết bị giữa các Nhà máy / Vendor'}
              </h3>
              {!canManageTransfer && (
                <p className="text-[11px] text-[#64748B] flex items-center gap-1 mt-0.5">
                  <Lock className="w-3 h-3 text-[#B91C1C]" />
                  {isKo
                    ? '공장 간 설비 이관 지시 및 상태 변경은 EQM Lead / Group Admin 전용입니다.'
                    : 'Chỉ EQM Department Lead hoặc Central Group Admin được lập & cập nhật lệnh điều chuyển liên nhà máy.'}
                </p>
              )}
            </div>
            {canManageTransfer && (
              <button
                type="button"
                onClick={() => setShowTransferModal(true)}
                className="inline-flex items-center gap-1 px-3 py-1 bg-[#0B192C] text-white text-xs font-semibold hover:bg-[#1E3A5F] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {isKo ? '설비 이관 지시 등록' : 'Tạo lệnh điều chuyển'}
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
                {filteredTransfers.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-6 text-center text-[#64748B] italic">
                      {isKo ? '선택 범위 내 설비 이관 이력이 없습니다.' : 'Chưa có lệnh điều chuyển thiết bị trong phạm vi đang lọc.'}
                    </td>
                  </tr>
                ) : (
                  filteredTransfers.map((tr) => (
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
                      <td className="py-2.5 px-3">
                        <div className="flex flex-col items-start gap-1">
                          {canManageTransfer ? (
                            <select
                              aria-label={`Transfer status for ${tr.id}`}
                              value={tr.status}
                              onChange={(e) => {
                                const nextSt = e.target.value as EquipmentTransfer['status'];
                                updateTransferStatus(tr.id, nextSt);
                                if (nextSt === 'Completed') {
                                  notify(
                                    isKo
                                      ? `${tr.machineCode} 이관 완료 → ${tr.toVendor} 설비대장에 자동 반영됨 (Setup 상태)`
                                      : `Hoàn tất ${tr.id}: Đã nhập ${tr.machineCode} vào Sổ thiết bị ${tr.toVendor} (Setup).`
                                  );
                                }
                              }}
                              className="border border-[#D4CCB8] bg-[#FAF7F0] px-2 py-0.5 text-xs font-bold cursor-pointer"
                            >
                              <option value="Approved">Approved</option>
                              <option value="In Transit">In Transit</option>
                              <option value="Completed">Completed</option>
                            </select>
                          ) : (
                            <span className="font-bold text-[#15803D]">{tr.status}</span>
                          )}
                          {tr.status === 'Completed' && (
                            <span className="text-[10px] font-semibold text-[#15803D]">
                              {isKo
                                ? `→ ${tr.toVendor} 설비대장 반영됨`
                                : `→ Đã nhập sổ máy ${tr.toVendor}`}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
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
              {canEditVendor(selectedMachine.vendorId) && (
                <div className="bg-white border border-[#D4CCB8] p-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[#475569]">{isKo ? '상태 전환:' : 'Chuyển trạng thái:'}</span>
                    <select
                      aria-label="Machine Status"
                      value={selectedMachine.status}
                      onChange={(e) => {
                        const nextStatus = e.target.value as EquipmentItem['status'];
                        updateEquipment(selectedMachine.id, { status: nextStatus });
                        if (nextStatus === 'Breakdown') {
                          notify(
                            isKo
                              ? `${selectedMachine.machineCode} 고장 전환 → 생산 라인 ${selectedMachine.lineCode} 정지 연동`
                              : `${selectedMachine.machineCode} chuyển Breakdown — Line ${selectedMachine.lineCode} tự động Stopped.`
                          );
                        } else if (nextStatus === 'Running' && selectedMachine.status === 'Breakdown') {
                          notify(
                            isKo
                              ? `${selectedMachine.machineCode} 가동 복귀 → 라인 ${selectedMachine.lineCode} 상태 확인`
                              : `${selectedMachine.machineCode} đã Running trở lại — đã đồng bộ Line ${selectedMachine.lineCode}.`
                          );
                        }
                      }}
                      className="border border-[#D4CCB8] bg-[#FAF7F0] px-2 py-1 font-semibold cursor-pointer"
                    >
                      <option value="Running" disabled={!canApproveEqm}>
                        {isKo ? '가동 중 (Running)' : 'Running'}
                      </option>
                      <option value="Maintenance">{isKo ? '보전 중 (Maintenance)' : 'Maintenance'}</option>
                      <option value="Setup">{isKo ? '셋업 중 (Setup)' : 'Setup'}</option>
                      <option value="Breakdown">{isKo ? '고장 (Breakdown)' : 'Breakdown'}</option>
                    </select>
                  </div>
                  <div className="flex items-center gap-2">
                    {canApproveEqm && selectedMachine.pmStatus !== 'Completed' && (
                      <button
                        type="button"
                        onClick={() => {
                          updateEquipment(selectedMachine.id, {
                            pmStatus: 'Completed',
                            lastPmDate: '2026-12-08',
                            status: 'Running',
                          });
                          notify(
                            isKo
                              ? `${selectedMachine.machineCode} PM 완료 처리됨`
                              : `Đã xác nhận hoàn tất PM cho ${selectedMachine.machineCode}.`
                          );
                        }}
                        className="px-2.5 py-1 bg-[#15803D] text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {isKo ? 'PM 완료 처리' : 'Hoàn tất PM'}
                      </button>
                    )}
                    {canReportCm && (
                      <button
                        type="button"
                        onClick={() => {
                          const targetId = selectedMachine.id;
                          setSelectedMachineId(null);
                          openCmModal(targetId);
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
            className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#0B192C] text-white px-5 py-3 flex items-center justify-between sticky top-0 z-10">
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

              {canEditVendor(selectedEvent.vendorId) ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    updateMaintenanceEvent(selectedEvent.id, {
                      rootCause: editCause,
                      technician: editTech,
                      repairStatus: editStatus,
                      pmChecklist: editChecklist,
                      afterPhotoUrl: editAfterPhotoUrl || undefined,
                      endTime:
                        editStatus === 'Completed'
                          ? '2026-12-08 ' + new Date().toTimeString().slice(0, 5)
                          : selectedEvent.endTime,
                    });
                    setSelectedEventId(null);
                    notify(
                      isKo
                        ? `${selectedEvent.id} 점검 체크리스트 및 조치 저장 완료`
                        : `Đã lưu checklist & cập nhật bảo trì ${selectedEvent.id}.`
                    );
                  }}
                  className="bg-white border border-[#D4CCB8] p-3.5 space-y-3"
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
                        <option value="Completed" disabled={!canApproveEqm}>
                          {trRepairStatus('Completed')}
                        </option>
                      </select>
                    </div>
                  </div>

                  {/* Quick 4-item PM/CM Checklist */}
                  <div className="border-t border-[#E5DEC9] pt-2.5 space-y-1.5">
                    <div className="flex items-center justify-between font-bold text-[#14181F]">
                      <span>
                        {isKo ? '표준 점검 체크리스트' : 'Checklist kiểm tra kỹ thuật nhanh'}
                      </span>
                      <span className="font-mono-data text-[#0F766E]">
                        {editChecklist.filter((c) => c.checked).length}/{editChecklist.length}
                      </span>
                    </div>
                    <div className="space-y-1">
                      {editChecklist.map((item, idx) => (
                        <label
                          key={idx}
                          className="flex items-center gap-2 bg-[#FAF7F0] border border-[#E5DEC9] px-2.5 py-1.5 cursor-pointer hover:border-[#0B192C]"
                        >
                          <input
                            type="checkbox"
                            checked={item.checked}
                            onChange={() =>
                              setEditChecklist((prev) =>
                                prev.map((it, i) =>
                                  i === idx ? { ...it, checked: !it.checked } : it
                                )
                              )
                            }
                            className="accent-[#0B192C]"
                          />
                          <span className={item.checked ? 'line-through text-[#64748B]' : 'text-[#14181F]'}>
                            {isKo ? item.koLabel || item.label : item.label}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Verification Photo after PM/CM */}
                  <div className="border-t border-[#E5DEC9] pt-2.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#14181F] inline-flex items-center gap-1.5">
                        <Camera className="w-3.5 h-3.5 text-[#0B192C]" />
                        {isKo ? '보전 완료 확인 사진' : 'Ảnh nghiệm thu sau bảo trì / sửa chữa'}
                      </span>
                      <div className="inline-flex items-center gap-2">
                        <label className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#FAF7F0] border border-[#D4CCB8] hover:border-[#0B192C] font-semibold cursor-pointer">
                          <Upload className="w-3 h-3" />
                          {uploadingAfterPhoto
                            ? isKo
                              ? '업로드 중...'
                              : 'Đang tải...'
                            : isKo
                              ? '사진 첨부'
                              : 'Tải ảnh nghiệm thu'}
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              setUploadingAfterPhoto(true);
                              try {
                                const uploaded = await uploadEvidenceFile(file);
                                setEditAfterPhotoUrl(uploaded.url);
                              } finally {
                                setUploadingAfterPhoto(false);
                                e.target.value = '';
                              }
                            }}
                          />
                        </label>
                        {editAfterPhotoUrl && (
                          <button
                            type="button"
                            onClick={() => setEditAfterPhotoUrl('')}
                            className="text-[#B91C1C] hover:underline font-semibold cursor-pointer"
                          >
                            {isKo ? '삭제' : 'Xóa'}
                          </button>
                        )}
                      </div>
                    </div>
                    {editAfterPhotoUrl && (
                      <img
                        src={editAfterPhotoUrl}
                        alt={selectedEvent.machineCode}
                        referrerPolicy="no-referrer"
                        className="w-full h-32 object-cover border border-[#E5DEC9]"
                      />
                    )}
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
                <label className="block font-bold mb-1">{isKo ? '대상 설비' : 'Thiết bị (trong phạm vi quyền)'}</label>
                <select
                  value={newCmMachineId}
                  onChange={(e) => setNewCmMachineId(e.target.value)}
                  className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5"
                >
                  {scopedEquipment.map((eq) => (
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

      {/* CREATE NEW PM SCHEDULE MODAL */}
      {showNewPmModal && canApproveEqm && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setShowNewPmModal(false)}
        >
          <form
            onSubmit={handleCreatePm}
            className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-md w-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#0B192C] text-white px-5 py-3 flex items-center justify-between">
              <span className="text-sm font-bold">
                {isKo ? '예방보전 일정 등록 (PM Schedule)' : 'Lập Lịch Bảo dưỡng Định kỳ (PM)'}
              </span>
              <button type="button" onClick={() => setShowNewPmModal(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1">{isKo ? '대상 설비' : 'Thiết bị'}</label>
                <select
                  value={newPmMachineId}
                  onChange={(e) => setNewPmMachineId(e.target.value)}
                  className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5"
                >
                  {scopedEquipment.map((eq) => (
                    <option key={eq.id} value={eq.id}>
                      {eq.machineCode} ({eq.vendorId}) — {eq.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">{isKo ? 'PM 작업 내용 *' : 'Hạng mục bảo dưỡng PM *'}</label>
                <textarea
                  required
                  rows={2}
                  value={newPmDesc}
                  onChange={(e) => setNewPmDesc(e.target.value)}
                  placeholder={isKo ? '예: 스핀들 윤활 및 축 정밀도 점검' : 'VD: Thay dầu trục chính & kiểm tra độ rơ trục'}
                  className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">{isKo ? '예정일' : 'Ngày dự kiến'}</label>
                  <input
                    type="date"
                    value={newPmDate}
                    onChange={(e) => setNewPmDate(e.target.value)}
                    className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5 font-mono-data"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">{isKo ? '담당 엔지니어' : 'Kỹ thuật viên'}</label>
                  <input
                    type="text"
                    value={newPmTech}
                    onChange={(e) => setNewPmTech(e.target.value)}
                    className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewPmModal(false)}
                  className="px-3 py-1.5 border border-[#D4CCB8] bg-white font-semibold cursor-pointer"
                >
                  {isKo ? '취소' : 'Hủy'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#0B192C] text-white font-semibold cursor-pointer"
                >
                  {isKo ? 'PM 일정 저장' : 'Lưu lịch PM'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* CREATE REAL EQUIPMENT TRANSFER MODAL */}
      {showTransferModal && canManageTransfer && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setShowTransferModal(false)}
        >
          <form
            onSubmit={handleCreateTransfer}
            className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-md w-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#0B192C] text-white px-5 py-3 flex items-center justify-between">
              <span className="text-sm font-bold">
                {isKo ? '공장 간 설비 이관 지시서 작성' : 'Lập Lệnh Điều Chuyển Thiết Bị Liên Nhà Máy'}
              </span>
              <button type="button" onClick={() => setShowTransferModal(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1">
                  {isKo ? '설비대장에서 기존 설비 빠른 선택 (선택)' : 'Chọn nhanh máy có sẵn từ Sổ thiết bị (tùy chọn)'}
                </label>
                <select
                  value=""
                  onChange={(e) => {
                    const picked = equipment.find((eq) => eq.id === e.target.value);
                    if (!picked) return;
                    setTrMachineCode(picked.machineCode);
                    setTrMachineName(picked.name);
                    setTrFromVendor(picked.vendorId);
                    if (trToVendor === picked.vendorId) {
                      const alt = vendors.find((v) => v.id !== picked.vendorId);
                      if (alt) setTrToVendor(alt.id);
                    }
                  }}
                  className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5 text-xs"
                >
                  <option value="">
                    {isKo ? '— 직접 입력 또는 기존 설비 선택 —' : '— Tự nhập máy mới hoặc chọn từ danh sách —'}
                  </option>
                  {equipment.map((eq) => (
                    <option key={eq.id} value={eq.id}>
                      {eq.machineCode} · {eq.vendorId} ({eq.lineCode}) — {eq.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">{isKo ? '설비 코드 *' : 'Mã thiết bị *'}</label>
                  <input
                    required
                    value={trMachineCode}
                    onChange={(e) => setTrMachineCode(e.target.value)}
                    placeholder="VD: CNC-BACKUP-02"
                    className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5 font-mono-data font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">{isKo ? '예정일' : 'Ngày dự kiến'}</label>
                  <input
                    type="date"
                    value={trDate}
                    onChange={(e) => setTrDate(e.target.value)}
                    className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5 font-mono-data"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold mb-1">{isKo ? '설비명 *' : 'Tên máy / Model thiết bị *'}</label>
                <input
                  required
                  value={trMachineName}
                  onChange={(e) => setTrMachineName(e.target.value)}
                  placeholder="VD: Brother Speedio S500X1"
                  className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">{isKo ? '반출 벤더' : 'Từ Vendor'}</label>
                  <select
                    value={trFromVendor}
                    onChange={(e) => setTrFromVendor(e.target.value as VendorId)}
                    className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5 font-semibold"
                  >
                    {vendors.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.id}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">{isKo ? '반입 벤더' : 'Đến Vendor'}</label>
                  <select
                    value={vendors.some((v) => v.id === trToVendor) ? trToVendor : vendors[0]?.id || ''}
                    onChange={(e) => setTrToVendor(e.target.value as VendorId)}
                    className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5 font-semibold"
                  >
                    {vendors.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.id}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              {trFromVendor === trToVendor && (
                <div className="text-[#B91C1C] font-semibold">
                  {isKo ? '반출 벤더와 반입 벤더는 달라야 합니다.' : 'Vendor xuất và Vendor nhận phải khác nhau.'}
                </div>
              )}
              <div>
                <label className="block font-bold mb-1">{isKo ? '이관 사유 *' : 'Lý do điều chuyển *'}</label>
                <textarea
                  required
                  rows={2}
                  value={trReason}
                  onChange={(e) => setTrReason(e.target.value)}
                  placeholder={isKo ? '예: CNC ON3 라인 생산능력 보전' : 'VD: Bù công suất Line CNC ON3 trong thời gian sửa chữa'}
                  className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowTransferModal(false)}
                  className="px-3 py-1.5 border border-[#D4CCB8] bg-white font-semibold cursor-pointer"
                >
                  {isKo ? '취소' : 'Hủy'}
                </button>
                <button
                  type="submit"
                  disabled={trFromVendor === trToVendor}
                  className="px-4 py-1.5 bg-[#0B192C] text-white font-semibold cursor-pointer disabled:opacity-50"
                >
                  {isKo ? '이관 지시 확정' : 'Phát hành lệnh'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
