import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Bookmark,
  CheckCircle2,
  Clock,
  Cloud,
  Database,
  Download,
  ExternalLink,
  FileSpreadsheet,
  KeyRound,
  Languages,
  Lock,
  LogOut,
  Pin,
  Printer,
  Radio,
  RefreshCw,
  Search,
  Send,
  Shield,
  Trash2,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { usePlatform } from '../context/PlatformContext';
import { WEEKLY_HEALTH_TREND } from '../data/demoData';
import { EditorialImage, SeverityStamp, StatusLabel } from './EditorialPrimitives';
import {
  DEPT_LABELS_I18N,
  NAV_LABELS_I18N,
  trArticle,
  trArticleCategory,
  trIssue,
  trIssueStatus,
  trKaizen,
  trNotification,
} from '../i18n/translations';
import { PageId, VendorId } from '../types/platform';

export const ArticleModal: React.FC = () => {
  const {
    activeArticle,
    setActiveArticle,
    articles,
    vendors,
    issues,
    setActivePage,
    setSelectedVendorFilter,
    setInspectVendorId,
    updateArticle,
    deleteArticle,
    currentUser,
    isVendorLocked,
    language,
  } = usePlatform();
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [bilingualPrint, setBilingualPrint] = useState(false);

  if (!activeArticle) return null;
  const isKo = language === 'ko';
  const scopedArticles = isVendorLocked
    ? articles.filter((a) => a.vendorId === currentUser.vendorScope)
    : articles;
  const liveArticle = scopedArticles.find((a) => a.id === activeArticle.id) || activeArticle;
  const art = trArticle(liveArticle, language);
  const artVi = trArticle(liveArticle, 'vi');
  const artKo = trArticle(liveArticle, 'ko');
  const currentIdx = scopedArticles.findIndex((a) => a.id === liveArticle.id);
  const prevArt = currentIdx > 0 ? scopedArticles[currentIdx - 1] : null;
  const nextArt =
    currentIdx >= 0 && currentIdx < scopedArticles.length - 1
      ? scopedArticles[currentIdx + 1]
      : null;
  const linkedVendor = vendors.find((v) => v.id === art.vendorId);
  const vendorOpenIssues = issues
    .filter((i) => i.vendorId === art.vendorId && i.status !== 'Đã giải quyết')
    .slice(0, 3)
    .map((i) => trIssue(i, language));
  const isBookmarked = bookmarkedIds.includes(art.id);
  const isAdmin =
    currentUser.role === 'Central Group Admin' ||
    (currentUser.vendorScope === 'ALL' && currentUser.canApproveAI);
  const status = liveArticle.publishStatus ?? 'Published';

  const openDepartment = () => {
    setSelectedVendorFilter(art.vendorId);
    setActivePage(art.linkedPage);
    setActiveArticle(null);
  };

  const openVendorDossier = () => {
    setInspectVendorId(art.vendorId);
    setActiveArticle(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-3 sm:p-5"
      onClick={() => setActiveArticle(null)}
    >
      <div
        className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Newspaper Modal Top Masthead Bar */}
        <div className="bg-[#0B192C] text-white px-5 py-3 flex items-center justify-between gap-3 sticky top-0 z-10 no-print">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wider uppercase truncate">
            <span>VENDOR DAILY</span>
            <span className="text-[#94A3B8]">·</span>
            <span>{DEPT_LABELS_I18N[language][art.department]}</span>
            <span className="text-[#94A3B8]">·</span>
            <span>{art.vendorId}</span>
            <span className="text-[#94A3B8] hidden sm:inline">·</span>
            <span className="text-[#FDE68A] hidden sm:inline font-mono-data">DEMO DATA</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {isAdmin && status !== 'Published' && (
              <button
                type="button"
                onClick={() => updateArticle(liveArticle.id, { publishStatus: 'Published' })}
                className="px-2 py-1 text-[11px] font-bold bg-[#15803D] text-white inline-flex items-center gap-1 cursor-pointer"
              >
                <CheckCircle2 className="w-3 h-3" />
                <span>{isKo ? '발행 승인' : 'Duyệt xuất bản'}</span>
              </button>
            )}
            {isAdmin && (
              <button
                type="button"
                onClick={() => updateArticle(liveArticle.id, { pinned: !liveArticle.pinned })}
                className={`px-2 py-1 text-[11px] font-semibold border inline-flex items-center gap-1 cursor-pointer ${
                  liveArticle.pinned
                    ? 'bg-[#B91C1C] text-white border-[#B91C1C]'
                    : 'border-[#334155] text-[#CBD5E1] hover:text-white'
                }`}
              >
                <Pin className="w-3 h-3" />
                <span className="hidden sm:inline">
                  {liveArticle.pinned ? (isKo ? '고정 해제' : 'Bỏ ghim') : isKo ? '1면 고정' : 'Ghim'}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                setBookmarkedIds((prev) =>
                  prev.includes(art.id) ? prev.filter((id) => id !== art.id) : [...prev, art.id]
                )
              }
              className={`px-2 py-1 text-[11px] font-semibold border inline-flex items-center gap-1 cursor-pointer ${
                isBookmarked
                  ? 'bg-[#FDE68A] text-[#14181F] border-[#FDE68A]'
                  : 'border-[#334155] text-[#CBD5E1] hover:text-white'
              }`}
            >
              <Bookmark className="w-3 h-3" />
              <span className="hidden sm:inline">{isBookmarked ? (isKo ? '저장됨' : 'Đã lưu') : isKo ? '스크랩' : 'Lưu tin'}</span>
            </button>
            <button
              type="button"
              onClick={() => setBilingualPrint((v) => !v)}
              className={`px-2 py-1 text-[11px] font-semibold border inline-flex items-center gap-1 cursor-pointer ${
                bilingualPrint
                  ? 'bg-[#FDE68A] text-[#14181F] border-[#FDE68A]'
                  : 'border-[#334155] text-[#CBD5E1] hover:text-white'
              }`}
            >
              <Languages className="w-3 h-3" />
              <span className="hidden sm:inline">VI | KO</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-2 py-1 text-[11px] font-semibold border border-[#334155] text-[#CBD5E1] hover:text-white inline-flex items-center gap-1 cursor-pointer"
            >
              <Printer className="w-3 h-3" />
              <span className="hidden sm:inline">{isKo ? '인쇄' : 'In'}</span>
            </button>
            {currentUser.canDelete && (
              <button
                type="button"
                onClick={() => {
                  deleteArticle(liveArticle.id);
                  setActiveArticle(null);
                }}
                className="p-1 text-[#FCA5A5] hover:text-white cursor-pointer"
                title={isKo ? '기사 삭제' : 'Xóa bản tin'}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveArticle(null)}
              className="p-1 text-[#CBD5E1] hover:text-white cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Two-Column Broadsheet Body (70% Dispatch / 30% Operational Margin Rail OR Side-by-Side VI|KO) */}
        {bilingualPrint ? (
          <div className="p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#14181F] pb-3">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-[#475569]">
                  VENDOR DAILY · BILINGUAL EXECUTIVE DISPATCH (VIETNAMESE | KOREAN)
                </div>
                <div className="text-xs font-mono-data text-[#64748B] mt-0.5">
                  {art.vendorId} · {art.date} · {trArticleCategory(art.category, 'vi')} / {trArticleCategory(art.category, 'ko')}
                </div>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="no-print inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#B91C1C] text-white text-xs font-bold cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                {isKo ? '한·베 병렬 인쇄 / PDF' : 'In / Xuất PDF Song ngữ VI | KO'}
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 print:grid-cols-2 gap-6">
              <div className="md:border-r md:border-[#D4CCB8] md:pr-6 print:border-r print:border-[#D4CCB8] print:pr-5 space-y-3">
                <div className="text-[10px] font-bold uppercase tracking-widest text-[#0B192C]">
                  TIẾNG VIỆT (VIETNAMESE EDITION)
                </div>
                <h2 className="editorial-headline text-xl font-extrabold text-[#14181F] leading-snug">
                  {artVi.headline}
                </h2>
                <p className="text-sm font-semibold text-[#334155] border-b border-[#E5DEC9] pb-2">
                  {artVi.summary}
                </p>
                <div className="space-y-2.5 text-sm leading-relaxed text-[#1E293B] font-serif-editorial">
                  {artVi.fullText.map((p, idx) => (
                    <p key={idx}>{p}</p>
                  ))}
                </div>
              </div>
              <div className="space-y-3">
                <div className="text-[10px] font-bold uppercase tracking-widest text-[#B91C1C]">
                  한국어 (KOREAN EDITION)
                </div>
                <h2 className="editorial-headline text-xl font-extrabold text-[#14181F] leading-snug">
                  {artKo.headline}
                </h2>
                <p className="text-sm font-semibold text-[#334155] border-b border-[#E5DEC9] pb-2">
                  {artKo.summary}
                </p>
                <div className="space-y-2.5 text-sm leading-relaxed text-[#1E293B] font-serif-editorial">
                  {artKo.fullText.map((p, idx) => (
                    <p key={idx}>{p}</p>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
        <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 lg:pr-6 lg:border-r lg:border-[#D4CCB8]">
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold text-[#475569] mb-2">
              <span className="px-2 py-0.5 bg-[#14181F] text-white uppercase tracking-wider text-[10px]">
                {trArticleCategory(art.category, language)}
              </span>
              <span className="font-mono-data">{art.date}</span>
              <span>·</span>
              <span>{art.author}</span>
              {liveArticle.sourceType && (
                <>
                  <span>·</span>
                  <span className="text-[#0B192C] uppercase text-[11px]">{liveArticle.sourceType}</span>
                </>
              )}
              {status !== 'Published' && (
                <>
                  <span>·</span>
                  <span className="text-[#B45309] uppercase text-[11px] font-bold">{status}</span>
                </>
              )}
            </div>

            <h2 className="editorial-headline text-2xl md:text-3xl font-extrabold text-[#14181F] leading-tight">
              {art.headline}
            </h2>
            <p className="mt-2.5 text-base font-medium text-[#334155] border-b border-[#D4CCB8] pb-4">
              {art.summary}
            </p>

            {art.imageUrl && (
              <div className="my-4">
                <EditorialImage
                  src={art.imageUrl}
                  alt={art.headline}
                  caption={
                    isKo
                      ? `그림 — ${art.vendorId} 현장 자동화 설비 현황 (DEMO DATA)`
                      : `Hình — Hiện trường dây chuyền tự động hóa tại ${art.vendorId} (DEMO DATA)`
                  }
                  className="w-full h-64 object-cover"
                />
              </div>
            )}

            <div className="space-y-3.5 text-[15px] leading-relaxed text-[#1E293B] font-serif-editorial">
              {art.fullText.map((para, idx) => (
                <p
                  key={idx}
                  className={
                    idx === 0
                      ? 'first-letter:text-4xl first-letter:font-bold first-letter:float-left first-letter:mr-2.5 first-letter:leading-none'
                      : ''
                  }
                >
                  {para}
                </p>
              ))}
            </div>

            {/* Editorial Pull-Quote Callout (top/bottom hairline divider, no thick left bar) */}
            <blockquote className="my-5 py-3 border-t border-b border-[#14181F] font-serif-editorial italic text-base text-[#14181F]">
              {isKo
                ? `"${art.vendorId} 공장의 가동 지표를 실시간으로 교차 검증하여 일일 병목 구간을 선제 해소하는 것이 그룹 납기 준수의 핵심입니다."`
                : `"Đối soát dữ liệu thiết bị, nhân lực và chất lượng theo thời gian thực tại ${art.vendorId} là chìa khóa bảo vệ tiến độ giao hàng toàn Group."`}
            </blockquote>
          </div>

          {/* Right Operational Margin Rail */}
          <aside className="lg:col-span-4 space-y-4 text-xs">
            {linkedVendor && (
              <div className="bg-white border border-[#D4CCB8] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between border-b border-[#E5DEC9] pb-2">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                      {isKo ? '관련 벤더 지표' : 'CHỈ SỐ VENDOR LIÊN QUAN'}
                    </div>
                    <div className="font-serif-editorial text-base font-bold text-[#14181F]">
                      {linkedVendor.id}
                    </div>
                  </div>
                  <StatusLabel status={linkedVendor.status} />
                </div>
                <div className="grid grid-cols-2 gap-2 text-center">
                  <div className="bg-[#FAF7F0] border border-[#E5DEC9] p-2">
                    <div className="text-[10px] uppercase text-[#64748B]">Health</div>
                    <div className="text-base font-black font-mono-data">{linkedVendor.healthScore}%</div>
                  </div>
                  <div className="bg-[#FAF7F0] border border-[#E5DEC9] p-2">
                    <div className="text-[10px] uppercase text-[#64748B]">OEE</div>
                    <div className="text-base font-black font-mono-data">{linkedVendor.oee}%</div>
                  </div>
                  <div className="bg-[#FAF7F0] border border-[#E5DEC9] p-2">
                    <div className="text-[10px] uppercase text-[#64748B]">
                      {isKo ? '불량률' : 'Defect Rate'}
                    </div>
                    <div className="text-base font-black font-mono-data">{linkedVendor.defectRate}%</div>
                  </div>
                  <div className="bg-[#FAF7F0] border border-[#E5DEC9] p-2">
                    <div className="text-[10px] uppercase text-[#64748B]">
                      {isKo ? '인력' : 'Nhân lực'}
                    </div>
                    <div className="text-base font-black font-mono-data">
                      {Math.round((linkedVendor.manpowerActual / linkedVendor.manpowerPlanned) * 100)}%
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={openVendorDossier}
                  className="w-full py-1.5 bg-[#F2EDE1] border border-[#D4CCB8] hover:border-[#0B192C] font-semibold text-[#14181F] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ExternalLink className="w-3 h-3" />
                  {isKo ? `${linkedVendor.id} 360° 프로필 열기` : `Mở hồ sơ 360° ${linkedVendor.id}`}
                </button>
              </div>
            )}

            <div className="bg-white border border-[#D4CCB8] p-3.5 space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] border-b border-[#E5DEC9] pb-1.5">
                {isKo ? `연계 미해결 이슈 (${vendorOpenIssues.length})` : `Vấn đề đang mở (${vendorOpenIssues.length})`}
              </div>
              {vendorOpenIssues.length === 0 ? (
                <div className="text-[#64748B]">
                  {isKo ? '연계된 미해결 이슈가 없습니다.' : 'Không có vấn đề tồn đọng.'}
                </div>
              ) : (
                <div className="space-y-2">
                  {vendorOpenIssues.map((iss) => (
                    <button
                      key={iss.id}
                      type="button"
                      onClick={() => {
                        setSelectedVendorFilter(art.vendorId);
                        setActivePage('control-tower');
                        setActiveArticle(null);
                      }}
                      className="w-full text-left p-2 bg-[#FAF7F0] border border-[#E5DEC9] hover:border-[#0B192C] cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <span className="font-mono-data font-bold text-[#0B192C]">{iss.id}</span>
                        <SeverityStamp severity={iss.severity} />
                      </div>
                      <div className="font-semibold text-[#14181F] line-clamp-2">{iss.title}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={openDepartment}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#0B192C] text-white text-xs font-semibold hover:bg-[#1E3A5F] cursor-pointer"
            >
              {isKo
                ? `${NAV_LABELS_I18N[language][art.linkedPage]} 전문 페이지 열기`
                : `Mở chuyên trang ${NAV_LABELS_I18N[language][art.linkedPage]}`}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </aside>
        </div>
        )}

        {/* Bottom Prev / Next Dispatch Bar */}
        <div className="px-6 py-3 bg-[#F2EDE1] border-t border-[#D4CCB8] flex items-center justify-between gap-3 text-xs">
          <button
            type="button"
            disabled={!prevArt}
            onClick={() => prevArt && setActiveArticle(prevArt)}
            className={`inline-flex items-center gap-1.5 font-semibold ${
              prevArt ? 'text-[#0B192C] hover:underline cursor-pointer' : 'text-[#94A3B8] cursor-not-allowed'
            }`}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {isKo ? '이전 기사' : 'Tin trước'}
          </button>
          <span className="font-mono-data text-[11px] text-[#64748B]">
            {currentIdx + 1} / {Math.max(1, scopedArticles.length)}
          </span>
          <button
            type="button"
            disabled={!nextArt}
            onClick={() => nextArt && setActiveArticle(nextArt)}
            className={`inline-flex items-center gap-1.5 font-semibold ${
              nextArt ? 'text-[#0B192C] hover:underline cursor-pointer' : 'text-[#94A3B8] cursor-not-allowed'
            }`}
          >
            {isKo ? '다음 기사' : 'Tin tiếp theo'}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

export const VendorDossierDrawer: React.FC = () => {
  const {
    inspectVendorId,
    setInspectVendorId,
    vendors,
    issues,
    lines,
    equipment,
    ncrs,
    newModels,
    kaizens,
    setActivePage,
    setSelectedVendorFilter,
    currentUser,
    isVendorLocked,
    language,
  } = usePlatform();

  const [tab, setTab] = useState<'overview' | 'lines' | 'eqm-qa' | 'issues' | 'kaizen'>('overview');

  if (!inspectVendorId) return null;
  const allowedInspectId =
    isVendorLocked && inspectVendorId !== currentUser.vendorScope
      ? currentUser.vendorScope
      : inspectVendorId;
  const vendor = vendors.find((v) => v.id === allowedInspectId);
  if (!vendor) return null;
  const isKo = language === 'ko';
  const selectableVendors = isVendorLocked
    ? vendors.filter((v) => v.id === currentUser.vendorScope)
    : vendors;

  const vendorIssues = issues
    .filter((i) => i.vendorId === vendor.id && i.status !== 'Đã giải quyết')
    .map((i) => trIssue(i, language));
  const vendorLines = lines.filter((l) => l.vendorId === vendor.id);
  const vendorEqm = equipment.filter((e) => e.vendorId === vendor.id);
  const vendorNcrs = ncrs.filter((n) => n.vendorId === vendor.id);
  const vendorProjects = newModels.filter((p) => p.vendorId === vendor.id);
  const vendorKaizens = kaizens.filter((k) => k.vendorId === vendor.id);
  const vendorKaizenMonthlySavings = vendorKaizens.reduce((sum, k) => sum + k.monthlySavingsUsd, 0);
  const vendorKaizenBestCount = vendorKaizens.filter((k) => k.isBestPractice).length;
  const vendorYokotenTasks = kaizens
    .filter((k) => k.isBestPractice)
    .flatMap((bp) => {
      const rep = bp.replications.find((r) => r.vendorId === vendor.id && r.status !== 'N/A');
      return rep ? [{ bp, rep }] : [];
    });

  const jumpToDept = (page: PageId) => {
    setSelectedVendorFilter(vendor.id);
    setActivePage(page);
    setInspectVendorId(null);
  };

  // Derive 5-week vendor trend relative to current vendor health & OEE
  const offset = vendor.healthScore - 86;
  const vendorTrend = WEEKLY_HEALTH_TREND.map((w) => ({
    week: isKo && w.week === 'Tuần này' ? '금주' : w.week,
    health: Math.max(55, Math.min(99, w.health + offset)),
    oee: Math.max(55, Math.min(99, w.oee + (vendor.oee - 86))),
  }));

  const deptScores = [
    { dept: isKo ? '생산' : 'SX', score: vendor.oee },
    { dept: isKo ? '설비' : 'TB', score: Math.round((vendor.runningEquipment / vendor.totalEquipment) * 100) },
    { dept: isKo ? '품질' : 'CL', score: Math.max(45, Math.min(99, Math.round(100 - vendor.defectRate * 12))) },
    { dept: isKo ? '인력' : 'NL', score: Math.round((vendor.manpowerActual / vendor.manpowerPlanned) * 100) },
    { dept: isKo ? '자재' : 'VT', score: vendor.materialReadiness },
    { dept: isKo ? '신모델' : 'NM', score: vendor.newModelProgress },
  ];

  const tabs: { id: typeof tab; label: string }[] = [
    { id: 'overview', label: isKo ? '360° 요약' : 'Tổng quan 360°' },
    { id: 'lines', label: isKo ? `라인 (${vendorLines.length})` : `Dây chuyền (${vendorLines.length})` },
    { id: 'eqm-qa', label: isKo ? `설비·품질 (${vendorEqm.length})` : `Thiết bị & QA (${vendorEqm.length})` },
    { id: 'issues', label: isKo ? `이슈·신모델 (${vendorIssues.length})` : `Vấn đề & Model (${vendorIssues.length})` },
    { id: 'kaizen', label: isKo ? `개선·Yokoten (${vendorKaizens.length})` : `Kaizen (${vendorKaizens.length})` },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 flex justify-end"
      onClick={() => setInspectVendorId(null)}
    >
      <aside
        className="bg-[#FAF7F0] w-full max-w-2xl h-full overflow-y-auto border-l-2 border-[#14181F] shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#0B192C] text-white px-5 py-4 flex items-center justify-between sticky top-0 z-10">
          <div>
            <div className="text-[11px] uppercase tracking-widest text-[#94A3B8]">
              {isKo ? 'Vendor 360° 종합 프로필 · DEMO DATA' : 'Vendor 360° Executive Dossier · DEMO DATA'}
            </div>
            <h2 className="font-serif-editorial text-xl font-bold mt-0.5">{vendor.name}</h2>
          </div>
          <div className="flex items-center gap-3">
            {/* Quick switch between all 7 vendors inside Dossier */}
            <select
              aria-label="Switch Vendor"
              disabled={isVendorLocked}
              value={vendor.id}
              onChange={(e) => setInspectVendorId(e.target.value as typeof vendor.id)}
              className="bg-[#1E293B] border border-[#334155] text-white text-xs font-semibold px-2 py-1 cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed"
            >
              {selectableVendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.id}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setInspectVendorId(null)}
              className="p-1.5 text-[#CBD5E1] hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Sub-Navigation Strip inside Drawer */}
        <div className="bg-[#F2EDE1] border-b border-[#D4CCB8] px-5 flex items-center gap-1 overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-2 text-xs font-bold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                tab === t.id
                  ? 'border-[#0B192C] text-[#0B192C] bg-white/70'
                  : 'border-transparent text-[#475569] hover:text-[#14181F]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="p-5 space-y-5 flex-1">
          {/* Permanent Identity & Score Strip */}
          <div className="bg-white border border-[#D4CCB8] p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs text-[#475569]">
                {vendor.factoryName} · {vendor.location}
              </div>
              <div className="text-xs text-[#64748B] mt-0.5">
                {isKo ? '공장장:' : 'Giám đốc nhà máy:'}{' '}
                <strong className="text-[#14181F]">{vendor.director}</strong> ·{' '}
                {isKo ? '연동:' : 'Nguồn:'}{' '}
                <span className="font-mono-data">{vendor.integrationSource}</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <div className="text-[11px] uppercase text-[#64748B]">Health Score</div>
                <div className="text-2xl font-bold font-mono-data text-[#14181F]">
                  {vendor.healthScore}%
                </div>
              </div>
              <StatusLabel status={vendor.status} />
            </div>
          </div>

          {tab === 'overview' && (
            <>
              <div className="grid grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => jumpToDept('production')}
                  className="bg-white border border-[#D4CCB8] p-3 text-left hover:border-[#0B192C] cursor-pointer"
                >
                  <div className="text-[11px] uppercase text-[#475569]">
                    {isKo ? '생산 (OEE)' : 'Sản xuất (OEE)'}
                  </div>
                  <div className="text-xl font-bold font-mono-data mt-0.5">{vendor.oee}%</div>
                  <div className="text-[11px] text-[#64748B]">
                    {vendor.activeLines}/{vendor.linesCount} {isKo ? '라인 가동' : 'Lines chạy'}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => jumpToDept('eqm')}
                  className="bg-white border border-[#D4CCB8] p-3 text-left hover:border-[#0B192C] cursor-pointer"
                >
                  <div className="text-[11px] uppercase text-[#475569]">
                    {isKo ? '설비 가동' : 'Thiết bị'}
                  </div>
                  <div className="text-xl font-bold font-mono-data mt-0.5">
                    {Math.round((vendor.runningEquipment / vendor.totalEquipment) * 100)}%
                  </div>
                  <div className="text-[11px] text-[#64748B]">
                    {vendor.breakdownEquipment} {isKo ? '고장' : 'hỏng'} · {vendor.maintenanceEquipment} PM
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => jumpToDept('quality')}
                  className="bg-white border border-[#D4CCB8] p-3 text-left hover:border-[#0B192C] cursor-pointer"
                >
                  <div className="text-[11px] uppercase text-[#475569]">
                    {isKo ? '품질 불량률' : 'Chất lượng'}
                  </div>
                  <div className="text-xl font-bold font-mono-data mt-0.5">{vendor.defectRate}%</div>
                  <div className="text-[11px] text-[#64748B]">{vendor.ppm} PPM</div>
                </button>
                <button
                  type="button"
                  onClick={() => jumpToDept('manpower')}
                  className="bg-white border border-[#D4CCB8] p-3 text-left hover:border-[#0B192C] cursor-pointer"
                >
                  <div className="text-[11px] uppercase text-[#475569]">
                    {isKo ? '인력 현황' : 'Nhân lực'}
                  </div>
                  <div className="text-xl font-bold font-mono-data mt-0.5">
                    {Math.round((vendor.manpowerActual / vendor.manpowerPlanned) * 100)}%
                  </div>
                  <div className="text-[11px] text-[#64748B]">
                    {vendor.manpowerActual}/{vendor.manpowerPlanned} {isKo ? '명' : 'người'}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => jumpToDept('material')}
                  className="bg-white border border-[#D4CCB8] p-3 text-left hover:border-[#0B192C] cursor-pointer"
                >
                  <div className="text-[11px] uppercase text-[#475569]">
                    {isKo ? '자재 준비' : 'Vật tư'}
                  </div>
                  <div className="text-xl font-bold font-mono-data mt-0.5">
                    {vendor.materialReadiness}%
                  </div>
                  <div className="text-[11px] text-[#64748B]">{isKo ? '창고 가용률' : 'Sẵn sàng kho'}</div>
                </button>
                <button
                  type="button"
                  onClick={() => jumpToDept('new-model')}
                  className="bg-white border border-[#D4CCB8] p-3 text-left hover:border-[#0B192C] cursor-pointer"
                >
                  <div className="text-[11px] uppercase text-[#475569]">
                    {isKo ? '신모델' : 'Model mới'}
                  </div>
                  <div className="text-xl font-bold font-mono-data mt-0.5">
                    {vendor.newModelProgress}%
                  </div>
                  <div className="text-[11px] text-[#64748B]">
                    {vendorProjects.length} {isKo ? '프로젝트' : 'dự án'}
                  </div>
                </button>
              </div>

              {/* Kaizen / Continuous Improvement Summary Bar */}
              <div className="bg-white border border-[#D4CCB8] p-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#0B192C]">
                    {isKo ? '카이젠 개선 & 우수사례 (Yokoten)' : 'Cải tiến Kaizen & Nhân rộng Best Practice'}
                  </div>
                  <div className="text-xs text-[#475569] mt-0.5 font-mono-data">
                    {vendorKaizens.length} {isKo ? '건 제안' : 'đề xuất'} ·{' '}
                    <strong className="text-[#15803D]">${vendorKaizenMonthlySavings.toLocaleString()}/tháng</strong> ·{' '}
                    {vendorKaizenBestCount} Best Practice · {vendorYokotenTasks.length} Yokoten
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setTab('kaizen')}
                    className="px-2.5 py-1 border border-[#D4CCB8] bg-[#FAF7F0] text-[11px] font-bold text-[#0B192C] hover:border-[#0B192C] cursor-pointer"
                  >
                    {isKo ? '상세 보기' : 'Xem chi tiết'}
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpToDept('kaizen')}
                    className="px-2.5 py-1 bg-[#0B192C] text-white text-[11px] font-bold hover:bg-[#1E3A5F] cursor-pointer"
                  >
                    {isKo ? '개선 페이지 →' : 'Mở Cải tiến →'}
                  </button>
                </div>
              </div>

              {/* Dual Charts inside Dossier */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-white border border-[#D4CCB8] p-3">
                  <div className="text-[11px] font-bold uppercase text-[#475569] mb-2">
                    {isKo ? '5주 건강도 & OEE 추이 (%)' : 'Xu hướng Health & OEE 5 tuần (%)'}
                  </div>
                  <div className="h-36">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={vendorTrend} margin={{ top: 5, right: 8, left: -24, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E5DEC9" />
                        <XAxis dataKey="week" tick={{ fontSize: 10 }} />
                        <YAxis domain={[50, 100]} tick={{ fontSize: 10 }} />
                        <Tooltip />
                        <Line type="monotone" dataKey="health" name="Health %" stroke="#15803D" strokeWidth={2} />
                        <Line type="monotone" dataKey="oee" name="OEE %" stroke="#0B192C" strokeWidth={2} strokeDasharray="3 3" />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white border border-[#D4CCB8] p-3">
                  <div className="text-[11px] font-bold uppercase text-[#475569] mb-2">
                    {isKo ? '6개 부문 역량 밸런스 (%)' : 'Cân bằng 6 chỉ số vận hành (%)'}
                  </div>
                  <div className="h-36">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={deptScores} margin={{ top: 5, right: 8, left: -24, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E5DEC9" />
                        <XAxis dataKey="dept" tick={{ fontSize: 10 }} />
                        <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                        <Tooltip />
                        <Bar dataKey="score" name="%">
                          {deptScores.map((d) => (
                            <Cell
                              key={d.dept}
                              fill={d.score < 75 ? '#DC2626' : d.score < 85 ? '#D97706' : '#16A34A'}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === 'lines' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-[#D4CCB8] pb-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#14181F]">
                  {isKo ? `생산 라인 상세 (${vendorLines.length})` : `Chi tiết Dây chuyền (${vendorLines.length})`}
                </h3>
                <button
                  type="button"
                  onClick={() => jumpToDept('production')}
                  className="text-xs font-semibold text-[#0B192C] hover:underline cursor-pointer"
                >
                  {isKo ? '생산 페이지로 이동 →' : 'Mở trang Production →'}
                </button>
              </div>
              <div className="space-y-2">
                {vendorLines.map((line) => (
                  <div key={line.id} className="bg-white border border-[#D4CCB8] p-3 text-xs space-y-1.5">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-mono-data font-bold text-[#0B192C]">{line.lineCode}</span>
                        <span className="text-[#64748B] mx-2">·</span>
                        <span className="font-semibold">{line.modelName}</span>
                      </div>
                      <span
                        className={`px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                          line.status === 'Running'
                            ? 'bg-[#DCFCE7] text-[#15803D]'
                            : line.status === 'Stopped'
                              ? 'bg-[#FEE2E2] text-[#B91C1C]'
                              : 'bg-[#FEF3C7] text-[#B45309]'
                        }`}
                      >
                        {line.status}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between text-[11px] text-[#475569] font-mono-data">
                      <span>
                        {isKo ? '실적/계획:' : 'Sản lượng:'} {line.actualQty.toLocaleString()} /{' '}
                        {line.plannedQty.toLocaleString()}
                      </span>
                      <span>
                        OEE: <strong>{line.oee}%</strong> · Downtime: {line.downtimeMinutes}
                        {isKo ? '분' : 'p'} · {line.shiftLeader}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'eqm-qa' && (
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between border-b border-[#D4CCB8] pb-1.5 mb-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#14181F]">
                    {isKo ? `핵심 설비 현황 (${vendorEqm.length})` : `Thiết bị trọng yếu (${vendorEqm.length})`}
                  </h3>
                  <button
                    type="button"
                    onClick={() => jumpToDept('eqm')}
                    className="text-xs font-semibold text-[#0B192C] hover:underline cursor-pointer"
                  >
                    {isKo ? '설비 관리 열기 →' : 'Mở EQM →'}
                  </button>
                </div>
                <div className="space-y-1.5">
                  {vendorEqm.map((eq) => (
                    <div key={eq.id} className="bg-white border border-[#D4CCB8] p-2.5 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-mono-data font-bold text-[#0B192C]">{eq.machineCode}</span>
                        <span className="text-[#64748B] mx-2">·</span>
                        <span>{eq.name}</span>
                      </div>
                      <div className="font-mono-data text-[11px]">
                        Avail <strong>{eq.availabilityPct}%</strong> · PM {eq.nextPmDate}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between border-b border-[#D4CCB8] pb-1.5 mb-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#14181F]">
                    {isKo ? `NCR 품질 이슈 (${vendorNcrs.length})` : `Phiếu NCR Chất lượng (${vendorNcrs.length})`}
                  </h3>
                  <button
                    type="button"
                    onClick={() => jumpToDept('quality')}
                    className="text-xs font-semibold text-[#0B192C] hover:underline cursor-pointer"
                  >
                    {isKo ? '품질 관리 열기 →' : 'Mở Quality →'}
                  </button>
                </div>
                {vendorNcrs.length === 0 ? (
                  <div className="bg-white border border-[#D4CCB8] p-3 text-xs text-[#64748B]">
                    {isKo ? '등록된 NCR이 없습니다.' : 'Không có phiếu NCR nào.'}
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {vendorNcrs.map((n) => (
                      <div key={n.id} className="bg-white border border-[#D4CCB8] p-2.5 text-xs flex items-center justify-between gap-2">
                        <div>
                          <span className="font-mono-data font-bold">{n.id}</span> · {n.defectType} ({n.defectQty})
                        </div>
                        <SeverityStamp severity={n.severity} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'issues' && (
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between border-b border-[#D4CCB8] pb-1.5 mb-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#14181F]">
                    {isKo ? `미해결 이슈 (${vendorIssues.length})` : `Vấn đề đang mở (${vendorIssues.length})`}
                  </h3>
                  <button
                    type="button"
                    onClick={() => jumpToDept('control-tower')}
                    className="text-xs font-semibold text-[#0B192C] hover:underline cursor-pointer"
                  >
                    {isKo ? '관제탑 열기 →' : 'Mở Control Tower →'}
                  </button>
                </div>
                {vendorIssues.length === 0 ? (
                  <div className="text-xs text-[#475569] bg-white border border-[#D4CCB8] p-3">
                    {isKo ? '미해결 이슈가 없습니다.' : 'Không có vấn đề tồn đọng.'}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {vendorIssues.map((iss) => (
                      <div key={iss.id} className="bg-white border border-[#D4CCB8] p-3 text-xs">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-mono-data font-bold">
                            {iss.id} · {DEPT_LABELS_I18N[language][iss.department]} ·{' '}
                            {trIssueStatus(iss.status, language)}
                          </span>
                          <SeverityStamp severity={iss.severity} />
                        </div>
                        <div className="font-semibold text-[#14181F]">{iss.title}</div>
                        <div className="text-[#475569] mt-1">
                          {isKo ? '담당:' : 'Phụ trách:'} {iss.owner} · {isKo ? '기한:' : 'Hạn:'}{' '}
                          {iss.deadline}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between border-b border-[#D4CCB8] pb-1.5 mb-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#14181F]">
                    {isKo ? `신모델 프로젝트 (${vendorProjects.length})` : `Dự án Model mới (${vendorProjects.length})`}
                  </h3>
                  <button
                    type="button"
                    onClick={() => jumpToDept('new-model')}
                    className="text-xs font-semibold text-[#0B192C] hover:underline cursor-pointer"
                  >
                    {isKo ? '신모델 관리 열기 →' : 'Mở New Model →'}
                  </button>
                </div>
                {vendorProjects.length === 0 ? (
                  <div className="text-xs text-[#475569] bg-white border border-[#D4CCB8] p-3">
                    {isKo ? '진행 중인 신모델 프로젝트가 없습니다.' : 'Không có dự án Model mới đang chạy.'}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {vendorProjects.map((nm) => (
                      <div key={nm.id} className="bg-white border border-[#D4CCB8] p-3 text-xs flex items-center justify-between">
                        <div>
                          <div className="font-bold text-[#0B192C]">
                            {nm.projectCode} — {nm.projectName}
                          </div>
                          <div className="text-[#64748B]">
                            {nm.lineCode} · {nm.blockName} · Deadline: {nm.deadline}
                          </div>
                        </div>
                        <span className="font-mono-data font-bold text-[#14181F]">{nm.overallStatus}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'kaizen' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#D4CCB8] pb-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#14181F]">
                  {isKo
                    ? `카이젠 개선 제안 (${vendorKaizens.length}) · 월 $${vendorKaizenMonthlySavings.toLocaleString()}`
                    : `Đề xuất Kaizen Before–After (${vendorKaizens.length}) · $${vendorKaizenMonthlySavings.toLocaleString()}/tháng`}
                </h3>
                <button
                  type="button"
                  onClick={() => jumpToDept('kaizen')}
                  className="text-xs font-semibold text-[#0B192C] hover:underline cursor-pointer"
                >
                  {isKo ? '개선 관리 열기 →' : 'Mở trang Cải tiến →'}
                </button>
              </div>

              {vendorKaizens.length === 0 ? (
                <div className="bg-white border border-[#D4CCB8] p-3 text-xs text-[#475569]">
                  {isKo ? '등록된 카이젠 개선 제안이 없습니다.' : 'Chưa có đề xuất cải tiến Kaizen nào từ Vendor này.'}
                </div>
              ) : (
                <div className="space-y-2.5">
                  {vendorKaizens.map((raw) => {
                    const k = trKaizen(raw, language);
                    const totalScore = k.scores.totalScore;
                    return (
                      <div key={k.id} className="bg-white border border-[#D4CCB8] p-3 text-xs space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-data font-bold text-[#0B192C]">
                            {k.id} · {k.lineCode} · {k.category}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {k.isBestPractice && (
                              <span className="px-1.5 py-0.5 text-[10px] font-bold bg-[#FEF3C7] text-[#B45309] uppercase">
                                Best Practice
                              </span>
                            )}
                            <span className="px-1.5 py-0.5 text-[10px] font-bold bg-[#FAF7F0] border border-[#D4CCB8] text-[#14181F]">
                              {k.stage}
                            </span>
                          </div>
                        </div>
                        <div className="font-bold text-[#14181F]">{k.title}</div>
                        <div className="grid grid-cols-2 gap-2 font-mono-data text-[11px] bg-[#FAF7F0] border border-[#E5DEC9] p-2">
                          <div>
                            <span className="text-[#B91C1C] font-bold uppercase text-[10px]">Before:</span>{' '}
                            {k.beforeValue} {k.metricUnit}
                          </div>
                          <div>
                            <span className="text-[#15803D] font-bold uppercase text-[10px]">After:</span>{' '}
                            {k.afterValue} {k.metricUnit}
                          </div>
                        </div>
                        {(raw.beforeImageUrl || raw.afterImageUrl) && (
                          <div className="grid grid-cols-2 gap-2">
                            {raw.beforeImageUrl ? (
                              <img
                                src={raw.beforeImageUrl}
                                alt={`Before ${raw.id}`}
                                referrerPolicy="no-referrer"
                                className="w-full h-20 object-cover border border-[#D4CCB8]"
                              />
                            ) : (
                              <div className="h-20 border border-dashed border-[#D4CCB8] flex items-center justify-center text-[10px] text-[#64748B]">
                                {isKo ? 'Before 사진 없음' : 'Chưa có ảnh Before'}
                              </div>
                            )}
                            {raw.afterImageUrl ? (
                              <img
                                src={raw.afterImageUrl}
                                alt={`After ${raw.id}`}
                                referrerPolicy="no-referrer"
                                className="w-full h-20 object-cover border border-[#BBF7D0]"
                              />
                            ) : (
                              <div className="h-20 border border-dashed border-[#D4CCB8] flex items-center justify-center text-[10px] text-[#64748B]">
                                {isKo ? 'After 사진 대기' : 'Chờ ảnh After'}
                              </div>
                            )}
                          </div>
                        )}
                        <div className="flex flex-wrap items-center justify-between text-[11px] text-[#475569] font-mono-data pt-1 border-t border-[#E5DEC9]">
                          <span>
                            {isKo ? '절감:' : 'Tiết kiệm:'}{' '}
                            <strong className="text-[#15803D]">${k.monthlySavingsUsd.toLocaleString()}/tháng</strong> ·{' '}
                            {k.manhoursSavedMonth}h/tháng
                          </span>
                          <span>
                            {isKo ? '점수:' : 'Điểm:'} <strong>{totalScore}/100</strong> ·{' '}
                            {raw.evidenceFiles?.length || 0} {isKo ? '첨부파일' : 'tệp đính kèm'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#14181F] border-b border-[#D4CCB8] pb-1.5 mb-2">
                  {isKo
                    ? `타 벤더 우수사례 확산 할당 (${vendorYokotenTasks.length})`
                    : `Nhân rộng Best Practice được giao (${vendorYokotenTasks.length})`}
                </h4>
                {vendorYokotenTasks.length === 0 ? (
                  <div className="bg-white border border-[#D4CCB8] p-3 text-xs text-[#64748B]">
                    {isKo ? '할당된 Yokoten 과제가 없습니다.' : 'Chưa có hạng mục Yokoten nào được phân công cho Vendor này.'}
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {vendorYokotenTasks.map(({ bp, rep }) => {
                      const k = trKaizen(bp, language);
                      return (
                        <div
                          key={`${bp.id}-${rep.vendorId}`}
                          className="bg-white border border-[#D4CCB8] p-2.5 text-xs flex items-center justify-between gap-2"
                        >
                          <div>
                            <div className="font-bold text-[#0B192C]">
                              {bp.id} ({bp.vendorId}) — {k.title}
                            </div>
                            <div className="text-[11px] text-[#64748B]">
                              {rep.targetLine} · {isKo ? '담당:' : 'Phụ trách:'} {rep.assignedOwner}
                              {rep.completedDate ? ` · ${rep.completedDate}` : ''}
                            </div>
                          </div>
                          <span
                            className={`px-2 py-0.5 text-[10px] font-bold uppercase whitespace-nowrap ${
                              rep.status === 'Adopted'
                                ? 'bg-[#DCFCE7] text-[#15803D]'
                                : rep.status === 'In Rollout'
                                  ? 'bg-[#FEF3C7] text-[#B45309]'
                                  : 'bg-[#F1F5F9] text-[#475569]'
                            }`}
                          >
                            {rep.status}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};

export const GlobalSearchModal: React.FC<{ open: boolean; onClose: () => void }> = ({
  open,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const {
    vendors,
    issues,
    equipment,
    ncrs,
    newModels,
    kaizens,
    articles,
    currentUser,
    isVendorLocked,
    setActivePage,
    setSelectedVendorFilter,
    setActiveArticle,
    setInspectVendorId,
    language,
  } = usePlatform();
  const isKo = language === 'ko';
  const lockedVendor =
    isVendorLocked && currentUser.vendorScope !== 'ALL' ? currentUser.vendorScope : null;

  const suggestionChips = useMemo(() => {
    if (!lockedVendor) return ['KTECH', 'CNC ON3', 'NCR-408', 'DAAL', 'I-003'];
    const firstEq = equipment.find((e) => e.vendorId === lockedVendor)?.machineCode;
    const firstNcr = ncrs.find((n) => n.vendorId === lockedVendor)?.id;
    const firstIssue = issues.find((i) => i.vendorId === lockedVendor)?.id;
    const firstModel = newModels.find((m) => m.vendorId === lockedVendor)?.projectCode;
    return [lockedVendor, firstEq, firstNcr, firstIssue, firstModel].filter(Boolean) as string[];
  }, [lockedVendor, equipment, ncrs, issues, newModels]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const list: { type: string; title: string; subtitle: string; onSelect: () => void }[] = [];

    vendors
      .filter((v) => !lockedVendor || v.id === lockedVendor)
      .forEach((v) => {
        if (v.id.toLowerCase().includes(q) || v.name.toLowerCase().includes(q)) {
          list.push({
            type: 'Vendor',
            title: `${v.id} — ${v.name}`,
            subtitle: `Health ${v.healthScore}% · ${v.status}`,
            onSelect: () => {
              setInspectVendorId(v.id);
              onClose();
            },
          });
        }
      });

    issues
      .filter((raw) => !lockedVendor || raw.vendorId === lockedVendor)
      .forEach((raw) => {
        const i = trIssue(raw, language);
        if (
          i.id.toLowerCase().includes(q) ||
          i.title.toLowerCase().includes(q) ||
          i.vendorId.toLowerCase().includes(q)
        ) {
          list.push({
            type: 'Issue',
            title: `${i.id}: ${i.title}`,
            subtitle: `${i.vendorId} · ${i.department}`,
            onSelect: () => {
              if (!lockedVendor) setSelectedVendorFilter(i.vendorId);
              setActivePage('control-tower');
              onClose();
            },
          });
        }
      });

    equipment
      .filter((eq) => !lockedVendor || eq.vendorId === lockedVendor)
      .forEach((eq) => {
        if (eq.machineCode.toLowerCase().includes(q) || eq.name.toLowerCase().includes(q)) {
          list.push({
            type: isKo ? '설비' : 'Equipment',
            title: `${eq.machineCode} — ${eq.name}`,
            subtitle: `${eq.vendorId} · ${eq.lineCode} · ${eq.status}`,
            onSelect: () => {
              if (!lockedVendor) setSelectedVendorFilter(eq.vendorId);
              setActivePage('eqm');
              onClose();
            },
          });
        }
      });

    ncrs
      .filter((n) => !lockedVendor || n.vendorId === lockedVendor)
      .forEach((n) => {
        if (n.id.toLowerCase().includes(q) || n.defectType.toLowerCase().includes(q)) {
          list.push({
            type: 'NCR',
            title: `${n.id}: ${n.defectType}`,
            subtitle: `${n.vendorId} · ${n.status}`,
            onSelect: () => {
              if (!lockedVendor) setSelectedVendorFilter(n.vendorId);
              setActivePage('quality');
              onClose();
            },
          });
        }
      });

    newModels
      .filter((nm) => !lockedVendor || nm.vendorId === lockedVendor)
      .forEach((nm) => {
        if (nm.projectCode.toLowerCase().includes(q) || nm.projectName.toLowerCase().includes(q)) {
          list.push({
            type: isKo ? '신모델' : 'New Model',
            title: `${nm.projectCode} — ${nm.projectName}`,
            subtitle: `${nm.vendorId} · ${nm.overallStatus}`,
            onSelect: () => {
              if (!lockedVendor) setSelectedVendorFilter(nm.vendorId);
              setActivePage('new-model');
              onClose();
            },
          });
        }
      });

    kaizens
      .filter((k) => !lockedVendor || k.vendorId === lockedVendor || k.isBestPractice)
      .forEach((raw) => {
        const k = trKaizen(raw, language);
        if (
          k.id.toLowerCase().includes(q) ||
          k.title.toLowerCase().includes(q) ||
          k.lineCode.toLowerCase().includes(q) ||
          k.metricName.toLowerCase().includes(q)
        ) {
          list.push({
            type: raw.isBestPractice ? 'Best Practice' : 'Kaizen',
            title: `${raw.id}: ${k.title}`,
            subtitle: `${raw.vendorId} · ${raw.lineCode} · ${raw.scores.totalScore}/100`,
            onSelect: () => {
              if (!lockedVendor) setSelectedVendorFilter(raw.vendorId);
              setActivePage('kaizen');
              onClose();
            },
          });
        }
      });

    articles
      .filter((raw) => {
        if (lockedVendor && raw.vendorId !== lockedVendor) return false;
        const pubStatus = raw.publishStatus ?? 'Published';
        return (
          pubStatus === 'Published' ||
          currentUser.canApproveAI ||
          raw.author.includes(currentUser.name)
        );
      })
      .forEach((raw) => {
        const a = trArticle(raw, language);
        if (a.headline.toLowerCase().includes(q) || a.summary.toLowerCase().includes(q)) {
          list.push({
            type: isKo ? '뉴스' : 'Bản tin',
            title: a.headline,
            subtitle: `${a.vendorId} · ${a.date}`,
            onSelect: () => {
              setActiveArticle(raw);
              onClose();
            },
          });
        }
      });

    return list.slice(0, 12);
  }, [
    query,
    vendors,
    issues,
    equipment,
    ncrs,
    newModels,
    kaizens,
    articles,
    lockedVendor,
    currentUser.canApproveAI,
    currentUser.name,
    language,
    isKo,
    onClose,
    setActiveArticle,
    setActivePage,
    setInspectVendorId,
    setSelectedVendorFilter,
  ]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 flex items-start justify-center pt-16 p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-2xl w-full shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[#D4CCB8] bg-white">
          <Search className="w-4 h-4 text-[#475569]" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              lockedVendor
                ? isKo
                  ? `[${lockedVendor} 격리] 설비, NCR, 이슈, 신모델 검색...`
                  : `[Phạm vi ${lockedVendor}] Tìm kiếm thiết bị, NCR, Issue, Model mới...`
                : isKo
                  ? '벤더, 설비 코드(CNC-KTC-014), NCR, 이슈(I-003), 신모델 검색...'
                  : 'Tìm kiếm Vendor, mã máy (CNC-KTC-014), NCR, Issue (I-003), Model mới...'
            }
            className="flex-1 text-sm bg-transparent focus:outline-none text-[#14181F]"
          />
          <button type="button" onClick={onClose} className="text-[#475569] hover:text-[#14181F] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="max-h-96 overflow-y-auto divide-y divide-[#E5DEC9]">
          {!query.trim() ? (
            <div className="p-5 text-xs text-[#64748B] flex flex-wrap items-center gap-2">
              <span>{isKo ? '추천 검색어:' : 'Gợi ý tìm kiếm:'}</span>
              {suggestionChips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setQuery(chip)}
                  className="px-2 py-0.5 bg-white border border-[#D4CCB8] hover:border-[#0B192C] font-bold text-[#14181F] cursor-pointer"
                >
                  {chip}
                </button>
              ))}
            </div>
          ) : results.length === 0 ? (
            <div className="p-5 text-xs text-[#64748B]">
              {isKo ? `"${query}"에 대한 검색 결과가 없습니다.` : `Không tìm thấy dữ liệu khớp với "${query}".`}
            </div>
          ) : (
            results.map((r, idx) => (
              <button
                key={idx}
                type="button"
                onClick={r.onSelect}
                className="w-full px-4 py-3 text-left hover:bg-[#EFE9DA] flex items-center justify-between gap-3 cursor-pointer"
              >
                <div>
                  <div className="text-xs font-bold text-[#0B192C] uppercase">{r.type}</div>
                  <div className="text-sm font-semibold text-[#14181F]">{r.title}</div>
                  <div className="text-xs text-[#475569]">{r.subtitle}</div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#475569] shrink-0" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export const NotificationsDrawer: React.FC<{ open: boolean; onClose: () => void }> = ({
  open,
  onClose,
}) => {
  const {
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    setActivePage,
    setSelectedVendorFilter,
    currentUser,
    isVendorLocked,
    language,
  } = usePlatform();
  if (!open) return null;
  const isKo = language === 'ko';
  const lockedVendor =
    isVendorLocked && currentUser.vendorScope !== 'ALL' ? currentUser.vendorScope : null;
  const scopedNotifications = lockedVendor
    ? notifications.filter((n) => n.vendorId === lockedVendor)
    : notifications;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex justify-end" onClick={onClose}>
      <div
        className="bg-[#FAF7F0] w-full max-w-md h-full border-l-2 border-[#14181F] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#0B192C] text-white px-4 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4" />
            <span className="text-sm font-bold uppercase tracking-wider">
              {isKo ? '운영 알림 센터' : 'Thông báo điều hành'}
              {lockedVendor ? ` (${lockedVendor})` : ''}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="text-xs text-[#CBD5E1] hover:text-white underline cursor-pointer"
            >
              {isKo ? '모두 읽음' : 'Đọc tất cả'}
            </button>
            <button type="button" onClick={onClose} className="text-[#CBD5E1] hover:text-white cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto divide-y divide-[#D4CCB8]">
          {scopedNotifications.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#64748B]">
              {isKo
                ? `${lockedVendor || '현재'} 범위에 새 알림이 없습니다.`
                : `Chưa có thông báo điều hành mới trong phạm vi ${lockedVendor || 'hệ thống'}.`}
            </div>
          ) : (
            scopedNotifications.map((raw) => {
              const n = trNotification(raw, language);
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    markNotificationRead(n.id);
                    if (!lockedVendor) {
                      setSelectedVendorFilter(n.vendorId);
                    }
                    setActivePage(n.targetPage);
                    onClose();
                  }}
                  className={`w-full text-left p-4 hover:bg-[#EFE9DA] transition-colors cursor-pointer ${
                    n.read ? 'opacity-75' : 'bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[11px] font-bold uppercase text-[#0B192C]">
                      {n.vendorId} · {DEPT_LABELS_I18N[language][n.department]}
                    </span>
                    <SeverityStamp severity={n.severity} />
                  </div>
                  <div className="text-sm font-semibold text-[#14181F]">{n.title}</div>
                  <div className="text-[11px] text-[#64748B] mt-1">
                    {n.timestamp} · {n.read ? (isKo ? '읽음' : 'Đã đọc') : isKo ? '안 읽음' : 'Chưa đọc'}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export const ProfileAndRbacModal: React.FC<{ open: boolean; onClose: () => void }> = ({
  open,
  onClose,
}) => {
  const {
    currentUser,
    users,
    vendors,
    switchUser,
    auditLogs,
    isVendorLocked,
    language,
    authStatus,
    isAuthenticatedSession,
    authError,
    claimAdminPassword,
    loginWithPassword,
    provisionUserPassword,
    createDynamicUser,
    toggleUserActive,
    changeOwnPassword,
    setStrictLoginGate,
    logoutSession,
  } = usePlatform();

  const [claimPw, setClaimPw] = useState('');
  const [loginUserId, setLoginUserId] = useState('u-admin');
  const [loginPw, setLoginPw] = useState('');
  const [provUserId, setProvUserId] = useState('u-khv');
  const [provPw, setProvPw] = useState('');
  const [curPw, setCurPw] = useState('');
  const [newOwnPw, setNewOwnPw] = useState('');
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserTier, setNewUserTier] = useState<'Vendor Manager' | 'Line/QA Clerk' | 'Department Lead'>('Vendor Manager');
  const [newUserVendor, setNewUserVendor] = useState<VendorId>('KHV');
  const [newUserDept, setNewUserDept] = useState('Production');
  const [newUserPw, setNewUserPw] = useState('');
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [roleTab, setRoleTab] = useState<'all' | 'group' | 'managers' | 'clerks'>('all');

  if (!open) return null;
  const isKo = language === 'ko';

  const groupUsers = users.filter((u) => u.vendorScope === 'ALL');
  const vendorManagers = users.filter((u) => u.role.startsWith('Vendor Manager'));
  const lineClerks = users.filter((u) => u.role.startsWith('Line/QA Clerk'));
  const displayedUsers =
    roleTab === 'group'
      ? groupUsers
      : roleTab === 'managers'
        ? vendorManagers
        : roleTab === 'clerks'
          ? lineClerks
          : users;

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const ok = await claimAdminPassword(claimPw);
    setBusy(false);
    if (ok) {
      setClaimPw('');
      setAuthNotice(
        isKo
          ? '서버 관리자 비밀번호가 설정되었고 안전 세션 토큰이 발급되었습니다.'
          : 'Đã kích hoạt mật khẩu Admin trên Server và cấp phiên làm việc bảo mật!'
      );
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const ok = await loginWithPassword(loginUserId, loginPw);
    setBusy(false);
    if (ok) {
      setLoginPw('');
      setAuthNotice(
        isKo ? '인증 성공! 서버 RBAC 세션이 활성화되었습니다.' : 'Đăng nhập thành công! Phiên Server RBAC đã kích hoạt.'
      );
    }
  };

  const handleProvision = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const ok = await provisionUserPassword(provUserId, provPw);
    setBusy(false);
    if (ok) {
      setProvPw('');
      setAuthNotice(
        isKo
          ? `${provUserId} 계정의 비밀번호가 설정되었습니다.`
          : `Đã cấp mật khẩu truy cập Server cho tài khoản ${provUserId}.`
      );
    }
  };

  const handleChangeOwnPw = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const ok = await changeOwnPassword(curPw, newOwnPw);
    setBusy(false);
    if (ok) {
      setCurPw('');
      setNewOwnPw('');
      setAuthNotice(
        isKo ? '비밀번호가 변경되었습니다.' : 'Đã đổi mật khẩu cá nhân thành công!'
      );
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const created = await createDynamicUser({
      name: newUserName.trim(),
      email: newUserEmail.trim(),
      tier: newUserTier,
      vendorId: newUserVendor,
      departmentScope: newUserDept,
      password: newUserPw,
    });
    setBusy(false);
    if (created) {
      setNewUserName('');
      setNewUserEmail('');
      setNewUserPw('');
      setAuthNotice(
        isKo
          ? `신규 계정 ${created.name} (${created.vendorScope}) 생성 완료!`
          : `Đã tạo tài khoản mới ${created.name} (${created.vendorScope})!`
      );
    }
  };

  const canExportAudit = !currentUser.role.startsWith('Line/QA Clerk');
  const scopedAuditLogs =
    isVendorLocked && currentUser.vendorScope !== 'ALL'
      ? auditLogs.filter(
          (l) =>
            l.target.includes(currentUser.vendorScope) ||
            l.action.includes(currentUser.vendorScope) ||
            l.role.includes(currentUser.vendorScope) ||
            l.user === currentUser.name
        )
      : auditLogs;

  const exportAuditLogsCsv = () => {
    if (!canExportAudit) return;
    const header = ['Timestamp', 'User', 'Role', 'Action', 'Target'].join(',');
    const lines = scopedAuditLogs.map((l) =>
      [
        `"${l.timestamp.replace(/"/g, '""')}"`,
        `"${l.user.replace(/"/g, '""')}"`,
        `"${l.role.replace(/"/g, '""')}"`,
        `"${l.action.replace(/"/g, '""')}"`,
        `"${l.target.replace(/"/g, '""')}"`,
      ].join(',')
    );
    const csv = '\uFEFF' + [header, ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `VENDOR_360_AUDIT_LOGS_${currentUser.vendorScope}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#0B192C] text-white px-5 py-3 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-2 text-sm font-bold">
            <Shield className="w-4 h-4" />
            <span>
              {isKo
                ? '사용자 인증, 서버 RBAC 권한 제어 및 감사 로그'
                : 'Xác thực Bảo mật, Phân quyền Server (RBAC) & Audit Logs'}
            </span>
          </div>
          <button type="button" onClick={onClose} className="text-[#CBD5E1] hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 text-xs">
          {/* Current Account Summary */}
          <div className="bg-white border border-[#D4CCB8] p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold uppercase tracking-wider text-[#475569]">
                {isKo ? '현재 활성 계정' : 'Tài khoản đang hoạt động'}
              </span>
              <span
                className={`px-2 py-0.5 text-[10px] font-bold uppercase ${
                  isAuthenticatedSession
                    ? 'bg-[#DCFCE7] text-[#15803D]'
                    : authStatus.authConfigured
                      ? 'bg-[#FEF3C7] text-[#B45309]'
                      : 'bg-[#E2E8F0] text-[#334155]'
                }`}
              >
                {isAuthenticatedSession
                  ? isKo
                    ? '서버 토큰 인증됨'
                    : 'Phiên xác thực Server'
                  : authStatus.authConfigured
                    ? isKo
                      ? '읽기 전용 (로그인 필요)'
                      : 'Chưa đăng nhập Server'
                    : isKo
                      ? '미리보기 모드 (최초 설정 대기)'
                      : 'Preview Mode (Chưa khóa mật khẩu)'}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-base font-bold text-[#14181F]">{currentUser.name}</div>
                <div className="text-xs text-[#475569]">{currentUser.email}</div>
              </div>
              <div className="text-xs font-mono-data bg-[#F2EDE1] border border-[#D4CCB8] px-3 py-1.5">
                {isKo ? '권한 범위:' : 'Phạm vi:'} Vendor <strong>{currentUser.vendorScope}</strong> · Dept{' '}
                <strong>{currentUser.departmentScope}</strong>
              </div>
            </div>
            {isVendorLocked && (
              <div className="bg-[#FEF3C7] border border-[#D97706] px-3 py-2 text-xs text-[#92400E] flex items-center gap-2">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {isKo
                    ? `엄격한 벤더 격리 활성화: 본 계정은 ${currentUser.vendorScope} 데이터만 조회/수정할 수 있습니다.`
                    : `Cách ly dữ liệu nghiêm ngặt (RBAC Lock): Bộ lọc Vendor bị khóa cố định vào ${currentUser.vendorScope}.`}
                </span>
              </div>
            )}
            <div className="flex flex-wrap gap-1.5 pt-1 text-[10px] font-mono-data">
              {[
                { label: isKo ? '신규 등록' : 'Tạo mới', ok: currentUser.canCreate },
                { label: isKo ? '데이터 수정' : 'Cập nhật', ok: currentUser.canEdit },
                { label: isKo ? '삭제 권한' : 'Xóa hồ sơ', ok: currentUser.canDelete },
                { label: isKo ? 'AI 실행 승인' : 'Duyệt AI', ok: currentUser.canApproveAI },
                {
                  label: isKo ? '즉시 발행' : 'Đăng tin trực tiếp',
                  ok: currentUser.vendorScope === 'ALL' && currentUser.canCreate,
                },
              ].map((perm) => (
                <span
                  key={perm.label}
                  className={`px-2 py-0.5 border font-semibold ${
                    perm.ok
                      ? 'bg-[#DCFCE7] border-[#BBF7D0] text-[#15803D]'
                      : 'bg-[#F8FAFC] border-[#CBD5E1] text-[#64748B]'
                  }`}
                >
                  {perm.ok ? '✓' : '✕'} {perm.label}
                </span>
              ))}
            </div>
          </div>

          {/* Server Auth Claim / Login / Provisioning */}
          <div className="bg-white border border-[#D4CCB8] p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-[#E5DEC9] pb-2">
              <div className="flex items-center gap-2 font-bold uppercase tracking-wider text-[#0B192C]">
                <KeyRound className="w-4 h-4" />
                <span>
                  {isKo ? '서버 세션 인증 및 비밀번호 관리' : 'Xác thực Phiên Server & Mật khẩu RBAC'}
                </span>
              </div>
              {isAuthenticatedSession && (
                <button
                  type="button"
                  onClick={() => {
                    logoutSession();
                    setAuthNotice(isKo ? '로그아웃되었습니다.' : 'Đã đăng xuất khỏi phiên Server.');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#F2EDE1] border border-[#D4CCB8] hover:border-[#B91C1C] font-semibold text-[#14181F] cursor-pointer"
                >
                  <LogOut className="w-3 h-3" />
                  {isKo ? '로그아웃' : 'Đăng xuất'}
                </button>
              )}
            </div>

            {!authStatus.authConfigured ? (
              <form onSubmit={handleClaim} className="space-y-2.5">
                <p className="text-[#475569]">
                  {isKo
                    ? '외부 공유 전에 최초 관리자 비밀번호를 설정하거나 환경 변수(ADMIN_ACCESS_PASSCODE)를 지정하여 서버 쓰기 및 벤더 격리를 잠그세요.'
                    : 'Để bảo vệ ghi dữ liệu lên Server trước khi chia sẻ cho các nhà máy, hãy đặt Mật khẩu Quản trị lần đầu (tối thiểu 6 ký tự) hoặc cấu hình biến ADMIN_ACCESS_PASSCODE.'}
                </p>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={claimPw}
                    onChange={(e) => setClaimPw(e.target.value)}
                    placeholder={isKo ? '새 관리자 비밀번호 (6자 이상)' : 'Nhập mật khẩu Admin lần đầu (≥ 6 ký tự)'}
                    className="flex-1 min-w-[200px] border border-[#D4CCB8] bg-[#FAF7F0] px-3 py-1.5"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="px-4 py-1.5 bg-[#B91C1C] text-white font-bold hover:bg-[#991B1B] cursor-pointer"
                  >
                    {isKo ? 'Admin 비밀번호 활성화' : 'Kích hoạt khóa Admin'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-3">
                <form onSubmit={handleLogin} className="flex flex-wrap items-center gap-2">
                  <select
                    value={loginUserId}
                    onChange={(e) => setLoginUserId(e.target.value)}
                    className="border border-[#D4CCB8] bg-[#FAF7F0] px-2.5 py-1.5 font-semibold"
                  >
                    <optgroup label={isKo ? '그룹 관리자 & 부서장' : 'Group & Phòng ban (4)'}>
                      {groupUsers.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.role} ({u.vendorScope})
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label={isKo ? '7개 벤더 공장장 (Vendor Managers)' : '7 Giám đốc Vendor (7)'}>
                      {vendorManagers.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.role} — {u.name}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label={isKo ? '7개 벤더 현장 입력 (Line/QA Clerks)' : '7 Thư ký Ca / QA Vendor (7)'}>
                      {lineClerks.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.role} — {u.name}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                  <input
                    type="password"
                    required
                    value={loginPw}
                    onChange={(e) => setLoginPw(e.target.value)}
                    placeholder={isKo ? '계정 비밀번호 입력' : 'Mật khẩu tài khoản'}
                    className="flex-1 min-w-[160px] border border-[#D4CCB8] bg-[#FAF7F0] px-3 py-1.5"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="px-3.5 py-1.5 bg-[#0B192C] text-white font-bold hover:bg-[#1E3A5F] cursor-pointer"
                  >
                    {isKo ? '로그인' : 'Đăng nhập Server'}
                  </button>
                </form>

                {isAuthenticatedSession && (
                  <form onSubmit={handleChangeOwnPw} className="pt-2.5 border-t border-[#E5DEC9] space-y-2">
                    <div className="font-bold text-[#334155]">
                      {isKo ? '내 비밀번호 변경' : 'Đổi mật khẩu cá nhân'} ({currentUser.name})
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <input
                        type="password"
                        required
                        value={curPw}
                        onChange={(e) => setCurPw(e.target.value)}
                        placeholder={isKo ? '현재 비밀번호' : 'Mật khẩu hiện tại'}
                        className="flex-1 min-w-[140px] border border-[#D4CCB8] bg-[#FAF7F0] px-2.5 py-1.5"
                      />
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={newOwnPw}
                        onChange={(e) => setNewOwnPw(e.target.value)}
                        placeholder={isKo ? '새 비밀번호 (6자 이상)' : 'Mật khẩu mới (≥ 6 ký tự)'}
                        className="flex-1 min-w-[140px] border border-[#D4CCB8] bg-[#FAF7F0] px-2.5 py-1.5"
                      />
                      <button
                        type="submit"
                        disabled={busy}
                        className="px-3 py-1.5 bg-[#0B192C] text-white font-bold cursor-pointer"
                      >
                        {isKo ? '변경' : 'Đổi mật khẩu'}
                      </button>
                    </div>
                  </form>
                )}

                {isAuthenticatedSession && currentUser.id === 'u-admin' && (
                  <div className="pt-2.5 border-t border-[#E5DEC9] space-y-3">
                    <div className="bg-[#FAF7F0] border border-[#D4CCB8] p-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-bold text-[#0B192C]">
                          {isKo ? '전사 로그인 게이트 (Strict Login Gate)' : 'Bắt buộc Đăng nhập Toàn trang (Enterprise Login Gate)'}
                        </div>
                        <div className="text-[11px] text-[#475569]">
                          {isKo
                            ? '활성화 시 미인증 사용자는 대시보드 열람 전 로그인 화면이 표시됩니다.'
                            : 'Khi bật, người dùng chưa đăng nhập sẽ phải xác thực trước khi xem dữ liệu Dashboard.'}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={async () => {
                          setBusy(true);
                          const ok = await setStrictLoginGate(!authStatus.strictLoginGate);
                          setBusy(false);
                          if (ok) {
                            setAuthNotice(
                              !authStatus.strictLoginGate
                                ? isKo
                                  ? '로그인 게이트가 활성화되었습니다.'
                                  : 'Đã BẬT cổng đăng nhập bắt buộc toàn trang!'
                                : isKo
                                  ? '로그인 게이트가 해제되었습니다.'
                                  : 'Đã TẮT cổng đăng nhập bắt buộc.'
                            );
                          }
                        }}
                        className={`px-3 py-1.5 font-bold cursor-pointer ${
                          authStatus.strictLoginGate
                            ? 'bg-[#B91C1C] text-white'
                            : 'bg-white border border-[#0B192C] text-[#0B192C]'
                        }`}
                      >
                        {authStatus.strictLoginGate
                          ? isKo
                            ? 'ON (게이트 활성)'
                            : 'ĐANG BẬT (Tắt)'
                          : isKo
                            ? 'OFF (활성화)'
                            : 'ĐANG TẮT (Bật Gate)'}
                      </button>
                    </div>

                    <form onSubmit={handleProvision} className="space-y-2">
                      <div className="font-bold text-[#334155]">
                        {isKo ? '관리자 전용: 7개 벤더 및 부서 담당자 비밀번호 발급' : 'Admin cấp mật khẩu cho các tài khoản hiện có:'}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={provUserId}
                          onChange={(e) => setProvUserId(e.target.value)}
                          className="border border-[#D4CCB8] bg-[#FAF7F0] px-2.5 py-1.5"
                        >
                          <optgroup label={isKo ? '부서장' : 'Trưởng bộ phận'}>
                            {groupUsers
                              .filter((u) => u.id !== 'u-admin')
                              .map((u) => (
                                <option key={u.id} value={u.id}>
                                  {u.role} — {authStatus.configuredUserIds.includes(u.id) ? '✓ Đã cấp' : 'Chưa đặt'}
                                </option>
                              ))}
                          </optgroup>
                          <optgroup label={isKo ? '7개 벤더 관리자' : '7 Vendor Managers'}>
                            {vendorManagers.map((u) => (
                              <option key={u.id} value={u.id}>
                                {u.role} ({u.name}) — {authStatus.configuredUserIds.includes(u.id) ? '✓' : 'Chưa đặt'}
                              </option>
                            ))}
                          </optgroup>
                          <optgroup label={isKo ? '7개 벤더 입력 담당자' : '7 Line/QA Clerks'}>
                            {lineClerks.map((u) => (
                              <option key={u.id} value={u.id}>
                                {u.role} ({u.name}) — {authStatus.configuredUserIds.includes(u.id) ? '✓' : 'Chưa đặt'}
                              </option>
                            ))}
                          </optgroup>
                        </select>
                        <input
                          type="password"
                          required
                          minLength={6}
                          value={provPw}
                          onChange={(e) => setProvPw(e.target.value)}
                          placeholder={isKo ? '새 비밀번호 (6자 이상)' : 'Mật khẩu mới (≥ 6 ký tự)'}
                          className="flex-1 min-w-[160px] border border-[#D4CCB8] bg-[#FAF7F0] px-3 py-1.5"
                        />
                        <button
                          type="submit"
                          disabled={busy}
                          className="px-3 py-1.5 bg-[#15803D] text-white font-bold cursor-pointer"
                        >
                          {isKo ? '비밀번호 저장' : 'Cấp mật khẩu'}
                        </button>
                      </div>
                    </form>

                    <form onSubmit={handleCreateUser} className="pt-2 border-t border-[#E5DEC9] space-y-2">
                      <div className="flex items-center gap-1.5 font-bold text-[#0B192C]">
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>
                          {isKo ? '신규 직원 계정 추가 생성 (동적 RBAC)' : 'Tạo tài khoản nhân sự mới (Động cho 7 Vendor)'}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        <input
                          type="text"
                          required
                          value={newUserName}
                          onChange={(e) => setNewUserName(e.target.value)}
                          placeholder={isKo ? '성명 (예: 박민수)' : 'Họ tên (VD: Trần Văn Nam)'}
                          className="border border-[#D4CCB8] bg-[#FAF7F0] px-2.5 py-1.5"
                        />
                        <input
                          type="email"
                          required
                          value={newUserEmail}
                          onChange={(e) => setNewUserEmail(e.target.value)}
                          placeholder="email@vendor.vn"
                          className="border border-[#D4CCB8] bg-[#FAF7F0] px-2.5 py-1.5"
                        />
                        <select
                          value={newUserTier}
                          onChange={(e) =>
                            setNewUserTier(
                              e.target.value as 'Vendor Manager' | 'Line/QA Clerk' | 'Department Lead'
                            )
                          }
                          className="border border-[#D4CCB8] bg-[#FAF7F0] px-2 py-1.5 font-semibold"
                        >
                          <option value="Vendor Manager">Vendor Manager</option>
                          <option value="Line/QA Clerk">Line/QA Clerk</option>
                          <option value="Department Lead">Department Lead (Group)</option>
                        </select>
                        <select
                          value={newUserVendor}
                          onChange={(e) => setNewUserVendor(e.target.value as VendorId)}
                          disabled={newUserTier === 'Department Lead'}
                          className="border border-[#D4CCB8] bg-[#FAF7F0] px-2 py-1.5 font-semibold disabled:opacity-50"
                        >
                          {vendors.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.id}
                            </option>
                          ))}
                        </select>
                        <select
                          value={newUserDept}
                          onChange={(e) => setNewUserDept(e.target.value)}
                          className="border border-[#D4CCB8] bg-[#FAF7F0] px-2 py-1.5"
                        >
                          <option value="ALL">ALL Depts</option>
                          <option value="Production">Production</option>
                          <option value="EQM">EQM</option>
                          <option value="Quality">Quality</option>
                          <option value="Manpower">Manpower</option>
                          <option value="Material">Material</option>
                          <option value="New Model">New Model</option>
                        </select>
                        <input
                          type="password"
                          required
                          minLength={6}
                          value={newUserPw}
                          onChange={(e) => setNewUserPw(e.target.value)}
                          placeholder={isKo ? '초기 비밀번호 (≥6자)' : 'Mật khẩu (≥ 6 ký tự)'}
                          className="border border-[#D4CCB8] bg-[#FAF7F0] px-2.5 py-1.5"
                        />
                      </div>
                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={busy}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0B192C] text-white font-bold cursor-pointer"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          {isKo ? '신규 계정 생성' : '+ Tạo tài khoản & Cấp quyền'}
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </div>
            )}

            {authError && (
              <div className="bg-[#FEE2E2] border border-[#FCA5A5] text-[#B91C1C] px-3 py-1.5 font-semibold">
                {authError}
              </div>
            )}
            {authNotice && (
              <div className="bg-[#DCFCE7] border border-[#BBF7D0] text-[#15803D] px-3 py-1.5 font-semibold">
                {authNotice}
              </div>
            )}
          </div>

          {/* Demo Role Switcher with Group/Vendor Tabs */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[#475569]">
                {isKo
                  ? `RBAC 역할 전환 (${users.length}개 계정 · 전 7개 벤더)`
                  : `Chuyển đổi vai trò RBAC (${users.length} tài khoản · Đủ 7 Vendor)`}
              </div>
              <div className="flex flex-wrap border border-[#D4CCB8] bg-white text-[11px]">
                {[
                  { id: 'all' as const, label: isKo ? `전체 (${users.length})` : `Tất cả (${users.length})` },
                  { id: 'group' as const, label: isKo ? `그룹/부서 (${groupUsers.length})` : `Group (${groupUsers.length})` },
                  { id: 'managers' as const, label: isKo ? `벤더 관리자 (${vendorManagers.length})` : `Vendor Mgr (${vendorManagers.length})` },
                  { id: 'clerks' as const, label: isKo ? `현장 입력 (${lineClerks.length})` : `Line/QA Clerk (${lineClerks.length})` },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setRoleTab(t.id)}
                    className={`px-2.5 py-1 font-semibold cursor-pointer ${
                      roleTab === t.id ? 'bg-[#0B192C] text-white' : 'text-[#475569] hover:bg-[#FAF7F0]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto pr-1">
              {displayedUsers.map((u) => {
                const isDisabled = u.active === false;
                return (
                  <div
                    key={u.id}
                    onClick={() => {
                      if (!isDisabled) switchUser(u.id);
                    }}
                    className={`p-3 text-left border transition-colors ${
                      isDisabled
                        ? 'bg-[#F8FAFC] text-[#94A3B8] border-[#E2E8F0] cursor-not-allowed'
                        : u.id === currentUser.id
                          ? 'bg-[#0B192C] text-white border-[#0B192C] cursor-pointer'
                          : 'bg-white text-[#14181F] border-[#D4CCB8] hover:border-[#0B192C] cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-bold gap-2">
                      <span className="truncate">{u.role}</span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {isDisabled && (
                          <span className="px-1.5 py-0.5 bg-[#FEE2E2] text-[#B91C1C] text-[9px] uppercase">
                            {isKo ? '잠금' : 'ĐÃ KHÓA'}
                          </span>
                        )}
                        {u.id === currentUser.id && <UserCheck className="w-3.5 h-3.5" />}
                        {isAuthenticatedSession && currentUser.id === 'u-admin' && u.id !== 'u-admin' && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              void toggleUserActive(u.id, isDisabled);
                            }}
                            className={`px-1.5 py-0.5 text-[10px] border cursor-pointer ${
                              isDisabled
                                ? 'bg-[#DCFCE7] border-[#BBF7D0] text-[#15803D]'
                                : 'bg-[#FEE2E2] border-[#FECACA] text-[#B91C1C]'
                            }`}
                          >
                            {isDisabled ? (isKo ? '해제' : 'Mở') : isKo ? '잠금' : 'Khóa'}
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="text-[11px] opacity-80 mt-0.5 truncate">
                      {u.name} · {u.vendorScope} / {u.departmentScope}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[#475569]">
                {isKo ? '감사 로그 (최근 작업 이력)' : 'Audit Logs (Nhật ký thao tác gần nhất)'}
                {isVendorLocked && currentUser.vendorScope !== 'ALL' ? ` · ${currentUser.vendorScope}` : ''}
              </div>
              {canExportAudit && (
                <button
                  type="button"
                  onClick={exportAuditLogsCsv}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-[#0B192C] text-[#0B192C] text-[11px] font-bold hover:bg-[#F2EDE1] cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  {isKo ? 'CSV 내보내기' : 'Xuất CSV Audit'}
                </button>
              )}
            </div>
            <div className="bg-white border border-[#D4CCB8] divide-y divide-[#E5DEC9] max-h-48 overflow-y-auto">
              {scopedAuditLogs.length === 0 ? (
                <div className="px-3 py-4 text-center text-xs text-[#64748B]">
                  {isKo ? '현재 범위 내 감사 로그가 없습니다.' : 'Chưa có nhật ký thao tác trong phạm vi tài khoản.'}
                </div>
              ) : (
                scopedAuditLogs.map((log) => (
                  <div key={log.id} className="px-3 py-2 text-xs flex items-center justify-between gap-3">
                    <div>
                      <span className="font-semibold text-[#14181F]">{log.action}</span>
                      <span className="text-[#64748B] ml-2">({log.target})</span>
                    </div>
                    <div className="text-right text-[11px] text-[#475569] font-mono-data shrink-0">
                      {log.user} · {log.timestamp}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const SettingsModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onOpenCsvImport?: () => void;
}> = ({ open, onClose, onOpenCsvImport }) => {
  const {
    currentUser,
    isVendorLocked,
    resetDemoData,
    language,
    setLanguage,
    syncStatus,
    lastSyncedAt,
    sseConnected,
    integrationStatus,
    refreshIntegrationStatus,
    runCronDigestNow,
    updateCronSchedule,
    syncFromServer,
    pushToServer,
    alertChannels,
    updateAlertChannels,
    dispatchLogs,
    dispatchOutboundAlert,
  } = usePlatform();
  const [resetDone, setResetDone] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [dispatchBusy, setDispatchBusy] = useState(false);
  const [cronBusy, setCronBusy] = useState(false);
  const [cronEnabled, setCronEnabled] = useState(true);
  const [cronTime, setCronTime] = useState('07:30');

  useEffect(() => {
    if (open) {
      void refreshIntegrationStatus();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (integrationStatus?.cron) {
      setCronEnabled(integrationStatus.cron.enabled);
      setCronTime(integrationStatus.cron.time);
    }
  }, [integrationStatus]);

  if (!open) return null;
  const isKo = language === 'ko';
  const canAdminSystem = currentUser.role === 'Central Group Admin';
  const canConfigureGroupChannels =
    canAdminSystem || (currentUser.vendorScope === 'ALL' && currentUser.canApproveAI);
  const canDispatchOutbound = currentUser.canCreate && currentUser.canEdit;
  const scopedDispatchLogs =
    isVendorLocked && currentUser.vendorScope !== 'ALL'
      ? dispatchLogs.filter((d) => d.targetVendor === currentUser.vendorScope)
      : dispatchLogs;

  const handlePull = async () => {
    const ok = await syncFromServer();
    setSyncNotice(
      ok
        ? isKo
          ? '서버에서 최신 워크스페이스 상태를 동기화했습니다.'
          : 'Đã kéo dữ liệu đồng bộ mới nhất từ Server!'
        : isKo
          ? '서버에 아직 저장된 상태가 없거나 오프라인입니다.'
          : 'Không thể đồng bộ từ Server lúc này.'
    );
    setTimeout(() => setSyncNotice(null), 3000);
  };

  const handlePush = async () => {
    const ok = await pushToServer();
    setSyncNotice(
      ok
        ? isKo
          ? '현재 워크스페이스를 서버에 저장하고 SSE로 전파했습니다.'
          : 'Đã đẩy trạng thái lên Server và phát đồng bộ SSE tới các thiết bị khác!'
        : isKo
          ? '서버 저장에 실패했습니다 (인증 필요 여부 확인).'
          : 'Đẩy dữ liệu lên Server thất bại (kiểm tra đăng nhập RBAC nếu đã khóa).'
    );
    setTimeout(() => setSyncNotice(null), 3000);
  };

  const handleTestDispatch = async () => {
    if (!canDispatchOutbound) return;
    setDispatchBusy(true);
    const channel = alertChannels.webhookUrl.trim() ? 'Webhook' : 'Email Digest';
    const targetVendor =
      currentUser.vendorScope !== 'ALL' ? currentUser.vendorScope : 'ALL';
    await dispatchOutboundAlert(
      channel,
      `VENDOR DAILY Executive Digest (${alertChannels.dailyDigestTime})`,
      targetVendor,
      `Snapshot synchronized (${targetVendor}).`
    );
    setDispatchBusy(false);
  };

  const handleRunCronNow = async () => {
    if (!canConfigureGroupChannels) return;
    setCronBusy(true);
    const detail = await runCronDigestNow();
    setCronBusy(false);
    setSyncNotice(
      detail
        ? isKo
          ? `07:30 크론 다이제스트 즉시 실행 완료: ${detail}`
          : `Đã chạy ngay bản tin Cron Digest: ${detail}`
        : isKo
          ? '크론 실행 권한이 없거나 실패했습니다.'
          : 'Không thể chạy Cron Digest lúc này (yêu cầu quyền Group).'
    );
    setTimeout(() => setSyncNotice(null), 4000);
  };

  const handleSaveCron = async () => {
    if (!canAdminSystem) return;
    setCronBusy(true);
    const ok = await updateCronSchedule(cronEnabled, cronTime);
    setCronBusy(false);
    setSyncNotice(
      ok
        ? isKo
          ? `서버 스케줄(${cronTime} Asia/Ho_Chi_Minh) 저장 완료.`
          : `Đã lưu lịch tự động (${cronTime} giờ VN) trên Server.`
        : isKo
          ? '스케줄 저장 실패.'
          : 'Lưu lịch tự động thất bại (yêu cầu Central Group Admin).'
    );
    setTimeout(() => setSyncNotice(null), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#0B192C] text-white px-5 py-3 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-2 text-sm font-bold">
            <Database className="w-4 h-4" />
            <span>
              {isKo
                ? '시스템 설정 · 실시간 SSE · Excel 가져오기 · 07:30 크론'
                : 'Cấu hình Hệ thống, SSE Thời gian thực, Excel Import & Cron 07:30'}
            </span>
          </div>
          <button type="button" onClick={onClose} className="text-[#CBD5E1] hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          {/* Language Switch */}
          <div className="bg-white border border-[#D4CCB8] p-4 flex items-center justify-between">
            <div>
              <div className="font-bold text-[#14181F]">
                {isKo ? '표시 언어 (Language)' : 'Ngôn ngữ hiển thị (Language)'}
              </div>
              <div className="text-[#64748B]">
                {isKo ? '베트남어 및 한국어 실시간 전환' : 'Chuyển đổi nhanh Tiếng Việt / 한국어'}
              </div>
            </div>
            <div className="flex border border-[#D4CCB8]">
              <button
                type="button"
                onClick={() => setLanguage('vi')}
                className={`px-3 py-1.5 font-bold cursor-pointer ${
                  language === 'vi' ? 'bg-[#0B192C] text-white' : 'bg-[#FAF7F0]'
                }`}
              >
                Tiếng Việt
              </button>
              <button
                type="button"
                onClick={() => setLanguage('ko')}
                className={`px-3 py-1.5 font-bold cursor-pointer ${
                  language === 'ko' ? 'bg-[#0B192C] text-white' : 'bg-[#FAF7F0]'
                }`}
              >
                한국어
              </button>
            </div>
          </div>

          {/* Multi-User SSE Sync & Excel/CSV Importer */}
          <div className="bg-white border border-[#D4CCB8] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5DEC9] pb-2">
              <div className="flex items-center gap-2 font-bold uppercase tracking-wider text-[#0B192C]">
                <Cloud className="w-4 h-4" />
                <span>
                  {isKo ? '실시간 SSE 기기 동기화 & Excel/CSV 가져오기' : 'Đồng bộ Đa thiết bị SSE & Nhập Excel (.xlsx) / CSV'}
                </span>
              </div>
              <div className="flex items-center gap-2 font-mono-data text-[11px]">
                <span className={`inline-flex items-center gap-1 font-bold ${sseConnected ? 'text-[#15803D]' : 'text-[#B45309]'}`}>
                  <Radio className="w-3 h-3" />
                  SSE {sseConnected ? 'LIVE' : 'RECONNECT'}
                  {integrationStatus ? ` (${integrationStatus.connectedSseClients})` : ''}
                </span>
                <span className="text-[#64748B]">
                  · {syncStatus.toUpperCase()} {lastSyncedAt ? lastSyncedAt.slice(11, 19) : ''}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handlePull}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0B192C] text-white font-semibold hover:bg-[#1E3A5F] cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {isKo ? '서버에서 가져오기' : 'Kéo dữ liệu từ Server'}
              </button>
              <button
                type="button"
                disabled={!currentUser.canEdit}
                onClick={handlePush}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#0B192C] bg-white text-[#0B192C] font-semibold hover:bg-[#F2EDE1] disabled:opacity-40 cursor-pointer"
              >
                <Cloud className="w-3.5 h-3.5" />
                {isKo ? '서버에 저장 & SSE 전파' : 'Đẩy lên Server & Phát SSE'}
              </button>
              {onOpenCsvImport && currentUser.canEdit && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenCsvImport();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#15803D] text-white font-bold hover:bg-[#166534] cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  {isKo ? '6부문 Excel(.xlsx)/CSV 가져오기' : 'Nhập Excel (.xlsx) / CSV 6 bộ phận'}
                </button>
              )}
            </div>
            {syncNotice && (
              <div className="bg-[#DCFCE7] border border-[#BBF7D0] text-[#15803D] px-3 py-1.5 font-semibold">
                {syncNotice}
              </div>
            )}
          </div>

          {/* 07:30 Server Cron Scheduler & Live Connector Status */}
          <div className="bg-white border border-[#D4CCB8] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5DEC9] pb-2">
              <div className="flex items-center gap-2 font-bold uppercase tracking-wider text-[#0B192C]">
                <Clock className="w-4 h-4" />
                <span>
                  {isKo ? '07:30 서버 자동 브리핑 크론 & 커넥터 상태' : 'Lập lịch Server Cron 07:30 & Trạng thái Kết nối Thật'}
                </span>
              </div>
              {canConfigureGroupChannels ? (
                <button
                  type="button"
                  disabled={cronBusy}
                  onClick={handleRunCronNow}
                  className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#B91C1C] text-white font-bold hover:bg-[#991B1B] cursor-pointer"
                >
                  <Send className="w-3 h-3" />
                  {isKo ? '지금 Cron Digest 실행' : 'Chạy Cron Digest ngay'}
                </button>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#64748B]">
                  <Lock className="w-3 h-3" />
                  {isKo ? '그룹 관리자 전용' : 'Chỉ Group Admin / Lead'}
                </span>
              )}
            </div>

            {integrationStatus && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                {[
                  { name: 'Gemini AI', ok: integrationStatus.geminiConfigured },
                  { name: 'SMTP Email', ok: integrationStatus.smtpConfigured },
                  { name: 'Zalo OA API', ok: integrationStatus.zaloConfigured },
                  { name: 'KakaoWork Bot', ok: integrationStatus.kakaoConfigured },
                ].map((c) => (
                  <div
                    key={c.name}
                    className={`p-2 border ${
                      c.ok ? 'bg-[#DCFCE7] border-[#BBF7D0] text-[#15803D]' : 'bg-[#FAF7F0] border-[#D4CCB8] text-[#475569]'
                    }`}
                  >
                    <div className="font-bold">{c.name}</div>
                    <div className="text-[10px] font-mono-data">
                      {c.ok ? (isKo ? '실제 API 연결됨' : 'Kết nối thật (.env)') : isKo ? '모의 전송 (.env 필요)' : 'Simulated (cần Secret)'}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 bg-[#FAF7F0] border border-[#E5DEC9] p-2.5">
              <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  disabled={!canAdminSystem}
                  checked={cronEnabled}
                  onChange={(e) => setCronEnabled(e.target.checked)}
                  className="accent-[#0B192C] disabled:opacity-50"
                />
                <span>{isKo ? '매일 자동 브리핑 (Asia/Ho_Chi_Minh)' : 'Bật Cron tự động mỗi sáng (Giờ VN)'}</span>
              </label>
              <input
                type="time"
                disabled={!canAdminSystem}
                value={cronTime}
                onChange={(e) => setCronTime(e.target.value)}
                className="border border-[#D4CCB8] bg-white px-2 py-1 font-mono-data disabled:opacity-50"
              />
              {canAdminSystem && (
                <button
                  type="button"
                  disabled={cronBusy}
                  onClick={handleSaveCron}
                  className="px-3 py-1 bg-[#0B192C] text-white font-semibold hover:bg-[#1E3A5F] cursor-pointer"
                >
                  {isKo ? 'Cron 일정 저장' : 'Lưu lịch Cron'}
                </button>
              )}
              {integrationStatus?.cron.lastRunAt && (
                <span className="text-[10px] font-mono-data text-[#64748B]">
                  Last: {integrationStatus.cron.lastRunAt.slice(0, 16).replace('T', ' ')}
                </span>
              )}
            </div>
          </div>

          {/* Outbound Alert Channels & Daily Digest */}
          <div className="bg-white border border-[#D4CCB8] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5DEC9] pb-2">
              <span className="font-bold uppercase tracking-wider text-[#0B192C]">
                {isKo ? '외부 알림 채널 & 일일 경영 다이제스트' : 'Kênh Cảnh báo Ra ngoài & Bản tin Sáng (Daily Digest)'}
              </span>
              {canDispatchOutbound && (
                <button
                  type="button"
                  disabled={dispatchBusy}
                  onClick={handleTestDispatch}
                  className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#B91C1C] text-white font-bold hover:bg-[#991B1B] cursor-pointer"
                >
                  <Send className="w-3 h-3" />
                  {dispatchBusy
                    ? isKo
                      ? '발송 중...'
                      : 'Đang gửi...'
                    : isKo
                      ? '테스트 알림 발송'
                      : 'Gửi thử Digest / Webhook'}
                </button>
              )}
            </div>

            {canConfigureGroupChannels ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold mb-1 text-[#334155]">
                      {isKo ? '이메일 수신자 (Email Digest)' : 'Danh sách Email nhận Digest sáng'}
                    </label>
                    <input
                      type="text"
                      value={alertChannels.emailRecipients}
                      onChange={(e) => updateAlertChannels({ emailRecipients: e.target.value })}
                      className="w-full border border-[#D4CCB8] bg-[#FAF7F0] px-2.5 py-1.5 font-mono-data"
                    />
                  </div>
                  <div>
                    <label className="block font-bold mb-1 text-[#334155]">
                      {isKo ? '일일 다이제스트 발송 시각' : 'Giờ phát hành Digest hằng ngày'}
                    </label>
                    <input
                      type="text"
                      value={alertChannels.dailyDigestTime}
                      onChange={(e) => updateAlertChannels({ dailyDigestTime: e.target.value })}
                      className="w-full border border-[#D4CCB8] bg-[#FAF7F0] px-2.5 py-1.5 font-mono-data"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold mb-1 text-[#334155]">
                    Webhook URL (Slack / Teams / Lark / Custom HTTPS)
                  </label>
                  <input
                    type="url"
                    value={alertChannels.webhookUrl}
                    onChange={(e) => updateAlertChannels({ webhookUrl: e.target.value })}
                    placeholder="https://hooks.slack.com/services/..."
                    className="w-full border border-[#D4CCB8] bg-[#FAF7F0] px-2.5 py-1.5 font-mono-data"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={alertChannels.zaloOaEnabled}
                      onChange={(e) => updateAlertChannels({ zaloOaEnabled: e.target.checked })}
                      className="accent-[#0B192C]"
                    />
                    <span>Zalo OA (VN Factory Leads)</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={alertChannels.kakaoWorkEnabled}
                      onChange={(e) => updateAlertChannels({ kakaoWorkEnabled: e.target.checked })}
                      className="accent-[#0B192C]"
                    />
                    <span>KakaoWork (Korea HQ Ops)</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={alertChannels.autoDispatchCritical}
                      onChange={(e) => updateAlertChannels({ autoDispatchCritical: e.target.checked })}
                      className="accent-[#B91C1C]"
                    />
                    <span>{isKo ? '긴급 이슈 발생 시 자동 발송' : 'Tự động gửi khi có sự cố Cao'}</span>
                  </label>
                </div>
              </>
            ) : (
              <div className="bg-[#FAF7F0] border border-[#E5DEC9] px-3 py-2 text-[#475569] flex items-center gap-2">
                <Lock className="w-3.5 h-3.5 shrink-0 text-[#B45309]" />
                <span>
                  {isKo
                    ? '외부 채널(Email/Webhook/Zalo) 설정 변경은 Central Group Admin 및 Group Lead만 가능합니다.'
                    : 'Cấu hình kênh gửi cảnh báo toàn Tập đoàn (Email/Webhook/Zalo/KakaoWork) chỉ dành cho Group Admin / Trưởng bộ phận Group.'}
                </span>
              </div>
            )}

            {/* Dispatch History */}
            <div className="border-t border-[#E5DEC9] pt-2.5">
              <div className="text-[10px] font-bold uppercase text-[#64748B] mb-1.5">
                {isKo
                  ? `최근 발송 이력 (${scopedDispatchLogs.length})`
                  : `Nhật ký gửi cảnh báo gần nhất (${scopedDispatchLogs.length})`}
              </div>
              <div className="max-h-28 overflow-y-auto divide-y divide-[#E5DEC9] border border-[#E5DEC9]">
                {scopedDispatchLogs.length === 0 ? (
                  <div className="px-2.5 py-3 text-center text-[11px] text-[#64748B]">
                    {isKo ? '발송 이력이 없습니다.' : 'Chưa có nhật ký gửi cảnh báo trong phạm vi.'}
                  </div>
                ) : (
                  scopedDispatchLogs.slice(0, 6).map((log) => (
                    <div key={log.id} className="px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px]">
                      <div className="truncate">
                        <span className="font-bold text-[#0B192C]">[{log.channel}]</span>{' '}
                        <span className="text-[#14181F]">{log.title}</span>
                      </div>
                      <div className="shrink-0 font-mono-data text-[#15803D] font-bold">
                        {log.status} · {log.timestamp.slice(-5)}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="bg-[#FEF3C7] border border-[#FDE68A] p-3 text-[#92400E]">
            <strong>DEMO DATA:</strong>{' '}
            {isKo
              ? '표시되는 모든 수치는 UI 검증용 데모 데이터이며 로컬 및 Express 워크스페이스와 동기화됩니다.'
              : 'Toàn bộ số liệu hiển thị là dữ liệu mô phỏng phục vụ kiểm thử, đồng bộ thời gian thực qua SSE & Express Server.'}
          </div>

          <div className="flex items-center justify-between pt-2">
            {canAdminSystem ? (
              <button
                type="button"
                onClick={() => {
                  resetDemoData();
                  setResetDone(true);
                  setTimeout(() => setResetDone(false), 2500);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#B91C1C] text-white font-semibold hover:bg-[#991B1B] cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {isKo ? '기본 DEMO 데이터 초기화' : 'Khôi phục dữ liệu DEMO mặc định'}
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-[11px] text-[#64748B]">
                <Lock className="w-3.5 h-3.5" />
                {isKo ? '데이터 초기화는 Group Admin 전용입니다.' : 'Khôi phục dữ liệu DEMO chỉ dành cho Central Group Admin.'}
              </span>
            )}
            {resetDone && (
              <span className="font-semibold text-[#15803D]">
                {isKo ? '초기화 완료!' : 'Đã khôi phục!'}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
