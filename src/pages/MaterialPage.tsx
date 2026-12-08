import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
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
import { VendorId } from '../types/platform';

const MATERIAL_TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'demand', label: 'Material Demand' },
  { id: 'inventory', label: 'Inventory' },
  { id: 'shortage', label: 'Shortage' },
  { id: 'purchasing', label: 'Purchasing' },
  { id: 'delivery', label: 'Delivery' },
  { id: 'reports', label: 'Reports' },
];

export const MaterialPage: React.FC = () => {
  const {
    vendors,
    materials,
    selectedVendorFilter,
    updateMaterial,
    addMaterial,
    setActivePage,
    currentUser,
  } = usePlatform();

  const [subTab, setSubTab] = useState('overview');
  const [showAddMat, setShowAddMat] = useState(false);
  const [matCode, setMatCode] = useState('');
  const [matName, setMatName] = useState('');
  const [matVendor, setMatVendor] = useState<VendorId>('KTECH');
  const [matDemand, setMatDemand] = useState(10000);
  const [matAvail, setMatAvail] = useState(7000);
  const [matSupplier, setMatSupplier] = useState('VinaSemicon');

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

  return (
    <div className="space-y-5">
      <DepartmentHeader
        editionTitle="MATERIAL – QUẢN LÝ VẬT TƯ"
        headline="MATERIAL INTELLIGENCE – TÌNH TRẠNG VẬT TƯ"
        subtitle="Theo dõi nhu cầu vật tư, tồn kho an toàn, cảnh báo thiếu hụt linh kiện và tiến độ giao hàng PO across 7 Vendors."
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
              Thêm mã vật tư
            </button>
          )
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <KpiEditorialBox label="Tổng nhu cầu (Demand)" value={totalDemand.toLocaleString()} />
        <KpiEditorialBox label="Sẵn có (Available)" value={totalAvail.toLocaleString()} tone="good" />
        <KpiEditorialBox label="Thiếu hụt (Shortage)" value={totalShortage.toLocaleString()} tone={totalShortage > 0 ? 'risk' : 'good'} />
        <KpiEditorialBox label="PO chờ duyệt" value={pendingPoCount} tone="warn" />
        <KpiEditorialBox label="Giao hàng trễ" value={delayedCount} tone={delayedCount > 0 ? 'risk' : 'good'} />
      </div>

      {subTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white border border-[#D4CCB8] p-4 space-y-3">
              <span className="inline-block bg-[#B91C1C] text-white text-[10px] font-bold uppercase tracking-wider px-2 py-0.5">
                CẢNH BÁO CHUỖI CUNG ỨNG
              </span>
              <h2 className="font-serif-editorial text-xl font-bold text-[#14181F] leading-snug">
                KTECH thiếu 16,000 IC nguồn PMIC-982; Kho KHV hỗ trợ điều phối khẩn 5,000 pcs
              </h2>
              <EditorialImage
                src={IMAGE_ASSETS.materialWarehouse}
                alt="Kho linh kiện điện tử và xe đẩy cấp phát vật tư cho chuyền sản xuất"
                caption="Kiểm kê cuộn linh kiện SMD và cấp phát kit vật tư tại kho trung tâm (DEMO DATA)"
                className="w-full h-44 object-cover"
              />
              <p className="text-xs text-[#475569] leading-relaxed">
                5/7 Vendor duy trì tỷ lệ sẵn sàng vật tư trên 84%. Lô IC nguồn từ Semicon Asia bị chậm
                chứng từ thông quan 48 giờ; hàng dự kiến về kho KTECH sáng 11/12.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="bg-white border border-[#D4CCB8] p-4">
              <div className="text-xs font-bold uppercase tracking-wider text-[#14181F] mb-2">
                Mức độ sẵn sàng Vật tư theo Vendor (%)
              </div>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={readinessData} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5DEC9" />
                    <XAxis dataKey="vendor" tick={{ fontSize: 11 }} />
                    <YAxis domain={[50, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="readiness" name="Sẵn sàng (%)">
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

      {/* MATERIAL LEDGER TABLE */}
      <div className="bg-white border border-[#D4CCB8]">
        <div className="px-4 py-3 bg-[#F2EDE1] border-b border-[#D4CCB8] flex items-center justify-between">
          <h3 className="font-serif-editorial text-base font-bold">
            Bảng theo dõi Nhu cầu, Tồn kho & Tiến độ Giao hàng Vật tư
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                <th className="py-2 px-3 text-left">Mã vật tư</th>
                <th className="py-2 px-3 text-left">Tên linh kiện / vật tư</th>
                <th className="py-2 px-3 text-left">Vendor</th>
                <th className="py-2 px-3 text-right">Nhu cầu</th>
                <th className="py-2 px-3 text-right">Tồn kho</th>
                <th className="py-2 px-3 text-right">Thiếu hụt</th>
                <th className="py-2 px-3 text-left">Nhà cung cấp</th>
                <th className="py-2 px-3 text-left">Trạng thái PO</th>
                <th className="py-2 px-3 text-left">Ngày giao</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5DEC9]">
              {filteredMaterials
                .filter((m) => (subTab === 'shortage' ? m.shortageQty > 0 : true))
                .map((m) => (
                  <tr key={m.id} className="hover:bg-[#FAF7F0]">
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
                    <td className="py-2.5 px-3">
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
                        <option value="Sufficient">Sufficient</option>
                        <option value="PO Pending">PO Pending</option>
                        <option value="PO Approved">PO Approved</option>
                        <option value="Delayed">Delayed</option>
                      </select>
                    </td>
                    <td className="py-2.5 px-3 font-mono-data">{m.deliveryDate}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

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
              <span className="text-sm font-bold">Thêm mã vật tư cần theo dõi</span>
              <button type="button" onClick={() => setShowAddMat(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold mb-1">Mã vật tư</label>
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
                  <label className="block font-bold mb-1">Vendor</label>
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
                <label className="block font-bold mb-1">Tên vật tư</label>
                <input
                  required
                  type="text"
                  value={matName}
                  onChange={(e) => setMatName(e.target.value)}
                  placeholder="Cổng kết nối Type-C 16 pin"
                  className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold mb-1">Nhu cầu</label>
                  <input
                    type="number"
                    value={matDemand}
                    onChange={(e) => setMatDemand(Number(e.target.value))}
                    className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Tồn kho hiện có</label>
                  <input
                    type="number"
                    value={matAvail}
                    onChange={(e) => setMatAvail(Number(e.target.value))}
                    className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold mb-1">Nhà cung cấp</label>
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
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#0B192C] text-white font-semibold cursor-pointer"
                >
                  Lưu vật tư
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
