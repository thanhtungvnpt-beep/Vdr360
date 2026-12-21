import React, { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Factory,
  Filter,
  Lock,
  PenLine,
  Plug,
  SlidersHorizontal,
} from 'lucide-react';
import {
  DataIngestionMode,
  DateRangePreset,
  IngestionModuleId,
  OperationalStatus,
  PageId,
  SeverityLevel,
  VendorId,
} from '../types/platform';
import { usePlatform } from '../context/PlatformContext';
import { trSeverity, trStatus } from '../i18n/translations';

export const StatusLabel: React.FC<{ status: OperationalStatus }> = ({ status }) => {
  const { language } = usePlatform();
  const label = trStatus(status, language);

  if (status === 'RỦI RO') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold tracking-wide uppercase bg-[#FEE2E2] text-[#B91C1C] border border-[#FECACA] whitespace-nowrap">
        <AlertTriangle className="w-3 h-3 shrink-0" />
        {label}
      </span>
    );
  }
  if (status === 'CẢNH BÁO') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold tracking-wide uppercase bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A] whitespace-nowrap">
        <AlertCircle className="w-3 h-3 shrink-0" />
        {label}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold tracking-wide uppercase bg-[#DCFCE7] text-[#15803D] border border-[#BBF7D0] whitespace-nowrap">
      <CheckCircle2 className="w-3 h-3 shrink-0" />
      {label}
    </span>
  );
};

export const SeverityStamp: React.FC<{ severity: SeverityLevel }> = ({ severity }) => {
  const { language } = usePlatform();
  const label = trSeverity(severity, language);

  if (severity === 'Cao') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold bg-[#B91C1C] text-white uppercase tracking-wider whitespace-nowrap">
        <AlertTriangle className="w-3 h-3 shrink-0" />
        {label}
      </span>
    );
  }
  if (severity === 'Trung bình') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold bg-[#D97706] text-white uppercase tracking-wider whitespace-nowrap">
        <AlertCircle className="w-3 h-3 shrink-0" />
        {label}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold bg-[#15803D] text-white uppercase tracking-wider whitespace-nowrap">
      <CheckCircle2 className="w-3 h-3 shrink-0" />
      {label}
    </span>
  );
};

export const EditorialImage: React.FC<{
  src?: string;
  alt: string;
  caption?: string;
  className?: string;
}> = ({ src, alt, caption, className = 'h-48 w-full object-cover' }) => {
  const [failed, setFailed] = React.useState(false);

  return (
    <figure className="w-full overflow-hidden border border-[#D4CCB8] bg-[#EAE3D2]">
      {src && !failed ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={className}
        />
      ) : (
        <div className={`${className} flex flex-col items-center justify-center bg-[#E7DFCD] text-[#475569] p-4`}>
          <Factory className="w-8 h-8 mb-2 opacity-60" />
          <span className="text-xs font-serif-editorial italic text-center">{alt}</span>
        </div>
      )}
      {caption && (
        <figcaption className="px-2.5 py-1.5 text-[11px] font-serif-editorial italic text-[#475569] bg-[#F7F3E9] border-t border-[#D4CCB8]">
          {caption}
        </figcaption>
      )}
    </figure>
  );
};

export const DepartmentHeader: React.FC<{
  editionTitle: string;
  headline: string;
  subtitle: string;
  subTabs: { id: string; label: string }[];
  activeSubTab: string;
  onSubTabChange: (id: string) => void;
  rightActions?: React.ReactNode;
}> = ({
  editionTitle,
  headline,
  subtitle,
  subTabs,
  activeSubTab,
  onSubTabChange,
  rightActions,
}) => {
  const {
    selectedVendorFilter,
    setSelectedVendorFilter,
    isVendorLocked,
    dateRange,
    setDateRange,
    vendors,
    language,
  } = usePlatform();
  const isKo = language === 'ko';

  return (
    <div className="mb-5">
      {/* Dark Navy Department Banner matching reference image */}
      <div className="bg-[#0B192C] text-[#FAF7F0] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#B91C1C]">
        <div className="flex items-center gap-3">
          <span className="font-serif-editorial font-bold tracking-wide text-sm md:text-base">
            VENDOR DAILY
          </span>
          <span className="text-[#64748B]">|</span>
          <span className="text-xs md:text-sm font-semibold tracking-wider uppercase text-[#E2E8F0]">
            {editionTitle}
          </span>
        </div>
        <div className="flex items-center gap-3 text-xs text-[#CBD5E1]">
          <span className="px-2 py-0.5 bg-[#1E293B] border border-[#334155] font-mono-data text-[11px] text-[#FDE68A]">
            {isKo ? 'DEMO DATA (테스트용)' : 'DEMO DATA'}
          </span>
          <span className="font-mono-data">08 Dec 2026</span>
        </div>
      </div>

      {/* Newspaper Sub-Navigation Bar */}
      <div className="bg-[#F2EDE1] border-b border-[#D4CCB8] px-3 py-2 flex flex-wrap items-center justify-between gap-3">
        <nav className="flex items-center gap-1 overflow-x-auto pb-0.5" aria-label="Department sections">
          {subTabs.map((tab) => {
            const active = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSubTabChange(tab.id)}
                className={`px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 border-b-2 cursor-pointer ${
                  active
                    ? 'border-[#0B192C] text-[#0B192C] bg-[#FAF7F0]'
                    : 'border-transparent text-[#475569] hover:text-[#0B192C] hover:bg-[#FAF7F0]/60'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            className={`flex items-center gap-1.5 border px-2 py-1 ${
              isVendorLocked
                ? 'bg-[#FEF3C7] border-[#D97706]'
                : 'bg-[#FAF7F0] border-[#D4CCB8]'
            }`}
            title={
              isVendorLocked
                ? isKo
                  ? `RBAC 권한이 ${selectedVendorFilter} 벤더로 고정됨`
                  : `Phạm vi tài khoản được khóa riêng cho ${selectedVendorFilter}`
                : undefined
            }
          >
            <Filter className="w-3.5 h-3.5 text-[#475569]" />
            <select
              aria-label={isKo ? '벤더 필터' : 'Filter by vendor'}
              disabled={isVendorLocked}
              value={selectedVendorFilter}
              onChange={(e) => setSelectedVendorFilter(e.target.value as VendorId | 'ALL')}
              className="text-xs font-semibold bg-transparent text-[#14181F] focus:outline-none cursor-pointer disabled:cursor-not-allowed"
            >
              {!isVendorLocked && (
                <option value="ALL">
                  {isKo ? `전체 ${vendors.length}개 벤더` : `Tất cả ${vendors.length} Vendor`}
                </option>
              )}
              {vendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.id}
                </option>
              ))}
            </select>
          </div>
          <select
            aria-label={isKo ? '기간 선택' : 'Date range'}
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value as DateRangePreset)}
            className="text-xs font-semibold bg-[#FAF7F0] border border-[#D4CCB8] px-2 py-1 text-[#14181F] focus:outline-none cursor-pointer"
          >
            <option value="today">{isKo ? '2026-12-08 (금일)' : '08 Dec 2026 (Hôm nay)'}</option>
            <option value="7d">{isKo ? '최근 7일' : '7 ngày gần nhất'}</option>
            <option value="30d">{isKo ? '최근 30일' : '30 ngày gần nhất'}</option>
            <option value="q4">{isKo ? '2026년 4분기' : 'Quý IV / 2026'}</option>
          </select>
          {rightActions}
        </div>
      </div>

      {/* Broadsheet Editorial Headline */}
      <div className="pt-4 pb-3 border-b-2 border-[#14181F]">
        <h1 className="editorial-headline text-2xl md:text-3xl font-extrabold tracking-tight text-[#14181F]">
          {headline}
        </h1>
        <p className="mt-1 text-sm text-[#475569]">{subtitle}</p>
      </div>
    </div>
  );
};

export const KpiEditorialBox: React.FC<{
  label: string;
  value: string | number;
  sublabel?: string;
  tone?: 'default' | 'good' | 'warn' | 'risk';
  onClick?: () => void;
}> = ({ label, value, sublabel, tone = 'default', onClick }) => {
  const toneColor =
    tone === 'good'
      ? 'text-[#15803D]'
      : tone === 'warn'
        ? 'text-[#B45309]'
        : tone === 'risk'
          ? 'text-[#B91C1C]'
          : 'text-[#14181F]';

  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`text-left bg-[#FFFFFF] border border-[#D4CCB8] px-3.5 py-2.5 flex flex-col justify-between ${
        onClick ? 'hover:border-[#0B192C] transition-colors cursor-pointer' : ''
      }`}
    >
      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
        {label}
      </span>
      <span className={`mt-1 text-2xl font-bold font-mono-data leading-none ${toneColor}`}>
        {value}
      </span>
      {sublabel && <span className="mt-1 text-[11px] text-[#64748B]">{sublabel}</span>}
    </Tag>
  );
};

export const PAGE_LABELS: Record<PageId, string> = {
  'vendor-daily': 'VENDOR DAILY',
  'control-tower': 'Control Tower',
  production: 'Production',
  eqm: 'EQM',
  quality: 'Quality',
  manpower: 'Manpower',
  material: 'Material',
  'new-model': 'New Model',
  kaizen: 'Cải tiến',
  reports: 'Reports',
  'ai-advisor': 'AI Advisor',
  workflow: 'Workflow',
  'nhip-cau': 'Nhịp Cầu',
};

const MODULE_LABELS: Record<IngestionModuleId, { vi: string; ko: string }> = {
  production: { vi: 'Màn hình Production', ko: 'Production 화면' },
  eqm: { vi: 'Màn hình EQM', ko: 'EQM 화면' },
  quality: { vi: 'Màn hình Quality', ko: 'Quality 화면' },
  manpower: { vi: 'Màn hình Manpower', ko: 'Manpower 화면' },
  material: { vi: 'Màn hình Material', ko: 'Material 화면' },
  'new-model': { vi: 'Màn hình New Model', ko: 'New Model 화면' },
};

export const IngestionModeBanner: React.FC<{
  moduleId: IngestionModuleId;
  departmentNoteVi?: string;
  departmentNoteKo?: string;
}> = ({ moduleId, departmentNoteVi, departmentNoteKo }) => {
  const {
    currentUser,
    ingestionConfig,
    getModuleIngestionMode,
    setModuleIngestionMode,
    language,
  } = usePlatform();

  const [expanded, setExpanded] = useState(false);

  const isKo = language === 'ko';
  const canAdmin = currentUser.role === 'Central Group Admin';
  const effectiveMode: DataIngestionMode = getModuleIngestionMode(moduleId);
  const isInherited = !ingestionConfig?.moduleOverrides?.[moduleId];
  const modLabel = isKo ? MODULE_LABELS[moduleId].ko : MODULE_LABELS[moduleId].vi;

  const toneClasses =
    effectiveMode === 'manual'
      ? 'bg-[#FEF3C7] border-[#D97706] text-[#92400E]'
      : effectiveMode === 'api'
        ? 'bg-[#DCFCE7] border-[#15803D] text-[#14532D]'
        : 'bg-[#EEF2FF] border-[#3730A3] text-[#1E3A8A]';

  const shortModeLabel =
    effectiveMode === 'manual'
      ? isKo
        ? '수동'
        : 'Nhập tay'
      : effectiveMode === 'api'
        ? 'API'
        : isKo
          ? '병행'
          : 'Song song';

  const modeTitle =
    effectiveMode === 'manual'
      ? isKo
        ? '수동 입력 & Excel 모드'
        : 'CHẾ ĐỘ NHẬP TAY & EXCEL'
      : effectiveMode === 'api'
        ? isKo
          ? '로컬 API 자동 모드 (수동 지표 잠금)'
          : 'CHẾ ĐỘ API TỰ ĐỘNG (KHÓA NHẬP TAY)'
        : isKo
          ? '하이브리드 모드 (수동 + API 병행)'
          : 'CHẾ ĐỘ SONG SONG (NHẬP TAY + API LOCAL)';

  if (!expanded) {
    return (
      <div className="flex justify-end -mt-2">
        <button
          type="button"
          onClick={() => setExpanded(true)}
          aria-expanded={false}
          className={`inline-flex items-center gap-1.5 border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer hover:opacity-90 ${toneClasses}`}
        >
          {effectiveMode === 'manual' && <PenLine className="w-3 h-3 shrink-0" />}
          {effectiveMode === 'hybrid' && <SlidersHorizontal className="w-3 h-3 shrink-0" />}
          {effectiveMode === 'api' && <Plug className="w-3 h-3 shrink-0" />}
          <span>
            {isKo ? '데이터 입력:' : 'Nạp liệu:'} <strong>{shortModeLabel}</strong>
          </span>
          <ChevronDown className="w-3 h-3 shrink-0 opacity-75" />
        </button>
      </div>
    );
  }

  return (
    <div
      className={`border px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs ${toneClasses}`}
    >
      <div className="flex flex-wrap items-center gap-2 min-w-0 flex-1">
        {effectiveMode === 'manual' && <PenLine className="w-3.5 h-3.5 shrink-0" />}
        {effectiveMode === 'hybrid' && <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />}
        {effectiveMode === 'api' && <Plug className="w-3.5 h-3.5 shrink-0" />}
        <span className="font-bold uppercase tracking-wide">
          {modLabel} · {modeTitle}
        </span>
        <span className="font-mono-data text-[10px] px-1.5 py-0.5 bg-white/75 border border-current/20">
          {isInherited
            ? isKo
              ? '기본값'
              : 'Mặc định'
            : isKo
              ? '화면 개별 설정'
              : 'Tùy chỉnh riêng'}
        </span>
        <span className="text-[11px] opacity-90">
          {effectiveMode === 'api'
            ? (isKo ? departmentNoteKo : departmentNoteVi) ||
              (isKo
                ? '이 화면의 수치는 로컬 ERP/MES API에서 자동 수신됩니다.'
                : 'Số liệu màn hình này đang đồng bộ tự động từ API Local.')
            : effectiveMode === 'manual'
              ? isKo
                ? '수동 입력·Excel만 허용하며 API 자동 덮어쓰기를 차단합니다.'
                : 'Đang ưu tiên nhập tay & Excel (chặn API ngoài ghi đè lên màn hình này).'
              : isKo
                ? 'API 개발 중에도 화면 수동 입력과 API 수신을 동시에 사용할 수 있습니다.'
                : 'Vừa nhập tay trực tiếp trên màn hình vừa nhận API Local song song.'}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {canAdmin ? (
          <div className="flex items-center gap-1 bg-white/85 border border-[#D4CCB8] p-0.5 shrink-0">
            {(
              [
                { id: 'manual' as const, label: isKo ? '수동' : 'Nhập tay' },
                { id: 'hybrid' as const, label: isKo ? '병행' : 'Song song' },
                { id: 'api' as const, label: 'API' },
              ] as const
            ).map((opt) => {
              const active = effectiveMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setModuleIngestionMode(moduleId, opt.id)}
                  className={`px-2 py-0.5 text-[11px] font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0B192C] text-white'
                      : 'text-[#334155] hover:bg-[#F2EDE1]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        ) : (
          effectiveMode === 'api' && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold">
              <Lock className="w-3 h-3" />
              {isKo ? 'Group Admin만 전환 가능' : 'Group Admin mới đổi được chế độ'}
            </span>
          )
        )}

        <button
          type="button"
          onClick={() => setExpanded(false)}
          aria-expanded={true}
          className="inline-flex items-center gap-1 px-2 py-0.5 bg-white/80 border border-current/25 text-[11px] font-semibold hover:bg-white cursor-pointer"
        >
          <span>{isKo ? '접기' : 'Ẩn'}</span>
          <ChevronUp className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
};

