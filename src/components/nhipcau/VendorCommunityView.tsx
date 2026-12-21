import React from 'react';
import {
  ArrowLeft,
  Award,
  CalendarDays,
  Camera,
  Heart,
  MapPin,
  MessageSquare,
  PenLine,
  Users,
} from 'lucide-react';
import {
  Language,
  MagazineArticle,
  MagazineEvent,
  MagazineGalleryItem,
  MagazineRecognition,
  Vendor,
} from '../../types/platform';
import { getVendorCommunityMeta } from '../../data/nhipCauData';
import {
  formatEventDateParts,
  getCategoryLabel,
  MagazineImage,
} from './NhipCauHelpers';

interface VendorCommunityViewProps {
  vendor: Vendor;
  vendorIndex: number;
  articles: MagazineArticle[];
  events: MagazineEvent[];
  gallery: MagazineGalleryItem[];
  recognitions: MagazineRecognition[];
  currentUserId: string;
  language: Language;
  onBack: () => void;
  onOpenArticle: (art: MagazineArticle) => void;
  onToggleLike: (articleId: string) => void;
  onOpenEvent: (ev: MagazineEvent) => void;
  onOpenGalleryItem: (item: MagazineGalleryItem) => void;
  onSubmitVendorStory: (vendorId: Vendor['id']) => void;
}

export const VendorCommunityView: React.FC<VendorCommunityViewProps> = ({
  vendor,
  vendorIndex,
  articles,
  events,
  gallery,
  recognitions,
  currentUserId,
  language,
  onBack,
  onOpenArticle,
  onToggleLike,
  onOpenEvent,
  onOpenGalleryItem,
  onSubmitVendorStory,
}) => {
  const isKo = language === 'ko';
  const meta = getVendorCommunityMeta(vendor.id, vendorIndex);

  const vendorArticles = articles.filter(
    (a) => a.status === 'PUBLISHED' && (a.vendorId === vendor.id || a.vendorId === 'ALL')
  );
  const latestNews = vendorArticles.filter((a) => a.vendorId === vendor.id);
  const employeeStories = vendorArticles.filter(
    (a) => a.category === 'guong-mat' || a.category === 'chia-se-hoc-hoi' || a.category === 'sinh-nhat'
  );
  const vendorEvents = events.filter(
    (ev) => ev.participatingVendors === 'ALL' || ev.participatingVendors.includes(vendor.id)
  );
  const vendorGallery = gallery.filter(
    (g) => g.vendorId === vendor.id || g.vendorId === 'ALL'
  );
  const vendorRecs = recognitions.filter((r) => r.vendorId === vendor.id);

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb + Back */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#D4CCB8]">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B192C] hover:text-[#C2410C] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{isKo ? '매거진 홈으로 돌아가기' : 'Quay lại Trang chủ Nhịp Cầu'}</span>
        </button>
        <button
          type="button"
          onClick={() => onSubmitVendorStory(vendor.id)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0B192C] text-white text-xs font-semibold hover:bg-[#1E3A5F] cursor-pointer"
        >
          <PenLine className="w-3.5 h-3.5" />
          <span>{isKo ? `${vendor.id} 소식 제보` : `Gửi bài cho ${vendor.id}`}</span>
        </button>
      </div>

      {/* Vendor Community Banner reusing Shared VENDOR 360° Master Data */}
      <section className="bg-white border border-[#D4CCB8] p-5 md:p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-8 space-y-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#B45309]">
              {isKo ? '벤더 커뮤니티 채널' : 'Kênh Cộng đồng Nhà máy'} · {vendor.location}
            </div>
            <h2 className="editorial-headline text-3xl md:text-4xl font-bold text-[#0B192C] leading-tight">
              {vendor.id} — {vendor.name}
            </h2>
            <p className="font-serif-editorial italic text-sm md:text-base text-[#C2410C]">
              “{meta.tagline}”
            </p>
            <p className="text-sm text-[#334155] leading-relaxed max-w-3xl">{meta.intro}</p>
          </div>
          <div className="lg:col-span-4 bg-[#FAF7F0] border border-[#D4CCB8] p-4 space-y-2.5 text-xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#0B192C] border-b border-[#D4CCB8] pb-1.5">
              {isKo ? '공유 마스터 정보 (VENDOR 360°)' : 'Thông tin Nhà máy (Dữ liệu dùng chung)'}
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#64748B]">{isKo ? '공장' : 'Nhà máy'}</span>
              <span className="font-semibold text-[#14181F] text-right">{vendor.factoryName}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#64748B]">{isKo ? '총괄' : 'Giám đốc'}</span>
              <span className="font-semibold text-[#14181F]">{vendor.director}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#64748B]">{isKo ? '임직원 수' : 'Quy mô nhân sự'}</span>
              <span className="font-mono-data font-bold text-[#0B192C]">
                {vendor.manpowerActual.toLocaleString()} {isKo ? '명' : 'thành viên'}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#64748B]">{isKo ? '생산 라인' : 'Số dây chuyền'}</span>
              <span className="font-mono-data font-bold text-[#0B192C]">{vendor.linesCount} Line</span>
            </div>
          </div>
        </div>
      </section>

      {/* Achievements & Recognitions */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white border border-[#D4CCB8] p-5 space-y-3">
          <div className="flex items-center gap-2 border-b border-[#E5DEC9] pb-2">
            <Award className="w-4 h-4 text-[#B45309]" />
            <h3 className="font-serif-editorial text-lg font-bold text-[#14181F]">
              {isKo ? '주요 성과 및 수상' : `Thành tích & Dấu ấn của ${vendor.id}`}
            </h3>
          </div>
          <ul className="space-y-2 text-sm text-[#334155]">
            {meta.achievements.map((ach, idx) => (
              <li key={idx} className="flex items-start gap-2.5 py-1.5 border-b border-[#F2EDE1] last:border-b-0">
                <span className="font-mono-data text-xs font-bold text-[#B45309] mt-0.5">
                  0{idx + 1}.
                </span>
                <span>{ach}</span>
              </li>
            ))}
          </ul>
          {vendorRecs.length > 0 && (
            <div className="pt-2 space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                {isKo ? '명예의 전당 등재' : 'Vinh danh nổi bật'}
              </div>
              {vendorRecs.map((rec) => (
                <div key={rec.id} className="bg-[#FAF7F0] border border-[#E5DEC9] p-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-[#0B192C]">{rec.honoreeName}</span>
                    <span className="text-[11px] text-[#B45309] font-semibold">
                      {rec.category} · {rec.period}
                    </span>
                  </div>
                  <p className="text-[#475569] mt-1">{rec.achievement}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Events for this Vendor */}
        <div className="lg:col-span-5 bg-white border border-[#D4CCB8] overflow-hidden">
          <div className="px-4 py-2.5 bg-[#D97706] text-white flex items-center gap-2">
            <CalendarDays className="w-4 h-4" />
            <h3 className="font-serif-editorial text-base font-bold">
              {isKo ? '다가오는 행사' : 'Sự kiện tham gia'}
            </h3>
          </div>
          <div className="divide-y divide-[#E5DEC9]">
            {vendorEvents.slice(0, 4).map((ev) => {
              const dt = formatEventDateParts(ev.date);
              const registered = ev.registeredUserIds.includes(currentUserId);
              return (
                <div
                  key={ev.id}
                  onClick={() => onOpenEvent(ev)}
                  className="p-3.5 flex items-start gap-3 hover:bg-[#FAF7F0] cursor-pointer"
                >
                  <div className="w-12 shrink-0 border border-[#D4CCB8] bg-[#FAF7F0] text-center">
                    <div className="bg-[#B91C1C] text-white text-[10px] font-bold py-0.5">{dt.month}</div>
                    <div className="font-mono-data text-lg font-bold text-[#14181F] py-0.5 leading-none">
                      {dt.day}
                    </div>
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="text-xs font-bold text-[#14181F] leading-snug">{ev.title}</div>
                    <div className="text-[11px] text-[#64748B] flex items-center gap-1">
                      <MapPin className="w-3 h-3 shrink-0" />
                      <span className="truncate">{ev.location}</span>
                    </div>
                    <div className="text-[11px] font-semibold text-[#0B192C]">
                      {registered
                        ? isKo
                          ? '참가 신청 완료'
                          : 'Đã đăng ký'
                        : `${ev.registeredUserIds.length}/${ev.participantLimit} ${isKo ? '명' : 'người'}`}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Latest News & Activities */}
      <section className="space-y-3">
        <div className="flex items-center justify-between border-b-2 border-[#14181F] pb-1.5">
          <h3 className="font-serif-editorial text-xl font-bold text-[#0B192C]">
            {isKo ? `${vendor.id} 최신 소식 및 활동` : `Tin tức & Hoạt động từ ${vendor.id}`}
          </h3>
          <span className="text-xs text-[#64748B] font-mono-data">
            {latestNews.length} {isKo ? '건' : 'bài riêng'} · {vendorArticles.length} {isKo ? '건(공통 포함)' : 'bài liên quan'}
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {vendorArticles.slice(0, 6).map((art) => {
            const liked = art.likes.includes(currentUserId);
            return (
              <article
                key={art.id}
                className="bg-white border border-[#D4CCB8] flex flex-col hover:border-[#0B192C] transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onOpenArticle(art)}
                  className="block w-full overflow-hidden cursor-pointer"
                >
                  <MagazineImage src={art.coverImage} alt={art.title} className="w-full h-40 object-cover" />
                </button>
                <div className="p-4 flex-1 flex flex-col gap-2">
                  <div className="text-[11px] text-[#64748B]">
                    <span className="font-semibold text-[#C2410C]">
                      {getCategoryLabel(art.category, language)}
                    </span>{' '}
                    · {art.publishedDate}
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenArticle(art)}
                    className="text-left font-serif-editorial text-base font-bold text-[#14181F] hover:text-[#C2410C] leading-snug cursor-pointer"
                  >
                    {art.title}
                  </button>
                  <p className="text-xs text-[#475569] line-clamp-2 flex-1">{art.summary}</p>
                  <div className="pt-2 border-t border-[#E5DEC9] flex items-center justify-between text-[11px]">
                    <div className="flex items-center gap-3 text-[#64748B]">
                      <button
                        type="button"
                        onClick={() => onToggleLike(art.id)}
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
                      onClick={() => onOpenArticle(art)}
                      className="font-bold text-[#0B192C] hover:underline cursor-pointer"
                    >
                      {isKo ? '읽기 →' : 'Đọc tiếp →'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Employee Stories */}
      {employeeStories.length > 0 && (
        <section className="bg-white border border-[#D4CCB8] p-5 space-y-3">
          <div className="flex items-center gap-2 border-b border-[#E5DEC9] pb-2">
            <Users className="w-4 h-4 text-[#0B192C]" />
            <h3 className="font-serif-editorial text-lg font-bold text-[#14181F]">
              {isKo ? '임직원 스토리 & 공유' : 'Câu chuyện Nhân viên & Góc Chia sẻ'}
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {employeeStories.slice(0, 4).map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => onOpenArticle(st)}
                className="text-left p-3 bg-[#FAF7F0] border border-[#E5DEC9] hover:border-[#0B192C] cursor-pointer space-y-1"
              >
                <div className="text-[11px] text-[#64748B]">
                  {getCategoryLabel(st.category, language)} · {st.authorName}
                </div>
                <div className="font-serif-editorial text-sm font-bold text-[#14181F]">
                  {st.title}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Photo Album */}
      <section className="space-y-3">
        <div className="flex items-center gap-2 border-b border-[#D4CCB8] pb-1.5">
          <Camera className="w-4 h-4 text-[#0B192C]" />
          <h3 className="font-serif-editorial text-lg font-bold text-[#14181F]">
            {isKo ? '포토 앨범' : `Album Ảnh Cộng đồng (${vendorGallery.length})`}
          </h3>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {vendorGallery.slice(0, 8).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onOpenGalleryItem(item)}
              className="group text-left bg-white border border-[#D4CCB8] hover:border-[#0B192C] overflow-hidden cursor-pointer"
            >
              <MagazineImage
                src={item.imageUrl}
                alt={item.caption}
                className="w-full h-32 object-cover group-hover:scale-105 transition-transform duration-200"
              />
              <div className="p-2 text-[11px] text-[#334155] line-clamp-2">{item.caption}</div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
