import React, { useState } from 'react';
import { ChevronRight, Wrench, X } from 'lucide-react';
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
  KpiEditorialBox,
} from '../components/EditorialPrimitives';
import { ProductionLine } from '../types/platform';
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
    selectedVendorFilter,
    setSelectedVendorFilter,
    dateRange,
    updateLineOutput,
    setActivePage,
    currentUser,
    language,
  } = usePlatform();

  const isKo = language === 'ko';

  const PROD_TABS = [
    { id: 'overview', label: isKo ? '개요 (Overview)' : 'Overview' },
    { id: 'plan', label: isKo ? '생산 계획' : 'Production Plan' },
    { id: 'actual', label: isKo ? '실제 실적' : 'Actual Output' },
    { id: 'lines', label: isKo ? '라인 효율' : 'Line Performance' },
    { id: 'oee', label: 'OEE' },
    { id: 'test-run', label: isKo ? '테스트 런' : 'Test Run' },
    { id: 'issues', label: isKo ? '생산 이슈' : 'Production Issues' },
    { id: 'reports', label: isKo ? '보고서' : 'Reports' },
  ];

  const [subTab, setSubTab] = useState('overview');
  const [drillLineId, setDrillLineId] = useState<string | null>(null);
  const [editQty, setEditQty] = useState<number>(0);
  const [editStatus, setEditStatus] = useState<ProductionLine['status']>('Running');

  const drillLine = drillLineId ? lines.find((l) => l.id === drillLineId) || null : null;

  const filteredVendors =
    selectedVendorFilter === 'ALL'
      ? vendors
      : vendors.filter((v) => v.id === selectedVendorFilter);
  const filteredLines =
    selectedVendorFilter === 'ALL'
      ? lines
      : lines.filter((l) => l.vendorId === selectedVendorFilter);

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

  const oeeChartData = vendors.map((v) => ({
    vendor: v.id === 'HOJEONG VINA' ? 'HJVN' : v.id,
    oee: v.oee,
    planned: Math.round((v.plannedOutput * rangeMultiplier) / 1000),
    actual: Math.round((v.actualOutput * rangeMultiplier) / 1000),
  }));

  const weeklyTrend = getTrendSeriesByRange(dateRange, avgHealth, avgOee, isKo);

  const openLineDrill = (line: ProductionLine) => {
    setDrillLineId(line.id);
    setEditQty(line.actualQty);
    setEditStatus(line.status);
  };

  const prodIssues = issues.filter(
    (i) =>
      (i.department === 'Production' || i.department === 'New Model') &&
      (selectedVendorFilter === 'ALL' || i.vendorId === selectedVendorFilter)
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
                  ? `그룹 생산량 계획 대비 ${achievementPct}% 달성, ${testLinesCount}개 라인 신모델 테스트 진행 중`
                  : `Sản xuất Group đạt ${achievementPct}% kế hoạch, ${testLinesCount} Line đang Test Model mới`}
              </h2>
              <EditorialImage
                src={IMAGE_ASSETS.heroSmt}
                alt={isKo ? '자동화 SMT 제조 라인' : 'Dây chuyền sản xuất SMT tự động tại nhà máy'}
                caption={
                  isKo
                    ? '벤더 전체 주간 생산 실적 1,032,000 / 1,200,000 pcs 기록 (DEMO DATA)'
                    : 'Hoạt động sản xuất tại các Vendor đạt 1,032,000 / 1,200,000 sản phẩm (DEMO DATA)'
                }
                className="w-full h-44 object-cover"
              />
              <p className="text-xs text-[#475569] leading-relaxed">
                {isKo
                  ? 'DREAM TECH(OEE 95%)와 KHV(OEE 92%)가 안정적인 출하 페이스를 유지하고 있으며, KTECH의 KTC-L03 라인은 CNC-KTC-014 베어링 수리를 위해 일시 정지 중입니다.'
                  : 'DREAM TECH (95% OEE) và KHV (92% OEE) giữ vững nhịp xuất hàng. Line KTC-L03 tại KTECH tạm dừng phục vụ sửa chữa vòng bi máy CNC-KTC-014.'}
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
                    ? '벤더별 생산량 및 OEE (클릭 시 라인별 상세 조회)'
                    : 'Sản lượng & OEE theo Vendor (Nhấp để xem từng Line)'}
                </h3>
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
                      const pct = Math.round((v.actualOutput / v.plannedOutput) * 100);
                      return (
                        <tr
                          key={v.id}
                          onClick={() => {
                            setSelectedVendorFilter(v.id);
                            setSubTab('lines');
                          }}
                          className="hover:bg-[#FAF7F0] cursor-pointer"
                        >
                          <td className="py-2.5 px-3 font-bold">{v.id}</td>
                          <td className="py-2.5 px-3 text-right font-mono-data">
                            {v.plannedOutput.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-data font-semibold">
                            {v.actualOutput.toLocaleString()}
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

      {/* TEST RUN LOT SPOTLIGHT CARDS */}
      {subTab === 'test-run' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {filteredLines
            .filter((l) => l.status === 'Test / Setup')
            .map((l) => {
              const yieldPct = l.plannedQty ? Math.round((l.actualQty / l.plannedQty) * 100) : 0;
              return (
                <div
                  key={l.id}
                  onClick={() => openLineDrill(l)}
                  className="bg-white border border-[#D4CCB8] hover:border-[#0B192C] p-4 space-y-2 cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono-data font-bold text-[#0B192C]">
                      {l.lineCode} · {l.vendorId}
                    </span>
                    <span className="px-2 py-0.5 bg-[#FEF3C7] text-[#B45309] text-[10px] font-bold uppercase">
                      {trLineStatus(l.status)}
                    </span>
                  </div>
                  <div className="font-serif-editorial text-base font-bold text-[#14181F]">
                    {l.modelName}
                  </div>
                  <div className="text-xs text-[#475569] font-mono-data">
                    {isKo ? '트라이얼 수량:' : 'Sản lượng Test:'} {l.actualQty.toLocaleString()} /{' '}
                    {l.plannedQty.toLocaleString()} ({yieldPct}%)
                  </div>
                  <div className="h-2 bg-[#E2E8F0]">
                    <div className="h-full bg-[#D97706]" style={{ width: `${Math.min(100, yieldPct)}%` }} />
                  </div>
                </div>
              );
            })}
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

      {/* LINE PERFORMANCE & TEST RUN DRILL-DOWN */}
      {(subTab === 'lines' || subTab === 'test-run' || subTab === 'plan' || subTab === 'actual') && (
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
                {filteredLines
                  .filter((l) => (subTab === 'test-run' ? l.status === 'Test / Setup' : true))
                  .map((line) => (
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

              {currentUser.canEdit && (
                <div className="bg-white border border-[#D4CCB8] p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="font-bold uppercase text-[#475569]">
                      {isKo ? '생산량 및 라인 상태 업데이트' : 'Cập nhật sản lượng & trạng thái Line'}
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
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block mb-1 font-semibold">
                        {isKo ? '실제 생산량' : 'Sản lượng thực tế'}
                      </label>
                      <input
                        type="number"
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
                        <option value="Running">{isKo ? '가동 중 (Running)' : 'Running'}</option>
                        <option value="Test / Setup">{isKo ? '테스트/셋업 (Test / Setup)' : 'Test / Setup'}</option>
                        <option value="Stopped">{isKo ? '정지 (Stopped)' : 'Stopped'}</option>
                      </select>
                    </div>
                  </div>
                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        updateLineOutput(drillLine.id, editQty, editStatus);
                        setDrillLineId(null);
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
