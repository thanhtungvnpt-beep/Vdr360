import React, { useState } from 'react';
import { PackageCheck, Plus, Truck, X } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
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
import { MaterialRecord, VendorId } from '../types/platform';

export const MaterialPage: React.FC = () => {
  const {
    vendors,
    materials,
    selectedVendorFilter,
    updateMaterial,
    addMaterial,
    setActivePage,
    currentUser,
    language,
  } = usePlatform();

  const isKo = language === 'ko';

  const MATERIAL_TABS = [
    { id: 'overview', label: isKo ? '개요 (Overview)' : 'Overview' },
    { id: 'demand', label: isKo ? '자재 소요량' : 'Material Demand' },
    { id: 'inventory', label: isKo ? '재고 현황' : 'Inventory' },
    { id: 'shortage', label: isKo ? '부족 자재' : 'Shortage' },
    { id: 'purchasing', label: isKo ? '구매 발주' : 'Purchasing' },
    { id: 'delivery', label: isKo ? '납품 추적' : 'Delivery' },
    { id: 'reports', label: isKo ? '보고서' : 'Reports' },
  ];

  const [subTab, setSubTab] = useState('overview');
  const [selectedMatId, setSelectedMatId] = useState<string | null>(null);
  const [editAvail, setEditAvail] = useState(0);
  const [editPoStatus, setEditPoStatus] = useState<MaterialRecord['purchaseStatus']>('Sufficient');
  const [editDelivery, setEditDelivery] = useState('');

  const [showAddMat, setShowAddMat] = useState(false);
  const [matCode, setMatCode] = useState('');
  const [matName, setMatName] = useState('');
  const [matVendor, setMatVendor] = useState<VendorId>('KTECH');
  const [matDemand, setMatDemand] = useState(10000);
  const [matAvail, setMatAvail] = useState(7000);
  const [matSupplier, setMatSupplier] = useState('VinaSemicon');

  const selectedMat = selectedMatId ? materials.find((m) => m.id === selectedMatId) || null : null;

  const openMatModal = (m: MaterialRecord) => {
    setSelectedMatId(m.id);
    setEditAvail(m.availableQty);
    setEditPoStatus(m.purchaseStatus);
    setEditDelivery(m.deliveryDate);
  };

  const filteredMaterials =
    selectedVendorFilter === 'ALL'
      ? materials
      : materials.filter((m) => m.vendorId === selectedVendorFilter);

  const totalDemand = filteredMaterials.reduce((a, m) => a + m.demandQty, 0);
  const totalAvail = filteredMaterials.reduce((a, m) => a + m.availableQty, 0);
  const totalShortage = filteredMaterials.reduce((a, m) => a + m.shortageQty, 0);
  const pendingPoCount = filteredMaterials.filter((m) => m.purchaseStatus === 'PO Pending').length;
  const delayedCount = filteredMaterials.filter((m) => m.purchaseStatus === 'Delayed').length;

  const readinessData = vendors.map((v) => ({
    vendor: v.id === 'HOJEONG VINA' ? 'HJVN' : v.id,
    readiness: v.materialReadiness,
  }));

  const handleCreateMaterial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!matCode.trim() || !matName.trim()) return;
    addMaterial({
      materialCode: matCode.trim().toUpperCase(),
      materialName: matName.trim(),
      vendorId: matVendor,
      demandQty: matDemand,
      availableQty: matAvail,
      shortageQty: Math.max(0, matDemand - matAvail),
      unit: 'pcs',
      purchaseStatus: matAvail >= matDemand ? 'Sufficient' : 'PO Pending',
      deliveryDate: '2026-12-12',
      supplier: matSupplier.trim(),
    });
    setMatCode('');
    setMatName('');
    setShowAddMat(false);
  };

  const displayedRows = filteredMaterials.filter((m) => {
    if (subTab === 'shortage') return m.shortageQty > 0;
    if (subTab === 'purchasing') return m.purchaseStatus !== 'Sufficient';
    if (subTab === 'delivery') return m.purchaseStatus === 'Delayed' || m.purchaseStatus === 'PO Approved';
    return true;
  });

  return (
    <div className="space-y-5">
      <DepartmentHeader
        editionTitle={isKo ? 'MATERIAL – 자재 관리' : 'MATERIAL – QUẢN LÝ VẬT TƯ'}
        headline={isKo ? 'MATERIAL INTELLIGENCE – 그룹 자재 현황' : 'MATERIAL INTELLIGENCE – TÌNH TRẠNG VẬT TƯ'}
        subtitle={
          isKo
            ? '7개 벤더의 자재 소요량, 안전 재고, 부품 부족 경보 및 PO 납품 진행 현황을 추적합니다.'
            : 'Theo dõi nhu cầu vật tư, tồn kho an toàn, cảnh báo thiếu hụt linh kiện và tiến độ giao hàng PO across 7 Vendors.'
        }
        subTabs={MATERIAL_TABS}
        activeSubTab={subTab}
        onSubTabChange={(t) => {
          if (t === 'reports') setActivePage('reports');
          else setSubTab(t);
        }}
        rightActions={
          currentUser.canCreate && (
            <button
              type="button"
              onClick={() => setShowAddMat(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#0B192C] text-white text-xs font-semibold hover:bg-[#1E3A5F] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {isKo ? '자재 코드 추가' : 'Thêm mã vật tư'}
            </button>
          )
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <KpiEditorialBox label={isKo ? '총 소요량 (Demand)' : 'Tổng nhu cầu (Demand)'} value={totalDemand.toLocaleString()} />
        <KpiEditorialBox label={isKo ? '가용 재고 (Available)' : 'Sẵn có (Available)'} value={totalAvail.toLocaleString()} tone="good" />
        <KpiEditorialBox
          label={isKo ? '부족 수량 (Shortage)' : 'Thiếu hụt (Shortage)'}
          value={totalShortage.toLocaleString()}
          tone={totalShortage > 0 ? 'risk' : 'good'}
        />
        <KpiEditorialBox label={isKo ? '승인 대기 PO' : 'PO chờ duyệt'} value={pendingPoCount} tone="warn" />
        <KpiEditorialBox
          label={isKo ? '납품 지연' : 'Giao hàng trễ'}
          value={delayedCount}
          tone={delayedCount > 0 ? 'risk' : 'good'}
        />
      </div>

      {subTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white border border-[#D4CCB8] p-4 space-y-3">
              <span className="inline-block bg-[#B91C1C] text-white text-[10px] font-bold uppercase tracking-wider px-2 py-0.5">
                {isKo ? '공급망 경보' : 'CẢNH BÁO CHUỖI CUNG ỨNG'}
              </span>
              <h2 className="font-serif-editorial text-xl font-bold text-[#14181F] leading-snug">
                {isKo
                  ? 'KTECH 전원 IC PMIC-982 16,000개 부족; KHV 창고 5,000개 긴급 지원'
                  : 'KTECH thiếu 16,000 IC nguồn PMIC-982; Kho KHV hỗ trợ điều phối khẩn 5,000 pcs'}
              </h2>
              <EditorialImage
                src={IMAGE_ASSETS.materialWarehouse}
                alt={isKo ? 'SMD 전자부품 자동화 자재 창고' : 'Kho linh kiện điện tử tự động và băng chuyền SMD'}
                caption={
                  isKo
                    ? '중앙 자재 창고 SMD 릴 보관 및 자동 피킹 시스템 (DEMO DATA)'
                    : 'Kiểm kê cuộn linh kiện SMD và cấp phát kit vật tư tại kho trung tâm (DEMO DATA)'
                }
                className="w-full h-44 object-cover"
              />
              <p className="text-xs text-[#475569] leading-relaxed">
                {isKo
                  ? '7개 중 5개 벤더가 자재 준비율 84% 이상을 유지하고 있습니다. Semicon Asia의 전원 IC 선적분은 통관 서류 보완으로 48시간 지연되어 12월 11일 오전 KTECH 입고 예정입니다.'
                  : '5/7 Vendor duy trì tỷ lệ sẵn sàng vật tư trên 84%. Lô IC nguồn từ Semicon Asia bị chậm chứng từ thông quan 48 giờ; hàng dự kiến về kho KTECH sáng 11/12.'}
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="bg-white border border-[#D4CCB8] p-4">
              <div className="text-xs font-bold uppercase tracking-wider text-[#14181F] mb-2">
                {isKo ? '벤더별 자재 준비율 (%)' : 'Mức độ sẵn sàng Vật tư theo Vendor (%)'}
              </div>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={readinessData} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5DEC9" />
                    <XAxis dataKey="vendor" tick={{ fontSize: 11 }} />
                    <YAxis domain={[50, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="readiness" name={isKo ? '준비율 (%)' : 'Sẵn sàng (%)'}>
                      {readinessData.map((entry) => (
                        <Cell
                          key={entry.vendor}
                          fill={
                            entry.readiness < 75
                              ? '#DC2626'
                              : entry.readiness < 85
                                ? '#D97706'
                                : '#16A34A'
                          }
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

      {/* MATERIAL LEDGER TABLE (Row click -> Supply Chain Detail Modal) */}
      <div className="bg-white border border-[#D4CCB8]">
        <div className="px-4 py-3 bg-[#F2EDE1] border-b border-[#D4CCB8] flex items-center justify-between">
          <h3 className="font-serif-editorial text-base font-bold">
            {isKo
              ? '자재 소요량, 재고 및 납품 관리 대장 (행 클릭 시 공급망 추적 모달 열림)'
              : 'Bảng theo dõi Nhu cầu, Tồn kho & Tiến độ Giao hàng (Nhấp từng dòng để mở Chi tiết lô hàng)'}
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                <th className="py-2 px-3 text-left">{isKo ? '자재 코드' : 'Mã vật tư'}</th>
                <th className="py-2 px-3 text-left">{isKo ? '부품 / 자재명' : 'Tên linh kiện / vật tư'}</th>
                <th className="py-2 px-3 text-left">{isKo ? '벤더' : 'Vendor'}</th>
                <th className="py-2 px-3 text-right">{isKo ? '소요량' : 'Nhu cầu'}</th>
                <th className="py-2 px-3 text-right">{isKo ? '가용 재고' : 'Tồn kho'}</th>
                <th className="py-2 px-3 text-right">{isKo ? '부족 수량' : 'Thiếu hụt'}</th>
                <th className="py-2 px-3 text-left">{isKo ? '공급사' : 'Nhà cung cấp'}</th>
                <th className="py-2 px-3 text-left">{isKo ? 'PO 상태' : 'Trạng thái PO'}</th>
                <th className="py-2 px-3 text-left">{isKo ? '입고 예정일' : 'Ngày giao'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5DEC9]">
              {displayedRows.map((m) => (
                <tr
                  key={m.id}
                  onClick={() => openMatModal(m)}
                  className="hover:bg-[#FAF7F0] cursor-pointer"
                >
                  <td className="py-2.5 px-3 font-mono-data font-bold text-[#0B192C]">
                    {m.materialCode}
                  </td>
                  <td className="py-2.5 px-3 font-medium">{m.materialName}</td>
                  <td className="py-2.5 px-3 font-bold">{m.vendorId}</td>
                  <td className="py-2.5 px-3 text-right font-mono-data">
                    {m.demandQty.toLocaleString()} {m.unit}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono-data">
                    {m.availableQty.toLocaleString()}
                  </td>
                  <td
                    className={`py-2.5 px-3 text-right font-mono-data font-bold ${
                      m.shortageQty > 0 ? 'text-[#B91C1C]' : 'text-[#15803D]'
                    }`}
                  >
                    {m.shortageQty.toLocaleString()}
                  </td>
                  <td className="py-2.5 px-3 text-[#475569]">{m.supplier}</td>
                  <td className="py-2.5 px-3" onClick={(e) => e.stopPropagation()}>
                    <select
                      aria-label={`PO status for ${m.materialCode}`}
                      disabled={!currentUser.canEdit}
                      value={m.purchaseStatus}
                      onChange={(e) =>
                        updateMaterial(m.id, {
                          purchaseStatus: e.target.value as typeof m.purchaseStatus,
                        })
                      }
                      className={`border border-[#D4CCB8] px-2 py-0.5 text-xs font-semibold cursor-pointer ${
                        m.purchaseStatus === 'Delayed'
                          ? 'bg-[#FEE2E2] text-[#B91C1C]'
                          : m.purchaseStatus === 'Sufficient'
                            ? 'bg-[#DCFCE7] text-[#15803D]'
                            : 'bg-[#FAF7F0]'
                      }`}
                    >
                      <option value="Sufficient">{isKo ? '충분 (Sufficient)' : 'Sufficient'}</option>
                      <option value="PO Pending">{isKo ? 'PO 대기 (PO Pending)' : 'PO Pending'}</option>
                      <option value="PO Approved">{isKo ? 'PO 승인 (PO Approved)' : 'PO Approved'}</option>
                      <option value="Delayed">{isKo ? '지연 (Delayed)' : 'Delayed'}</option>
                    </select>
                  </td>
                  <td className="py-2.5 px-3 font-mono-data">{m.deliveryDate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* DEEP MATERIAL LOT & SUPPLY CHAIN MODAL */}
      {selectedMat && (
        <div
          className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4"
          onClick={() => setSelectedMatId(null)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateMaterial(selectedMat.id, {
                availableQty: editAvail,
                purchaseStatus: editPoStatus,
                deliveryDate: editDelivery,
              });
              setSelectedMatId(null);
            }}
            className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-lg w-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#0B192C] text-white px-5 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold font-mono-data">
                <Truck className="w-4 h-4" />
                <span>
                  {selectedMat.materialCode} · {selectedMat.vendorId}
                </span>
              </div>
              <button type="button" onClick={() => setSelectedMatId(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3.5 text-xs">
              <div className="font-serif-editorial text-base font-bold text-[#14181F]">
                {selectedMat.materialName}
              </div>

              <div className="bg-white border border-[#D4CCB8] p-3 space-y-2">
                <div className="flex justify-between">
                  <span className="text-[#475569]">{isKo ? '소요 충족률:' : 'Tỷ lệ đáp ứng nhu cầu:'}</span>
                  <strong className="font-mono-data">
                    {Math.min(100, Math.round((editAvail / Math.max(1, selectedMat.demandQty)) * 100))}% (
                    {editAvail.toLocaleString()} / {selectedMat.demandQty.toLocaleString()} {selectedMat.unit})
                  </strong>
                </div>
                <div className="h-2.5 bg-[#E2E8F0]">
                  <div
                    className="h-full"
                    style={{
                      width: `${Math.min(100, Math.round((editAvail / Math.max(1, selectedMat.demandQty)) * 100))}%`,
                      backgroundColor: editAvail < selectedMat.demandQty ? '#DC2626' : '#15803D',
                    }}
                  />
                </div>
                <div className="text-[11px] text-[#64748B]">
                  {isKo ? '공급사:' : 'Nhà cung cấp:'} <strong>{selectedMat.supplier}</strong> ·{' '}
                  {isKo ? '예상 잔여 일수:' : 'Tồn kho dự kiến:'}{' '}
                  <strong className="font-mono-data">
                    {Math.max(1, Math.round((editAvail / Math.max(1, selectedMat.demandQty)) * 7))}{' '}
                    {isKo ? '일' : 'ngày'}
                  </strong>
                </div>
              </div>

              {currentUser.canEdit && (
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block font-bold mb-1">{isKo ? '가용 재고' : 'Tồn kho'}</label>
                    <input
                      type="number"
                      min={0}
                      value={editAvail}
                      onChange={(e) => setEditAvail(Number(e.target.value))}
                      className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5 font-mono-data"
                    />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">{isKo ? 'PO 상태' : 'Trạng thái PO'}</label>
                    <select
                      value={editPoStatus}
                      onChange={(e) => setEditPoStatus(e.target.value as MaterialRecord['purchaseStatus'])}
                      className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5"
                    >
                      <option value="Sufficient">Sufficient</option>
                      <option value="PO Pending">PO Pending</option>
                      <option value="PO Approved">PO Approved</option>
                      <option value="Delayed">Delayed</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold mb-1">{isKo ? '입고 예정일' : 'Ngày giao'}</label>
                    <input
                      type="text"
                      value={editDelivery}
                      onChange={(e) => setEditDelivery(e.target.value)}
                      className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5 font-mono-data"
                    />
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                {currentUser.canEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      const nextQty = selectedMat.demandQty;
                      setEditAvail(nextQty);
                      setEditPoStatus('Sufficient');
                    }}
                    className="px-3 py-1.5 bg-[#15803D] text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <PackageCheck className="w-3.5 h-3.5" />
                    {isKo ? '전량 입고 처리' : 'Nhận đủ lô hàng'}
                  </button>
                )}
                <div className="flex gap-2 ml-auto">
                  <button
                    type="button"
                    onClick={() => setSelectedMatId(null)}
                    className="px-3 py-1.5 border border-[#D4CCB8] bg-white font-semibold cursor-pointer"
                  >
                    {isKo ? '닫기' : 'Đóng'}
                  </button>
                  {currentUser.canEdit && (
                    <button
                      type="submit"
                      className="px-4 py-1.5 bg-[#0B192C] text-white font-semibold cursor-pointer"
                    >
                      {isKo ? '저장' : 'Lưu cập nhật'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </form>
        </div>
      )}

      {showAddMat && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setShowAddMat(false)}
        >
          <form
            onSubmit={handleCreateMaterial}
            className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-md w-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#0B192C] text-white px-5 py-3 flex items-center justify-between">
              <span className="text-sm font-bold">
                {isKo ? '추적 자재 품목 추가' : 'Thêm mã vật tư cần theo dõi'}
              </span>
              <button type="button" onClick={() => setShowAddMat(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold mb-1">{isKo ? '자재 코드' : 'Mã vật tư'}</label>
                  <input
                    required
                    type="text"
                    value={matCode}
                    onChange={(e) => setMatCode(e.target.value)}
                    placeholder="CON-USB-C16"
                    className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">{isKo ? '벤더' : 'Vendor'}</label>
                  <select
                    value={matVendor}
                    onChange={(e) => setMatVendor(e.target.value as VendorId)}
                    className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5"
                  >
                    {vendors.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.id}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-bold mb-1">{isKo ? '자재명' : 'Tên vật tư'}</label>
                <input
                  required
                  type="text"
                  value={matName}
                  onChange={(e) => setMatName(e.target.value)}
                  placeholder={isKo ? 'Type-C 16핀 커넥터' : 'Cổng kết nối Type-C 16 pin'}
                  className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold mb-1">{isKo ? '소요량' : 'Nhu cầu'}</label>
                  <input
                    type="number"
                    value={matDemand}
                    onChange={(e) => setMatDemand(Number(e.target.value))}
                    className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">{isKo ? '보유 재고' : 'Tồn kho hiện có'}</label>
                  <input
                    type="number"
                    value={matAvail}
                    onChange={(e) => setMatAvail(Number(e.target.value))}
                    className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold mb-1">{isKo ? '공급사' : 'Nhà cung cấp'}</label>
                <input
                  type="text"
                  value={matSupplier}
                  onChange={(e) => setMatSupplier(e.target.value)}
                  className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddMat(false)}
                  className="px-3 py-1.5 border border-[#D4CCB8] bg-white font-semibold cursor-pointer"
                >
                  {isKo ? '취소' : 'Hủy'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#0B192C] text-white font-semibold cursor-pointer"
                >
                  {isKo ? '자재 저장' : 'Lưu vật tư'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
