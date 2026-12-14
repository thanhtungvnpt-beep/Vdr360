import React, { useState } from 'react';
import { ChevronRight, Lock, Plus, Truck, Wrench, X } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { usePlatform } from '../context/PlatformContext';
import { IMAGE_ASSETS } from '../data/demoData';
import { trIssue } from '../i18n/translations';
import {
  DepartmentHeader,
  EditorialImage,
  IngestionModeBanner,
  KpiEditorialBox,
} from '../components/EditorialPrimitives';
import { CustomerOrderShipment, ProductionLine, VendorId } from '../types/platform';
import {
  getDateRangeLabel,
  getDateRangeMultiplier,
  getTrendSeriesByRange,
} from '../utils/kpiRollup';

export const ProductionPage: React.FC = () => {
  const {
    vendors,
    lines,
    issues,
    shipments,
    addShipment,
    updateShipment,
    selectedVendorFilter,
    setSelectedVendorFilter,
    dateRange,
    updateLineOutput,
    setActivePage,
    currentUser,
    isVendorLocked,
    canManualInputForModule,
    language,
  } = usePlatform();

  const isKo = language === 'ko';

  const PROD_TABS = [
    { id: 'overview', label: isKo ? '개요 (Overview)' : 'Overview' },
    { id: 'po-otd', label: isKo ? 'PO 출하 및 OTD' : 'Đơn hàng PO & OTD' },
    { id: 'plan', label: isKo ? '생산 계획' : 'Production Plan' },
    { id: 'actual', label: isKo ? '실제 실적' : 'Actual Output' },
    { id: 'lines', label: isKo ? '라인 효율' : 'Line Performance' },
    { id: 'oee', label: 'OEE' },
    { id: 'test-run', label: isKo ? '테스트 런' : 'Test Run' },
    { id: 'issues', label: isKo ? '생산 이슈' : 'Production Issues' },
    { id: 'reports', label: isKo ? '보고서' : 'Reports' },
  ];

  const canManualProduction = canManualInputForModule('production');
  const canUpdateOutput = currentUser.canEdit && canManualProduction;
  const canApproveProd = currentUser.canCreate && currentUser.canEdit && canManualProduction;
  const canEditVendor = (vId: VendorId) =>
    canManualProduction &&
    currentUser.canEdit &&
    (currentUser.vendorScope === 'ALL' || currentUser.vendorScope === vId);

  const [subTab, setSubTab] = useState('overview');
  const [drillLineId, setDrillLineId] = useState<string | null>(null);
  const [editPlanned, setEditPlanned] = useState<number>(0);
  const [editQty, setEditQty] = useState<number>(0);
  const [editStatus, setEditStatus] = useState<ProductionLine['status']>('Running');
  const [editYieldPct, setEditYieldPct] = useState<number>(95);
  const [editVerdict, setEditVerdict] = useState<NonNullable<ProductionLine['testRunVerdict']>>('Pending');
  const [editVarianceNote, setEditVarianceNote] = useState<string>('');
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  // Inline drafts for Plan, Actual, Test Run, and PO shipped qty
  const [draftPlannedMap, setDraftPlannedMap] = useState<Record<string, string>>({});
  const [draftActualMap, setDraftActualMap] = useState<Record<string, string>>({});
  const [draftYieldMap, setDraftYieldMap] = useState<Record<string, string>>({});
  const [draftNoteMap, setDraftNoteMap] = useState<Record<string, string>>({});
  const [draftShippedMap, setDraftShippedMap] = useState<Record<string, string>>({});

  // Create PO form state
  const [showNewPo, setShowNewPo] = useState(false);
  const [poNumber, setPoNumber] = useState('PO-2026-9910');
  const [poCustomer, setPoCustomer] = useState('Samsung Electronics VN');
  const [poVendorId, setPoVendorId] = useState<VendorId>(
    currentUser.vendorScope === 'ALL' ? 'KHV' : currentUser.vendorScope
  );
  const [poLineCode, setPoLineCode] = useState('KHV-L01');
  const [poModelName, setPoModelName] = useState('SM-S948 Frame');
  const [poOrderQty, setPoOrderQty] = useState(40000);
  const [poDueDate, setPoDueDate] = useState('2026-12-15');

  const notify = (msg: string) => {
    setSaveNotice(msg);
    setTimeout(() => setSaveNotice(null), 3500);
  };

  const drillLine = drillLineId ? lines.find((l) => l.id === drillLineId) || null : null;

  const effectiveVendorFilter: VendorId | 'ALL' =
    isVendorLocked && currentUser.vendorScope !== 'ALL'
      ? currentUser.vendorScope
      : selectedVendorFilter;

  const filteredVendors =
    effectiveVendorFilter === 'ALL'
      ? vendors
      : vendors.filter((v) => v.id === effectiveVendorFilter);
  const filteredLines =
    effectiveVendorFilter === 'ALL'
      ? lines
      : lines.filter((l) => l.vendorId === effectiveVendorFilter);
  const filteredShipments =
    effectiveVendorFilter === 'ALL'
      ? shipments
      : shipments.filter((s) => s.vendorId === effectiveVendorFilter);

  const avgOtd = Math.round(
    filteredShipments.reduce((acc, s) => acc + s.otdPct, 0) / Math.max(1, filteredShipments.length)
  );
  const delayedPoCount = filteredShipments.filter(
    (s) => s.status === 'Delayed' || s.status === 'At Risk'
  ).length;

  const rangeMultiplier = getDateRangeMultiplier(dateRange);
  const rangeLabel = getDateRangeLabel(dateRange, isKo);
  const plannedTotal = filteredVendors.reduce((a, v) => a + v.plannedOutput, 0) * rangeMultiplier;
  const actualTotal = filteredVendors.reduce((a, v) => a + v.actualOutput, 0) * rangeMultiplier;
  const achievementPct = plannedTotal ? Math.round((actualTotal / plannedTotal) * 100) : 0;
  const activeLinesCount = filteredLines.filter((l) => l.status === 'Running').length;
  const stoppedLinesCount = filteredLines.filter((l) => l.status === 'Stopped').length;
  const testLinesCount = filteredLines.filter((l) => l.status === 'Test / Setup').length;
  const avgOee = Math.round(
    filteredVendors.reduce((a, v) => a + v.oee, 0) / Math.max(1, filteredVendors.length)
  );
  const avgHealth = Math.round(
    filteredVendors.reduce((a, v) => a + v.healthScore, 0) / Math.max(1, filteredVendors.length)
  );

  // Live overview narrative helpers
  const topVendorInScope = [...filteredVendors].sort((a, b) => b.oee - a.oee)[0];
  const stoppedLinesList = filteredLines.filter((l) => l.status === 'Stopped');

  const oeeChartData = filteredVendors.map((v) => ({
    vendor: v.shortCode || (v.id === 'HOJEONG VINA' ? 'HJVN' : v.id),
    oee: v.oee,
    planned: Math.round((v.plannedOutput * rangeMultiplier) / 1000),
    actual: Math.round((v.actualOutput * rangeMultiplier) / 1000),
  }));

  const weeklyTrend = getTrendSeriesByRange(dateRange, avgHealth, avgOee, isKo);

  const openLineDrill = (line: ProductionLine) => {
    setDrillLineId(line.id);
    setEditPlanned(line.plannedQty);
    setEditQty(line.actualQty);
    setEditStatus(line.status);
    setEditYieldPct(line.testRunYieldPct ?? 95);
    setEditVerdict(line.testRunVerdict ?? 'Pending');
    setEditVarianceNote(line.varianceNote ?? '');
  };

  const prodIssues = issues.filter(
    (i) =>
      (i.department === 'Production' || i.department === 'New Model') &&
      (effectiveVendorFilter === 'ALL' || i.vendorId === effectiveVendorFilter)
  );

  const trLineStatus = (s: ProductionLine['status']) => {
    if (!isKo) return s;
    if (s === 'Running') return '가동 중';
    if (s === 'Stopped') return '정지';
    return '테스트 / 셋업';
  };

  return (
    <div className="space-y-5">
      <DepartmentHeader
        editionTitle={isKo ? 'PRODUCTION – 생산 관리' : 'PRODUCTION MANAGEMENT'}
        headline={isKo ? 'PRODUCTION JOURNAL – 그룹 생산 현황' : 'PRODUCTION JOURNAL – TÌNH HÌNH SẢN XUẤT'}
        subtitle={
          isKo
            ? '벤더별 계획 대비 실적(Plan vs Actual), OEE 효율, 24개 라인 가동 상태 및 신모델 테스트 런 진척도를 추적합니다.'
            : 'Theo dõi sản lượng Kế hoạch vs Thực tế, hiệu suất OEE theo từng Vendor, trạng thái 24 dây chuyền và tiến độ Test Run Model mới.'
        }
        subTabs={PROD_TABS}
        activeSubTab={subTab}
        onSubTabChange={(t) => {
          if (t === 'reports') setActivePage('reports');
          else setSubTab(t);
        }}
      />

      <IngestionModeBanner
        moduleId="production"
        departmentNoteVi="Sản lượng Plan/Actual, Test Run và tiến độ PO đang nhận tự động từ ERP/MES Local. Chuyển sang Song song hoặc Nhập tay nếu cần chỉnh trực tiếp."
        departmentNoteKo="Plan/Actual 생산량, Test Run, PO 출하 수량은 로컬 ERP/MES API에서 자동 수신 중입니다."
      />

      {/* Governance & Permission Notice */}
      <div className="bg-[#F2EDE1] border border-[#D4CCB8] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-[#14181F]">
          {!canApproveProd && <Lock className="w-3.5 h-3.5 text-[#B91C1C] shrink-0" />}
          <span>
            {canApproveProd
              ? isKo
                ? `권한 확인 (${currentUser.role}): 생산 계획(Planned)·실적·라인 재가동 및 PO 출하 완료 승인 가능.`
                : `Phân quyền (${currentUser.role}): Được điều chỉnh Kế hoạch (Planned), chốt Thực tế, mở lại Line (Running) và duyệt xuất PO (Shipped).`
              : isKo
                ? `권한 제한 (${currentUser.role}): 자사 실적 입력 및 정지(Stopped) 보고·출하 수량 입력만 가능하며, 계획 변경·라인 재가동·PO 완료(Shipped)는 관리자 전용입니다.`
                : `Phân quyền (${currentUser.role}): Chỉ nhập sản lượng thực tế, báo dừng Line & nhập số giao PO trong Vendor; chỉnh Kế hoạch, mở lại Running và chốt Shipped thuộc Manager / Planner.`}
          </span>
        </div>
        {saveNotice && (
          <span className="font-semibold text-[#15803D] bg-[#DCFCE7] px-2.5 py-0.5">
            {saveNotice}
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiEditorialBox
          label={isKo ? '생산 계획 (Planned)' : 'Kế hoạch (Planned)'}
          value={plannedTotal.toLocaleString()}
          sublabel={rangeLabel}
        />
        <KpiEditorialBox
          label={isKo ? '생산 실적 (Actual)' : 'Thực tế (Actual)'}
          value={actualTotal.toLocaleString()}
          tone="good"
          sublabel={`${rangeLabel} · pcs`}
        />
        <KpiEditorialBox
          label={isKo ? '목표 달성률' : 'Đạt kế hoạch'}
          value={`${achievementPct}%`}
          tone={achievementPct >= 85 ? 'good' : 'warn'}
        />
        <KpiEditorialBox
          label={isKo ? '가동 라인' : 'Line đang chạy'}
          value={activeLinesCount}
          tone="good"
          sublabel={isKo ? `${testLinesCount}개 테스트/셋업` : `${testLinesCount} Test/Setup`}
        />
        <KpiEditorialBox
          label={isKo ? '정지 라인 (Stopped)' : 'Line dừng (Stopped)'}
          value={stoppedLinesCount}
          tone={stoppedLinesCount > 0 ? 'risk' : 'good'}
        />
        <KpiEditorialBox
          label={isKo ? '평균 OEE' : 'OEE Trung bình'}
          value={`${avgOee}%`}
          tone={avgOee >= 85 ? 'good' : 'warn'}
        />
      </div>

      {subTab === 'po-otd' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#D4CCB8] p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Truck className="w-5 h-5 text-[#0B192C] shrink-0 mt-0.5" />
              <div>
                <h2 className="font-serif-editorial text-lg font-bold text-[#14181F]">
                  {isKo
                    ? `고객사 PO 출하 계획 및 납기 준수율 (OTD ${avgOtd}%)`
                    : `KẾ HOẠCH GIAO HÀNG PO KHÁCH HÀNG & TỶ LỆ ĐÚNG HẠN (OTD ${avgOtd}%)`}
                </h2>
                <p className="text-xs text-[#475569] mt-0.5">
                  {isKo
                    ? `총 ${filteredShipments.length}건 PO 중 지연·위험 ${delayedPoCount}건 — 출하 수량은 직접 입력 후 저장하세요.`
                    : `Theo dõi ${filteredShipments.length} đơn hàng PO (${delayedPoCount} đơn Cảnh báo/Trễ hạn) — nhập trực tiếp số lượng đã giao và bấm Lưu.`}
                </p>
              </div>
            </div>
            {canApproveProd && (
              <button
                type="button"
                onClick={() => {
                  const defaultVendor =
                    currentUser.vendorScope !== 'ALL'
                      ? currentUser.vendorScope
                      : effectiveVendorFilter !== 'ALL'
                        ? effectiveVendorFilter
                        : 'KHV';
                  setPoVendorId(defaultVendor);
                  setShowNewPo((v) => !v);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0B192C] text-white text-xs font-bold hover:bg-[#1E3A5F] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {isKo ? '신규 PO 납기 등록' : 'Tạo kế hoạch giao PO mới'}
              </button>
            )}
          </div>

          {showNewPo && canApproveProd && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!poNumber.trim()) return;
                const effectiveVendor =
                  currentUser.vendorScope === 'ALL' ? poVendorId : currentUser.vendorScope;
                addShipment({
                  poNumber: poNumber.trim().toUpperCase(),
                  customer: poCustomer.trim() || 'Customer',
                  vendorId: effectiveVendor,
                  lineCode: poLineCode.trim().toUpperCase() || 'L01',
                  modelName: poModelName.trim() || 'Model',
                  orderQty: Math.max(100, poOrderQty),
                  shippedQty: 0,
                  dueDate: poDueDate.trim() || '2026-12-15',
                  status: 'On Track',
                  otdPct: 95,
                });
                setShowNewPo(false);
                notify(
                  isKo
                    ? `PO ${poNumber.trim().toUpperCase()} 등록 완료`
                    : `Đã tạo kế hoạch giao PO ${poNumber.trim().toUpperCase()} (${effectiveVendor}).`
                );
              }}
              className="bg-white border border-[#14181F] p-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs"
            >
              <div>
                <label className="block font-bold mb-1">PO Number</label>
                <input
                  type="text"
                  required
                  value={poNumber}
                  onChange={(e) => setPoNumber(e.target.value)}
                  className="w-full border border-[#D4CCB8] px-2 py-1 font-mono-data"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">{isKo ? '고객사' : 'Khách hàng'}</label>
                <input
                  type="text"
                  required
                  value={poCustomer}
                  onChange={(e) => setPoCustomer(e.target.value)}
                  className="w-full border border-[#D4CCB8] px-2 py-1"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Vendor</label>
                <select
                  value={poVendorId}
                  disabled={currentUser.vendorScope !== 'ALL'}
                  onChange={(e) => setPoVendorId(e.target.value as VendorId)}
                  className="w-full border border-[#D4CCB8] px-2 py-1 bg-white font-semibold disabled:bg-[#F2EDE1]"
                >
                  {vendors.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.id}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">{isKo ? '생산 라인' : 'Line sản xuất'}</label>
                <input
                  type="text"
                  value={poLineCode}
                  onChange={(e) => setPoLineCode(e.target.value)}
                  className="w-full border border-[#D4CCB8] px-2 py-1 font-mono-data"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Model</label>
                <input
                  type="text"
                  value={poModelName}
                  onChange={(e) => setPoModelName(e.target.value)}
                  className="w-full border border-[#D4CCB8] px-2 py-1"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">{isKo ? '주문 수량 (pcs)' : 'Sản lượng PO'}</label>
                <input
                  type="number"
                  min={100}
                  value={poOrderQty}
                  onChange={(e) => setPoOrderQty(Number(e.target.value))}
                  className="w-full border border-[#D4CCB8] px-2 py-1 font-mono-data"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">{isKo ? '납기일' : 'Hạn giao'}</label>
                <input
                  type="date"
                  value={poDueDate}
                  onChange={(e) => setPoDueDate(e.target.value)}
                  className="w-full border border-[#D4CCB8] px-2 py-1 font-mono-data"
                />
              </div>
              <div className="flex items-end justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewPo(false)}
                  className="px-3 py-1 border border-[#D4CCB8] bg-[#FAF7F0] font-semibold cursor-pointer"
                >
                  {isKo ? '취소' : 'Hủy'}
                </button>
                <button
                  type="submit"
                  className="px-3 py-1 bg-[#B91C1C] text-white font-bold cursor-pointer"
                >
                  {isKo ? '저장' : 'Lưu PO'}
                </button>
              </div>
            </form>
          )}

          <div className="bg-white border border-[#D4CCB8]">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                    <th className="py-2 px-3 text-left">PO #</th>
                    <th className="py-2 px-3 text-left">{isKo ? '고객사 / 모델' : 'Khách hàng / Model'}</th>
                    <th className="py-2 px-3 text-left">Vendor / Line</th>
                    <th className="py-2 px-3 text-right">{isKo ? '출하 / 주문량' : 'Đã giao / PO Qty'}</th>
                    <th className="py-2 px-3 text-right">OTD %</th>
                    <th className="py-2 px-3 text-left">{isKo ? '납기일' : 'Hạn giao'}</th>
                    <th className="py-2 px-3 text-left">{isKo ? '상태' : 'Trạng thái'}</th>
                    {canUpdateOutput && (
                      <th className="py-2 px-3 text-right">{isKo ? '누적 출하 확정' : 'Chốt SL đã giao'}</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5DEC9]">
                  {filteredShipments.map((po) => {
                    const linkedLine = lines.find((l) => l.lineCode === po.lineCode);
                    const pctDone = po.orderQty ? Math.round((po.shippedQty / po.orderQty) * 100) : 0;
                    const editable = canEditVendor(po.vendorId);
                    const draftShip = draftShippedMap[po.id] ?? String(po.shippedQty);
                    const hasShipChange =
                      draftShippedMap[po.id] !== undefined &&
                      Number(draftShippedMap[po.id]) !== po.shippedQty;

                    return (
                      <tr key={po.id} className="hover:bg-[#FAF7F0]">
                        <td className="py-2.5 px-3 font-mono-data font-bold text-[#0B192C]">
                          {po.poNumber}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-bold text-[#14181F]">{po.customer}</div>
                          <div className="text-[11px] text-[#64748B]">{po.modelName}</div>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-bold">{po.vendorId}</div>
                          <div className="text-[11px] font-mono-data flex items-center gap-1.5">
                            <span>{po.lineCode}</span>
                            {linkedLine?.status === 'Stopped' && (
                              <span className="bg-[#FEE2E2] text-[#B91C1C] px-1 text-[10px] font-bold">
                                LINE STOPPED
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-data">
                          <div className="font-bold">
                            {po.shippedQty.toLocaleString()} / {po.orderQty.toLocaleString()}
                          </div>
                          <div className="text-[10px] text-[#64748B]">{pctDone}%</div>
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right font-mono-data font-bold ${
                            po.otdPct < 80
                              ? 'text-[#B91C1C]'
                              : po.otdPct < 93
                                ? 'text-[#B45309]'
                                : 'text-[#15803D]'
                          }`}
                        >
                          {po.otdPct}%
                        </td>
                        <td className="py-2.5 px-3 font-mono-data">{po.dueDate}</td>
                        <td className="py-2.5 px-3">
                          <select
                            aria-label={`PO Status ${po.poNumber}`}
                            disabled={!editable}
                            value={po.status}
                            onChange={(e) =>
                              updateShipment(po.id, {
                                status: e.target.value as CustomerOrderShipment['status'],
                              })
                            }
                            className={`border border-[#D4CCB8] px-2 py-0.5 text-[11px] font-bold disabled:opacity-60 ${
                              po.status === 'Delayed'
                                ? 'bg-[#FEE2E2] text-[#B91C1C]'
                                : po.status === 'At Risk'
                                  ? 'bg-[#FEF3C7] text-[#B45309]'
                                  : po.status === 'Shipped'
                                    ? 'bg-[#DCFCE7] text-[#15803D]'
                                    : 'bg-white text-[#0B192C]'
                            }`}
                          >
                            <option value="On Track">On Track</option>
                            <option value="At Risk">At Risk</option>
                            <option value="Delayed">Delayed</option>
                            <option value="Shipped" disabled={!canApproveProd}>
                              Shipped
                            </option>
                          </select>
                        </td>
                        {canUpdateOutput && (
                          <td className="py-2.5 px-3 text-right">
                            {editable ? (
                              <div className="inline-flex items-center gap-1 justify-end">
                                <input
                                  type="number"
                                  min={0}
                                  max={po.orderQty}
                                  aria-label={`Shipped qty for ${po.poNumber}`}
                                  value={draftShip}
                                  onChange={(e) =>
                                    setDraftShippedMap((prev) => ({
                                      ...prev,
                                      [po.id]: e.target.value,
                                    }))
                                  }
                                  className="w-20 border border-[#D4CCB8] bg-white px-1.5 py-0.5 text-right font-mono-data font-bold"
                                />
                                <button
                                  type="button"
                                  disabled={!hasShipChange}
                                  onClick={() => {
                                    const parsed = Math.max(
                                      0,
                                      Math.min(po.orderQty, Math.round(Number(draftShip)))
                                    );
                                    if (Number.isNaN(parsed)) return;
                                    const shouldMarkShipped =
                                      canApproveProd && parsed >= po.orderQty && po.status !== 'Delayed';
                                    updateShipment(po.id, {
                                      shippedQty: parsed,
                                      status: shouldMarkShipped ? 'Shipped' : po.status,
                                    });
                                    setDraftShippedMap((prev) => {
                                      const next = { ...prev };
                                      delete next[po.id];
                                      return next;
                                    });
                                    notify(
                                      isKo
                                        ? `${po.poNumber} 누적 출하 ${parsed.toLocaleString()} pcs 저장`
                                        : `Đã chốt số giao ${po.poNumber}: ${parsed.toLocaleString()} pcs.`
                                    );
                                  }}
                                  className="px-2 py-0.5 bg-[#0B192C] text-white text-[11px] font-bold disabled:opacity-40 cursor-pointer"
                                >
                                  {isKo ? '저장' : 'Lưu'}
                                </button>
                              </div>
                            ) : (
                              <span className="text-[10px] text-[#64748B]">—</span>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {subTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Featured Story + Line Status */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white border border-[#D4CCB8] p-4 space-y-3">
              <span className="inline-block bg-[#0B192C] text-white text-[10px] font-bold uppercase tracking-wider px-2 py-0.5">
                {isKo ? '생산 브리핑' : 'BẢN TIN SẢN XUẤT'}
              </span>
              <h2 className="font-serif-editorial text-xl font-bold text-[#14181F] leading-snug">
                {isKo
                  ? `${effectiveVendorFilter === 'ALL' ? '그룹' : effectiveVendorFilter} 생산량 계획 대비 ${achievementPct}% 달성, ${testLinesCount}개 라인 테스트 진행 중`
                  : `Sản xuất ${effectiveVendorFilter === 'ALL' ? 'Group' : effectiveVendorFilter} đạt ${achievementPct}% kế hoạch, ${testLinesCount} Line đang Test Model mới`}
              </h2>
              <EditorialImage
                src={IMAGE_ASSETS.heroSmt}
                alt={isKo ? '자동화 SMT 제조 라인' : 'Dây chuyền sản xuất SMT tự động tại nhà máy'}
                caption={
                  isKo
                    ? `${rangeLabel} 누적 실적 ${actualTotal.toLocaleString()} / ${plannedTotal.toLocaleString()} pcs`
                    : `Sản lượng thực tế ${rangeLabel}: ${actualTotal.toLocaleString()} / ${plannedTotal.toLocaleString()} pcs`
                }
                className="w-full h-44 object-cover"
              />
              <p className="text-xs text-[#475569] leading-relaxed">
                {topVendorInScope
                  ? stoppedLinesList.length > 0
                    ? isKo
                      ? `${topVendorInScope.id}(OEE ${topVendorInScope.oee}%)가 범위 내 최고 효율을 기록 중이며, ${stoppedLinesList.map((l) => `${l.lineCode}(${l.vendorId})`).join(', ')} 라인은 정지 상태로 복구 대기 중입니다.`
                      : `${topVendorInScope.id} (${topVendorInScope.oee}% OEE) dẫn đầu hiệu suất trong phạm vi lọc. Hiện có ${stoppedLinesList.length} chuyền đang dừng: ${stoppedLinesList.map((l) => `${l.lineCode} (${l.vendorId})`).join(', ')}.`
                    : isKo
                      ? `${topVendorInScope.id}(OEE ${topVendorInScope.oee}%)가 안정적인 페이스를 유지 중이며 범위 내 정지된 라인이 없습니다.`
                      : `${topVendorInScope.id} (${topVendorInScope.oee}% OEE) giữ nhịp xuất hàng ổn định; không có dây chuyền nào đang dừng trong phạm vi lọc.`
                  : ''}
              </p>
            </div>

            <div className="bg-white border border-[#D4CCB8] p-4">
              <div className="text-xs font-bold uppercase tracking-wider text-[#14181F] mb-3">
                {isKo ? `라인 가동 현황 (${filteredLines.length}개 라인)` : `Trạng thái Line (${filteredLines.length} Line)`}
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between py-1.5 border-b border-[#E5DEC9]">
                  <span className="font-medium text-[#15803D]">
                    {isKo ? '정상 가동 (Running)' : 'Đang chạy (Running)'}
                  </span>
                  <span className="font-mono-data font-bold text-sm">{activeLinesCount}</span>
                </div>
                <div className="flex items-center justify-between py-1.5 border-b border-[#E5DEC9]">
                  <span className="font-medium text-[#B45309]">
                    {isKo ? '신모델 테스트 / 셋업' : 'Test / Setup Model mới'}
                  </span>
                  <span className="font-mono-data font-bold text-sm">{testLinesCount}</span>
                </div>
                <div className="flex items-center justify-between py-1.5">
                  <span className="font-medium text-[#B91C1C]">
                    {isKo ? '가동 정지 (Stopped)' : 'Dừng (Stopped)'}
                  </span>
                  <span className="font-mono-data font-bold text-sm">{stoppedLinesCount}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right OEE Chart & Vendor Table */}
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-white border border-[#D4CCB8] p-4">
              <div className="text-xs font-bold uppercase tracking-wider text-[#14181F] mb-2">
                {isKo ? '벤더별 설비 종합 효율 OEE (%)' : 'Hiệu suất OEE theo Vendor (%)'}
              </div>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={oeeChartData} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5DEC9" />
                    <XAxis dataKey="vendor" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="oee" name="OEE (%)">
                      {oeeChartData.map((entry) => (
                        <Cell
                          key={entry.vendor}
                          fill={
                            entry.oee < 70 ? '#DC2626' : entry.oee < 85 ? '#D97706' : '#16A34A'
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white border border-[#D4CCB8]">
              <div className="px-4 py-2.5 bg-[#F2EDE1] border-b border-[#D4CCB8] flex items-center justify-between">
                <h3 className="font-serif-editorial text-base font-bold">
                  {isKo
                    ? `벤더별 생산량 및 OEE (${rangeLabel})`
                    : `Sản lượng & OEE theo Vendor (${rangeLabel})`}
                </h3>
                <span className="text-[11px] text-[#64748B]">
                  {isKo ? '클릭 시 라인별 조회' : 'Nhấp để xem từng Line'}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                      <th className="py-2 px-3 text-left">{isKo ? '벤더' : 'Vendor'}</th>
                      <th className="py-2 px-3 text-right">{isKo ? '계획' : 'Kế hoạch'}</th>
                      <th className="py-2 px-3 text-right">{isKo ? '실적' : 'Thực tế'}</th>
                      <th className="py-2 px-3 text-right">{isKo ? '달성률 %' : 'Đạt %'}</th>
                      <th className="py-2 px-3 text-right">OEE %</th>
                      <th className="py-2 px-3 text-right">{isKo ? '라인 수' : 'Lines'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5DEC9]">
                    {filteredVendors.map((v) => {
                      const periodPlanned = v.plannedOutput * rangeMultiplier;
                      const periodActual = v.actualOutput * rangeMultiplier;
                      const pct = periodPlanned ? Math.round((periodActual / periodPlanned) * 100) : 0;
                      return (
                        <tr
                          key={v.id}
                          onClick={() => {
                            if (!isVendorLocked) {
                              setSelectedVendorFilter(v.id);
                            }
                            setSubTab('lines');
                          }}
                          className="hover:bg-[#FAF7F0] cursor-pointer"
                        >
                          <td className="py-2.5 px-3 font-bold">{v.id}</td>
                          <td className="py-2.5 px-3 text-right font-mono-data">
                            {periodPlanned.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-data font-semibold">
                            {periodActual.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-data">{pct}%</td>
                          <td
                            className={`py-2.5 px-3 text-right font-mono-data font-bold ${
                              v.oee < 70
                                ? 'text-[#B91C1C]'
                                : v.oee < 85
                                  ? 'text-[#B45309]'
                                  : 'text-[#15803D]'
                            }`}
                          >
                            {v.oee}%
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-data">
                            {v.activeLines}/{v.linesCount}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* OEE 3-FACTOR DECOMPOSITION TABLE */}
      {subTab === 'oee' && (
        <div className="bg-white border border-[#D4CCB8]">
          <div className="px-4 py-3 bg-[#F2EDE1] border-b border-[#D4CCB8]">
            <h3 className="font-serif-editorial text-base font-bold">
              {isKo
                ? 'OEE 3요소 분해 분석 (Availability × Performance × Quality)'
                : 'Phân rã 3 thành phần OEE (Availability × Performance × Quality)'}
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                  <th className="py-2 px-3 text-left">{isKo ? '벤더' : 'Vendor'}</th>
                  <th className="py-2 px-3 text-right">Availability</th>
                  <th className="py-2 px-3 text-right">Performance</th>
                  <th className="py-2 px-3 text-right">Quality</th>
                  <th className="py-2 px-3 text-right">OEE</th>
                  <th className="py-2 px-3 text-left">{isKo ? '주요 손실 요인' : 'Yếu tố tổn thất chính'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DEC9]">
                {filteredVendors.map((v) => {
                  const avail = Math.round((v.runningEquipment / v.totalEquipment) * 100);
                  const qual = Number((100 - v.defectRate).toFixed(1));
                  const perf = Math.min(99, Math.round((v.oee / ((avail / 100) * (qual / 100))) || v.oee));
                  return (
                    <tr key={v.id} className="hover:bg-[#FAF7F0]">
                      <td className="py-2.5 px-3 font-bold">{v.id}</td>
                      <td className="py-2.5 px-3 text-right font-mono-data">{avail}%</td>
                      <td className="py-2.5 px-3 text-right font-mono-data">{perf}%</td>
                      <td className="py-2.5 px-3 text-right font-mono-data">{qual}%</td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono-data font-bold ${
                          v.oee < 75 ? 'text-[#B91C1C]' : v.oee < 85 ? 'text-[#B45309]' : 'text-[#15803D]'
                        }`}
                      >
                        {v.oee}%
                      </td>
                      <td className="py-2.5 px-3 text-[#475569]">
                        {v.oee < 75
                          ? isKo
                            ? '설비 고장 정지 및 셋업 손실'
                            : 'Dừng máy & chậm chuyển đổi Line'
                          : v.oee < 85
                            ? isKo
                              ? '인력 부족으로 속도 저하'
                              : 'Thiếu nhân lực vận hành ca'
                            : isKo
                              ? '안정적 표준 사이클 유지'
                              : 'Chu kỳ ổn định đạt chuẩn'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TEST RUN LOT SPOTLIGHT CARDS & DEDICATED YIELD/VERDICT TABLE */}
      {subTab === 'test-run' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {filteredLines.filter((l) => l.status === 'Test / Setup').length === 0 ? (
              <div className="md:col-span-3 bg-white border border-[#D4CCB8] p-6 text-center text-xs text-[#64748B]">
                {isKo ? '선택 범위 내 Test / Setup 중인 라인이 없습니다.' : 'Hiện không có chuyền nào đang Test / Setup Model mới trong phạm vi.'}
              </div>
            ) : (
              filteredLines
                .filter((l) => l.status === 'Test / Setup')
                .map((l) => {
                  const progressPct = l.plannedQty ? Math.round((l.actualQty / l.plannedQty) * 100) : 0;
                  const fpy = l.testRunYieldPct ?? 92.0;
                  const verdict = l.testRunVerdict ?? 'Pending';
                  return (
                    <div
                      key={l.id}
                      onClick={() => openLineDrill(l)}
                      className="bg-white border border-[#D4CCB8] hover:border-[#0B192C] p-4 space-y-2 cursor-pointer"
                    >
                      <div className="flex items-center justify-between text-xs gap-2">
                        <span className="font-mono-data font-bold text-[#0B192C]">
                          {l.lineCode} · {l.vendorId}
                        </span>
                        <span
                          className={`px-2 py-0.5 text-[10px] font-bold uppercase ${
                            verdict === 'Pass'
                              ? 'bg-[#DCFCE7] text-[#15803D]'
                              : verdict === 'Hold'
                                ? 'bg-[#FEE2E2] text-[#B91C1C]'
                                : 'bg-[#FEF3C7] text-[#B45309]'
                          }`}
                        >
                          {verdict}
                        </span>
                      </div>
                      <div className="font-serif-editorial text-base font-bold text-[#14181F]">
                        {l.modelName}
                      </div>
                      <div className="flex items-center justify-between text-xs font-mono-data">
                        <span className="text-[#475569]">
                          {l.actualQty.toLocaleString()} / {l.plannedQty.toLocaleString()} ({progressPct}%)
                        </span>
                        <span
                          className={`font-bold ${
                            fpy >= 95 ? 'text-[#15803D]' : fpy >= 90 ? 'text-[#B45309]' : 'text-[#B91C1C]'
                          }`}
                        >
                          FPY {fpy}%
                        </span>
                      </div>
                      <div className="h-2 bg-[#E2E8F0]">
                        <div
                          className={`h-full ${
                            verdict === 'Pass' ? 'bg-[#15803D]' : verdict === 'Hold' ? 'bg-[#B91C1C]' : 'bg-[#D97706]'
                          }`}
                          style={{ width: `${Math.min(100, progressPct)}%` }}
                        />
                      </div>
                      {l.varianceNote && (
                        <div className="text-[11px] text-[#475569] truncate pt-0.5">
                          {l.varianceNote}
                        </div>
                      )}
                    </div>
                  );
                })
            )}
          </div>

          {filteredLines.filter((l) => l.status === 'Test / Setup').length > 0 && (
            <div className="bg-white border border-[#D4CCB8]">
              <div className="px-4 py-3 bg-[#F2EDE1] border-b border-[#D4CCB8] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-serif-editorial text-base font-bold">
                    {isKo
                      ? '테스트 런(Test Run) FPY 수율 및 QA 판정 (Pass / Hold)'
                      : 'Đánh giá Lô Test Run — Tỷ lệ Đạt lần đầu (FPY %) & Phán quyết Pass / Hold'}
                  </h3>
                  <p className="text-[11px] text-[#475569]">
                    {isKo
                      ? 'Pass 최종 승인은 Vendor Manager / Production Planner 권한이 필요합니다.'
                      : 'Clerk cập nhật FPY % & ghi chú; quyền chốt Pass xuất chuyền thuộc về Manager / Planner.'}
                  </p>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                      <th className="py-2 px-3 text-left">{isKo ? '라인 / 벤더' : 'Line / Vendor'}</th>
                      <th className="py-2 px-3 text-left">{isKo ? '모델' : 'Model'}</th>
                      <th className="py-2 px-3 text-right">{isKo ? '초도 수율 FPY %' : 'FPY Yield %'}</th>
                      <th className="py-2 px-3 text-left">{isKo ? '판정' : 'Phán quyết'}</th>
                      <th className="py-2 px-3 text-left">{isKo ? '이슈 / 비고' : 'Ghi chú sai lệch'}</th>
                      <th className="py-2 px-3 text-right">{isKo ? '저장' : 'Lưu'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5DEC9]">
                    {filteredLines
                      .filter((l) => l.status === 'Test / Setup')
                      .map((line) => {
                        const editable = canEditVendor(line.vendorId);
                        const baseYield = line.testRunYieldPct ?? 92.0;
                        const draftY = draftYieldMap[line.id] ?? String(baseYield);
                        const draftN = draftNoteMap[line.id] ?? (line.varianceNote || '');
                        const verdict = line.testRunVerdict ?? 'Pending';
                        return (
                          <tr key={line.id} className="hover:bg-[#FAF7F0]">
                            <td
                              onClick={() => openLineDrill(line)}
                              className="py-2.5 px-3 font-mono-data font-bold text-[#0B192C] hover:underline cursor-pointer"
                            >
                              {line.lineCode} · {line.vendorId}
                            </td>
                            <td className="py-2.5 px-3 font-medium">{line.modelName}</td>
                            <td className="py-2.5 px-3 text-right">
                              {editable ? (
                                <input
                                  type="number"
                                  step="0.1"
                                  min={0}
                                  max={100}
                                  aria-label={`FPY yield for ${line.lineCode}`}
                                  value={draftY}
                                  onChange={(e) =>
                                    setDraftYieldMap((prev) => ({
                                      ...prev,
                                      [line.id]: e.target.value,
                                    }))
                                  }
                                  className="w-16 border border-[#D4CCB8] bg-white px-1.5 py-0.5 text-right font-mono-data font-bold"
                                />
                              ) : (
                                <span className="font-mono-data font-bold">{baseYield}%</span>
                              )}
                            </td>
                            <td className="py-2.5 px-3">
                              <select
                                aria-label={`Test run verdict for ${line.lineCode}`}
                                disabled={!editable}
                                value={verdict}
                                onChange={(e) => {
                                  const nextVerdict = e.target.value as NonNullable<
                                    ProductionLine['testRunVerdict']
                                  >;
                                  updateLineOutput(line.id, line.actualQty, line.status, undefined, {
                                    testRunYieldPct: Number(draftY),
                                    testRunVerdict: nextVerdict,
                                    varianceNote: draftN,
                                  });
                                  notify(
                                    isKo
                                      ? `${line.lineCode} 테스트 판정(${nextVerdict}) 저장됨`
                                      : `Đã cập nhật phán quyết ${line.lineCode}: ${nextVerdict}.`
                                  );
                                }}
                                className="border border-[#D4CCB8] bg-[#FAF7F0] px-2 py-0.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
                              >
                                <option value="Pending">Pending</option>
                                <option value="Hold">Hold</option>
                                <option value="Pass" disabled={!canApproveProd}>
                                  Pass
                                </option>
                              </select>
                            </td>
                            <td className="py-2.5 px-3">
                              {editable ? (
                                <input
                                  type="text"
                                  value={draftN}
                                  placeholder={isKo ? '불량/셋업 이슈 메모' : 'Ghi chú lỗi / điều chỉnh...'}
                                  onChange={(e) =>
                                    setDraftNoteMap((prev) => ({
                                      ...prev,
                                      [line.id]: e.target.value,
                                    }))
                                  }
                                  className="w-full min-w-[180px] border border-[#D4CCB8] bg-white px-2 py-0.5"
                                />
                              ) : (
                                <span className="text-[#475569]">{line.varianceNote || '—'}</span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              {editable && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const nextY = Number(draftY);
                                    if (Number.isNaN(nextY)) return;
                                    updateLineOutput(line.id, line.actualQty, line.status, undefined, {
                                      testRunYieldPct: nextY,
                                      testRunVerdict: verdict,
                                      varianceNote: draftN,
                                    });
                                    notify(
                                      isKo
                                        ? `${line.lineCode} Test Run 수율(${nextY}%) 저장 완료`
                                        : `Đã lưu kết quả Test Run ${line.lineCode} (FPY ${nextY}%).`
                                    );
                                  }}
                                  className="px-2.5 py-0.5 bg-[#0B192C] text-white text-[11px] font-bold cursor-pointer"
                                >
                                  {isKo ? '저장' : 'Lưu'}
                                </button>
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
      )}

      {/* PLAN VS ACTUAL & OEE CHARTS */}
      {(subTab === 'plan' || subTab === 'actual' || subTab === 'oee') && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white border border-[#D4CCB8] p-4">
            <h3 className="font-serif-editorial text-base font-bold mb-3">
              {isKo ? '계획 대비 실적 비교 (천 개 단위)' : 'So sánh Kế hoạch vs Thực tế (nghìn sản phẩm)'}
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={oeeChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5DEC9" />
                  <XAxis dataKey="vendor" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="planned" name={isKo ? '계획 (k pcs)' : 'Kế hoạch (k pcs)'} fill="#94A3B8" />
                  <Bar dataKey="actual" name={isKo ? '실적 (k pcs)' : 'Thực tế (k pcs)'} fill="#0B192C" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="bg-white border border-[#D4CCB8] p-4">
            <h3 className="font-serif-editorial text-base font-bold mb-3">
              {isKo ? '그룹 OEE 추이 (%)' : 'Xu hướng OEE Group (%)'} — {rangeLabel}
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weeklyTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5DEC9" />
                  <XAxis dataKey="label" />
                  <YAxis domain={[60, 100]} />
                  <Tooltip />
                  <Line type="monotone" dataKey="oee" name="OEE %" stroke="#15803D" strokeWidth={2.5} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* DEDICATED PRODUCTION PLAN TAB (Adjust Planned Qty — Planner/Manager/Admin only) */}
      {subTab === 'plan' && (
        <div className="bg-white border border-[#D4CCB8]">
          <div className="px-4 py-3 bg-[#F2EDE1] border-b border-[#D4CCB8] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-serif-editorial text-base font-bold">
                {isKo
                  ? '라인별 생산 계획(Planned Qty) 조정'
                  : 'Điều chỉnh Kế hoạch Sản lượng theo Line (Planned Qty)'}
              </h3>
              <p className="text-[11px] text-[#475569]">
                {canApproveProd
                  ? isKo
                    ? '목표 생산량 변경 시 해당 라인의 OEE 목표 달성률이 즉시 재계산됩니다.'
                    : 'Chỉ Production Planner / Vendor Manager / Admin được chỉnh sửa Kế hoạch (Planned Qty).'
                  : isKo
                    ? '현재 계정은 계획 조회 전용입니다 (Planner / Manager 이상 수정 가능).'
                    : 'Tài khoản hiện tại chỉ xem Kế hoạch (cần quyền Planner / Manager / Admin để sửa).'}
              </p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                  <th className="py-2 px-3 text-left">{isKo ? '라인 코드' : 'Line Code'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '벤더 / 모델' : 'Vendor / Model'}</th>
                  <th className="py-2 px-3 text-right">{isKo ? '계획 수량 (수정)' : 'Kế hoạch (Chỉnh)'}</th>
                  <th className="py-2 px-3 text-right">{isKo ? '실적' : 'Thực tế'}</th>
                  <th className="py-2 px-3 text-right">{isKo ? '달성률' : 'Đạt %'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '상태' : 'Trạng thái'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DEC9]">
                {filteredLines.map((line) => {
                  const canEditThisPlan = canApproveProd && canEditVendor(line.vendorId);
                  const draftPlan = draftPlannedMap[line.id] ?? String(line.plannedQty);
                  const hasChange =
                    draftPlannedMap[line.id] !== undefined &&
                    Number(draftPlannedMap[line.id]) !== line.plannedQty;
                  const pct = line.plannedQty
                    ? Math.round((line.actualQty / line.plannedQty) * 100)
                    : 0;
                  return (
                    <tr key={line.id} className="hover:bg-[#FAF7F0]">
                      <td className="py-2.5 px-3 font-mono-data font-bold text-[#0B192C]">
                        {line.lineCode}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="font-bold">{line.vendorId}</span> · {line.modelName}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        {canEditThisPlan ? (
                          <div className="inline-flex items-center gap-1 justify-end">
                            <input
                              type="number"
                              min={100}
                              max={500000}
                              aria-label={`Planned qty for ${line.lineCode}`}
                              value={draftPlan}
                              onChange={(e) =>
                                setDraftPlannedMap((prev) => ({
                                  ...prev,
                                  [line.id]: e.target.value,
                                }))
                              }
                              className="w-24 border border-[#D4CCB8] bg-white px-1.5 py-0.5 text-right font-mono-data font-bold"
                            />
                            {hasChange && (
                              <button
                                type="button"
                                onClick={() => {
                                  const nextPlan = Math.max(100, Math.round(Number(draftPlan)));
                                  if (Number.isNaN(nextPlan)) return;
                                  updateLineOutput(line.id, line.actualQty, line.status, nextPlan);
                                  setDraftPlannedMap((prev) => {
                                    const next = { ...prev };
                                    delete next[line.id];
                                    return next;
                                  });
                                  notify(
                                    isKo
                                      ? `${line.lineCode} 계획 수량 ${nextPlan.toLocaleString()} pcs 저장`
                                      : `Đã cập nhật Kế hoạch ${line.lineCode}: ${nextPlan.toLocaleString()} pcs.`
                                  );
                                }}
                                className="px-2 py-0.5 bg-[#0B192C] text-white text-[11px] font-bold cursor-pointer"
                              >
                                {isKo ? '저장' : 'Lưu KH'}
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="font-mono-data">{line.plannedQty.toLocaleString()}</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-data">
                        {line.actualQty.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-data font-bold">{pct}%</td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`px-2 py-0.5 text-[10px] font-bold uppercase ${
                            line.status === 'Running'
                              ? 'bg-[#DCFCE7] text-[#15803D]'
                              : line.status === 'Stopped'
                                ? 'bg-[#FEE2E2] text-[#B91C1C]'
                                : 'bg-[#FEF3C7] text-[#B45309]'
                          }`}
                        >
                          {trLineStatus(line.status)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* DEDICATED ACTUAL OUTPUT TAB (Direct daily actual input for Clerk & Manager) */}
      {subTab === 'actual' && (
        <div className="bg-white border border-[#D4CCB8]">
          <div className="px-4 py-3 bg-[#F2EDE1] border-b border-[#D4CCB8] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-serif-editorial text-base font-bold">
                {isKo
                  ? '라인별 실제 생산량(Actual Output) 직접 입력'
                  : 'Nhập trực tiếp Sản lượng Thực tế theo Line (Actual Output)'}
              </h3>
              <p className="text-[11px] text-[#475569]">
                {isKo
                  ? '저장 시 라인 OEE 및 일일 생산 일지(08 Dec)가 자동 동기화됩니다.'
                  : 'Khi bấm Lưu SL, hệ thống tự động tính lại OEE và đồng bộ dòng ngày hiện tại trong Nhật ký sản lượng.'}
              </p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                  <th className="py-2 px-3 text-left">{isKo ? '라인 코드' : 'Line Code'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '벤더 / 모델' : 'Vendor / Model'}</th>
                  <th className="py-2 px-3 text-right">{isKo ? '계획' : 'Kế hoạch'}</th>
                  <th className="py-2 px-3 text-right">{isKo ? '실적 입력' : 'Thực tế (Nhập trực tiếp)'}</th>
                  <th className="py-2 px-3 text-right">OEE %</th>
                  <th className="py-2 px-3 text-right">{isKo ? '일지' : 'Chi tiết'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DEC9]">
                {filteredLines.map((line) => {
                  const editable = canEditVendor(line.vendorId);
                  const draftAct = draftActualMap[line.id] ?? String(line.actualQty);
                  const hasChange =
                    draftActualMap[line.id] !== undefined &&
                    Number(draftActualMap[line.id]) !== line.actualQty;
                  return (
                    <tr key={line.id} className="hover:bg-[#FAF7F0]">
                      <td className="py-2.5 px-3 font-mono-data font-bold text-[#0B192C]">
                        {line.lineCode}
                      </td>
                      <td className="py-2.5 px-3">
                        <div>
                          <span className="font-bold">{line.vendorId}</span> · {line.modelName}
                        </div>
                        {line.varianceNote && (
                          <div className="text-[11px] text-[#B45309] mt-0.5">
                            {line.varianceNote}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-data">
                        {line.plannedQty.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        {editable ? (
                          <div className="inline-flex items-center gap-1 justify-end">
                            <input
                              type="number"
                              min={0}
                              max={500000}
                              aria-label={`Actual qty for ${line.lineCode}`}
                              value={draftAct}
                              onChange={(e) =>
                                setDraftActualMap((prev) => ({
                                  ...prev,
                                  [line.id]: e.target.value,
                                }))
                              }
                              className="w-24 border border-[#D4CCB8] bg-white px-1.5 py-0.5 text-right font-mono-data font-bold"
                            />
                            <button
                              type="button"
                              disabled={!hasChange}
                              onClick={() => {
                                const nextAct = Math.max(0, Math.round(Number(draftAct)));
                                if (Number.isNaN(nextAct)) return;
                                updateLineOutput(line.id, nextAct, line.status);
                                setDraftActualMap((prev) => {
                                  const next = { ...prev };
                                  delete next[line.id];
                                  return next;
                                });
                                notify(
                                  isKo
                                    ? `${line.lineCode} 실적 ${nextAct.toLocaleString()} pcs 저장 완료`
                                    : `Đã chốt sản lượng thực tế ${line.lineCode}: ${nextAct.toLocaleString()} pcs.`
                                );
                              }}
                              className="px-2 py-0.5 bg-[#0B192C] text-white text-[11px] font-bold disabled:opacity-40 cursor-pointer"
                            >
                              {isKo ? '저장' : 'Lưu SL'}
                            </button>
                          </div>
                        ) : (
                          <span className="font-mono-data font-semibold">
                            {line.actualQty.toLocaleString()}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-data font-bold">{line.oee}%</td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => openLineDrill(line)}
                          className="text-[#0B192C] hover:underline font-semibold cursor-pointer"
                        >
                          {isKo ? '상세' : 'Xem'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* LINE PERFORMANCE DRILL-DOWN */}
      {subTab === 'lines' && (
        <div className="bg-white border border-[#D4CCB8]">
          <div className="px-4 py-3 bg-[#F2EDE1] border-b border-[#D4CCB8] flex items-center justify-between">
            <div>
              <h3 className="font-serif-editorial text-base font-bold">
                {isKo
                  ? '24개 생산 라인 상세 (라인 클릭 시 일일 생산 차트 및 실적 수정)'
                  : 'Chi tiết 24 Dây chuyền (Nhấp từng Line để xem Biểu đồ ngày & cập nhật sản lượng)'}
              </h3>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                  <th className="py-2 px-3 text-left">{isKo ? '라인 코드' : 'Line Code'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '벤더' : 'Vendor'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '모델' : 'Model'}</th>
                  <th className="py-2 px-3 text-right">{isKo ? '계획' : 'Kế hoạch'}</th>
                  <th className="py-2 px-3 text-right">{isKo ? '실적' : 'Thực tế'}</th>
                  <th className="py-2 px-3 text-right">OEE</th>
                  <th className="py-2 px-3 text-right">{isKo ? '비가동' : 'Downtime'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '상태' : 'Trạng thái'}</th>
                  <th className="py-2 px-3 text-right">{isKo ? '상세' : 'Chi tiết'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DEC9]">
                {filteredLines.map((line) => (
                    <tr
                      key={line.id}
                      onClick={() => openLineDrill(line)}
                      className="hover:bg-[#FAF7F0] cursor-pointer"
                    >
                      <td className="py-2.5 px-3 font-mono-data font-bold text-[#0B192C]">
                        {line.lineCode}
                      </td>
                      <td className="py-2.5 px-3 font-bold">{line.vendorId}</td>
                      <td className="py-2.5 px-3">{line.modelName}</td>
                      <td className="py-2.5 px-3 text-right font-mono-data">
                        {line.plannedQty.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-data font-semibold">
                        {line.actualQty.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-data font-bold">{line.oee}%</td>
                      <td className="py-2.5 px-3 text-right font-mono-data text-[#B91C1C]">
                        {line.downtimeMinutes} {isKo ? '분' : 'phút'}
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`px-2 py-0.5 text-[10px] font-bold uppercase ${
                            line.status === 'Running'
                              ? 'bg-[#DCFCE7] text-[#15803D]'
                              : line.status === 'Stopped'
                                ? 'bg-[#FEE2E2] text-[#B91C1C]'
                                : 'bg-[#FEF3C7] text-[#B45309]'
                          }`}
                        >
                          {trLineStatus(line.status)}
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

      {/* PRODUCTION ISSUES TAB */}
      {subTab === 'issues' && (
        <div className="bg-white border border-[#D4CCB8] divide-y divide-[#E5DEC9]">
          {prodIssues.map((rawIss) => {
            const iss = trIssue(rawIss, language);
            return (
              <div key={iss.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-mono-data font-bold text-[#0B192C]">
                    {iss.id} · {iss.vendorId} · {iss.department}
                  </div>
                  <div className="font-serif-editorial text-base font-bold text-[#14181F] mt-0.5">
                    {iss.title}
                  </div>
                  <div className="text-[#475569] mt-0.5">{iss.description}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setActivePage('control-tower')}
                  className="px-3 py-1.5 bg-[#0B192C] text-white font-semibold cursor-pointer"
                >
                  {isKo ? '관제탑에서 처리 →' : 'Xử lý tại Control Tower →'}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* DEEP LINE DRILL-DOWN MODAL */}
      {drillLine && (
        <div
          className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4"
          onClick={() => setDrillLineId(null)}
        >
          <div
            className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#0B192C] text-white px-5 py-3 flex items-center justify-between sticky top-0 z-10">
              <span className="text-sm font-bold font-mono-data">
                {drillLine.lineCode} ({drillLine.vendorId}) — {drillLine.modelName}
              </span>
              <button type="button" onClick={() => setDrillLineId(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              {/* Shift & Leader Telemetry Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 bg-white border border-[#D4CCB8] p-3">
                <div>
                  <div className="text-[10px] uppercase text-[#64748B]">{isKo ? '라인 반장' : 'Trưởng chuyền'}</div>
                  <div className="font-bold text-[#14181F] mt-0.5">{drillLine.shiftLeader}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-[#64748B]">OEE</div>
                  <div className="font-mono-data font-black text-base text-[#15803D]">{drillLine.oee}%</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-[#64748B]">{isKo ? '주간/야간 조 실적' : 'Ca Ngày / Ca Đêm'}</div>
                  <div className="font-mono-data font-bold mt-0.5">
                    {Math.round(drillLine.actualQty * 0.56).toLocaleString()} /{' '}
                    {Math.round(drillLine.actualQty * 0.44).toLocaleString()}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-[#64748B]">{isKo ? '비가동 시간' : 'Downtime'}</div>
                  <div className="font-mono-data font-bold text-[#B91C1C] mt-0.5">
                    {drillLine.downtimeMinutes} {isKo ? '분' : 'phút'}
                  </div>
                </div>
              </div>

              {/* Daily Chart inside Modal */}
              <div className="bg-white border border-[#D4CCB8] p-3">
                <div className="font-bold uppercase text-[#475569] mb-2">
                  {isKo ? '일일 계획 대비 실적 차트' : 'Biểu đồ Kế hoạch vs Thực tế theo ngày'}
                </div>
                <div className="h-36">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={drillLine.dailyLogs} margin={{ top: 5, right: 8, left: -16, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5DEC9" />
                      <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Tooltip />
                      <Bar dataKey="planned" name={isKo ? '계획' : 'Kế hoạch'} fill="#94A3B8" />
                      <Bar dataKey="actual" name={isKo ? '실적' : 'Thực tế'} fill="#0B192C" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white border border-[#D4CCB8] p-3">
                <div className="font-bold uppercase text-[#475569] mb-2">
                  {isKo ? '일일 생산 일지' : 'Nhật ký sản lượng theo ngày'}
                </div>
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[#D4CCB8] text-[#64748B]">
                      <th className="py-1 text-left">{isKo ? '일자' : 'Ngày'}</th>
                      <th className="py-1 text-right">{isKo ? '계획' : 'Kế hoạch'}</th>
                      <th className="py-1 text-right">{isKo ? '실적' : 'Thực tế'}</th>
                      <th className="py-1 text-right">{isKo ? '비가동' : 'Downtime'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5DEC9]">
                    {drillLine.dailyLogs.map((log, i) => (
                      <tr key={i}>
                        <td className="py-1.5 font-mono-data">{log.date}</td>
                        <td className="py-1.5 text-right font-mono-data">{log.planned.toLocaleString()}</td>
                        <td className="py-1.5 text-right font-mono-data font-bold">{log.actual.toLocaleString()}</td>
                        <td className="py-1.5 text-right font-mono-data text-[#B91C1C]">
                          {log.downtimeMin}{isKo ? '분' : 'p'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {canEditVendor(drillLine.vendorId) && (
                <div className="bg-white border border-[#D4CCB8] p-3 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="font-bold uppercase text-[#475569]">
                      {isKo ? '생산량 및 라인 상태 업데이트' : 'Cập nhật Kế hoạch, Sản lượng & Trạng thái Line'}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedVendorFilter(drillLine.vendorId);
                        setDrillLineId(null);
                        setActivePage('eqm');
                      }}
                      className="text-[11px] font-semibold text-[#0B192C] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Wrench className="w-3 h-3" />
                      {isKo ? `${drillLine.vendorId} 설비 확인` : `Kiểm tra máy ${drillLine.vendorId}`}
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                      <label className="block mb-1 font-semibold">
                        {isKo ? '계획 (Planned)' : 'Kế hoạch (Planned)'}
                      </label>
                      <input
                        type="number"
                        min={100}
                        disabled={!canApproveProd}
                        value={editPlanned}
                        onChange={(e) => setEditPlanned(Number(e.target.value))}
                        className="w-full border border-[#D4CCB8] px-2 py-1 font-mono-data disabled:bg-[#F2EDE1]"
                      />
                    </div>
                    <div>
                      <label className="block mb-1 font-semibold">
                        {isKo ? '실제 생산량' : 'Sản lượng thực tế'}
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={editQty}
                        onChange={(e) => setEditQty(Number(e.target.value))}
                        className="w-full border border-[#D4CCB8] px-2 py-1 font-mono-data"
                      />
                    </div>
                    <div>
                      <label className="block mb-1 font-semibold">{isKo ? '상태' : 'Trạng thái'}</label>
                      <select
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value as ProductionLine['status'])}
                        className="w-full border border-[#D4CCB8] px-2 py-1"
                      >
                        <option
                          value="Running"
                          disabled={!canApproveProd && drillLine.status !== 'Running'}
                        >
                          {isKo ? '가동 중 (Running)' : 'Running'}
                        </option>
                        <option value="Test / Setup">{isKo ? '테스트/셋업 (Test / Setup)' : 'Test / Setup'}</option>
                        <option value="Stopped">{isKo ? '정지 (Stopped)' : 'Stopped'}</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block mb-1 font-semibold">
                      {isKo ? '차이 사유 / 비고 (Variance Note)' : 'Ghi chú nguyên nhân sai lệch sản lượng / Test Run'}
                    </label>
                    <input
                      type="text"
                      value={editVarianceNote}
                      onChange={(e) => setEditVarianceNote(e.target.value)}
                      placeholder={
                        isKo ? '예: 자재 지연 또는 셋업 조정 중...' : 'Ví dụ: Chậm vật tư / chỉnh dao / chờ QA Buy-off...'
                      }
                      className="w-full border border-[#D4CCB8] px-2 py-1"
                    />
                  </div>
                  {(editStatus === 'Test / Setup' || drillLine.testRunVerdict) && (
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block mb-1 font-semibold">
                          {isKo ? '테스트 런 수율 FPY %' : 'Tỷ lệ đạt Test Run (FPY %)'}
                        </label>
                        <input
                          type="number"
                          step="0.1"
                          min={0}
                          max={100}
                          value={editYieldPct}
                          onChange={(e) => setEditYieldPct(Number(e.target.value))}
                          className="w-full border border-[#D4CCB8] px-2 py-1 font-mono-data"
                        />
                      </div>
                      <div>
                        <label className="block mb-1 font-semibold">
                          {isKo ? '테스트 판정' : 'Phán quyết Test Run'}
                        </label>
                        <select
                          value={editVerdict}
                          onChange={(e) =>
                            setEditVerdict(
                              e.target.value as NonNullable<ProductionLine['testRunVerdict']>
                            )
                          }
                          className="w-full border border-[#D4CCB8] px-2 py-1"
                        >
                          <option value="Pending">Pending</option>
                          <option value="Hold">Hold</option>
                          <option value="Pass" disabled={!canApproveProd}>
                            Pass
                          </option>
                        </select>
                      </div>
                    </div>
                  )}
                  {!canApproveProd && drillLine.status !== 'Running' && (
                    <div className="text-[11px] text-[#B45309] flex items-center gap-1">
                      <Lock className="w-3 h-3" />
                      {isKo
                        ? '정지/테스트 라인을 가동(Running)으로 재전환하려면 Vendor Manager 또는 Planner 승인이 필요합니다.'
                        : 'Để chuyển Line đang Dừng/Test sang Running cần Vendor Manager hoặc Production Planner xác nhận.'}
                    </div>
                  )}
                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        updateLineOutput(
                          drillLine.id,
                          editQty,
                          editStatus,
                          canApproveProd ? editPlanned : undefined,
                          {
                            varianceNote: editVarianceNote,
                            ...(editStatus === 'Test / Setup' || drillLine.testRunVerdict
                              ? { testRunYieldPct: editYieldPct, testRunVerdict: editVerdict }
                              : {}),
                          }
                        );
                        setDrillLineId(null);
                        notify(
                          isKo
                            ? `${drillLine.lineCode} 업데이트 완료`
                            : `Đã lưu cập nhật Line ${drillLine.lineCode}.`
                        );
                      }}
                      className="px-4 py-1.5 bg-[#0B192C] text-white font-semibold cursor-pointer"
                    >
                      {isKo ? '변경사항 저장' : 'Lưu cập nhật'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
