import React, { useState } from 'react';
import { CheckCircle2, Info, PackageCheck, Plus, Save, Truck, X } from 'lucide-react';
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
  IngestionModeBanner,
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
    isVendorLocked,
    canManualInputForModule,
    language,
  } = usePlatform();

  const isKo = language === 'ko';
  const canManualMaterial = canManualInputForModule('material');
  const canUpdateStock = currentUser.canEdit && canManualMaterial;
  const canApprovePo = currentUser.canCreate && currentUser.canEdit && canManualMaterial;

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
  const [editDemand, setEditDemand] = useState(0);
  const [editAvail, setEditAvail] = useState(0);
  const [editPoStatus, setEditPoStatus] = useState<MaterialRecord['purchaseStatus']>('Sufficient');
  const [editDelivery, setEditDelivery] = useState('');
  const [inlineDrafts, setInlineDrafts] = useState<Record<string, { demand?: number; avail?: number }>>({});
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const [showAddMat, setShowAddMat] = useState(false);
  const [matCode, setMatCode] = useState('');
  const [matName, setMatName] = useState('');
  const [matVendor, setMatVendor] = useState<VendorId>('KTECH');
  const [matDemand, setMatDemand] = useState(10000);
  const [matAvail, setMatAvail] = useState(7000);
  const [matUnit, setMatUnit] = useState('pcs');
  const [matDelivery, setMatDelivery] = useState('2026-12-12');
  const [matSupplier, setMatSupplier] = useState('VinaSemicon');

  const notify = (msg: string) => {
    setSaveNotice(msg);
    window.setTimeout(() => setSaveNotice(null), 3200);
  };

  const effectiveVendorFilter: VendorId | 'ALL' = isVendorLocked
    ? (currentUser.vendorScope as VendorId)
    : selectedVendorFilter;

  const scopedVendors = isVendorLocked
    ? vendors.filter((v) => v.id === currentUser.vendorScope)
    : vendors;

  const filteredVendors =
    effectiveVendorFilter === 'ALL'
      ? scopedVendors
      : scopedVendors.filter((v) => v.id === effectiveVendorFilter);

  const filteredMaterials = materials.filter(
    (m) =>
      (!isVendorLocked || m.vendorId === currentUser.vendorScope) &&
      (effectiveVendorFilter === 'ALL' || m.vendorId === effectiveVendorFilter)
  );

  const selectedMat = selectedMatId
    ? filteredMaterials.find((m) => m.id === selectedMatId) || null
    : null;

  const openMatModal = (m: MaterialRecord) => {
    setSelectedMatId(m.id);
    setEditDemand(m.demandQty);
    setEditAvail(m.availableQty);
    setEditPoStatus(m.purchaseStatus);
    setEditDelivery(m.deliveryDate);
  };

  const totalDemand = filteredMaterials.reduce((a, m) => a + m.demandQty, 0);
  const totalAvail = filteredMaterials.reduce((a, m) => a + m.availableQty, 0);
  const totalShortage = filteredMaterials.reduce((a, m) => a + m.shortageQty, 0);
  const pendingPoCount = filteredMaterials.filter((m) => m.purchaseStatus === 'PO Pending').length;
  const delayedCount = filteredMaterials.filter((m) => m.purchaseStatus === 'Delayed').length;

  const readinessData = filteredVendors.map((v) => ({
    vendor: v.shortCode || (v.id === 'HOJEONG VINA' ? 'HJVN' : v.id),
    readiness: v.materialReadiness,
  }));

  const topShortageMat = [...filteredMaterials]
    .filter((m) => m.shortageQty > 0)
    .sort((a, b) => b.shortageQty - a.shortageQty)[0];
  const readyVendorsCount = filteredVendors.filter((v) => v.materialReadiness >= 84).length;

  const handleOpenAddModal = () => {
    const defaultVendor = isVendorLocked
      ? (currentUser.vendorScope as VendorId)
      : effectiveVendorFilter !== 'ALL'
        ? effectiveVendorFilter
        : filteredVendors[0]?.id || 'KTECH';
    setMatVendor(defaultVendor);
    setShowAddMat(true);
  };

  const handleCreateMaterial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canApprovePo || !matCode.trim() || !matName.trim()) return;
    const safeDemand = Math.max(0, Math.round(matDemand));
    const safeAvail = Math.max(0, Math.round(matAvail));
    const targetVendor = isVendorLocked ? (currentUser.vendorScope as VendorId) : matVendor;

    addMaterial({
      materialCode: matCode.trim().toUpperCase(),
      materialName: matName.trim(),
      vendorId: targetVendor,
      demandQty: safeDemand,
      availableQty: safeAvail,
      shortageQty: Math.max(0, safeDemand - safeAvail),
      unit: matUnit.trim() || 'pcs',
      purchaseStatus: safeAvail >= safeDemand ? 'Sufficient' : 'PO Pending',
      deliveryDate: matDelivery || '2026-12-12',
      supplier: matSupplier.trim() || 'VinaSemicon',
    });
    notify(
      isKo
        ? `새 자재 코드 ${matCode.trim().toUpperCase()} (${targetVendor})가 등록되었습니다.`
        : `Đã thêm mã vật tư ${matCode.trim().toUpperCase()} cho ${targetVendor}.`
    );
    setMatCode('');
    setMatName('');
    setShowAddMat(false);
  };

  const displayedRows = (() => {
    if (subTab === 'shortage') {
      return [...filteredMaterials]
        .filter((m) => m.shortageQty > 0)
        .sort((a, b) => b.shortageQty - a.shortageQty);
    }
    if (subTab === 'purchasing') {
      return filteredMaterials.filter((m) => m.purchaseStatus !== 'Sufficient');
    }
    if (subTab === 'delivery') {
      return [...filteredMaterials]
        .filter((m) => m.purchaseStatus !== 'Sufficient')
        .sort((a, b) => a.deliveryDate.localeCompare(b.deliveryDate));
    }
    return filteredMaterials;
  })();

  const canEditRow = (vendorId: VendorId) =>
    canUpdateStock && (!isVendorLocked || vendorId === currentUser.vendorScope);

  const poOptionLabels = (st: MaterialRecord['purchaseStatus']) => {
    if (!isKo) return st;
    if (st === 'Sufficient') return '충분 (Sufficient)';
    if (st === 'PO Pending') return 'PO 대기 (PO Pending)';
    if (st === 'PO Approved') return 'PO 승인 (PO Approved)';
    return '지연 (Delayed)';
  };

  return (
    <div className="space-y-5">
      <DepartmentHeader
        editionTitle={isKo ? 'MATERIAL – 자재 관리' : 'MATERIAL – QUẢN LÝ VẬT TƯ'}
        headline={isKo ? 'MATERIAL INTELLIGENCE – 그룹 자재 현황' : 'MATERIAL INTELLIGENCE – TÌNH TRẠNG VẬT TƯ'}
        subtitle={
          isKo
            ? '벤더별 자재 소요량, 안전 재고, 부품 부족 경보 및 PO 납품 진행 현황을 추적합니다.'
            : 'Theo dõi nhu cầu vật tư, tồn kho an toàn, cảnh báo thiếu hụt linh kiện và tiến độ giao hàng PO.'
        }
        subTabs={MATERIAL_TABS}
        activeSubTab={subTab}
        onSubTabChange={(t) => {
          if (t === 'reports') setActivePage('reports');
          else setSubTab(t);
        }}
        rightActions={
          canApprovePo && (
            <button
              type="button"
              onClick={handleOpenAddModal}
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#0B192C] text-white text-xs font-semibold hover:bg-[#1E3A5F] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {isKo ? '자재 코드 추가' : 'Thêm mã vật tư'}
            </button>
          )
        }
      />

      <IngestionModeBanner
        moduleId="material"
        departmentNoteVi="Nhu cầu (Demand), tồn kho an toàn & trạng thái PO vật tư đang nhận từ ERP/WMS Local. Chuyển sang Song song hoặc Nhập tay nếu cần sửa trực tiếp."
        departmentNoteKo="자재 소요량(Demand), 안전 재고 및 PO 상태는 로컬 ERP/WMS API에서 자동 수신 중입니다."
      />

      {/* Governance & Permission Notice */}
      <div className="bg-[#F2EDE1] border border-[#D4CCB8] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-[#334155]">
          <Info className="w-4 h-4 text-[#0B192C] shrink-0" />
          <span>
            {canApprovePo
              ? isKo
                ? `권한(${currentUser.role}): 자재 소요량 조정, 신규 품목 등록, PO 승인(PO Approved) 및 재고 업데이트가 가능합니다.`
                : `Quyền hạn (${currentUser.role}): Có thể chỉnh Nhu cầu (Demand), thêm mã vật tư mới, duyệt PO Approved và cập nhật tồn kho.`
              : canUpdateStock
                ? isKo
                  ? `권한(${currentUser.role}): 가용 재고 수량 입력, 입고 완료 및 지연 상태 보고가 가능하며 소요량 변경·PO 승인은 관리자 권한입니다.`
                  : `Quyền hạn (${currentUser.role}): Được cập nhật Tồn kho thực tế, xác nhận nhận hàng và báo trễ; quyền chỉnh Nhu cầu & duyệt PO Approved thuộc Quản lý.`
                : isKo
                  ? `권한(${currentUser.role}): 읽기 전용 모드입니다.`
                  : `Quyền hạn (${currentUser.role}): Chỉ xem dữ liệu vật tư.`}
          </span>
        </div>
        {saveNotice && (
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-[#DCFCE7] border border-[#86EFAC] text-[#15803D] font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{saveNotice}</span>
          </div>
        )}
      </div>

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
              <span
                className={`inline-block text-white text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 ${
                  topShortageMat || delayedCount > 0 ? 'bg-[#B91C1C]' : 'bg-[#15803D]'
                }`}
              >
                {topShortageMat || delayedCount > 0
                  ? isKo
                    ? '공급망 경보'
                    : 'CẢNH BÁO CHUỖI CUNG ỨNG'
                  : isKo
                    ? '공급망 정상'
                    : 'CHUỖI CUNG ỨNG ỔN ĐỊNH'}
              </span>
              <h2 className="font-serif-editorial text-xl font-bold text-[#14181F] leading-snug">
                {topShortageMat
                  ? isKo
                    ? `${topShortageMat.vendorId}: ${topShortageMat.materialCode} ${topShortageMat.shortageQty.toLocaleString()} ${topShortageMat.unit} 부족 (${topShortageMat.purchaseStatus})`
                    : `${topShortageMat.vendorId} đang thiếu ${topShortageMat.shortageQty.toLocaleString()} ${topShortageMat.unit} mã ${topShortageMat.materialCode} (${topShortageMat.purchaseStatus})`
                  : isKo
                    ? `선택된 범위의 모든 자재 소요량이 100% 충족되었습니다`
                    : `Toàn bộ mã vật tư trong phạm vi đang chọn đã đáp ứng đủ nhu cầu`}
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
                {topShortageMat
                  ? isKo
                    ? `${readyVendorsCount}/${filteredVendors.length}개 벤더가 자재 준비율 84% 이상을 유지 중입니다. 현재 총 부족 수량은 ${totalShortage.toLocaleString()}이며, 우선 품목(${topShortageMat.materialCode} · 공급사 ${topShortageMat.supplier})의 입고 예정일은 ${topShortageMat.deliveryDate}입니다.`
                    : `${readyVendorsCount}/${filteredVendors.length} nhà máy duy trì tỷ lệ sẵn sàng vật tư ≥ 84%. Tổng thiếu hụt hiện ghi nhận ${totalShortage.toLocaleString()} đơn vị; lô trọng điểm ${topShortageMat.materialCode} (${topShortageMat.supplier}) dự kiến về ngày ${topShortageMat.deliveryDate}.`
                  : isKo
                    ? `${readyVendorsCount}/${filteredVendors.length}개 벤더가 자재 준비율 84% 이상을 유지 중이며 지연된 PO가 없습니다.`
                    : `${readyVendorsCount}/${filteredVendors.length} nhà máy duy trì sẵn sàng ≥ 84%, không ghi nhận thiếu hụt tồn kho trong phạm vi hiện tại.`}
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

      {/* MATERIAL LEDGER TABLE (Specialized columns per subTab + Row click -> Detail Modal) */}
      <div className="bg-white border border-[#D4CCB8]">
        <div className="px-4 py-3 bg-[#F2EDE1] border-b border-[#D4CCB8] flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-serif-editorial text-base font-bold">
            {subTab === 'demand'
              ? isKo
                ? '자재 소요량 계획 및 충족률 관리 (Demand Plan)'
                : 'Kế hoạch Nhu cầu Vật tư & Tỷ lệ đáp ứng (Material Demand)'
              : subTab === 'inventory'
                ? isKo
                  ? '가용 재고 및 예상 잔여 일수 직접 입력 (Inventory)'
                  : 'Cập nhật Tồn kho thực tế & Ngày tồn dự kiến (Inventory)'
                : subTab === 'shortage'
                  ? isKo
                    ? '부족 자재 우선순위 경보 목록 (Shortage Alert)'
                    : 'Danh sách Vật tư đang thiếu hụt (Ưu tiên xử lý)'
                  : subTab === 'purchasing'
                    ? isKo
                      ? '구매 발주(PO) 승인 및 진행 현황 (Purchasing)'
                      : 'Theo dõi & Phê duyệt Đơn mua hàng (Purchasing)'
                    : subTab === 'delivery'
                      ? isKo
                        ? '입고 예정일 및 지연 lô 추적 (Delivery)'
                        : 'Theo dõi Lịch giao hàng & Lô hàng đang về (Delivery)'
                      : isKo
                        ? '자재 소요량, 재고 및 납품 관리 대장 (행 클릭 시 공급망 추적 모달 열림)'
                        : 'Bảng theo dõi Nhu cầu, Tồn kho & Tiến độ Giao hàng (Nhấp dòng để xem chi tiết)'}
          </h3>
          <span className="text-[11px] font-mono-data text-[#475569]">
            {displayedRows.length} {isKo ? '품목' : 'mã vật tư'}
          </span>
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
                {subTab === 'demand' && (
                  <th className="py-2 px-3 text-center">{isKo ? '충족률' : 'Đáp ứng'}</th>
                )}
                {subTab === 'inventory' && (
                  <th className="py-2 px-3 text-right">{isKo ? '예상 잔여일' : 'Tồn dự kiến'}</th>
                )}
                <th className="py-2 px-3 text-left">{isKo ? '공급사' : 'Nhà cung cấp'}</th>
                <th className="py-2 px-3 text-left">{isKo ? 'PO 상태' : 'Trạng thái PO'}</th>
                <th className="py-2 px-3 text-left">{isKo ? '입고 예정일' : 'Ngày giao'}</th>
                {(subTab === 'demand' || subTab === 'inventory' || subTab === 'purchasing' || subTab === 'delivery') && (
                  <th className="py-2 px-3 text-right">{isKo ? '빠른 조치' : 'Thao tác'}</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5DEC9]">
              {displayedRows.map((m) => {
                const editable = canEditRow(m.vendorId);
                const draft = inlineDrafts[m.id];
                const draftDemand = draft?.demand ?? m.demandQty;
                const draftAvail = draft?.avail ?? m.availableQty;
                const coveragePct = Math.min(
                  100,
                  Math.round((m.availableQty / Math.max(1, m.demandQty)) * 100)
                );
                const estDays = Math.max(0, Math.round((m.availableQty / Math.max(1, m.demandQty)) * 7));
                const isOverdueDelivery = m.purchaseStatus !== 'Sufficient' && m.deliveryDate <= '2026-12-08';

                return (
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
                    <td
                      className="py-2.5 px-3 text-right font-mono-data"
                      onClick={(e) => {
                        if (subTab === 'demand' && canApprovePo && editable) e.stopPropagation();
                      }}
                    >
                      {subTab === 'demand' && canApprovePo && editable ? (
                        <input
                          type="number"
                          min={0}
                          aria-label={`Demand qty for ${m.materialCode}`}
                          value={draftDemand}
                          onChange={(e) =>
                            setInlineDrafts((prev) => ({
                              ...prev,
                              [m.id]: { ...prev[m.id], demand: Math.max(0, Number(e.target.value)) },
                            }))
                          }
                          className="w-24 border border-[#D4CCB8] bg-white px-2 py-0.5 text-right font-mono-data"
                        />
                      ) : (
                        <>
                          {m.demandQty.toLocaleString()} {m.unit}
                        </>
                      )}
                    </td>
                    <td
                      className="py-2.5 px-3 text-right font-mono-data"
                      onClick={(e) => {
                        if (subTab === 'inventory' && editable) e.stopPropagation();
                      }}
                    >
                      {subTab === 'inventory' && editable ? (
                        <input
                          type="number"
                          min={0}
                          aria-label={`Available qty for ${m.materialCode}`}
                          value={draftAvail}
                          onChange={(e) =>
                            setInlineDrafts((prev) => ({
                              ...prev,
                              [m.id]: { ...prev[m.id], avail: Math.max(0, Number(e.target.value)) },
                            }))
                          }
                          className="w-24 border border-[#D4CCB8] bg-white px-2 py-0.5 text-right font-mono-data"
                        />
                      ) : (
                        m.availableQty.toLocaleString()
                      )}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-mono-data font-bold ${
                        m.shortageQty > 0 ? 'text-[#B91C1C]' : 'text-[#15803D]'
                      }`}
                    >
                      {m.shortageQty.toLocaleString()}
                      {subTab === 'shortage' && m.demandQty > 0 && (
                        <span className="ml-1 text-[10px] font-normal text-[#B91C1C]">
                          (-{Math.round((m.shortageQty / m.demandQty) * 100)}%)
                        </span>
                      )}
                    </td>
                    {subTab === 'demand' && (
                      <td className="py-2.5 px-3 text-center font-mono-data">
                        <span
                          className={`px-1.5 py-0.5 text-[11px] font-bold ${
                            coveragePct >= 100
                              ? 'bg-[#DCFCE7] text-[#15803D]'
                              : coveragePct >= 75
                                ? 'bg-[#FEF3C7] text-[#B45309]'
                                : 'bg-[#FEE2E2] text-[#B91C1C]'
                          }`}
                        >
                          {coveragePct}%
                        </span>
                      </td>
                    )}
                    {subTab === 'inventory' && (
                      <td className="py-2.5 px-3 text-right font-mono-data font-semibold">
                        {estDays} {isKo ? '일' : 'ngày'}
                      </td>
                    )}
                    <td className="py-2.5 px-3 text-[#475569]">{m.supplier}</td>
                    <td className="py-2.5 px-3" onClick={(e) => e.stopPropagation()}>
                      <select
                        aria-label={`PO status for ${m.materialCode}`}
                        disabled={!editable}
                        value={m.purchaseStatus}
                        onChange={(e) => {
                          const nextStatus = e.target.value as typeof m.purchaseStatus;
                          updateMaterial(m.id, { purchaseStatus: nextStatus });
                          notify(`${m.materialCode}: ${poOptionLabels(nextStatus)}`);
                        }}
                        className={`border border-[#D4CCB8] px-2 py-0.5 text-xs font-semibold cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                          m.purchaseStatus === 'Delayed'
                            ? 'bg-[#FEE2E2] text-[#B91C1C]'
                            : m.purchaseStatus === 'Sufficient'
                              ? 'bg-[#DCFCE7] text-[#15803D]'
                              : 'bg-[#FAF7F0]'
                        }`}
                      >
                        <option value="Sufficient" disabled={m.shortageQty > 0}>
                          {poOptionLabels('Sufficient')}
                        </option>
                        <option value="PO Pending">{poOptionLabels('PO Pending')}</option>
                        <option value="PO Approved" disabled={!canApprovePo}>
                          {poOptionLabels('PO Approved')}
                        </option>
                        <option value="Delayed">{poOptionLabels('Delayed')}</option>
                      </select>
                    </td>
                    <td className="py-2.5 px-3 font-mono-data">
                      <span className={isOverdueDelivery ? 'text-[#B91C1C] font-bold' : ''}>
                        {m.deliveryDate}
                      </span>
                      {subTab === 'delivery' && isOverdueDelivery && (
                        <span className="ml-1.5 px-1 py-0.5 bg-[#FEE2E2] text-[#B91C1C] text-[10px] font-bold">
                          {isKo ? '기한 경과' : 'Quá hạn'}
                        </span>
                      )}
                    </td>
                    {(subTab === 'demand' || subTab === 'inventory' || subTab === 'purchasing' || subTab === 'delivery') && (
                      <td className="py-2.5 px-3 text-right" onClick={(e) => e.stopPropagation()}>
                        {subTab === 'demand' && canApprovePo && editable && (
                          <button
                            type="button"
                            onClick={() => {
                              updateMaterial(m.id, { demandQty: draftDemand });
                              notify(
                                isKo
                                  ? `${m.materialCode} 소요량 저장 완료`
                                  : `Đã lưu nhu cầu ${m.materialCode}: ${draftDemand.toLocaleString()}`
                              );
                            }}
                            className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#0B192C] text-white text-[11px] font-semibold cursor-pointer"
                          >
                            <Save className="w-3 h-3" />
                            {isKo ? '저장' : 'Lưu'}
                          </button>
                        )}
                        {subTab === 'inventory' && editable && (
                          <button
                            type="button"
                            onClick={() => {
                              updateMaterial(m.id, { availableQty: draftAvail });
                              notify(
                                isKo
                                  ? `${m.materialCode} 재고 저장 완료`
                                  : `Đã lưu tồn kho ${m.materialCode}: ${draftAvail.toLocaleString()}`
                              );
                            }}
                            className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#0B192C] text-white text-[11px] font-semibold cursor-pointer"
                          >
                            <Save className="w-3 h-3" />
                            {isKo ? '저장' : 'Lưu'}
                          </button>
                        )}
                        {subTab === 'purchasing' && canApprovePo && editable && m.purchaseStatus === 'PO Pending' && (
                          <button
                            type="button"
                            onClick={() => {
                              updateMaterial(m.id, { purchaseStatus: 'PO Approved' });
                              notify(`${m.materialCode}: ${poOptionLabels('PO Approved')}`);
                            }}
                            className="px-2 py-0.5 bg-[#0B192C] text-white text-[11px] font-semibold cursor-pointer"
                          >
                            {isKo ? 'PO 승인' : 'Duyệt PO'}
                          </button>
                        )}
                        {subTab === 'delivery' && editable && (
                          <button
                            type="button"
                            onClick={() => {
                              updateMaterial(m.id, {
                                availableQty: m.demandQty,
                                purchaseStatus: 'Sufficient',
                              });
                              notify(
                                isKo
                                  ? `${m.materialCode} 전량 입고 완료`
                                  : `Đã nhận đủ lô hàng ${m.materialCode}`
                              );
                            }}
                            className="px-2 py-0.5 bg-[#15803D] text-white text-[11px] font-semibold cursor-pointer"
                          >
                            {isKo ? '입고 완료' : 'Nhận đủ'}
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
              {displayedRows.length === 0 && (
                <tr>
                  <td colSpan={11} className="py-8 px-4 text-center text-xs text-[#64748B]">
                    {isKo
                      ? '선택한 조건에 해당하는 자재 데이터가 없습니다.'
                      : 'Không có mã vật tư nào phù hợp với bộ lọc và mục đang chọn.'}
                  </td>
                </tr>
              )}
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
              if (!canEditRow(selectedMat.vendorId)) return;
              const safeDemand = canApprovePo ? Math.max(0, Math.round(editDemand)) : selectedMat.demandQty;
              const safeAvail = Math.max(0, Math.round(editAvail));
              updateMaterial(selectedMat.id, {
                ...(canApprovePo ? { demandQty: safeDemand } : {}),
                availableQty: safeAvail,
                purchaseStatus: safeAvail >= safeDemand ? 'Sufficient' : editPoStatus,
                deliveryDate: editDelivery,
              });
              notify(
                isKo
                  ? `${selectedMat.materialCode} 자재 정보가 업데이트되었습니다.`
                  : `Đã lưu cập nhật vật tư ${selectedMat.materialCode}.`
              );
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
                    {Math.min(100, Math.round((editAvail / Math.max(1, editDemand)) * 100))}% (
                    {editAvail.toLocaleString()} / {editDemand.toLocaleString()} {selectedMat.unit})
                  </strong>
                </div>
                <div className="h-2.5 bg-[#E2E8F0]">
                  <div
                    className="h-full"
                    style={{
                      width: `${Math.min(100, Math.round((editAvail / Math.max(1, editDemand)) * 100))}%`,
                      backgroundColor: editAvail < editDemand ? '#DC2626' : '#15803D',
                    }}
                  />
                </div>
                <div className="text-[11px] text-[#64748B]">
                  {isKo ? '공급사:' : 'Nhà cung cấp:'} <strong>{selectedMat.supplier}</strong> ·{' '}
                  {isKo ? '예상 잔여 일수:' : 'Tồn kho dự kiến:'}{' '}
                  <strong className="font-mono-data">
                    {Math.max(0, Math.round((editAvail / Math.max(1, editDemand)) * 7))}{' '}
                    {isKo ? '일' : 'ngày'}
                  </strong>
                </div>
              </div>

              {canEditRow(selectedMat.vendorId) && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div>
                    <label className="block font-bold mb-1">{isKo ? '소요량' : 'Nhu cầu'}</label>
                    <input
                      type="number"
                      min={0}
                      disabled={!canApprovePo}
                      value={editDemand}
                      onChange={(e) => {
                        const nextD = Math.max(0, Number(e.target.value));
                        setEditDemand(nextD);
                        if (editAvail >= nextD) {
                          setEditPoStatus('Sufficient');
                        } else if (editPoStatus === 'Sufficient') {
                          setEditPoStatus('PO Pending');
                        }
                      }}
                      className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5 font-mono-data disabled:bg-[#F2EDE1] disabled:cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">{isKo ? '가용 재고' : 'Tồn kho'}</label>
                    <input
                      type="number"
                      min={0}
                      value={editAvail}
                      onChange={(e) => {
                        const nextA = Math.max(0, Number(e.target.value));
                        setEditAvail(nextA);
                        if (nextA >= editDemand) {
                          setEditPoStatus('Sufficient');
                        } else if (editPoStatus === 'Sufficient') {
                          setEditPoStatus('PO Pending');
                        }
                      }}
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
                      <option value="Sufficient" disabled={editAvail < editDemand}>
                        {poOptionLabels('Sufficient')}
                      </option>
                      <option value="PO Pending">{poOptionLabels('PO Pending')}</option>
                      <option value="PO Approved" disabled={!canApprovePo}>
                        {poOptionLabels('PO Approved')}
                      </option>
                      <option value="Delayed">{poOptionLabels('Delayed')}</option>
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
                {canEditRow(selectedMat.vendorId) && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditAvail(editDemand);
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
                  {canEditRow(selectedMat.vendorId) && (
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

      {showAddMat && canApprovePo && (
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
                    disabled={isVendorLocked}
                    value={isVendorLocked ? currentUser.vendorScope : matVendor}
                    onChange={(e) => setMatVendor(e.target.value as VendorId)}
                    className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5 disabled:bg-[#FEF3C7] disabled:cursor-not-allowed"
                  >
                    {scopedVendors.map((v) => (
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
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-bold mb-1">{isKo ? '소요량' : 'Nhu cầu'}</label>
                  <input
                    type="number"
                    min={0}
                    value={matDemand}
                    onChange={(e) => setMatDemand(Math.max(0, Number(e.target.value)))}
                    className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5 font-mono-data"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">{isKo ? '보유 재고' : 'Tồn kho hiện có'}</label>
                  <input
                    type="number"
                    min={0}
                    value={matAvail}
                    onChange={(e) => setMatAvail(Math.max(0, Number(e.target.value)))}
                    className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5 font-mono-data"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">{isKo ? '단위' : 'Đơn vị'}</label>
                  <input
                    type="text"
                    value={matUnit}
                    onChange={(e) => setMatUnit(e.target.value)}
                    placeholder="pcs"
                    className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold mb-1">{isKo ? '공급사' : 'Nhà cung cấp'}</label>
                  <input
                    type="text"
                    value={matSupplier}
                    onChange={(e) => setMatSupplier(e.target.value)}
                    className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">{isKo ? '입고 예정일' : 'Ngày giao dự kiến'}</label>
                  <input
                    type="text"
                    value={matDelivery}
                    onChange={(e) => setMatDelivery(e.target.value)}
                    className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5 font-mono-data"
                  />
                </div>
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
