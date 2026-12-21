import React, { useState } from 'react';
import { Archive, CheckCircle2, Clock, PenLine, Plus, Star } from 'lucide-react';
import {
  Language,
  MagazineArticle,
  MagazineArticleStatus,
  UserProfile,
} from '../../types/platform';
import {
  getCategoryLabel,
  getNhipCauRole,
  WORKFLOW_STATUS_META,
} from './NhipCauHelpers';

const STATUS_FILTERS: ('ALL' | MagazineArticleStatus)[] = [
  'ALL',
  'DRAFT',
  'SUBMITTED',
  'REVIEWING',
  'APPROVED',
  'PUBLISHED',
  'REJECTED',
  'ARCHIVED',
];

export const NhipCauStudio: React.FC<{
  articles: MagazineArticle[];
  currentUser: UserProfile;
  language: Language;
  onComposeNew: () => void;
  onOpenArticle: (art: MagazineArticle) => void;
  onEditArticle: (art: MagazineArticle) => void;
  onTransition: (id: string, status: MagazineArticleStatus) => { ok: boolean; error?: string };
  onToggleFeatured: (id: string, nextFeatured: boolean) => void;
  onNotify: (msg: string) => void;
}> = ({
  articles,
  currentUser,
  language,
  onComposeNew,
  onOpenArticle,
  onEditArticle,
  onTransition,
  onToggleFeatured,
  onNotify,
}) => {
  const isKo = language === 'ko';
  const roleInfo = getNhipCauRole(currentUser);
  const [statusFilter, setStatusFilter] = useState<'ALL' | MagazineArticleStatus>('ALL');

  const visibleArticles = articles.filter((a) => {
    const canSee =
      roleInfo.level === 'group-admin' ||
      a.status === 'PUBLISHED' ||
      a.authorId === currentUser.id ||
      (roleInfo.level === 'vendor-admin' &&
        (currentUser.vendorScope === 'ALL' || a.vendorId === currentUser.vendorScope));
    if (!canSee) return false;
    return statusFilter === 'ALL' ? true : a.status === statusFilter;
  });

  const countByStatus = (st: MagazineArticleStatus) =>
    articles.filter((a) => a.status === st).length;

  return (
    <section className="space-y-4">
      <div className="bg-white border border-[#D4CCB8] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5DEC9] pb-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#B45309]">
              {isKo ? '편집국 워크플로우' : 'Tòa soạn & Quản trị Nội dung Nhịp Cầu'} · {roleInfo.label}
            </div>
            <h2 className="editorial-headline text-2xl font-bold text-[#0B192C]">
              DRAFT → SUBMITTED → REVIEWING → APPROVED → PUBLISHED
            </h2>
          </div>
          <button
            type="button"
            onClick={onComposeNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B192C] text-white text-xs font-bold hover:bg-[#1E3A5F] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{isKo ? '새 기사 작성' : 'Viết bài mới'}</span>
          </button>
        </div>

        {/* Summary Flow Counters */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
          {(['DRAFT', 'SUBMITTED', 'REVIEWING', 'APPROVED', 'PUBLISHED'] as MagazineArticleStatus[]).map(
            (st) => {
              const meta = WORKFLOW_STATUS_META[st];
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(statusFilter === st ? 'ALL' : st)}
                  className={`border p-2.5 text-left transition-colors cursor-pointer ${
                    statusFilter === st
                      ? 'border-2 border-[#0B192C] bg-[#FAF7F0]'
                      : 'border-[#E5DEC9] bg-[#FAF7F0] hover:border-[#0B192C]'
                  }`}
                >
                  <div className="text-[10px] font-bold uppercase text-[#64748B]">
                    {isKo ? meta.koLabel : meta.label}
                  </div>
                  <div className="font-mono-data text-xl font-bold text-[#0B192C] mt-0.5">
                    {countByStatus(st)}
                  </div>
                </button>
              );
            }
          )}
        </div>

        {/* Filter Chips */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {STATUS_FILTERS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-2.5 py-1 text-[11px] font-semibold border cursor-pointer ${
                statusFilter === st
                  ? 'bg-[#0B192C] text-white border-[#0B192C]'
                  : 'bg-white text-[#475569] border-[#D4CCB8] hover:border-[#0B192C]'
              }`}
            >
              {st === 'ALL'
                ? `Tất cả (${visibleArticles.length})`
                : isKo
                  ? WORKFLOW_STATUS_META[st].koLabel
                  : WORKFLOW_STATUS_META[st].label}
            </button>
          ))}
        </div>
      </div>

      {/* Editorial Queue Table */}
      <div className="bg-white border border-[#D4CCB8] overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="bg-[#F2EDE1] border-b border-[#D4CCB8] text-[#475569] uppercase text-[11px]">
              <th className="py-2.5 px-3 text-left">Bài viết</th>
              <th className="py-2.5 px-3 text-left">Chuyên mục</th>
              <th className="py-2.5 px-3 text-left">Vendor</th>
              <th className="py-2.5 px-3 text-left">Tác giả</th>
              <th className="py-2.5 px-3 text-left">Trạng thái</th>
              <th className="py-2.5 px-3 text-center">Nổi bật</th>
              <th className="py-2.5 px-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5DEC9]">
            {visibleArticles.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-[#64748B] italic">
                  Không có bài viết nào ở trạng thái này.
                </td>
              </tr>
            ) : (
              visibleArticles.map((art) => {
                const meta = WORKFLOW_STATUS_META[art.status];
                const isOwner = art.authorId === currentUser.id;
                const canEdit =
                  roleInfo.level === 'group-admin' ||
                  isOwner ||
                  (roleInfo.level === 'vendor-admin' &&
                    (currentUser.vendorScope === 'ALL' || art.vendorId === currentUser.vendorScope));
                return (
                  <tr key={art.id} className="hover:bg-[#FAF7F0]">
                    <td className="py-2.5 px-3 max-w-xs">
                      <button
                        type="button"
                        onClick={() => onOpenArticle(art)}
                        className="text-left font-bold text-[#0B192C] hover:text-[#C2410C] hover:underline cursor-pointer line-clamp-1"
                      >
                        {art.title}
                      </button>
                      <div className="text-[10px] text-[#64748B] font-mono-data flex items-center gap-2 mt-0.5">
                        <span>{art.publishedDate}</span>
                        {art.scheduledDate && (
                          <span className="inline-flex items-center gap-0.5 text-[#0F766E]">
                            <Clock className="w-2.5 h-2.5" /> {art.scheduledDate}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap text-[#475569]">
                      {getCategoryLabel(art.category, language)}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap font-bold">
                      {art.vendorId === 'ALL' ? '7 Vendors' : art.vendorId}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap text-[#475569]">{art.authorName}</td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className={`px-2 py-0.5 text-[10px] font-bold border ${meta.colorClass}`}>
                        {isKo ? meta.koLabel : meta.label}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <button
                        type="button"
                        disabled={!roleInfo.canManageFeatured}
                        onClick={() => onToggleFeatured(art.id, !art.featured)}
                        title={
                          roleInfo.canManageFeatured
                            ? 'Bật/tắt Carousel trang chủ'
                            : 'Chỉ Group Admin được chọn bài nổi bật'
                        }
                        className="p-1 cursor-pointer disabled:opacity-40"
                      >
                        <Star
                          className={`w-4 h-4 ${
                            art.featured ? 'fill-[#D97706] text-[#D97706]' : 'text-[#94A3B8]'
                          }`}
                        />
                      </button>
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => onEditArticle(art)}
                            className="p-1 border border-[#D4CCB8] bg-white hover:border-[#0B192C] cursor-pointer"
                            title="Chỉnh sửa"
                          >
                            <PenLine className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {(art.status === 'DRAFT' || art.status === 'REJECTED') && canEdit && (
                          <button
                            type="button"
                            onClick={() => {
                              const r = onTransition(art.id, 'SUBMITTED');
                              onNotify(r.ok ? 'Đã gửi bài duyệt.' : r.error || 'Error');
                            }}
                            className="px-2 py-1 bg-[#D97706] text-white text-[10px] font-bold cursor-pointer"
                          >
                            Gửi duyệt
                          </button>
                        )}
                        {roleInfo.canApprove && art.status === 'SUBMITTED' && (
                          <button
                            type="button"
                            onClick={() => {
                              onTransition(art.id, 'REVIEWING');
                              onNotify('Đã tiếp nhận biên tập.');
                            }}
                            className="px-2 py-1 bg-[#1D4ED8] text-white text-[10px] font-bold cursor-pointer"
                          >
                            Biên tập
                          </button>
                        )}
                        {roleInfo.canApprove &&
                          (art.status === 'REVIEWING' || art.status === 'SUBMITTED') && (
                            <button
                              type="button"
                              onClick={() => {
                                onTransition(art.id, 'APPROVED');
                                onNotify('Đã duyệt bài.');
                              }}
                              className="px-2 py-1 bg-[#0F766E] text-white text-[10px] font-bold cursor-pointer"
                            >
                              Duyệt
                            </button>
                          )}
                        {roleInfo.canApprove &&
                          (art.status === 'APPROVED' ||
                            art.status === 'SUBMITTED' ||
                            art.status === 'REVIEWING') && (
                            <button
                              type="button"
                              onClick={() => {
                                onTransition(art.id, 'PUBLISHED');
                                onNotify('Đã xuất bản bài viết!');
                              }}
                              className="inline-flex items-center gap-0.5 px-2 py-1 bg-[#15803D] text-white text-[10px] font-bold cursor-pointer"
                            >
                              <CheckCircle2 className="w-3 h-3" /> Đăng
                            </button>
                          )}
                        {roleInfo.canApprove && art.status === 'PUBLISHED' && (
                          <button
                            type="button"
                            onClick={() => {
                              onTransition(art.id, 'ARCHIVED');
                              onNotify('Đã lưu trữ bài viết.');
                            }}
                            className="p-1 border border-[#D4CCB8] bg-white text-[#475569] cursor-pointer"
                            title="Lưu trữ"
                          >
                            <Archive className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};
