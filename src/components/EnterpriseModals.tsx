import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  Pause,
  Play,
  Tv,
  Upload,
  X,
} from 'lucide-react';
import { CsvImportDataset, usePlatform } from '../context/PlatformContext';
import { StatusLabel, SeverityStamp } from './EditorialPrimitives';
import { DEPT_LABELS_I18N, trAiInsight, trArticle, trIssue } from '../i18n/translations';
import { getDateRangeLabel } from '../utils/kpiRollup';

const CSV_SAMPLES: Record<CsvImportDataset, { filename: string; headers: string[]; sample: string }> = {
  lines: {
    filename: 'voms_lines_template.csv',
    headers: ['lineCode', 'actualQty', 'status'],
    sample: [
      'lineCode,actualQty,status',
      'KTC-L03,18500,Running',
      'KTC-L04,19200,Running',
      'DAAL-L02,42500,Running',
      'KHV-L01,34100,Running',
    ].join('\n'),
  },
  materials: {
    filename: 'voms_materials_template.csv',
    headers: ['materialCode', 'availableQty'],
    sample: [
      'materialCode,availableQty',
      'MAT-PCB-KTC9,14000',
      'MAT-IC-STM32,9600',
      'MAT-CAP-0402,30000',
    ].join('\n'),
  },
  manpower: {
    filename: 'voms_manpower_template.csv',
    headers: ['vendorId', 'actual'],
    sample: [
      'vendorId,actual',
      'DAAL,282',
      'KTECH,246',
      'KHV,320',
    ].join('\n'),
  },
};

function parseCsvRows(rawText: string): { headers: string[]; rows: Record<string, string>[] } {
  const lines = rawText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return { headers: [], rows: [] };

  const splitLine = (line: string): string[] => {
    const out: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === ',' && !inQuotes) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const headers = splitLine(lines[0]);
  const rows = lines.slice(1).map((line) => {
    const cols = splitLine(line);
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = cols[idx] ?? '';
    });
    return obj;
  });
  return { headers, rows };
}

export const CsvImportModal: React.FC<{ open: boolean; onClose: () => void }> = ({
  open,
  onClose,
}) => {
  const { applyCsvImport, language } = usePlatform();
  const isKo = language === 'ko';

  const [dataset, setDataset] = useState<CsvImportDataset>('lines');
  const [csvText, setCsvText] = useState<string>(CSV_SAMPLES.lines.sample);
  const [resultCount, setResultCount] = useState<number | null>(null);

  useEffect(() => {
    if (open) {
      setCsvText(CSV_SAMPLES[dataset].sample);
      setResultCount(null);
    }
  }, [dataset, open]);

  const parsed = useMemo(() => parseCsvRows(csvText), [csvText]);

  if (!open) return null;

  const downloadTemplate = () => {
    const spec = CSV_SAMPLES[dataset];
    const blob = new Blob(['\uFEFF' + spec.sample], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = spec.filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCsvText(reader.result);
        setResultCount(null);
      }
    };
    reader.readAsText(file);
  };

  const handleApply = () => {
    if (parsed.rows.length === 0) return;
    const count = applyCsvImport(dataset, parsed.rows);
    setResultCount(count);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-3xl w-full max-h-[92vh] overflow-y-auto shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#0B192C] text-white px-5 py-3.5 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-[#FDE68A]" />
            <div>
              <div className="text-[10px] uppercase tracking-widest text-[#94A3B8]">
                VOMS PRO / ETMS PRO / GMES · BULK DATA IMPORTER
              </div>
              <h3 className="font-serif-editorial text-base font-bold">
                {isKo ? 'CSV 대량 데이터 가져오기 및 실시간 KPI 반영' : 'Nhập dữ liệu CSV hàng loạt & Tự động tính lại KPI'}
              </h3>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1 text-[#CBD5E1] hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          {/* Dataset Selector */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {(
              [
                {
                  id: 'lines' as const,
                  title: isKo ? '생산 라인 실적 (Lines)' : 'Sản lượng Dây chuyền (Lines)',
                  cols: 'lineCode, actualQty, status',
                },
                {
                  id: 'materials' as const,
                  title: isKo ? '자재 가용 수량 (Materials)' : 'Tồn kho Vật tư (Materials)',
                  cols: 'materialCode, availableQty',
                },
                {
                  id: 'manpower' as const,
                  title: isKo ? '벤더별 출근 인력 (Manpower)' : 'Nhân lực hiện diện (Manpower)',
                  cols: 'vendorId, actual',
                },
              ]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDataset(opt.id)}
                className={`p-3 border text-left transition-colors cursor-pointer ${
                  dataset === opt.id
                    ? 'bg-[#0B192C] text-white border-[#0B192C]'
                    : 'bg-white text-[#14181F] border-[#D4CCB8] hover:border-[#0B192C]'
                }`}
              >
                <div className="font-bold">{opt.title}</div>
                <div className="text-[10px] font-mono-data opacity-80 mt-0.5">{opt.cols}</div>
              </button>
            ))}
          </div>

          {/* Upload & Template Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#F2EDE1] border border-[#D4CCB8] p-3">
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#0B192C] text-[#0B192C] font-bold hover:bg-[#FAF7F0] cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{isKo ? 'CSV 파일 선택' : 'Chọn tệp .CSV từ máy'}</span>
                <input type="file" accept=".csv,.txt" onChange={handleFileUpload} className="hidden" />
              </label>
              <button
                type="button"
                onClick={downloadTemplate}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#D4CCB8] hover:border-[#0B192C] font-semibold text-[#14181F] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{isKo ? '템플릿 다운로드' : 'Tải mẫu CSV chuẩn'}</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setCsvText(CSV_SAMPLES[dataset].sample);
                setResultCount(null);
              }}
              className="text-[11px] font-semibold text-[#0B192C] underline cursor-pointer"
            >
              {isKo ? '샘플 데이터 다시 채우기' : 'Khôi phục dữ liệu mẫu'}
            </button>
          </div>

          {/* CSV Editor */}
          <div>
            <label className="block font-bold mb-1 text-[#334155]">
              {isKo ? 'CSV 내용 붙여넣기 또는 편집' : 'Dán trực tiếp nội dung CSV (hoặc sửa trước khi áp dụng)'}
            </label>
            <textarea
              rows={5}
              value={csvText}
              onChange={(e) => {
                setCsvText(e.target.value);
                setResultCount(null);
              }}
              className="w-full border border-[#D4CCB8] bg-white p-3 font-mono-data text-xs leading-relaxed"
            />
          </div>

          {/* Preview Table */}
          <div className="bg-white border border-[#D4CCB8]">
            <div className="px-3 py-2 bg-[#FAF7F0] border-b border-[#D4CCB8] flex items-center justify-between">
              <span className="font-bold uppercase text-[11px] text-[#475569]">
                {isKo ? '미리보기' : 'Xem trước dữ liệu hợp lệ'} ({parsed.rows.length}{' '}
                {isKo ? '행' : 'dòng'})
              </span>
              <span className="text-[11px] font-mono-data text-[#64748B]">
                {isKo ? '적용 시 벤더 Health Score 자동 재계산' : 'Áp dụng sẽ tự động tính lại Health Score & OEE'}
              </span>
            </div>
            {parsed.rows.length === 0 ? (
              <div className="p-4 text-[#B91C1C]">
                {isKo ? '유효한 CSV 행이 없습니다.' : 'Chưa phát hiện dòng dữ liệu CSV hợp lệ (cần tối thiểu 1 dòng tiêu đề + 1 dòng dữ liệu).'}
              </div>
            ) : (
              <div className="overflow-x-auto max-h-40">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[#E5DEC9] bg-[#FAF7F0] text-[#475569]">
                      {parsed.headers.map((h) => (
                        <th key={h} className="py-1.5 px-3 text-left font-mono-data">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5DEC9]">
                    {parsed.rows.slice(0, 8).map((row, idx) => (
                      <tr key={idx}>
                        {parsed.headers.map((h) => (
                          <td key={h} className="py-1.5 px-3 font-mono-data">
                            {row[h]}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {resultCount !== null && (
            <div className="bg-[#DCFCE7] border border-[#BBF7D0] text-[#15803D] px-3.5 py-2.5 font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                {isKo
                  ? `${resultCount}건의 운영 데이터가 반영되었으며, 7개 벤더 Health Score가 실시간 재계산되었습니다.`
                  : `Đã đồng bộ thành công ${resultCount} bản ghi từ CSV và cập nhật lại Health Score / KPI toàn hệ thống!`}
              </span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#D4CCB8]">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-2 border border-[#D4CCB8] bg-white font-semibold cursor-pointer"
            >
              {isKo ? '닫기' : 'Đóng'}
            </button>
            <button
              type="button"
              disabled={parsed.rows.length === 0}
              onClick={handleApply}
              className="px-4 py-2 bg-[#B91C1C] text-white font-bold hover:bg-[#991B1B] disabled:opacity-40 cursor-pointer"
            >
              {isKo ? '시스템에 반영 및 KPI 재계산' : 'Áp dụng dữ liệu & Tính lại KPI'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const BriefingModeOverlay: React.FC = () => {
  const {
    briefingMode,
    setBriefingMode,
    vendors,
    issues,
    aiInsights,
    articles,
    dateRange,
    language,
    setInspectVendorId,
  } = usePlatform();

  const [vendorIdx, setVendorIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);

  useEffect(() => {
    if (!briefingMode || !autoPlay || vendors.length === 0) return;
    const id = window.setInterval(() => {
      setVendorIdx((prev) => (prev + 1) % vendors.length);
    }, 10000);
    return () => window.clearInterval(id);
  }, [briefingMode, autoPlay, vendors.length]);

  useEffect(() => {
    if (!briefingMode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setBriefingMode(false);
      if (e.key === 'ArrowRight') setVendorIdx((p) => (p + 1) % vendors.length);
      if (e.key === 'ArrowLeft') setVendorIdx((p) => (p - 1 + vendors.length) % vendors.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [briefingMode, setBriefingMode, vendors.length]);

  if (!briefingMode || vendors.length === 0) return null;

  const isKo = language === 'ko';
  const safeIdx = vendorIdx % vendors.length;
  const focused = vendors[safeIdx];
  const avgGroupHealth = Math.round(
    vendors.reduce((a, v) => a + v.healthScore, 0) / Math.max(1, vendors.length)
  );
  const focusedIssues = issues
    .filter((i) => i.vendorId === focused.id && i.status !== 'Đã giải quyết')
    .map((i) => trIssue(i, language));
  const focusedWarnings = aiInsights
    .filter((a) => a.affectedVendor === focused.id)
    .map((a) => trAiInsight(a, language));
  const latestNews = articles
    .filter((a) => (a.publishStatus ?? 'Published') === 'Published')
    .slice(0, 3)
    .map((a) => trArticle(a, language));

  const manpowerPct = Math.round((focused.manpowerActual / Math.max(1, focused.manpowerPlanned)) * 100);
  const eqmPct = Math.round((focused.runningEquipment / Math.max(1, focused.totalEquipment)) * 100);
  const outputPct = Math.round((focused.actualOutput / Math.max(1, focused.plannedOutput)) * 100);

  return (
    <div className="fixed inset-0 z-[60] bg-[#0B192C] text-[#FAF7F0] flex flex-col overflow-y-auto">
      {/* Top Wallboard Bar */}
      <header className="px-6 py-3.5 bg-[#071120] border-b-2 border-[#B91C1C] flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <Tv className="w-5 h-5 text-[#FDE68A]" />
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#94A3B8]">
              VENDOR 360° · EXECUTIVE TV BRIEFING WALLBOARD · {getDateRangeLabel(dateRange, isKo)}
            </div>
            <h2 className="font-serif-editorial text-xl font-black tracking-tight">
              {isKo ? '아침 경영 브리핑 모드 (7개 벤더 순환 브리핑)' : 'CHẾ ĐỘ GIAO BAN ĐIỀU HÀNH (TV BRIEFING)'}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <div className="px-3 py-1 bg-[#162D4C] border border-[#334155] font-mono-data">
            GROUP HEALTH: <strong className="text-[#4ADE80]">{avgGroupHealth}%</strong>
          </div>
          <button
            type="button"
            onClick={() => setVendorIdx((p) => (p - 1 + vendors.length) % vendors.length)}
            className="p-1.5 bg-[#162D4C] border border-[#334155] hover:bg-[#1E3A5F] cursor-pointer"
            title="Prev Vendor"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setAutoPlay((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-bold border cursor-pointer ${
              autoPlay
                ? 'bg-[#15803D] border-[#15803D] text-white'
                : 'bg-[#162D4C] border-[#334155] text-[#E2E8F0]'
            }`}
          >
            {autoPlay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{autoPlay ? (isKo ? '자동 전환 중 (10s)' : 'Tự động xoay (10s)') : isKo ? '일시 정지' : 'Tạm dừng'}</span>
          </button>
          <button
            type="button"
            onClick={() => setVendorIdx((p) => (p + 1) % vendors.length)}
            className="p-1.5 bg-[#162D4C] border border-[#334155] hover:bg-[#1E3A5F] cursor-pointer"
            title="Next Vendor"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setBriefingMode(false)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#B91C1C] hover:bg-[#991B1B] text-white font-bold cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>{isKo ? 'TV 모드 종료' : 'Thoát TV'}</span>
          </button>
        </div>
      </header>

      {/* Main Wallboard Stage */}
      <div className="flex-1 p-5 md:p-7 max-w-[1440px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Focused Vendor Spotlight Card */}
        <div className="lg:col-span-8 bg-[#FAF7F0] text-[#14181F] border-2 border-[#D4CCB8] p-6 flex flex-col justify-between space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#14181F] pb-4">
            <div>
              <div className="text-xs font-bold uppercase tracking-widest text-[#475569]">
                VENDOR {safeIdx + 1} / {vendors.length} · {focused.location}
              </div>
              <h3 className="font-serif-editorial text-4xl font-black text-[#14181F] mt-1">
                {focused.id} — {focused.name}
              </h3>
              <div className="text-sm text-[#475569] mt-1">
                {focused.factoryName} · {isKo ? '공장장:' : 'Giám đốc:'}{' '}
                <strong className="text-[#14181F]">{focused.director}</strong>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                  HEALTH SCORE
                </div>
                <div
                  className={`text-5xl font-black font-mono-data leading-none ${
                    focused.healthScore >= 85
                      ? 'text-[#15803D]'
                      : focused.healthScore >= 72
                        ? 'text-[#D97706]'
                        : 'text-[#B91C1C]'
                  }`}
                >
                  {focused.healthScore}%
                </div>
              </div>
              <StatusLabel status={focused.status} />
            </div>
          </div>

          {/* 6 High-Contrast Operational Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
            <div className="bg-white border border-[#D4CCB8] p-3.5">
              <div className="text-[11px] font-bold uppercase text-[#64748B]">
                {isKo ? '생산 OEE / 목표달성' : 'Sản xuất (OEE / Đạt KH)'}
              </div>
              <div className="text-3xl font-black font-mono-data text-[#0B192C] mt-1">
                {focused.oee}% <span className="text-base text-[#475569]">({outputPct}%)</span>
              </div>
              <div className="text-xs font-mono-data text-[#64748B] mt-1">
                {focused.activeLines}/{focused.linesCount} {isKo ? '라인 가동' : 'Line chạy'} ·{' '}
                {focused.actualOutput.toLocaleString()} pcs
              </div>
            </div>

            <div className="bg-white border border-[#D4CCB8] p-3.5">
              <div className="text-[11px] font-bold uppercase text-[#64748B]">
                {isKo ? '설비 가동률 (EQM)' : 'Thiết bị (EQM Availability)'}
              </div>
              <div className="text-3xl font-black font-mono-data text-[#0B192C] mt-1">{eqmPct}%</div>
              <div className="text-xs font-mono-data text-[#64748B] mt-1">
                {focused.runningEquipment}/{focused.totalEquipment} OK ·{' '}
                <span className={focused.breakdownEquipment > 0 ? 'text-[#B91C1C] font-bold' : ''}>
                  {focused.breakdownEquipment} Breakdown
                </span>
              </div>
            </div>

            <div className="bg-white border border-[#D4CCB8] p-3.5">
              <div className="text-[11px] font-bold uppercase text-[#64748B]">
                {isKo ? '품질 불량률 / PPM' : 'Chất lượng (Defect / PPM)'}
              </div>
              <div
                className={`text-3xl font-black font-mono-data mt-1 ${
                  focused.defectRate > 1.2 ? 'text-[#B91C1C]' : 'text-[#15803D]'
                }`}
              >
                {focused.defectRate.toFixed(2)}%
              </div>
              <div className="text-xs font-mono-data text-[#64748B] mt-1">{focused.ppm} PPM</div>
            </div>

            <div className="bg-white border border-[#D4CCB8] p-3.5">
              <div className="text-[11px] font-bold uppercase text-[#64748B]">
                {isKo ? '현장 인력 충원율' : 'Nhân lực hiện diện'}
              </div>
              <div className="text-3xl font-black font-mono-data text-[#0B192C] mt-1">{manpowerPct}%</div>
              <div className="text-xs font-mono-data text-[#64748B] mt-1">
                {focused.manpowerActual} / {focused.manpowerPlanned} {isKo ? '명' : 'người'}
              </div>
            </div>

            <div className="bg-white border border-[#D4CCB8] p-3.5">
              <div className="text-[11px] font-bold uppercase text-[#64748B]">
                {isKo ? '자재 준비율' : 'Sẵn sàng Vật tư'}
              </div>
              <div className="text-3xl font-black font-mono-data text-[#0B192C] mt-1">
                {focused.materialReadiness}%
              </div>
              <div className="text-xs font-mono-data text-[#64748B] mt-1">VOMS Warehouse Feed</div>
            </div>

            <div className="bg-white border border-[#D4CCB8] p-3.5">
              <div className="text-[11px] font-bold uppercase text-[#64748B]">
                {isKo ? '신모델 개발 진척도' : 'Tiến độ Model mới'}
              </div>
              <div className="text-3xl font-black font-mono-data text-[#0B192C] mt-1">
                {focused.newModelProgress}%
              </div>
              <div className="text-xs font-mono-data text-[#64748B] mt-1">PMP Gate Tracking</div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[#D4CCB8] text-xs">
            <span className="text-[#475569]">
              {isKo ? '최근 스냅샷 동기화: DEMO DATA · ESC 키로 종료' : 'Đồng bộ trực tiếp VOMS/ETMS/GMES · Nhấn ESC để thoát'}
            </span>
            <button
              type="button"
              onClick={() => {
                setInspectVendorId(focused.id);
                setBriefingMode(false);
              }}
              className="px-3 py-1.5 bg-[#0B192C] text-white font-bold cursor-pointer"
            >
              {isKo ? `${focused.id} 상세 서랍 열기 →` : `Mở hồ sơ chi tiết ${focused.id} →`}
            </button>
          </div>
        </div>

        {/* Right Column: Active Issues & Dispatches */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <div className="bg-[#162D4C] border border-[#334155] p-4 flex-1 space-y-3">
            <div className="flex items-center justify-between border-b border-[#334155] pb-2">
              <div className="flex items-center gap-2 font-bold text-sm uppercase tracking-wider">
                <AlertTriangle className="w-4 h-4 text-[#F87171]" />
                <span>
                  {focused.id} {isKo ? `미결 이슈 (${focusedIssues.length})` : `Vấn đề đang mở (${focusedIssues.length})`}
                </span>
              </div>
            </div>
            {focusedIssues.length === 0 ? (
              <div className="text-xs text-[#94A3B8] py-4">
                {isKo ? '미결 위험 이슈가 없습니다. 정상 운영 중.' : 'Không có vấn đề nghiêm trọng tồn đọng tại Vendor này.'}
              </div>
            ) : (
              <div className="space-y-2.5">
                {focusedIssues.slice(0, 3).map((iss) => (
                  <div key={iss.id} className="bg-[#0B192C] border border-[#334155] p-3 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-mono-data font-bold text-[#FDE68A]">
                        {iss.id} · {DEPT_LABELS_I18N[language][iss.department]}
                      </span>
                      <SeverityStamp severity={iss.severity} />
                    </div>
                    <div className="font-bold text-white">{iss.title}</div>
                    <div className="text-[#CBD5E1] text-[11px]">
                      {isKo ? '조치:' : 'Action:'} {iss.action}
                    </div>
                    <div className="text-[#94A3B8] text-[10px] font-mono-data">
                      {iss.owner} · Deadline {iss.deadline}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {focusedWarnings.length > 0 && (
              <div className="pt-2 border-t border-[#334155] space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#FDE68A]">
                  AI ADVISOR PRIORITY ACTION
                </div>
                <div className="text-xs font-semibold text-white">{focusedWarnings[0].title}</div>
                <div className="text-[11px] text-[#CBD5E1]">{focusedWarnings[0].recommendedAction}</div>
              </div>
            )}
          </div>

          <div className="bg-[#162D4C] border border-[#334155] p-4 space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#94A3B8] border-b border-[#334155] pb-1.5">
              {isKo ? 'VENDOR DAILY 최신 속보' : 'TIN NÓNG VENDOR DAILY'}
            </div>
            {latestNews.map((art) => (
              <div key={art.id} className="text-xs border-b border-[#1E3A5F] pb-1.5 last:border-0">
                <span className="font-mono-data text-[#FDE68A] mr-1.5">[{art.vendorId}]</span>
                <span className="text-[#E2E8F0]">{art.headline}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom 7-Vendor Strip */}
      <footer className="px-6 py-3 bg-[#071120] border-t border-[#1E293B]">
        <div className="max-w-[1440px] mx-auto grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {vendors.map((v, idx) => {
            const active = idx === safeIdx;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => {
                  setVendorIdx(idx);
                  setAutoPlay(false);
                }}
                className={`p-2 text-left border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#FAF7F0] text-[#14181F] border-white'
                    : 'bg-[#162D4C] text-[#CBD5E1] border-[#334155] hover:border-[#94A3B8]'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="truncate">{v.id}</span>
                  <span
                    className={`font-mono-data ${
                      v.healthScore >= 85
                        ? active
                          ? 'text-[#15803D]'
                          : 'text-[#4ADE80]'
                        : v.healthScore >= 72
                          ? 'text-[#F59E0B]'
                          : 'text-[#F87171]'
                    }`}
                  >
                    {v.healthScore}%
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </footer>
    </div>
  );
};
