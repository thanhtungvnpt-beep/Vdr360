import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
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
import { EquipmentItem, MaintenanceEvent, VendorId } from '../types/platform';

const EQM_TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'registry', label: 'Equipment Registry' },
  { id: 'pm', label: 'Preventive Maintenance' },
  { id: 'cm', label: 'Corrective Maintenance' },
  { id: 'mro', label: 'MRO' },
  { id: 'setup', label: 'Setup Progress' },
  { id: 'transfer', label: 'Equipment Transfer' },
  { id: 'reports', label: 'Reports' },
];

const EQM_AVAILABILITY_TREND = [
  { week: 'W-4', availability: 88.2, utilization: 84.0 },
  { week: 'W-3', availability: 89.4, utilization: 85.2 },
  { week: 'W-2', availability: 90.1, utilization: 86.5 },
  { week: 'W-1', availability: 90.8, utilization: 87.9 },
  { week: 'Tuần này', availability: 91.5, utilization: 88.6 },
];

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
    updateMroPart,
    addTransfer,
    setActivePage,
    currentUser,
  } = usePlatform();

  const [subTab, setSubTab] = useState('overview');
  const [selectedMachine, setSelectedMachine] = useState<EquipmentItem | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<MaintenanceEvent | null>(null);
  const [showNewCmModal, setShowNewCmModal] = useState(false);
  const [newCmDesc, setNewCmDesc] = useState('');
  const [newCmCause, setNewCmCause] = useState('');
  const [newCmTech, setNewCmTech] = useState('Nguyễn Văn Thắng');
  const [newCmMachineId, setNewCmMachineId] = useState(equipment[0]?.id || '');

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
      rootCause: newCmCause.trim() || 'Đang kiểm tra nguyên nhân gốc',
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

  return (
    <div className="space-y-5">
      <DepartmentHeader
        editionTitle="EQM – EQUIPMENT MANAGEMENT"
        headline="EQUIPMENT INTELLIGENCE – TÌNH TRẠNG THIẾT BỊ TOÀN GROUP"
        subtitle="Chuyên trang giám sát hiệu suất máy, bảo dưỡng phòng ngừa (PM), sửa chữa sự cố (CM), vật tư MRO và điều chuyển thiết bị."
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
              Báo hỏng (CM)
            </button>
          )
        }
      />

      {/* 6 Top KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiEditorialBox label="Tổng thiết bị" value={totalEqm.toLocaleString()} sublabel="7 Vendor" />
        <KpiEditorialBox label="Đang vận hành" value={runningEqm.toLocaleString()} tone="good" sublabel={`${availabilityPct}%`} />
        <KpiEditorialBox label="Dừng hỏng (CM)" value={breakdownEqm} tone="risk" sublabel="Cần xử lý ngay" />
        <KpiEditorialBox label="Đến hạn PM" value={pmDueEqm} tone="warn" sublabel="Trong lịch tuần" />
        <KpiEditorialBox label="Equipment Availability" value={`${availabilityPct}%`} tone="good" sublabel="Mục tiêu ≥ 90%" />
        <KpiEditorialBox label="Equipment Utilization" value={`${utilizationPct}%`} sublabel="Hiệu suất khai thác" />
      </div>

      {/* OVERVIEW */}
      {subTab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Editorial Machine Story + Trend */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-white border border-[#D4CCB8] p-4 space-y-3">
                <span className="inline-block bg-[#0B192C] text-white text-[10px] font-bold uppercase tracking-wider px-2 py-0.5">
                  TIÊU ĐIỂM THIẾT BỊ
                </span>
                <h2 className="font-serif-editorial text-xl font-bold text-[#14181F] leading-snug">
                  Tình trạng thiết bị 7 Vendor duy trì 91.5%; 3 máy CNC/Press cần thay thế linh kiện MRO
                </h2>
                <EditorialImage
                  src={IMAGE_ASSETS.eqmCnc}
                  alt="Kỹ thuật viên bảo trì kiểm tra tủ điều khiển máy CNC"
                  caption="Kiểm tra thông số trục chính tại phân xưởng gia công (DEMO DATA)"
                  className="w-full h-44 object-cover"
                />
                <p className="text-xs text-[#475569] leading-relaxed">
                  Tâm điểm chú ý nằm tại KTECH (máy CNC-KTC-014 hỏng vòng bi trục chính) và DAAL (máy
                  CNC-DAL-005 lỗi van khí nén đổi dao). Bộ phận MRO đã kích hoạt đơn hàng khẩn cho
                  vòng bi 7014C.
                </p>
              </div>

              <div className="bg-white border border-[#D4CCB8] p-4">
                <div className="text-xs font-bold uppercase tracking-wider text-[#14181F] mb-2">
                  Xu hướng Availability & Utilization (%)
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
                    A. Tình trạng thiết bị theo Vendor (Nhấp để lọc danh sách máy)
                  </h3>
                  <span className="text-[11px] font-mono-data text-[#64748B]">ETMS PRO Sync</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                        <th className="py-2 px-3 text-left">Vendor</th>
                        <th className="py-2 px-3 text-right">Tổng TB</th>
                        <th className="py-2 px-3 text-right">Vận hành</th>
                        <th className="py-2 px-3 text-right">Bảo dưỡng</th>
                        <th className="py-2 px-3 text-right">Sửa chữa</th>
                        <th className="py-2 px-3 text-right">Availability %</th>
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
                  C. Tin nóng Thiết bị & Bảo trì
                </h3>
                <div className="grid sm:grid-cols-2 gap-3">
                  {[
                    {
                      tag: 'SỰ CỐ NGHIÊM TRỌNG',
                      color: 'text-[#B91C1C]',
                      title: 'CNC-KTC-014 (KTECH) dừng do nhiệt độ vòng bi trục chính',
                      desc: 'Dừng Line KTC-L03; đang chờ 5 bộ vòng bi 7014C từ kho MRO.',
                      actionTab: 'cm',
                    },
                    {
                      tag: 'QUÁ HẠN BẢO DƯỠNG',
                      color: 'text-[#B45309]',
                      title: '3 máy tại KTECH, DAAL và HOJEONG quá hạn PM đầu tháng 12',
                      desc: 'Cần hoàn tất PM bù trong 48 giờ để tránh lặp lỗi breakdown.',
                      actionTab: 'pm',
                    },
                    {
                      tag: 'CHỜ PHỤ TÙNG MRO',
                      color: 'text-[#B45309]',
                      title: 'Thiếu 5 bộ vòng bi 7014C & 6 van điện từ SMC 24VDC',
                      desc: 'Đơn hàng giao nhanh dự kiến về ngày 09–10/12.',
                      actionTab: 'mro',
                    },
                    {
                      tag: 'ĐIỀU CHUYỂN THIẾT BỊ',
                      color: 'text-[#0B192C]',
                      title: 'Điều chuyển Laser Alignment Rig từ DREAM TECH sang KTECH',
                      desc: 'Hỗ trợ căn chỉnh Line Model mới CNC ON3 kịp tiến độ.',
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

      {/* REGISTRY DRILL-DOWN */}
      {(subTab === 'registry' || subTab === 'setup') && (
        <div className="bg-white border border-[#D4CCB8]">
          <div className="px-4 py-3 bg-[#F2EDE1] border-b border-[#D4CCB8] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-serif-editorial text-base font-bold text-[#14181F]">
                {subTab === 'setup'
                  ? 'Tiến độ Setup thiết bị cho Line & Model mới'
                  : 'Danh mục Thiết bị trọng yếu (Nhấp từng máy để xem Lịch sử bảo trì)'}
              </h3>
              <p className="text-xs text-[#475569]">
                Luồng tra cứu: Vendor → Machine → Maintenance History → Maintenance Event Detail
              </p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                  <th className="py-2 px-3 text-left">Mã máy</th>
                  <th className="py-2 px-3 text-left">Tên thiết bị</th>
                  <th className="py-2 px-3 text-left">Vendor / Line</th>
                  <th className="py-2 px-3 text-left">Loại</th>
                  <th className="py-2 px-3 text-right">Availability</th>
                  <th className="py-2 px-3 text-left">Lịch PM kế tiếp</th>
                  <th className="py-2 px-3 text-left">Trạng thái</th>
                  <th className="py-2 px-3 text-right">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DEC9]">
                {filteredEquipment.map((eq) => (
                  <tr
                    key={eq.id}
                    onClick={() => setSelectedMachine(eq)}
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
                        ({eq.pmStatus})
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
                        {eq.status}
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
                ? 'D. Lịch Bảo dưỡng Phòng ngừa (Preventive Maintenance)'
                : 'E. Quản lý Sửa chữa Sự cố (Corrective Maintenance)'}
            </h3>
            <span className="text-xs font-mono-data text-[#475569]">
              Nhấp từng sự kiện để cập nhật hoặc xem chi tiết
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                  <th className="py-2 px-3 text-left">Event ID</th>
                  <th className="py-2 px-3 text-left">Machine ID</th>
                  <th className="py-2 px-3 text-left">Vendor</th>
                  <th className="py-2 px-3 text-left">Mô tả sự cố / hạng mục</th>
                  <th className="py-2 px-3 text-left">Nguyên nhân gốc</th>
                  <th className="py-2 px-3 text-left">Kỹ thuật viên</th>
                  <th className="py-2 px-3 text-left">Bắt đầu / Kết thúc</th>
                  <th className="py-2 px-3 text-left">Trạng thái</th>
                  <th className="py-2 px-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DEC9]">
                {filteredEvents
                  .filter((ev) => (subTab === 'pm' ? ev.type === 'PM' : ev.type === 'CM'))
                  .map((ev) => (
                    <tr
                      key={ev.id}
                      onClick={() => setSelectedEvent(ev)}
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
                          {ev.repairStatus}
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
                            Hoàn tất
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
              F. Quản lý Vật tư Dự phòng & Phụ tùng Thay thế (MRO Management)
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                  <th className="py-2 px-3 text-left">Mã phụ tùng</th>
                  <th className="py-2 px-3 text-left">Tên phụ tùng</th>
                  <th className="py-2 px-3 text-left">Vendor</th>
                  <th className="py-2 px-3 text-right">Cần</th>
                  <th className="py-2 px-3 text-right">Tồn kho</th>
                  <th className="py-2 px-3 text-right">Thiếu</th>
                  <th className="py-2 px-3 text-left">Trạng thái mua</th>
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
                        <option value="In Stock">In Stock</option>
                        <option value="PO Issued">PO Issued</option>
                        <option value="In Transit">In Transit</option>
                        <option value="Urgent Reorder">Urgent Reorder</option>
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
              G. Điều chuyển Thiết bị giữa các Nhà máy / Vendor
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
                    reason: 'Bù công suất Line CNC ON3 trong thời gian thay vòng bi',
                    transferDate: '2026-12-09',
                    status: 'Approved',
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-1 bg-[#0B192C] text-white text-xs font-semibold hover:bg-[#1E3A5F] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Tạo lệnh điều chuyển mẫu
              </button>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                  <th className="py-2 px-3 text-left">Transfer ID</th>
                  <th className="py-2 px-3 text-left">Mã máy / Thiết bị</th>
                  <th className="py-2 px-3 text-left">Từ Vendor</th>
                  <th className="py-2 px-3 text-left">Đến Vendor</th>
                  <th className="py-2 px-3 text-left">Lý do điều chuyển</th>
                  <th className="py-2 px-3 text-left">Ngày dự kiến</th>
                  <th className="py-2 px-3 text-left">Trạng thái</th>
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

      {/* DRILL-DOWN MODAL: MACHINE -> MAINTENANCE HISTORY */}
      {selectedMachine && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setSelectedMachine(null)}
        >
          <div
            className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-xl w-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#0B192C] text-white px-5 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold">
                <Wrench className="w-4 h-4" />
                <span>
                  Hồ sơ thiết bị: {selectedMachine.machineCode} ({selectedMachine.vendorId})
                </span>
              </div>
              <button type="button" onClick={() => setSelectedMachine(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <div className="bg-white border border-[#D4CCB8] p-3 grid grid-cols-2 gap-2">
                <div>
                  <span className="text-[#64748B]">Tên máy:</span>{' '}
                  <strong>{selectedMachine.name}</strong>
                </div>
                <div>
                  <span className="text-[#64748B]">Line:</span>{' '}
                  <strong className="font-mono-data">{selectedMachine.lineCode}</strong>
                </div>
                <div>
                  <span className="text-[#64748B]">Serial:</span>{' '}
                  <strong className="font-mono-data">{selectedMachine.serialNumber}</strong>
                </div>
                <div>
                  <span className="text-[#64748B]">Availability / Util:</span>{' '}
                  <strong className="font-mono-data">
                    {selectedMachine.availabilityPct}% / {selectedMachine.utilizationPct}%
                  </strong>
                </div>
              </div>
              <div>
                <h4 className="font-bold uppercase tracking-wider text-[#475569] mb-2">
                  Lịch sử bảo trì & sửa chữa
                </h4>
                <div className="space-y-2">
                  {maintenanceEvents
                    .filter((ev) => ev.machineId === selectedMachine.id)
                    .map((ev) => (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => setSelectedEvent(ev)}
                        className="w-full bg-white border border-[#D4CCB8] hover:border-[#0B192C] p-3 text-left cursor-pointer"
                      >
                        <div className="flex items-center justify-between font-bold">
                          <span className="font-mono-data">
                            {ev.id} ({ev.type})
                          </span>
                          <span>{ev.repairStatus}</span>
                        </div>
                        <div className="mt-1 text-[#14181F]">{ev.description}</div>
                        <div className="mt-1 text-[#64748B]">
                          KTV: {ev.technician} · Downtime: {ev.downtimeHours}h
                        </div>
                      </button>
                    ))}
                  {maintenanceEvents.filter((ev) => ev.machineId === selectedMachine.id).length ===
                    0 && (
                    <div className="bg-white border border-[#D4CCB8] p-3 text-[#64748B]">
                      Chưa ghi nhận sự cố bất thường trong kỳ.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* EVENT DETAIL MODAL */}
      {selectedEvent && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setSelectedEvent(null)}
        >
          <div
            className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-lg w-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#0B192C] text-white px-5 py-3 flex items-center justify-between">
              <span className="text-sm font-bold font-mono-data">
                Chi tiết sự kiện {selectedEvent.id} · {selectedEvent.machineCode}
              </span>
              <button type="button" onClick={() => setSelectedEvent(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="bg-white border border-[#D4CCB8] p-3 space-y-1.5">
                <div>
                  <strong>Vendor:</strong> {selectedEvent.vendorId}
                </div>
                <div>
                  <strong>Mô tả:</strong> {selectedEvent.description}
                </div>
                <div>
                  <strong>Nguyên nhân gốc:</strong> {selectedEvent.rootCause}
                </div>
                <div>
                  <strong>Kỹ thuật viên:</strong> {selectedEvent.technician}
                </div>
                <div>
                  <strong>Thời gian:</strong> {selectedEvent.startTime} → {selectedEvent.endTime} (
                  {selectedEvent.downtimeHours} giờ)
                </div>
                <div>
                  <strong>Trạng thái hiện tại:</strong> {selectedEvent.repairStatus}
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
              <span className="text-sm font-bold">Ghi nhận sự cố thiết bị (Corrective Maintenance)</span>
              <button type="button" onClick={() => setShowNewCmModal(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1">Thiết bị</label>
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
                <label className="block font-bold mb-1">Mô tả lỗi / Breakdown</label>
                <textarea
                  required
                  rows={2}
                  value={newCmDesc}
                  onChange={(e) => setNewCmDesc(e.target.value)}
                  placeholder="Ví dụ: Lỗi cảm biến trục Z dừng máy..."
                  className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Nguyên nhân dự kiến</label>
                <input
                  type="text"
                  value={newCmCause}
                  onChange={(e) => setNewCmCause(e.target.value)}
                  placeholder="Kiểm tra cảm biến hoặc dây tín hiệu"
                  className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Kỹ thuật viên xử lý</label>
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
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#0B192C] text-white font-semibold cursor-pointer"
                >
                  Lưu phiếu CM
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
