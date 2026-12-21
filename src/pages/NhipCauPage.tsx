import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  CalendarDays,
  Camera,
  ChevronLeft,
  ChevronRight,
  Download,
  Heart,
  ImagePlus,
  MapPin,
  Megaphone,
  MessageSquare,
  PenLine,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import {
  MagazineArticle,
  MagazineEvent,
  MagazineTabId,
  VendorId,
} from '../types/platform';
import { getVendorCommunityMeta } from '../data/nhipCauData';
import { downloadNhipCauStandaloneHtml } from '../utils/exportNhipCauHtml';
import {
  formatEventDateParts,
  getCategoryAccent,
  getCategoryLabel,
  getNhipCauRole,
  MAGAZINE_CATEGORIES,
  MagazineImage,
  RECOGNITION_CATEGORIES,
} from '../components/nhipcau/NhipCauHelpers';
import { VendorCommunityView } from '../components/nhipcau/VendorCommunityView';
import {
  AddRecognitionModal,
  CreateEventModal,
  GalleryLightboxModal,
  GalleryUploadModal,
  MagazineArticleModal,
  MagazineComposerModal,
  MagazineEventModal,
} from '../components/nhipcau/NhipCauModals';
import { NhipCauStudio } from '../components/nhipcau/NhipCauStudio';

type ExtraView = 'none' | 'gallery' | 'recognition' | 'studio';

export const NhipCauPage: React.FC = () => {
  const {
    vendors,
    currentUser,
    language,
    magazineArticles,
    magazineEvents,
    magazineGallery,
    magazineRecognitions,
    createMagazineArticle,
    updateMagazineArticle,
    transitionMagazineArticle,
    deleteMagazineArticle,
    toggleMagazineReaction,
    addMagazineComment,
    createMagazineEvent,
    toggleEventRegistration,
    addMagazineGalleryItem,
    addMagazineRecognition,
    uploadEvidenceFile,
  } = usePlatform();

  const isKo = language === 'ko';
  const roleInfo = getNhipCauRole(currentUser);

  const [activeTab, setActiveTab] = useState<MagazineTabId>('trang-chu');
  const [extraView, setExtraView] = useState<ExtraView>('none');
  const [selectedVendorId, setSelectedVendorId] = useState<VendorId | null>(null);
  const [newsVendorFilter, setNewsVendorFilter] = useState<VendorId | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);

  // Gallery filters
  const [galVendorFilter, setGalVendorFilter] = useState<VendorId | 'ALL'>('ALL');
  const [galAlbumFilter, setGalAlbumFilter] = useState<string>('ALL');
  const [galEventFilter, setGalEventFilter] = useState<string>('ALL');
  const [lightboxId, setLightboxId] = useState<string | null>(null);

  // Recognition filter
  const [recCategoryFilter, setRecCategoryFilter] = useState<string>('ALL');

  // Carousel state
  const [slideIdx, setSlideIdx] = useState(0);
  const [carouselPaused, setCarouselPaused] = useState(false);

  // Modals
  const [readingArticleId, setReadingArticleId] = useState<string | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState<MagazineArticle | null>(null);
  const [composerVendorPreset, setComposerVendorPreset] = useState<VendorId | 'ALL' | undefined>(undefined);
  const [activeEventId, setActiveEventId] = useState<string | null>(null);
  const [createEventOpen, setCreateEventOpen] = useState(false);
  const [uploadGalleryOpen, setUploadGalleryOpen] = useState(false);
  const [addRecOpen, setAddRecOpen] = useState(false);
  const [exportingHtml, setExportingHtml] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3500);
  };

  const handleExportHtml = async () => {
    if (exportingHtml) return;
    setExportingHtml(true);
    try {
      const filename = await downloadNhipCauStandaloneHtml({
        vendors,
        articles: magazineArticles,
        events: magazineEvents,
        gallery: magazineGallery,
        recognitions: magazineRecognitions,
      });
      notify(
        isKo
          ? `독립 HTML 보고서 다운로드 완료: ${filename}`
          : `Đã xuất file HTML báo cáo độc lập: ${filename}`
      );
    } catch {
      notify(
        isKo
          ? 'HTML 내보내기에 실패했습니다.'
          : 'Không thể xuất file HTML, vui lòng thử lại.'
      );
    } finally {
      setExportingHtml(false);
    }
  };

  const publishedArticles = useMemo(
    () => magazineArticles.filter((a) => a.status === 'PUBLISHED'),
    [magazineArticles]
  );

  const featuredSlides = useMemo(() => {
    const feat = publishedArticles.filter((a) => a.featured);
    return feat.length > 0 ? feat : publishedArticles.slice(0, 3);
  }, [publishedArticles]);

  useEffect(() => {
    if (featuredSlides.length <= 1 || carouselPaused || activeTab !== 'trang-chu' || extraView !== 'none' || selectedVendorId) {
      return;
    }
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % featuredSlides.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [featuredSlides.length, carouselPaused, activeTab, extraView, selectedVendorId]);

  const currentSlide = featuredSlides[slideIdx % Math.max(1, featuredSlides.length)] || null;

  const pendingReviewCount = magazineArticles.filter(
    (a) => a.status === 'SUBMITTED' || a.status === 'REVIEWING'
  ).length;

  const readingArticle = readingArticleId
    ? magazineArticles.find((a) => a.id === readingArticleId) || null
    : null;
  const activeEvent: MagazineEvent | null = activeEventId
    ? magazineEvents.find((ev) => ev.id === activeEventId) || null
    : null;

  const selectedVendorObj = selectedVendorId
    ? vendors.find((v) => v.id === selectedVendorId) || null
    : null;
  const selectedVendorIdx = selectedVendorId
    ? vendors.findIndex((v) => v.id === selectedVendorId)
    : 0;

  // Filtered community news
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const matchesQuery = (text: string) =>
    !normalizedQuery || text.toLowerCase().includes(normalizedQuery);

  const filteredBySearch = useMemo(
    () =>
      publishedArticles.filter(
        (a) =>
          matchesQuery(a.title) ||
          matchesQuery(a.summary) ||
          matchesQuery(a.vendorId) ||
          matchesQuery(a.authorName)
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [publishedArticles, normalizedQuery]
  );

  // Pick 4 signature editorial cards for the homepage row matching reference layout
  const homepageHighlights = [
    publishedArticles.find((a) => a.category === 'guong-mat'),
    publishedArticles.find((a) => a.category === 'vi-cong-dong'),
    publishedArticles.find((a) => a.category === 'van-hoa-an-toan' && !a.featured) ||
      publishedArticles.find((a) => a.category === 'van-hoa-an-toan'),
    publishedArticles.find((a) => a.category === 'khoanh-khac-dep'),
  ].filter((a): a is MagazineArticle => Boolean(a));

  const chiaSeHighlight =
    publishedArticles.find((a) => a.category === 'chia-se-hoc-hoi' && !a.featured) ||
    publishedArticles.find((a) => a.category === 'chia-se-hoc-hoi') ||
    null;

  const vendorNewsItems = publishedArticles.filter((a) =>
    newsVendorFilter === 'ALL' ? true : a.vendorId === newsVendorFilter
  );

  const spotlightRecognition =
    magazineRecognitions.find((r) => r.isSpotlight) || magazineRecognitions[0] || null;

  // Gallery derived albums & filtered list
  const galleryAlbums = useMemo(
    () => Array.from(new Set(magazineGallery.map((g) => g.albumName))),
    [magazineGallery]
  );
  const filteredGallery = useMemo(
    () =>
      magazineGallery.filter((g) => {
        if (galVendorFilter !== 'ALL' && g.vendorId !== galVendorFilter) return false;
        if (galAlbumFilter !== 'ALL' && g.albumName !== galAlbumFilter) return false;
        if (galEventFilter !== 'ALL' && g.eventId !== galEventFilter) return false;
        if (normalizedQuery && !matchesQuery(g.caption) && !matchesQuery(g.albumName)) return false;
        return true;
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [magazineGallery, galVendorFilter, galAlbumFilter, galEventFilter, normalizedQuery]
  );

  const handleSelectTab = (tab: MagazineTabId) => {
    setActiveTab(tab);
    setExtraView('none');
    setSelectedVendorId(null);
  };

  const handleOpenVendorChannel = (vendorId: VendorId) => {
    setSelectedVendorId(vendorId);
    setExtraView('none');
  };

  const openComposer = (presetVendor?: VendorId | 'ALL', editArt?: MagazineArticle | null) => {
    setEditingArticle(editArt || null);
    setComposerVendorPreset(presetVendor);
    setComposerOpen(true);
  };

  const categoryArticles =
    activeTab === 'trang-chu'
      ? filteredBySearch
      : filteredBySearch.filter((a) => a.category === activeTab);

  return (
    <div className="space-y-5">
      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-[60] bg-[#0B192C] text-white border border-[#D97706] px-4 py-2.5 text-xs font-semibold shadow-xl"
        >
          {toast}
        </div>
      )}

      {/* =================================================================== */}
      {/* A. MAGAZINE MASTHEAD (Industrial skyline SVG + Serif Title)         */}
      {/* =================================================================== */}
      <header className="relative overflow-hidden border border-[#D4CCB8] bg-gradient-to-b from-[#EEF4FA] via-[#FAF7F0] to-[#F7F1E3] px-4 sm:px-7 py-5 sm:py-6">
        {/* Crisp decorative inline SVG industrial factory skyline backdrop */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1200 180"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-28 w-full opacity-[0.13] text-[#1E3A5F]"
        >
          <path
            fill="currentColor"
            d="M0,180 L0,130 L45,130 L45,110 L90,110 L90,130 L130,130 L130,85 L150,85 L150,60 L165,60 L165,85 L210,85 L210,120 L260,95 L260,120 L310,95 L310,120 L360,95 L360,180 Z"
          />
          <path
            fill="currentColor"
            d="M840,180 L840,115 L895,115 L895,90 L940,115 L985,90 L1030,115 L1030,72 L1052,72 L1052,48 L1068,48 L1068,72 L1115,72 L1115,105 L1160,105 L1160,125 L1200,125 L1200,180 Z"
          />
        </svg>

        <div className="relative flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Left Identity */}
          <div className="text-center md:text-left shrink-0 space-y-1">
            <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#0B192C]">
              Outsourcing Group Vietnam
            </div>
            <div className="font-serif-editorial italic text-sm font-semibold text-[#1E3A8A]">
              {isKo ? '함께 더 멀리 나아갑니다' : 'Cùng nhau vươn xa hơn!'}
            </div>
          </div>

          {/* Center Masthead Wordmark */}
          <div className="text-center space-y-1.5">
            <h1 className="editorial-headline text-3xl sm:text-5xl font-black tracking-tight leading-none">
              <span className="text-[#0B192C]">NHỊP CẦU </span>
              <span className="text-[#C2410C]">OUTSOURCING</span>
            </h1>
            <div className="flex items-center justify-center gap-3 text-[11px] sm:text-xs font-bold tracking-[0.2em] uppercase text-[#334155]">
              <span className="hidden sm:inline-block h-px w-10 bg-[#0B192C]" />
              <span>
                {isKo
                  ? '사람을 잇고 · 가치를 확산하다'
                  : 'KẾT NỐI CON NGƯỜI – LAN TỎA GIÁ TRỊ'}
              </span>
              <span className="hidden sm:inline-block h-px w-10 bg-[#0B192C]" />
            </div>
          </div>

          {/* Right Edition & Slogan */}
          <div className="text-center md:text-right shrink-0 space-y-1 text-[11px]">
            <div className="font-mono-data font-bold text-[#0B192C]">
              Số 12 · Tháng 12/2026
            </div>
            <div className="font-serif-editorial italic text-sm font-bold text-[#1E3A8A]">
              One Team – One Family
            </div>
            <div className="text-[10px] font-mono-data text-[#B45309] font-bold">
              DEMO DATA · {vendors.length} VENDORS
            </div>
          </div>
        </div>
      </header>

      {/* =================================================================== */}
      {/* B. MAGAZINE CATEGORY NAVIGATION (9 categories + Studio + Search)    */}
      {/* =================================================================== */}
      <div className="bg-white border border-[#D4CCB8] px-2 py-1.5 flex flex-col lg:flex-row lg:items-center justify-between gap-2">
        <nav
          aria-label="NHỊP CẦU Categories"
          className="flex items-center gap-1 overflow-x-auto pb-1 lg:pb-0"
        >
          {MAGAZINE_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const isActive =
              extraView === 'none' && !selectedVendorId && activeTab === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleSelectTab(cat.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#0B192C] text-white'
                    : 'text-[#334155] hover:bg-[#FAF7F0] hover:text-[#0B192C]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{isKo ? cat.koLabel : cat.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 shrink-0 border-t lg:border-t-0 border-[#E5DEC9] pt-1.5 lg:pt-0">
          {showSearch ? (
            <div className="flex items-center border border-[#D4CCB8] bg-[#FAF7F0] px-2 py-1">
              <Search className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isKo ? '기사·벤더 검색...' : 'Tìm bài viết, Vendor...'}
                className="bg-transparent text-xs px-1.5 w-32 sm:w-40 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setShowSearch(false);
                }}
                className="cursor-pointer text-[#64748B] hover:text-[#14181F]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowSearch(true)}
              aria-label="Tìm kiếm trong Nhịp Cầu"
              className="p-1.5 border border-[#D4CCB8] bg-[#FAF7F0] hover:border-[#0B192C] text-[#334155] cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={handleExportHtml}
            disabled={exportingHtml}
            title={
              isKo
                ? '보고용 단일 HTML 파일 다운로드 (이미지 내장)'
                : 'Xuất 1 file HTML độc lập kèm ảnh để gửi báo cáo sếp'
            }
            className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[#D4CCB8] bg-white hover:border-[#0B192C] text-[#0B192C] text-xs font-bold whitespace-nowrap cursor-pointer disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5 text-[#B45309]" />
            <span>
              {exportingHtml
                ? isKo
                  ? '내보내는 중...'
                  : 'Đang xuất...'
                : isKo
                  ? 'HTML 보고서'
                  : 'Xuất HTML'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => openComposer()}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-bold whitespace-nowrap cursor-pointer"
          >
            <PenLine className="w-3.5 h-3.5" />
            <span>{isKo ? '제보/작성' : 'Gửi bài'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedVendorId(null);
              setExtraView(extraView === 'studio' ? 'none' : 'studio');
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 border text-xs font-bold whitespace-nowrap cursor-pointer ${
              extraView === 'studio'
                ? 'bg-[#0B192C] text-white border-[#0B192C]'
                : 'bg-[#FAF7F0] text-[#0B192C] border-[#D4CCB8] hover:border-[#0B192C]'
            }`}
          >
            <span>{isKo ? '편집국' : 'Tòa soạn'}</span>
            {roleInfo.canApprove && pendingReviewCount > 0 && (
              <span className="font-mono-data px-1 bg-[#B91C1C] text-white text-[10px]">
                {pendingReviewCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* =================================================================== */}
      {/* ACTIVE VIEW ROUTING INSIDE NHỊP CẦU                                 */}
      {/* =================================================================== */}
      {selectedVendorObj ? (
        <VendorCommunityView
          vendor={selectedVendorObj}
          vendorIndex={selectedVendorIdx}
          articles={magazineArticles}
          events={magazineEvents}
          gallery={magazineGallery}
          recognitions={magazineRecognitions}
          currentUserId={currentUser.id}
          language={language}
          onBack={() => setSelectedVendorId(null)}
          onOpenArticle={(art) => setReadingArticleId(art.id)}
          onToggleLike={toggleMagazineReaction}
          onOpenEvent={(ev) => setActiveEventId(ev.id)}
          onOpenGalleryItem={(item) => setLightboxId(item.id)}
          onSubmitVendorStory={(vId) => openComposer(vId)}
        />
      ) : extraView === 'studio' ? (
        <NhipCauStudio
          articles={magazineArticles}
          currentUser={currentUser}
          language={language}
          onComposeNew={() => openComposer()}
          onOpenArticle={(art) => setReadingArticleId(art.id)}
          onEditArticle={(art) => openComposer(undefined, art)}
          onTransition={(id, status) => transitionMagazineArticle(id, status)}
          onToggleFeatured={(id, nextFeat) => {
            updateMagazineArticle(id, { featured: nextFeat });
            notify(nextFeat ? 'Đã ghim lên Carousel trang chủ.' : 'Đã bỏ ghim Carousel.');
          }}
          onNotify={notify}
        />
      ) : extraView === 'gallery' ? (
        /* ================= FULL PHOTO GALLERY VIEW ================= */
        <section className="space-y-4">
          <div className="bg-white border border-[#D4CCB8] p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <button
                type="button"
                onClick={() => setExtraView('none')}
                className="text-xs font-semibold text-[#C2410C] hover:underline mb-1 inline-flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Quay lại Trang chủ
              </button>
              <h2 className="editorial-headline text-2xl font-bold text-[#0B192C]">
                Thư viện Ảnh & Khoảnh khắc Cộng đồng
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setUploadGalleryOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0B192C] text-white text-xs font-bold hover:bg-[#1E3A5F] cursor-pointer"
            >
              <ImagePlus className="w-4 h-4" /> Đăng ảnh mới
            </button>
          </div>

          <div className="bg-white border border-[#D4CCB8] p-3 flex flex-wrap items-center gap-3 text-xs">
            <select
              value={galVendorFilter}
              onChange={(e) => setGalVendorFilter(e.target.value as VendorId | 'ALL')}
              className="border border-[#D4CCB8] bg-[#FAF7F0] px-2.5 py-1.5 font-semibold"
            >
              <option value="ALL">Tất cả 7 Vendor</option>
              {vendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.id}
                </option>
              ))}
            </select>
            <select
              value={galAlbumFilter}
              onChange={(e) => setGalAlbumFilter(e.target.value)}
              className="border border-[#D4CCB8] bg-[#FAF7F0] px-2.5 py-1.5 font-semibold"
            >
              <option value="ALL">Tất cả Album</option>
              {galleryAlbums.map((al) => (
                <option key={al} value={al}>
                  {al}
                </option>
              ))}
            </select>
            <select
              value={galEventFilter}
              onChange={(e) => setGalEventFilter(e.target.value)}
              className="border border-[#D4CCB8] bg-[#FAF7F0] px-2.5 py-1.5 font-semibold"
            >
              <option value="ALL">Tất cả Sự kiện</option>
              {magazineEvents.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.title}
                </option>
              ))}
            </select>
            <span className="ml-auto font-mono-data text-[#64748B]">
              {filteredGallery.length} ảnh
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {filteredGallery.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setLightboxId(item.id)}
                className="group text-left bg-white border border-[#D4CCB8] hover:border-[#0B192C] overflow-hidden cursor-pointer flex flex-col"
              >
                <MagazineImage
                  src={item.imageUrl}
                  alt={item.caption}
                  className="w-full h-44 object-cover group-hover:scale-105 transition-transform duration-200"
                />
                <div className="p-3 space-y-1 flex-1">
                  <div className="text-[10px] font-bold uppercase text-[#C2410C]">
                    {item.albumName} · {item.vendorId === 'ALL' ? '7 Vendors' : item.vendorId}
                  </div>
                  <p className="text-xs text-[#14181F] font-medium line-clamp-2">{item.caption}</p>
                  <div className="text-[10px] font-mono-data text-[#64748B] pt-1">
                    {item.uploadDate} · {item.uploadedBy}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      ) : extraView === 'recognition' ? (
        /* ================= FULL EMPLOYEE RECOGNITION WALL ================= */
        <section className="space-y-4">
          <div className="bg-white border border-[#D4CCB8] p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <button
                type="button"
                onClick={() => setExtraView('none')}
                className="text-xs font-semibold text-[#C2410C] hover:underline mb-1 inline-flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Quay lại Trang chủ
              </button>
              <h2 className="editorial-headline text-2xl font-bold text-[#0B192C] flex items-center gap-2">
                <Trophy className="w-6 h-6 text-[#D97706]" />
                Bảng Vinh Danh – Tự hào Outsourcing Group
              </h2>
            </div>
            {roleInfo.canApprove && (
              <button
                type="button"
                onClick={() => setAddRecOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#B45309] text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Thêm Vinh danh
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {['ALL', ...RECOGNITION_CATEGORIES].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setRecCategoryFilter(cat)}
                className={`px-3 py-1.5 text-xs font-semibold border cursor-pointer ${
                  recCategoryFilter === cat
                    ? 'bg-[#0B192C] text-white border-[#0B192C]'
                    : 'bg-white text-[#475569] border-[#D4CCB8] hover:border-[#0B192C]'
                }`}
              >
                {cat === 'ALL' ? 'Tất cả hạng mục' : cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {magazineRecognitions
              .filter((r) => recCategoryFilter === 'ALL' || r.category === recCategoryFilter)
              .map((rec) => (
                <div
                  key={rec.id}
                  className={`bg-white border p-5 space-y-2.5 ${
                    rec.isSpotlight ? 'border-2 border-[#D97706] bg-[#FFFBEB]' : 'border-[#D4CCB8]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold uppercase tracking-wider text-[#B45309]">
                      {rec.category}
                    </span>
                    <span className="font-mono-data text-[#64748B]">{rec.period}</span>
                  </div>
                  <div className="font-serif-editorial text-xl font-bold text-[#0B192C]">
                    {rec.honoreeName}
                  </div>
                  <div className="text-xs font-semibold text-[#475569]">
                    {rec.roleOrDept} ·{' '}
                    <button
                      type="button"
                      onClick={() => handleOpenVendorChannel(rec.vendorId)}
                      className="text-[#C2410C] hover:underline cursor-pointer"
                    >
                      {rec.vendorId}
                    </button>
                  </div>
                  <p className="text-xs text-[#334155] leading-relaxed pt-1 border-t border-[#E5DEC9]">
                    {rec.achievement}
                  </p>
                </div>
              ))}
          </div>
        </section>
      ) : activeTab === 'su-kien-sap-toi' ? (
        /* ================= EVENTS DEDICATED VIEW ================= */
        <section className="space-y-4">
          <div className="bg-white border border-[#D4CCB8] p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#D97706]">
                Lịch Sự kiện & Hoạt động Kết nối
              </div>
              <h2 className="editorial-headline text-2xl font-bold text-[#0B192C]">
                Sự kiện sắp tới của 7 Vendor
              </h2>
            </div>
            {roleInfo.canCreateEvent && (
              <button
                type="button"
                onClick={() => setCreateEventOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#D97706] text-white text-xs font-bold hover:bg-[#B45309] cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Tạo sự kiện mới
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {magazineEvents.map((ev) => {
              const dt = formatEventDateParts(ev.date);
              const registered = ev.registeredUserIds.includes(currentUser.id);
              return (
                <div
                  key={ev.id}
                  className="bg-white border border-[#D4CCB8] hover:border-[#0B192C] flex flex-col overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setActiveEventId(ev.id)}
                    className="block w-full relative cursor-pointer"
                  >
                    <MagazineImage src={ev.coverImage} alt={ev.title} className="w-full h-40 object-cover" />
                    <div className="absolute top-2 left-2 bg-white border border-[#14181F] text-center w-11 shadow">
                      <div className="bg-[#B91C1C] text-white text-[9px] font-bold py-0.5">{dt.month}</div>
                      <div className="font-mono-data text-base font-bold text-[#14181F] leading-tight py-0.5">
                        {dt.day}
                      </div>
                    </div>
                  </button>
                  <div className="p-4 flex-1 flex flex-col gap-2 text-xs">
                    <div className="text-[11px] font-bold text-[#D97706] uppercase">
                      {ev.category} · {ev.status}
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveEventId(ev.id)}
                      className="text-left font-serif-editorial text-lg font-bold text-[#0B192C] hover:text-[#C2410C] leading-snug cursor-pointer"
                    >
                      {ev.title}
                    </button>
                    <p className="text-[#475569] line-clamp-2 flex-1">{ev.description}</p>
                    <div className="text-[11px] text-[#475569] space-y-1 pt-2 border-t border-[#E5DEC9]">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#B91C1C]" /> {ev.location}
                      </div>
                      <div className="flex items-center justify-between font-mono-data">
                        <span>
                          {ev.registeredUserIds.length}/{ev.participantLimit} đã đăng ký
                        </span>
                        <span className="text-[#B91C1C]">Hạn: {ev.registrationDeadline}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const res = toggleEventRegistration(ev.id);
                        notify(
                          res.ok
                            ? res.registered
                              ? `Đã đăng ký "${ev.title}"!`
                              : `Đã hủy đăng ký "${ev.title}".`
                            : res.error || 'Error'
                        );
                      }}
                      className={`mt-1 w-full py-2 font-bold text-white cursor-pointer ${
                        registered
                          ? 'bg-[#15803D] hover:bg-[#166534]'
                          : 'bg-[#0B192C] hover:bg-[#1E3A5F]'
                      }`}
                    >
                      {registered ? 'Đã đăng ký (Nhấn để hủy)' : 'Đăng ký ngay'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : activeTab !== 'trang-chu' ? (
        /* ================= SINGLE CATEGORY EDITORIAL VIEW ================= */
        <section className="space-y-4">
          <div className="bg-white border border-[#D4CCB8] p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#C2410C]">
                Chuyên mục Nhịp Cầu
              </div>
              <h2 className="editorial-headline text-2xl sm:text-3xl font-bold text-[#0B192C]">
                {getCategoryLabel(activeTab, language)}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => openComposer()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#D97706] text-white text-xs font-bold cursor-pointer"
            >
              <PenLine className="w-3.5 h-3.5" /> Đóng góp bài viết
            </button>
          </div>

          {categoryArticles.length === 0 ? (
            <div className="bg-white border border-[#D4CCB8] p-10 text-center space-y-2 text-xs text-[#64748B]">
              <p>Chưa có bài viết đã xuất bản trong chuyên mục này.</p>
              <button
                type="button"
                onClick={() => openComposer()}
                className="font-bold text-[#0B192C] underline cursor-pointer"
              >
                Hãy là người đầu tiên gửi bài →
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {categoryArticles.map((art) => {
                const liked = art.likes.includes(currentUser.id);
                return (
                  <article
                    key={art.id}
                    className="bg-white border border-[#D4CCB8] hover:border-[#0B192C] flex flex-col"
                  >
                    <button
                      type="button"
                      onClick={() => setReadingArticleId(art.id)}
                      className="block w-full cursor-pointer overflow-hidden"
                    >
                      <MagazineImage src={art.coverImage} alt={art.title} className="w-full h-44 object-cover" />
                    </button>
                    <div className="p-4 flex-1 flex flex-col gap-2 text-xs">
                      <div className="text-[11px] text-[#64748B]">
                        <span className="font-bold text-[#0B192C]">
                          {art.vendorId === 'ALL' ? '7 Vendors' : art.vendorId}
                        </span>{' '}
                        · {art.publishedDate}
                      </div>
                      <button
                        type="button"
                        onClick={() => setReadingArticleId(art.id)}
                        className="text-left font-serif-editorial text-lg font-bold text-[#14181F] hover:text-[#C2410C] leading-snug cursor-pointer"
                      >
                        {art.title}
                      </button>
                      <p className="text-[#475569] line-clamp-3 flex-1">{art.summary}</p>
                      <div className="pt-2 border-t border-[#E5DEC9] flex items-center justify-between text-[11px]">
                        <div className="flex items-center gap-3 text-[#64748B]">
                          <button
                            type="button"
                            onClick={() => toggleMagazineReaction(art.id)}
                            className={`inline-flex items-center gap-1 cursor-pointer ${
                              liked ? 'text-[#B91C1C] font-bold' : 'hover:text-[#B91C1C]'
                            }`}
                          >
                            <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-current' : ''}`} />
                            <span className="font-mono-data">{art.likes.length}</span>
                          </button>
                          <span className="inline-flex items-center gap-1">
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span className="font-mono-data">{art.comments.length}</span>
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setReadingArticleId(art.id)}
                          className="font-bold text-[#0B192C] hover:underline cursor-pointer"
                        >
                          Đọc tiếp →
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        /* =================================================================== */
        /* MAGAZINE HOMEPAGE LAYOUT (Inspired by Attached Reference Design)    */
        /* =================================================================== */
        <div className="space-y-5">
          {/* Search Results Strip (when user searches on Trang chủ) */}
          {normalizedQuery && (
            <div className="bg-white border border-[#D4CCB8] p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#0B192C]">
                  Kết quả tìm kiếm cho “{searchQuery}”: {filteredBySearch.length} bài viết
                </span>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-[#C2410C] font-semibold cursor-pointer"
                >
                  Xóa lọc
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {filteredBySearch.slice(0, 4).map((art) => (
                  <button
                    key={art.id}
                    type="button"
                    onClick={() => setReadingArticleId(art.id)}
                    className="text-left p-2.5 bg-[#FAF7F0] border border-[#E5DEC9] hover:border-[#0B192C] cursor-pointer space-y-1"
                  >
                    <div className="text-[10px] font-bold text-[#C2410C]">
                      {getCategoryLabel(art.category, language)} · {art.vendorId}
                    </div>
                    <div className="font-serif-editorial text-sm font-bold text-[#14181F] line-clamp-2">
                      {art.title}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* TOP HERO 3-COLUMN GRID: Featured Story Carousel + 7 Vendor Community + Upcoming Events */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* C. Featured Story Carousel (6 cols) */}
            <section
              className="lg:col-span-6 relative border border-[#D4CCB8] overflow-hidden bg-[#0B192C] min-h-[300px] sm:min-h-[350px] flex flex-col justify-end"
              onMouseEnter={() => setCarouselPaused(true)}
              onMouseLeave={() => setCarouselPaused(false)}
            >
              {currentSlide && (
                <>
                  <MagazineImage
                    src={currentSlide.coverImage}
                    alt={currentSlide.title}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
                  <div className="relative z-10 p-5 sm:p-6 space-y-2.5 text-white">
                    <span className="inline-block bg-[#B91C1C] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest">
                      {isKo ? '주요 스토리' : 'CÂU CHUYỆN NỔI BẬT'}
                    </span>
                    <h2 className="editorial-headline text-2xl sm:text-3xl font-bold leading-tight text-white">
                      {currentSlide.title}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#E2E8F0] line-clamp-2 max-w-xl">
                      {currentSlide.summary}
                    </p>
                    <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setReadingArticleId(currentSlide.id)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-black/55 hover:bg-[#D97706] border border-white/75 text-white text-xs font-bold transition-colors cursor-pointer"
                      >
                        <span>{isKo ? '자세히 보기 →' : 'Xem chi tiết →'}</span>
                      </button>

                      {featuredSlides.length > 1 && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            aria-label="Previous featured story"
                            onClick={() =>
                              setSlideIdx(
                                (prev) => (prev - 1 + featuredSlides.length) % featuredSlides.length
                              )
                            }
                            className="p-1 bg-black/50 hover:bg-black text-white cursor-pointer"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>
                          <div className="flex items-center gap-1.5">
                            {featuredSlides.map((s, idx) => (
                              <button
                                key={s.id}
                                type="button"
                                aria-label={`Slide ${idx + 1}`}
                                onClick={() => setSlideIdx(idx)}
                                className={`h-2 transition-all cursor-pointer ${
                                  idx === slideIdx % featuredSlides.length
                                    ? 'w-5 bg-[#FDE68A]'
                                    : 'w-2 bg-white/55 hover:bg-white'
                                }`}
                              />
                            ))}
                          </div>
                          <button
                            type="button"
                            aria-label="Next featured story"
                            onClick={() =>
                              setSlideIdx((prev) => (prev + 1) % featuredSlides.length)
                            }
                            className="p-1 bg-black/50 hover:bg-black text-white cursor-pointer"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </section>

            {/* D. 7 VENDOR COMMUNITY Grid (3 cols) */}
            <section className="lg:col-span-3 bg-[#FFF8EB] border border-[#E5D5B5] p-3.5 flex flex-col">
              <div className="flex items-center gap-1.5 pb-2 mb-2.5 border-b border-[#E5D5B5]">
                <Award className="w-4 h-4 text-[#D97706] shrink-0" />
                <h3 className="font-serif-editorial text-sm font-bold text-[#0B192C]">
                  {vendors.length} VENDOR – Một Cộng Đồng
                </h3>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2 flex-1">
                {vendors.map((v, idx) => {
                  const meta = getVendorCommunityMeta(v.id, idx);
                  const isWideLast = idx === vendors.length - 1 && vendors.length % 2 === 1;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => handleOpenVendorChannel(v.id)}
                      className={`group bg-white border border-[#E2D9C5] hover:border-[#0B192C] p-2.5 flex flex-col items-center justify-center text-center transition-colors cursor-pointer ${
                        isWideLast ? 'col-span-2 sm:col-span-1 lg:col-span-2' : ''
                      }`}
                    >
                      <span
                        className="font-serif-editorial text-sm sm:text-base font-black tracking-tight leading-none"
                        style={{ color: meta.accentColor }}
                      >
                        {v.id}
                      </span>
                      <span className="text-[10px] text-[#64748B] mt-1 group-hover:text-[#0B192C]">
                        {v.location}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* F. Upcoming Events Panel (3 cols) */}
            <section className="lg:col-span-3 bg-white border border-[#E29538] flex flex-col overflow-hidden">
              <div className="bg-[#EA8A1A] text-white px-3.5 py-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-serif-editorial text-sm font-bold">
                  <Megaphone className="w-4 h-4 shrink-0" />
                  <span>{isKo ? '다가오는 행사' : 'Sự Kiện Sắp Tới'}</span>
                </div>
                {roleInfo.canCreateEvent && (
                  <button
                    type="button"
                    onClick={() => setCreateEventOpen(true)}
                    title="Tạo sự kiện mới"
                    className="p-0.5 bg-white/20 hover:bg-white/35 text-white cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <div className="divide-y divide-[#EFE7D6] flex-1">
                {magazineEvents.slice(0, 3).map((ev) => {
                  const dt = formatEventDateParts(ev.date);
                  const isReg = ev.registeredUserIds.includes(currentUser.id);
                  return (
                    <div key={ev.id} className="p-3 flex items-start gap-2.5">
                      <button
                        type="button"
                        onClick={() => setActiveEventId(ev.id)}
                        className="w-11 shrink-0 border border-[#D4CCB8] bg-[#FAF7F0] text-center cursor-pointer"
                      >
                        <div className="bg-[#B91C1C] text-white text-[9px] font-bold py-0.5">
                          {dt.month}
                        </div>
                        <div className="font-mono-data text-base font-bold text-[#14181F] py-0.5 leading-tight">
                          {dt.day}
                        </div>
                      </button>
                      <div className="min-w-0 flex-1 space-y-1">
                        <button
                          type="button"
                          onClick={() => setActiveEventId(ev.id)}
                          className="text-left text-xs font-bold text-[#14181F] hover:text-[#C2410C] leading-snug line-clamp-2 cursor-pointer"
                        >
                          {ev.title}
                        </button>
                        <div className="flex items-center justify-between gap-1 text-[10px]">
                          <span className="text-[#64748B] flex items-center gap-0.5 truncate">
                            <MapPin className="w-3 h-3 text-[#B91C1C] shrink-0" />
                            <span className="truncate">{ev.location}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              const res = toggleEventRegistration(ev.id);
                              notify(
                                res.ok
                                  ? res.registered
                                    ? `Đã đăng ký "${ev.title}"!`
                                    : `Đã hủy đăng ký "${ev.title}".`
                                  : res.error || 'Error'
                              );
                            }}
                            className={`px-2 py-0.5 text-[10px] font-bold text-white whitespace-nowrap shrink-0 cursor-pointer ${
                              isReg ? 'bg-[#15803D]' : 'bg-[#0B192C] hover:bg-[#1E3A5F]'
                            }`}
                          >
                            {isReg ? 'Đã đăng ký' : 'Tham gia'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => handleSelectTab('su-kien-sap-toi')}
                className="px-3.5 py-2 bg-[#FAF7F0] border-t border-[#EFE7D6] text-[11px] font-bold text-[#0B192C] hover:text-[#C2410C] text-right cursor-pointer"
              >
                {isKo ? '전체 일정 보기 →' : 'Xem lịch đầy đủ →'}
              </button>
            </section>
          </div>

          {/* E. FEATURED MAGAZINE ARTICLES (4-col editorial row) + G. PHOTO GALLERY PREVIEW */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <div className="lg:col-span-9 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
              {homepageHighlights.map((art) => {
                const catAccent = getCategoryAccent(art.category);
                return (
                  <article
                    key={art.id}
                    className="bg-white border border-[#D4CCB8] hover:border-[#0B192C] flex flex-col overflow-hidden transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectTab(art.category)}
                      className="px-3 py-2 bg-[#FAF7F0] border-b border-[#E5DEC9] text-left flex items-center gap-1.5 text-xs font-bold text-[#0B192C] hover:text-[#C2410C] cursor-pointer"
                    >
                      <span
                        className="w-2 h-2 shrink-0"
                        style={{ backgroundColor: catAccent }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{getCategoryLabel(art.category, language)}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setReadingArticleId(art.id)}
                      className="block w-full overflow-hidden cursor-pointer"
                    >
                      <MagazineImage
                        src={art.coverImage}
                        alt={art.title}
                        className="w-full h-36 object-cover hover:scale-105 transition-transform duration-200"
                      />
                    </button>
                    <div className="p-3 flex-1 flex flex-col gap-1.5">
                      <button
                        type="button"
                        onClick={() => setReadingArticleId(art.id)}
                        className="text-left font-serif-editorial text-sm font-bold text-[#14181F] hover:text-[#C2410C] leading-snug line-clamp-2 cursor-pointer"
                      >
                        {art.title}
                      </button>
                      <p className="text-[11px] text-[#475569] line-clamp-2 flex-1">
                        {art.summary}
                      </p>
                      <div className="pt-2 border-t border-[#F2EDE1] flex items-center justify-between text-[11px]">
                        <span className="text-[#64748B] truncate">{art.vendorId === 'ALL' ? '7 Vendors' : art.vendorId}</span>
                        <button
                          type="button"
                          onClick={() => setReadingArticleId(art.id)}
                          className="font-bold text-[#0B192C] hover:text-[#C2410C] shrink-0 cursor-pointer"
                        >
                          Đọc tiếp →
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* G. Photo Gallery 2x2 Preview Card */}
            <section className="lg:col-span-3 bg-white border border-[#D4CCB8] flex flex-col overflow-hidden">
              <div className="px-3.5 py-2 bg-[#0B192C] text-white flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  <Camera className="w-3.5 h-3.5 text-[#FDE68A]" />
                  <span>{isKo ? '포토 갤러리' : 'Ảnh Gallery'}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedVendorId(null);
                    setExtraView('gallery');
                  }}
                  className="text-[11px] text-[#FDE68A] hover:underline cursor-pointer"
                >
                  Xem thêm →
                </button>
              </div>
              <div className="p-2.5 grid grid-cols-2 gap-2 flex-1">
                {magazineGallery.slice(0, 4).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setLightboxId(item.id)}
                    className="group overflow-hidden border border-[#E5DEC9] hover:border-[#0B192C] cursor-pointer"
                    title={item.caption}
                  >
                    <MagazineImage
                      src={item.imageUrl}
                      alt={item.caption}
                      className="w-full h-24 object-cover group-hover:scale-105 transition-transform duration-200"
                    />
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setUploadGalleryOpen(true)}
                className="px-3 py-1.5 bg-[#FAF7F0] border-t border-[#E5DEC9] text-[11px] font-semibold text-[#0B192C] hover:text-[#C2410C] inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <ImagePlus className="w-3.5 h-3.5" /> Đăng khoảnh khắc mới
              </button>
            </section>
          </div>

          {/* BOTTOM 3-COLUMN SECTION: Chia sẻ & Học hỏi | Bản tin từ 7 Vendor | Bảng Vinh Danh */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* Chia sẻ & Học hỏi */}
            {chiaSeHighlight && (
              <section className="lg:col-span-4 bg-white border border-[#D4CCB8] flex flex-col overflow-hidden">
                <div className="px-3.5 py-2 bg-[#F5EBCE] border-b border-[#E5D5B5] flex items-center justify-between">
                  <div className="flex items-center gap-1.5 font-serif-editorial text-sm font-bold text-[#0B192C]">
                    <BookOpen className="w-4 h-4 text-[#1D4ED8]" />
                    <span>Chia sẻ & Học hỏi</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSelectTab('chia-se-hoc-hoi')}
                    className="text-[11px] font-semibold text-[#0B192C] hover:underline cursor-pointer"
                  >
                    Xem thêm →
                  </button>
                </div>
                <div className="p-3.5 flex gap-3 flex-1 items-start">
                  <button
                    type="button"
                    onClick={() => setReadingArticleId(chiaSeHighlight.id)}
                    className="w-28 shrink-0 overflow-hidden border border-[#E5DEC9] cursor-pointer"
                  >
                    <MagazineImage
                      src={chiaSeHighlight.coverImage}
                      alt={chiaSeHighlight.title}
                      className="w-full h-24 object-cover"
                    />
                  </button>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <button
                      type="button"
                      onClick={() => setReadingArticleId(chiaSeHighlight.id)}
                      className="text-left font-serif-editorial text-sm font-bold text-[#14181F] hover:text-[#C2410C] leading-snug cursor-pointer"
                    >
                      {chiaSeHighlight.title}
                    </button>
                    <p className="text-[11px] text-[#475569] line-clamp-2">
                      {chiaSeHighlight.summary}
                    </p>
                    <div className="flex items-center justify-between text-[11px] pt-1">
                      <div className="flex items-center gap-2.5 text-[#64748B]">
                        <button
                          type="button"
                          onClick={() => toggleMagazineReaction(chiaSeHighlight.id)}
                          className={`inline-flex items-center gap-1 cursor-pointer ${
                            chiaSeHighlight.likes.includes(currentUser.id)
                              ? 'text-[#B91C1C] font-bold'
                              : ''
                          }`}
                        >
                          <Heart className="w-3.5 h-3.5" />
                          <span className="font-mono-data">{chiaSeHighlight.likes.length}</span>
                        </button>
                        <span className="inline-flex items-center gap-1">
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span className="font-mono-data">{chiaSeHighlight.comments.length}</span>
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setReadingArticleId(chiaSeHighlight.id)}
                        className="font-bold text-[#0B192C] cursor-pointer"
                      >
                        Đọc tiếp →
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* I. Community News from 7 Vendors */}
            <section className="lg:col-span-5 bg-white border border-[#D4CCB8] flex flex-col overflow-hidden">
              <div className="px-3.5 py-2 bg-[#F5EBCE] border-b border-[#E5D5B5] flex items-center gap-1.5 font-serif-editorial text-sm font-bold text-[#0B192C]">
                <Megaphone className="w-4 h-4 text-[#C2410C]" />
                <span>Bản Tin Từ {vendors.length} Vendor</span>
              </div>
              <div className="p-3 space-y-2.5 flex-1 flex flex-col">
                <div className="flex items-center gap-1 overflow-x-auto pb-1">
                  <button
                    type="button"
                    onClick={() => setNewsVendorFilter('ALL')}
                    className={`px-2 py-0.5 text-[10px] font-bold shrink-0 cursor-pointer ${
                      newsVendorFilter === 'ALL'
                        ? 'bg-[#0B192C] text-white'
                        : 'bg-[#FAF7F0] text-[#475569] border border-[#D4CCB8]'
                    }`}
                  >
                    Tất cả
                  </button>
                  {vendors.map((v, idx) => {
                    const meta = getVendorCommunityMeta(v.id, idx);
                    const active = newsVendorFilter === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setNewsVendorFilter(v.id)}
                        className={`px-2 py-0.5 text-[10px] font-bold shrink-0 cursor-pointer transition-colors ${
                          active ? 'text-white' : 'bg-[#FAF7F0] border border-[#D4CCB8] text-[#334155]'
                        }`}
                        style={active ? { backgroundColor: meta.accentColor } : undefined}
                      >
                        {v.id}
                      </button>
                    );
                  })}
                </div>

                {vendorNewsItems.length === 0 ? (
                  <div className="text-xs text-[#64748B] italic py-4 text-center">
                    Chưa có bản tin riêng của {newsVendorFilter}.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {vendorNewsItems.slice(0, 2).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setReadingArticleId(item.id)}
                        className="w-full text-left flex items-start gap-2.5 p-2 bg-[#FAF7F0] border border-[#E5DEC9] hover:border-[#0B192C] cursor-pointer"
                      >
                        <MagazineImage
                          src={item.coverImage}
                          alt={item.title}
                          className="w-16 h-14 object-cover shrink-0 border border-[#D4CCB8]"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-[#0B192C] line-clamp-1">
                            {item.title}
                          </div>
                          <div className="text-[11px] text-[#475569] line-clamp-1 mt-0.5">
                            {item.summary}
                          </div>
                          <div className="text-[10px] text-[#64748B] mt-0.5">
                            {item.vendorId === 'ALL' ? '7 Vendors' : item.vendorId} · {item.publishedDate}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* H. Employee Recognition Spotlight Card */}
            <section className="lg:col-span-3 bg-[#FFFBEB] border border-[#E5C97B] flex flex-col overflow-hidden">
              <div className="px-3.5 py-2 bg-[#FDE68A] border-b border-[#E5C97B] flex items-center justify-between">
                <div className="flex items-center gap-1.5 font-serif-editorial text-sm font-bold text-[#78350F]">
                  <Trophy className="w-4 h-4 text-[#B45309]" />
                  <span>Bảng Vinh Danh</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedVendorId(null);
                    setExtraView('recognition');
                  }}
                  className="text-[11px] font-bold text-[#78350F] hover:underline cursor-pointer"
                >
                  Tất cả →
                </button>
              </div>
              {spotlightRecognition && (
                <div className="p-4 flex-1 flex flex-col items-center justify-center text-center space-y-2">
                  <div className="w-12 h-12 bg-[#FEF3C7] border border-[#D97706] flex items-center justify-center text-[#B45309]">
                    <Trophy className="w-7 h-7" />
                  </div>
                  <div className="text-xs font-bold text-[#78350F]">
                    {spotlightRecognition.category} · {spotlightRecognition.period}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpenVendorChannel(spotlightRecognition.vendorId)}
                    className="px-4 py-1 bg-[#D97706] hover:bg-[#B45309] text-white font-serif-editorial text-base font-bold tracking-wide cursor-pointer"
                  >
                    {spotlightRecognition.honoreeName}
                  </button>
                  <p className="text-[11px] text-[#78350F]/90 line-clamp-2">
                    {spotlightRecognition.achievement}
                  </p>
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* J. MAGAZINE BRAND FOOTER BAR (VENDOR 360° Navy Editorial Style)     */}
      {/* =================================================================== */}
      <footer className="bg-[#0B192C] text-white px-5 py-3.5 border border-[#1E293B] flex flex-col md:flex-row items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5">
          <span className="font-serif-editorial italic text-sm text-[#FDE68A]">
            Kết nối hôm nay – Vững mạnh ngày mai.
          </span>
          <span className="hidden sm:inline text-[#64748B]">|</span>
          <span className="font-bold tracking-wider uppercase text-[11px] text-[#E2E8F0]">
            OUTSOURCING GROUP – {vendors.length} VENDORS – ONE TEAM
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] text-[#CBD5E1]">
          <span className="inline-flex items-center gap-1">
            <Users className="w-3.5 h-3.5 text-[#FDE68A]" /> Đoàn kết
          </span>
          <span className="inline-flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-[#FDE68A]" /> Sáng tạo
          </span>
          <span className="inline-flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5 text-[#FDE68A]" /> Phát triển
          </span>
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-[#FDE68A]" /> Thịnh vượng
          </span>
        </div>
      </footer>

      {/* =================================================================== */}
      {/* INTERACTIVE MODALS                                                  */}
      {/* =================================================================== */}
      <MagazineArticleModal
        article={readingArticle}
        currentUser={currentUser}
        language={language}
        onClose={() => setReadingArticleId(null)}
        onToggleLike={toggleMagazineReaction}
        onAddComment={addMagazineComment}
        onEdit={(art) => {
          setReadingArticleId(null);
          openComposer(undefined, art);
        }}
        onTransition={transitionMagazineArticle}
        onDelete={deleteMagazineArticle}
        onSelectVendor={handleOpenVendorChannel}
        onNotify={notify}
      />

      <MagazineComposerModal
        open={composerOpen}
        editingArticle={editingArticle}
        presetVendorId={composerVendorPreset}
        vendors={vendors}
        currentUser={currentUser}
        language={language}
        uploadEvidenceFile={uploadEvidenceFile}
        onClose={() => {
          setComposerOpen(false);
          setEditingArticle(null);
        }}
        onSaveNew={createMagazineArticle}
        onSaveEdit={updateMagazineArticle}
        onNotify={notify}
      />

      <MagazineEventModal
        event={activeEvent}
        currentUser={currentUser}
        language={language}
        onClose={() => setActiveEventId(null)}
        onToggleRegister={toggleEventRegistration}
        onNotify={notify}
      />

      <CreateEventModal
        open={createEventOpen}
        vendors={vendors}
        currentUser={currentUser}
        language={language}
        onClose={() => setCreateEventOpen(false)}
        onCreate={createMagazineEvent}
        onNotify={notify}
      />

      <GalleryLightboxModal
        items={extraView === 'gallery' ? filteredGallery : magazineGallery}
        activeId={lightboxId}
        onClose={() => setLightboxId(null)}
        onNavigate={(id) => setLightboxId(id)}
      />

      <GalleryUploadModal
        open={uploadGalleryOpen}
        vendors={vendors}
        events={magazineEvents}
        currentUser={currentUser}
        uploadEvidenceFile={uploadEvidenceFile}
        onClose={() => setUploadGalleryOpen(false)}
        onUpload={addMagazineGalleryItem}
        onNotify={notify}
      />

      <AddRecognitionModal
        open={addRecOpen}
        vendors={vendors}
        onClose={() => setAddRecOpen(false)}
        onAdd={addMagazineRecognition}
        onNotify={notify}
      />
    </div>
  );
};
