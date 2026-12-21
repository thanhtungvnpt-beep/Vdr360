import React, { useState } from 'react';
import {
  Archive,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Heart,
  ImagePlus,
  MapPin,
  MessageSquare,
  PenLine,
  Send,
  Star,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  EvidenceFile,
  Language,
  MagazineArticle,
  MagazineArticleStatus,
  MagazineCategory,
  MagazineEvent,
  MagazineEventCategory,
  MagazineGalleryItem,
  MagazineRecognition,
  RecognitionCategory,
  UserProfile,
  Vendor,
  VendorId,
} from '../../types/platform';
import { NHIP_CAU_IMAGES } from '../../data/nhipCauData';
import {
  ARTICLE_CATEGORIES_ONLY,
  EVENT_CATEGORIES,
  formatEventDateParts,
  getCategoryLabel,
  getNhipCauRole,
  MagazineImage,
  RECOGNITION_CATEGORIES,
  WORKFLOW_STATUS_META,
} from './NhipCauHelpers';

const PRESET_PHOTOS = [
  { label: 'Team Building 7 Vendor', url: NHIP_CAU_IMAGES.teamBuilding },
  { label: 'Gương mặt Outsourcing', url: NHIP_CAU_IMAGES.inspiringWorker },
  { label: 'Trồng cây & Cộng đồng', url: NHIP_CAU_IMAGES.treePlanting },
  { label: 'Văn hóa An toàn', url: NHIP_CAU_IMAGES.safetyCulture },
  { label: 'Giải Thể thao & Bóng đá', url: NHIP_CAU_IMAGES.sportsFootball },
  { label: 'Sinh nhật & Gắn kết', url: NHIP_CAU_IMAGES.birthdayCelebration },
];

// =========================================================================
// ARTICLE READER MODAL (with reactions, comments, gallery & workflow bar)
// =========================================================================
export const MagazineArticleModal: React.FC<{
  article: MagazineArticle | null;
  currentUser: UserProfile;
  language: Language;
  onClose: () => void;
  onToggleLike: (id: string) => void;
  onAddComment: (id: string, text: string) => void;
  onEdit: (art: MagazineArticle) => void;
  onTransition: (
    id: string,
    status: MagazineArticleStatus,
    opts?: { reviewNote?: string; scheduledDate?: string }
  ) => { ok: boolean; error?: string };
  onDelete: (id: string) => { ok: boolean; error?: string };
  onSelectVendor: (vendorId: VendorId) => void;
  onNotify: (msg: string) => void;
}> = ({
  article,
  currentUser,
  language,
  onClose,
  onToggleLike,
  onAddComment,
  onEdit,
  onTransition,
  onDelete,
  onSelectVendor,
  onNotify,
}) => {
  const [commentText, setCommentText] = useState('');
  const [reviewNote, setReviewNote] = useState('');
  const [confirmDel, setConfirmDel] = useState(false);

  if (!article) return null;
  const isKo = language === 'ko';
  const roleInfo = getNhipCauRole(currentUser);
  const liked = article.likes.includes(currentUser.id);
  const statusMeta = WORKFLOW_STATUS_META[article.status];
  const isOwner = article.authorId === currentUser.id;
  const canEditThis =
    roleInfo.level === 'group-admin' ||
    isOwner ||
    (roleInfo.level === 'vendor-admin' &&
      (currentUser.vendorScope === 'ALL' || article.vendorId === currentUser.vendorScope));
  const canDeleteThis =
    roleInfo.level === 'group-admin' || (isOwner && article.status === 'DRAFT');

  const handleSubmitComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    onAddComment(article.id, commentText);
    setCommentText('');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-3xl w-full max-h-[92vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#0B192C] text-white px-5 py-3 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-2 text-xs font-semibold min-w-0">
            <span className="text-[#FDE68A] uppercase tracking-wider shrink-0">
              {getCategoryLabel(article.category, language)}
            </span>
            <span className="text-[#64748B]">·</span>
            <span className="truncate">{article.vendorId === 'ALL' ? '7 Vendors' : article.vendorId}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close article"
            className="text-[#CBD5E1] hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <article className="p-5 sm:p-7 space-y-5">
          {/* Status / Demo Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-2 text-[#64748B]">
              <span className={`px-2 py-0.5 font-bold border ${statusMeta.colorClass}`}>
                {isKo ? statusMeta.koLabel : statusMeta.label}
              </span>
              {article.isDemo && (
                <span className="font-mono-data font-bold text-[#B45309]">DEMO DATA</span>
              )}
              <span>· {article.publishedDate}</span>
              {article.readTimeMin && <span>· {article.readTimeMin} phút đọc</span>}
              {article.scheduledDate && (
                <span className="inline-flex items-center gap-1 text-[#0F766E] font-semibold">
                  <Clock className="w-3 h-3" /> Lên lịch: {article.scheduledDate}
                </span>
              )}
            </div>
            {canEditThis && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onEdit(article)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#D4CCB8] bg-white hover:border-[#0B192C] font-semibold text-[#0B192C] cursor-pointer"
                >
                  <PenLine className="w-3 h-3" />
                  {isKo ? '편집' : 'Chỉnh sửa'}
                </button>
                {canDeleteThis &&
                  (confirmDel ? (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          const res = onDelete(article.id);
                          if (res.ok) {
                            onNotify(isKo ? '삭제 완료' : 'Đã xóa bài viết.');
                            onClose();
                          } else {
                            onNotify(res.error || 'Error');
                          }
                        }}
                        className="px-2 py-1 bg-[#B91C1C] text-white font-bold cursor-pointer"
                      >
                        {isKo ? '확인' : 'Xác nhận xóa'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDel(false)}
                        className="px-2 py-1 border border-[#D4CCB8] bg-white cursor-pointer"
                      >
                        {isKo ? '취소' : 'Hủy'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDel(true)}
                      className="inline-flex items-center gap-1 px-2 py-1 border border-[#FCA5A5] text-[#B91C1C] bg-white hover:bg-[#FEE2E2] cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  ))}
              </div>
            )}
          </div>

          <header className="space-y-2.5">
            <h1 className="editorial-headline text-2xl sm:text-4xl font-bold text-[#0B192C] leading-tight">
              {article.title}
            </h1>
            <p className="font-serif-editorial italic text-base sm:text-lg text-[#475569] leading-relaxed">
              {article.summary}
            </p>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#D4CCB8] text-xs text-[#64748B]">
              <div>
                <strong className="text-[#14181F]">{article.authorName}</strong> · {article.authorRole}
              </div>
              {article.vendorId !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectVendor(article.vendorId as VendorId);
                    onClose();
                  }}
                  className="font-semibold text-[#C2410C] hover:underline cursor-pointer"
                >
                  {isKo ? `${article.vendorId} 채널 보기 →` : `Xem cộng đồng ${article.vendorId} →`}
                </button>
              )}
            </div>
          </header>

          <MagazineImage
            src={article.coverImage}
            alt={article.title}
            className="w-full max-h-[380px] object-cover border border-[#D4CCB8]"
          />

          <div className="space-y-4 font-serif-editorial text-[15px] sm:text-base text-[#1F2937] leading-[1.85] max-w-prose">
            {article.content.map((para, idx) => (
              <p
                key={idx}
                className={
                  idx === 0
                    ? 'first-letter:text-5xl first-letter:font-bold first-letter:float-left first-letter:mr-2.5 first-letter:leading-none first-letter:text-[#0B192C]'
                    : ''
                }
              >
                {para}
              </p>
            ))}
          </div>

          {article.galleryImages && article.galleryImages.length > 1 && (
            <div className="space-y-2 pt-2 border-t border-[#D4CCB8]">
              <div className="text-xs font-bold uppercase tracking-wider text-[#475569]">
                {isKo ? '관련 사진' : 'Hình ảnh đính kèm'}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {article.galleryImages.map((img, i) => (
                  <MagazineImage
                    key={i}
                    src={img}
                    alt={`${article.title} ${i + 1}`}
                    className="w-full h-24 object-cover border border-[#D4CCB8]"
                  />
                ))}
              </div>
            </div>
          )}

          {/* Editorial Workflow Actions */}
          {(roleInfo.canApprove || (canEditThis && (article.status === 'DRAFT' || article.status === 'REJECTED'))) && (
            <div className="bg-white border border-[#D4CCB8] p-4 space-y-3 text-xs">
              <div className="font-bold uppercase tracking-wider text-[#0B192C]">
                {isKo ? '편집 승인 워크플로우' : 'Quy trình Biên tập & Phê duyệt'}
              </div>
              {article.reviewNote && (
                <div className="bg-[#FEF3C7] border border-[#FDE68A] px-3 py-2 text-[#92400E]">
                  <strong>{isKo ? '검토 메모:' : 'Ghi chú biên tập:'}</strong> {article.reviewNote}
                </div>
              )}
              {roleInfo.canApprove && (
                <input
                  type="text"
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  placeholder={isKo ? '검토 의견 입력 (선택)...' : 'Ghi chú duyệt / lý do yêu cầu sửa (tùy chọn)...'}
                  className="w-full border border-[#D4CCB8] bg-[#FAF7F0] px-3 py-1.5"
                />
              )}
              <div className="flex flex-wrap items-center gap-2">
                {(article.status === 'DRAFT' || article.status === 'REJECTED') && (
                  <button
                    type="button"
                    onClick={() => {
                      const res = onTransition(article.id, 'SUBMITTED');
                      onNotify(res.ok ? 'Đã gửi bài viết chờ Ban Biên Tập duyệt.' : res.error || 'Error');
                    }}
                    className="px-3 py-1.5 bg-[#D97706] text-white font-bold cursor-pointer"
                  >
                    {isKo ? '승인 요청 제출' : 'Gửi duyệt (Submit)'}
                  </button>
                )}
                {roleInfo.canApprove && (
                  <>
                    {article.status === 'SUBMITTED' && (
                      <button
                        type="button"
                        onClick={() => {
                          onTransition(article.id, 'REVIEWING', { reviewNote: reviewNote || undefined });
                          setReviewNote('');
                          onNotify('Đã chuyển sang Đang biên tập.');
                        }}
                        className="px-3 py-1.5 bg-[#1D4ED8] text-white font-bold cursor-pointer"
                      >
                        Tiếp nhận biên tập
                      </button>
                    )}
                    {(article.status === 'SUBMITTED' || article.status === 'REVIEWING') && (
                      <button
                        type="button"
                        onClick={() => {
                          onTransition(article.id, 'APPROVED', { reviewNote: reviewNote || undefined });
                          setReviewNote('');
                          onNotify('Đã phê duyệt bài viết.');
                        }}
                        className="px-3 py-1.5 bg-[#0F766E] text-white font-bold cursor-pointer"
                      >
                        Duyệt bài (Approve)
                      </button>
                    )}
                    {article.status !== 'PUBLISHED' && (
                      <button
                        type="button"
                        onClick={() => {
                          onTransition(article.id, 'PUBLISHED', { reviewNote: reviewNote || undefined });
                          setReviewNote('');
                          onNotify('Đã xuất bản bài viết lên Nhịp Cầu!');
                        }}
                        className="px-3 py-1.5 bg-[#15803D] text-white font-bold cursor-pointer"
                      >
                        Xuất bản ngay (Publish)
                      </button>
                    )}
                    {article.status !== 'REJECTED' && article.status !== 'ARCHIVED' && (
                      <button
                        type="button"
                        onClick={() => {
                          onTransition(article.id, 'REJECTED', { reviewNote: reviewNote || 'Cần bổ sung thông tin.' });
                          setReviewNote('');
                          onNotify('Đã trả bài yêu cầu chỉnh sửa.');
                        }}
                        className="px-3 py-1.5 border border-[#FCA5A5] text-[#B91C1C] bg-white font-bold cursor-pointer"
                      >
                        Trả lại sửa
                      </button>
                    )}
                    {article.status !== 'ARCHIVED' && (
                      <button
                        type="button"
                        onClick={() => {
                          onTransition(article.id, 'ARCHIVED');
                          onNotify('Đã chuyển vào lưu trữ.');
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#D4CCB8] bg-white text-[#475569] font-semibold cursor-pointer"
                      >
                        <Archive className="w-3.5 h-3.5" /> Lưu trữ
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          {/* Reactions & Comments */}
          <div className="pt-4 border-t-2 border-[#14181F] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => onToggleLike(article.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-bold border transition-colors cursor-pointer ${
                  liked
                    ? 'bg-[#B91C1C] border-[#B91C1C] text-white'
                    : 'bg-white border-[#D4CCB8] text-[#14181F] hover:border-[#B91C1C] hover:text-[#B91C1C]'
                }`}
              >
                <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
                <span>
                  {liked ? (isKo ? '응원 취소' : 'Đã thả tim') : isKo ? '좋아요' : 'Thả tim'} (
                  {article.likes.length})
                </span>
              </button>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569]">
                <MessageSquare className="w-4 h-4" />
                {article.comments.length} {isKo ? '댓글' : 'bình luận'}
              </span>
            </div>

            <form onSubmit={handleSubmitComment} className="flex gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder={
                  isKo
                    ? `${currentUser.name}님으로 응원 댓글 남기기...`
                    : `Viết bình luận với tư cách ${currentUser.name}...`
                }
                className="flex-1 border border-[#D4CCB8] bg-white px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B192C] text-white text-xs font-bold hover:bg-[#1E3A5F] cursor-pointer shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isKo ? '등록' : 'Gửi'}</span>
              </button>
            </form>

            <div className="space-y-2.5">
              {article.comments.length === 0 ? (
                <div className="text-xs text-[#64748B] italic">
                  {isKo ? '첫 번째 댓글을 남겨보세요.' : 'Hãy là người đầu tiên gửi lời chia sẻ cho bài viết này.'}
                </div>
              ) : (
                article.comments.map((cm) => (
                  <div key={cm.id} className="bg-white border border-[#E5DEC9] p-3 text-xs space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-[#0B192C]">
                        {cm.authorName}{' '}
                        <span className="font-normal text-[#64748B]">· {cm.vendorScope}</span>
                      </span>
                      <span className="font-mono-data text-[10px] text-[#64748B]">{cm.timestamp}</span>
                    </div>
                    <p className="text-[#334155] leading-relaxed">{cm.text}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </article>
      </div>
    </div>
  );
};

// =========================================================================
// ARTICLE COMPOSER & EDITOR MODAL (supports Draft, Submit, Publish, Upload)
// =========================================================================
export const MagazineComposerModal: React.FC<{
  open: boolean;
  editingArticle: MagazineArticle | null;
  presetVendorId?: VendorId | 'ALL';
  vendors: Vendor[];
  currentUser: UserProfile;
  language: Language;
  uploadEvidenceFile: (file: File) => Promise<EvidenceFile>;
  onClose: () => void;
  onSaveNew: (
    art: Omit<
      MagazineArticle,
      'id' | 'authorId' | 'authorName' | 'authorRole' | 'likes' | 'comments' | 'publishedDate'
    >
  ) => { ok: boolean; error?: string };
  onSaveEdit: (id: string, patch: Partial<MagazineArticle>) => { ok: boolean; error?: string };
  onNotify: (msg: string) => void;
}> = ({
  open,
  editingArticle,
  presetVendorId,
  vendors,
  currentUser,
  language,
  uploadEvidenceFile,
  onClose,
  onSaveNew,
  onSaveEdit,
  onNotify,
}) => {
  const isKo = language === 'ko';
  const roleInfo = getNhipCauRole(currentUser);
  const [title, setTitle] = useState(editingArticle?.title || '');
  const [summary, setSummary] = useState(editingArticle?.summary || '');
  const [bodyText, setBodyText] = useState(
    editingArticle ? editingArticle.content.join('\n\n') : ''
  );
  const [category, setCategory] = useState<MagazineCategory>(
    editingArticle?.category || 'hoat-dong-ket-noi'
  );
  const [vendorId, setVendorId] = useState<VendorId | 'ALL'>(
    editingArticle?.vendorId ||
      presetVendorId ||
      (currentUser.vendorScope === 'ALL' ? 'ALL' : currentUser.vendorScope)
  );
  const [coverImage, setCoverImage] = useState(
    editingArticle?.coverImage || NHIP_CAU_IMAGES.teamBuilding
  );
  const [scheduledDate, setScheduledDate] = useState(editingArticle?.scheduledDate || '');
  const [featured, setFeatured] = useState(Boolean(editingArticle?.featured));
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setTitle(editingArticle?.title || '');
      setSummary(editingArticle?.summary || '');
      setBodyText(editingArticle ? editingArticle.content.join('\n\n') : '');
      setCategory(editingArticle?.category || 'hoat-dong-ket-noi');
      setVendorId(
        editingArticle?.vendorId ||
          presetVendorId ||
          (currentUser.vendorScope === 'ALL' ? 'ALL' : currentUser.vendorScope)
      );
      setCoverImage(editingArticle?.coverImage || NHIP_CAU_IMAGES.teamBuilding);
      setScheduledDate(editingArticle?.scheduledDate || '');
      setFeatured(Boolean(editingArticle?.featured));
      setErr(null);
    }
  }, [open, editingArticle, presetVendorId, currentUser.vendorScope]);

  if (!open) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const uploaded = await uploadEvidenceFile(file);
      setCoverImage(uploaded.url);
    } catch {
      setErr(isKo ? '이미지 업로드 실패' : 'Không thể tải ảnh lên lúc này.');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = (targetStatus: MagazineArticleStatus) => {
    setErr(null);
    const paragraphs = bodyText
      .split(/\n+/)
      .map((p) => p.trim())
      .filter(Boolean);
    if (!title.trim() || !summary.trim()) {
      setErr(isKo ? '제목과 요약을 입력해주세요.' : 'Vui lòng nhập tiêu đề và mô tả ngắn.');
      return;
    }
    const content = paragraphs.length > 0 ? paragraphs : [summary.trim()];
    if (editingArticle) {
      const res = onSaveEdit(editingArticle.id, {
        title: title.trim(),
        summary: summary.trim(),
        content,
        category,
        vendorId,
        coverImage,
        scheduledDate: scheduledDate || undefined,
        featured: roleInfo.canManageFeatured ? featured : editingArticle.featured,
      });
      if (!res.ok) {
        setErr(res.error || 'Error');
        return;
      }
      onNotify('Đã lưu cập nhật bài viết.');
      onClose();
      return;
    }
    const res = onSaveNew({
      title: title.trim(),
      summary: summary.trim(),
      content,
      category,
      vendorId,
      coverImage,
      status: targetStatus,
      scheduledDate: scheduledDate || undefined,
      featured: roleInfo.canManageFeatured ? featured : false,
      readTimeMin: Math.max(2, Math.ceil(content.join(' ').split(/\s+/).length / 180)),
    });
    if (!res.ok) {
      setErr(res.error || 'Error');
      return;
    }
    onNotify(
      targetStatus === 'PUBLISHED'
        ? 'Đã xuất bản bài viết mới lên Nhịp Cầu!'
        : targetStatus === 'SUBMITTED'
          ? 'Đã gửi bài viết tới Ban Biên Tập để duyệt đăng.'
          : 'Đã lưu bản nháp bài viết.'
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-2xl w-full max-h-[92vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#0B192C] text-white px-5 py-3 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-2 text-sm font-bold">
            <PenLine className="w-4 h-4 text-[#FDE68A]" />
            <span>
              {editingArticle
                ? isKo
                  ? '기사 편집'
                  : 'Chỉnh sửa Bài viết Nhịp Cầu'
                : isKo
                  ? '새 기사 작성 / 제보'
                  : 'Viết bài & Gửi câu chuyện lên Nhịp Cầu'}
            </span>
          </div>
          <button type="button" onClick={onClose} className="text-[#CBD5E1] hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-3.5 text-xs">
          <div className="bg-white border border-[#D4CCB8] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span>
              {isKo ? '작성자:' : 'Tác giả:'} <strong>{currentUser.name}</strong> ({roleInfo.label})
            </span>
            <span className="text-[#64748B]">
              {roleInfo.canApprove
                ? 'Quyền: Đăng trực tiếp / Lên lịch / Nổi bật'
                : 'Quyền: Lưu nháp hoặc Gửi Ban Biên Tập duyệt'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold mb-1">{isKo ? '카테고리 *' : 'Chuyên mục *'}</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as MagazineCategory)}
                className="w-full border border-[#D4CCB8] bg-white px-2.5 py-2"
              >
                {ARTICLE_CATEGORIES_ONLY.map((c) => (
                  <option key={c.id} value={c.id}>
                    {isKo ? c.koLabel : c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1">{isKo ? '관련 벤더' : 'Nhà máy / Vendor'}</label>
              <select
                disabled={currentUser.vendorScope !== 'ALL'}
                value={vendorId}
                onChange={(e) => setVendorId(e.target.value as VendorId | 'ALL')}
                className="w-full border border-[#D4CCB8] bg-white px-2.5 py-2 disabled:bg-[#F2EDE1]"
              >
                {currentUser.vendorScope === 'ALL' && (
                  <option value="ALL">Chung 7 Vendor (Outsourcing Group)</option>
                )}
                {vendors.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.id} — {v.factoryName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-bold mb-1">{isKo ? '제목 *' : 'Tiêu đề bài viết *'}</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: Ngày hội An toàn & Cải tiến 5S tại KHV Quế Võ"
              className="w-full border border-[#D4CCB8] bg-white px-3 py-2 font-serif-editorial text-sm font-bold"
            />
          </div>

          <div>
            <label className="block font-bold mb-1">{isKo ? '요약 *' : 'Tóm tắt / Sapô ngắn *'}</label>
            <textarea
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="1–2 câu giới thiệu thu hút hiển thị trên trang chủ tạp chí..."
              className="w-full border border-[#D4CCB8] bg-white px-3 py-2"
            />
          </div>

          <div>
            <label className="block font-bold mb-1">{isKo ? '본문 내용' : 'Nội dung bài viết (mỗi đoạn xuống dòng)'}</label>
            <textarea
              rows={5}
              value={bodyText}
              onChange={(e) => setBodyText(e.target.value)}
              placeholder="Chia sẻ câu chuyện, cảm xúc, nhân vật tiêu biểu hoặc hoạt động nổi bật..."
              className="w-full border border-[#D4CCB8] bg-white px-3 py-2 leading-relaxed"
            />
          </div>

          {/* Cover Image Picker + Real Upload */}
          <div className="bg-white border border-[#D4CCB8] p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="font-bold">{isKo ? '대표 이미지' : 'Ảnh bìa bài viết'}</label>
              <label className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-[#D4CCB8] bg-[#FAF7F0] hover:border-[#0B192C] font-semibold cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploading ? 'Đang tải...' : 'Tải ảnh từ máy'}</span>
                <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
              </label>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
              {PRESET_PHOTOS.map((p) => (
                <button
                  key={p.url}
                  type="button"
                  onClick={() => setCoverImage(p.url)}
                  title={p.label}
                  className={`border-2 overflow-hidden cursor-pointer ${
                    coverImage === p.url ? 'border-[#C2410C]' : 'border-transparent hover:border-[#0B192C]'
                  }`}
                >
                  <img src={p.url} alt={p.label} referrerPolicy="no-referrer" className="w-full h-10 object-cover" />
                </button>
              ))}
            </div>
          </div>

          {roleInfo.canApprove && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center bg-white border border-[#D4CCB8] p-3">
              <div>
                <label className="block font-bold mb-1">
                  {isKo ? '예약 발행일 (선택)' : 'Lên lịch xuất bản (tùy chọn)'}
                </label>
                <input
                  type="date"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="w-full border border-[#D4CCB8] px-2.5 py-1.5 font-mono-data"
                />
              </div>
              <label className="inline-flex items-center gap-2 font-bold text-[#0B192C] cursor-pointer pt-4">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                  className="accent-[#D97706]"
                />
                <Star className="w-4 h-4 text-[#D97706]" />
                <span>Hiển thị ở Carousel Câu chuyện nổi bật</span>
              </label>
            </div>
          )}

          {err && (
            <div className="bg-[#FEE2E2] border border-[#FCA5A5] text-[#B91C1C] px-3 py-2 font-semibold">
              {err}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[#D4CCB8]">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 border border-[#D4CCB8] bg-white font-semibold cursor-pointer"
            >
              {isKo ? '취소' : 'Hủy'}
            </button>
            {editingArticle ? (
              <button
                type="button"
                onClick={() => handleSave(editingArticle.status)}
                className="px-4 py-2 bg-[#0B192C] text-white font-bold cursor-pointer"
              >
                {isKo ? '변경사항 저장' : 'Lưu chỉnh sửa'}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleSave('DRAFT')}
                  className="px-3.5 py-2 border border-[#0B192C] bg-white text-[#0B192C] font-bold cursor-pointer"
                >
                  {isKo ? '초안 저장' : 'Lưu nháp'}
                </button>
                <button
                  type="button"
                  onClick={() => handleSave('SUBMITTED')}
                  className="px-4 py-2 bg-[#D97706] text-white font-bold cursor-pointer"
                >
                  {isKo ? '승인 요청' : 'Gửi duyệt'}
                </button>
                {roleInfo.canApprove && (
                  <button
                    type="button"
                    onClick={() => handleSave('PUBLISHED')}
                    className="px-4 py-2 bg-[#15803D] text-white font-bold cursor-pointer"
                  >
                    {isKo ? '즉시 발행' : 'Xuất bản ngay'}
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// =========================================================================
// EVENT DETAIL & REGISTRATION MODAL
// =========================================================================
export const MagazineEventModal: React.FC<{
  event: MagazineEvent | null;
  currentUser: UserProfile;
  language: Language;
  onClose: () => void;
  onToggleRegister: (eventId: string) => { ok: boolean; registered?: boolean; error?: string };
  onNotify: (msg: string) => void;
}> = ({ event, currentUser, language, onClose, onToggleRegister, onNotify }) => {
  if (!event) return null;
  const isKo = language === 'ko';
  const dt = formatEventDateParts(event.date);
  const isRegistered = event.registeredUserIds.includes(currentUser.id);
  const isFull = event.registeredUserIds.length >= event.participantLimit;
  const pct = Math.min(100, Math.round((event.registeredUserIds.length / Math.max(1, event.participantLimit)) * 100));

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#D97706] text-white px-5 py-3 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-2 text-sm font-bold">
            <CalendarDays className="w-4 h-4" />
            <span>{event.category}</span>
            {event.isDemo && <span className="text-[10px] font-mono-data opacity-90">· DEMO</span>}
          </div>
          <button type="button" onClick={onClose} className="cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>
        <MagazineImage src={event.coverImage} alt={event.title} className="w-full h-48 object-cover" />
        <div className="p-5 space-y-4 text-xs">
          <div className="flex items-start gap-3">
            <div className="w-14 shrink-0 border border-[#D4CCB8] bg-white text-center">
              <div className="bg-[#B91C1C] text-white text-[10px] font-bold py-0.5">{dt.month}</div>
              <div className="font-mono-data text-2xl font-bold text-[#14181F] py-1 leading-none">
                {dt.day}
              </div>
            </div>
            <div className="space-y-1">
              <h2 className="editorial-headline text-xl font-bold text-[#0B192C] leading-snug">
                {event.title}
              </h2>
              <div className="text-[#475569] flex flex-wrap gap-x-3 gap-y-1">
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#D97706]" /> {event.timeRange} ({dt.full})
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#B91C1C]" /> {event.location}
                </span>
              </div>
            </div>
          </div>

          <p className="text-sm text-[#334155] leading-relaxed">{event.description}</p>

          <div className="bg-white border border-[#D4CCB8] p-3.5 space-y-2">
            <div className="flex justify-between">
              <span className="text-[#64748B]">{isKo ? '주최' : 'Đơn vị tổ chức'}</span>
              <span className="font-bold text-[#14181F]">{event.organizer}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#64748B]">{isKo ? '참여 벤더' : 'Vendor tham gia'}</span>
              <span className="font-bold text-[#0B192C] text-right">
                {event.participatingVendors === 'ALL'
                  ? 'Tất cả 7 Vendor'
                  : event.participatingVendors.join(', ')}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#64748B]">{isKo ? '등록 마감일' : 'Hạn đăng ký'}</span>
              <span className="font-mono-data font-bold text-[#B91C1C]">{event.registrationDeadline}</span>
            </div>
            <div className="pt-1 space-y-1">
              <div className="flex justify-between font-mono-data text-[11px]">
                <span className="inline-flex items-center gap-1 text-[#475569]">
                  <Users className="w-3.5 h-3.5" /> {event.registeredUserIds.length} / {event.participantLimit} đã đăng ký
                </span>
                <span className="font-bold text-[#0B192C]">{event.status}</span>
              </div>
              <div className="h-2 bg-[#E5DEC9]">
                <div className="h-full bg-[#D97706]" style={{ width: `${pct}%` }} />
              </div>
            </div>
          </div>

          {event.registeredNames.length > 0 && (
            <div className="space-y-1">
              <div className="font-bold text-[#475569]">
                {isKo ? '최근 등록자' : 'Thành viên đã đăng ký gần đây:'}
              </div>
              <div className="text-[#334155]">{event.registeredNames.slice(0, 8).join(' · ')}</div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#D4CCB8]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-[#D4CCB8] bg-white font-semibold cursor-pointer"
            >
              {isKo ? '닫기' : 'Đóng'}
            </button>
            <button
              type="button"
              disabled={!isRegistered && (isFull || event.status === 'Completed')}
              onClick={() => {
                const res = onToggleRegister(event.id);
                if (res.ok) {
                  onNotify(
                    res.registered
                      ? `Đã đăng ký tham gia "${event.title}" thành công!`
                      : `Đã hủy đăng ký "${event.title}".`
                  );
                } else {
                  onNotify(res.error || 'Error');
                }
              }}
              className={`px-5 py-2 font-bold text-white cursor-pointer disabled:opacity-50 ${
                isRegistered
                  ? 'bg-[#15803D] hover:bg-[#166534]'
                  : 'bg-[#0B192C] hover:bg-[#1E3A5F]'
              }`}
            >
              {isRegistered ? (
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  {isKo ? '신청 완료 (클릭 시 취소)' : 'Đã đăng ký (Nhấn để hủy)'}
                </span>
              ) : isFull ? (
                'Đã đủ số lượng'
              ) : (
                isKo ? '참가 신청' : 'Đăng ký tham gia'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// =========================================================================
// CREATE EVENT MODAL (Group Admin & Vendor Admin)
// =========================================================================
export const CreateEventModal: React.FC<{
  open: boolean;
  vendors: Vendor[];
  currentUser: UserProfile;
  language: Language;
  onClose: () => void;
  onCreate: (ev: Omit<MagazineEvent, 'id' | 'registeredUserIds' | 'registeredNames'>) => {
    ok: boolean;
    error?: string;
  };
  onNotify: (msg: string) => void;
}> = ({ open, currentUser, language, onClose, onCreate, onNotify }) => {
  const isKo = language === 'ko';
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<MagazineEventCategory>('Team Building');
  const [date, setDate] = useState('2027-01-20');
  const [timeRange, setTimeRange] = useState('08:00 – 16:00');
  const [location, setLocation] = useState('');
  const [deadline, setDeadline] = useState('2027-01-15');
  const [limit, setLimit] = useState(150);
  const [description, setDescription] = useState('');
  const [coverImage, setCoverImage] = useState<string>(NHIP_CAU_IMAGES.teamBuilding);
  const [err, setErr] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    const res = onCreate({
      title: title.trim(),
      category,
      organizer: currentUser.vendorScope === 'ALL' ? 'Ban Văn hóa Outsourcing Group' : `Ban Công đoàn ${currentUser.vendorScope}`,
      participatingVendors: currentUser.vendorScope === 'ALL' ? 'ALL' : [currentUser.vendorScope],
      date,
      timeRange,
      location: location.trim(),
      description: description.trim() || 'Hoạt động gắn kết cộng đồng Outsourcing Group.',
      coverImage,
      registrationDeadline: deadline,
      participantLimit: limit,
      status: 'Open',
    });
    if (!res.ok) {
      setErr(res.error || 'Error');
      return;
    }
    setTitle('');
    setLocation('');
    setDescription('');
    onNotify('Đã phát hành sự kiện mới lên Nhịp Cầu!');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#D97706] text-white px-5 py-3 flex items-center justify-between">
          <span className="text-sm font-bold">
            {isKo ? '새 행사 등록' : 'Tạo Sự kiện Cộng đồng mới'}
          </span>
          <button type="button" onClick={onClose} className="cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 space-y-3 text-xs">
          <div>
            <label className="block font-bold mb-1">Tên sự kiện *</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: Giải Cầu lông Giao hữu 7 Vendor"
              className="w-full border border-[#D4CCB8] bg-white px-3 py-2"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold mb-1">Danh mục</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as MagazineEventCategory)}
                className="w-full border border-[#D4CCB8] bg-white px-2.5 py-2"
              >
                {EVENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1">Địa điểm *</label>
              <input
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="VD: SEV Center"
                className="w-full border border-[#D4CCB8] bg-white px-3 py-2"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold mb-1">Ngày tổ chức</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full border border-[#D4CCB8] bg-white px-2.5 py-2 font-mono-data"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Khung giờ</label>
              <input
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value)}
                className="w-full border border-[#D4CCB8] bg-white px-2.5 py-2 font-mono-data"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold mb-1">Hạn đăng ký</label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full border border-[#D4CCB8] bg-white px-2.5 py-2 font-mono-data"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Giới hạn người tham gia</label>
              <input
                type="number"
                min={10}
                value={limit}
                onChange={(e) => setLimit(Number(e.target.value))}
                className="w-full border border-[#D4CCB8] bg-white px-2.5 py-2 font-mono-data"
              />
            </div>
          </div>
          <div>
            <label className="block font-bold mb-1">Mô tả chi tiết</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full border border-[#D4CCB8] bg-white px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Chọn ảnh bìa</label>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
              {PRESET_PHOTOS.map((p) => (
                <button
                  key={p.url}
                  type="button"
                  onClick={() => setCoverImage(p.url)}
                  className={`border-2 overflow-hidden cursor-pointer ${
                    coverImage === p.url ? 'border-[#C2410C]' : 'border-transparent'
                  }`}
                >
                  <img src={p.url} alt={p.label} referrerPolicy="no-referrer" className="w-full h-9 object-cover" />
                </button>
              ))}
            </div>
          </div>
          {err && <div className="text-[#B91C1C] font-semibold">{err}</div>}
          <div className="flex justify-end gap-2 pt-2 border-t border-[#D4CCB8]">
            <button type="button" onClick={onClose} className="px-3 py-1.5 border border-[#D4CCB8] bg-white cursor-pointer">
              Hủy
            </button>
            <button type="submit" className="px-4 py-1.5 bg-[#0B192C] text-white font-bold cursor-pointer">
              Tạo sự kiện
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

// =========================================================================
// GALLERY LIGHTBOX & UPLOAD MODAL
// =========================================================================
export const GalleryLightboxModal: React.FC<{
  items: MagazineGalleryItem[];
  activeId: string | null;
  onClose: () => void;
  onNavigate: (id: string) => void;
}> = ({ items, activeId, onClose, onNavigate }) => {
  if (!activeId) return null;
  const idx = items.findIndex((i) => i.id === activeId);
  if (idx < 0) return null;
  const item = items[idx];
  const prev = items[(idx - 1 + items.length) % items.length];
  const next = items[(idx + 1) % items.length];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="max-w-4xl w-full bg-[#14181F] text-white border border-[#334155] relative"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-2.5 flex items-center justify-between border-b border-[#334155] text-xs">
          <span>
            <strong>{item.albumName}</strong> · {item.vendorId === 'ALL' ? '7 Vendors' : item.vendorId} · {item.uploadDate}
          </span>
          <button type="button" onClick={onClose} className="text-[#CBD5E1] hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="relative bg-black flex items-center justify-center">
          <MagazineImage
            src={item.imageUrl}
            alt={item.caption}
            className="max-h-[70vh] w-full object-contain"
          />
          {items.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous photo"
                onClick={() => onNavigate(prev.id)}
                className="absolute left-2 top-1/2 -translate-y-1/2 p-2 bg-black/60 hover:bg-black text-white cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                aria-label="Next photo"
                onClick={() => onNavigate(next.id)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-black/60 hover:bg-black text-white cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}
        </div>
        <div className="px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-2">
          <p className="text-[#F1F5F9] font-serif-editorial text-sm">{item.caption}</p>
          <span className="text-[#94A3B8] shrink-0">
            Đăng bởi {item.uploadedBy} ({idx + 1}/{items.length})
          </span>
        </div>
      </div>
    </div>
  );
};

export const GalleryUploadModal: React.FC<{
  open: boolean;
  vendors: Vendor[];
  events: MagazineEvent[];
  currentUser: UserProfile;
  uploadEvidenceFile: (file: File) => Promise<EvidenceFile>;
  onClose: () => void;
  onUpload: (item: Omit<MagazineGalleryItem, 'id' | 'uploadedBy' | 'uploadDate'>) => {
    ok: boolean;
    error?: string;
  };
  onNotify: (msg: string) => void;
}> = ({ open, vendors, events, currentUser, uploadEvidenceFile, onClose, onUpload, onNotify }) => {
  const [albumName, setAlbumName] = useState('Team Building 7 Vendor 2026');
  const [vendorId, setVendorId] = useState<VendorId | 'ALL'>(
    currentUser.vendorScope === 'ALL' ? 'ALL' : currentUser.vendorScope
  );
  const [eventId, setEventId] = useState('');
  const [caption, setCaption] = useState('');
  const [imageUrl, setImageUrl] = useState<string>(NHIP_CAU_IMAGES.teamBuilding);
  const [uploading, setUploading] = useState(false);

  if (!open) return null;

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await uploadEvidenceFile(file);
      setImageUrl(res.url);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const res = onUpload({
            albumName: albumName.trim() || 'Khoảnh khắc đẹp',
            vendorId,
            eventId: eventId || undefined,
            imageUrl,
            caption: caption.trim(),
          });
          if (res.ok) {
            setCaption('');
            onNotify('Đã thêm ảnh mới vào Thư viện Ảnh Nhịp Cầu!');
            onClose();
          }
        }}
        className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-md w-full shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#0B192C] text-white px-5 py-3 flex items-center justify-between">
          <span className="text-sm font-bold inline-flex items-center gap-2">
            <ImagePlus className="w-4 h-4 text-[#FDE68A]" /> Đăng ảnh vào Gallery
          </span>
          <button type="button" onClick={onClose} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 space-y-3 text-xs">
          <div>
            <label className="block font-bold mb-1">Tên Album</label>
            <input
              value={albumName}
              onChange={(e) => setAlbumName(e.target.value)}
              className="w-full border border-[#D4CCB8] bg-white px-3 py-1.5"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-bold mb-1">Vendor</label>
              <select
                disabled={currentUser.vendorScope !== 'ALL'}
                value={vendorId}
                onChange={(e) => setVendorId(e.target.value as VendorId | 'ALL')}
                className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5"
              >
                {currentUser.vendorScope === 'ALL' && <option value="ALL">Chung 7 Vendor</option>}
                {vendors.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.id}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1">Gắn sự kiện (tùy chọn)</label>
              <select
                value={eventId}
                onChange={(e) => setEventId(e.target.value)}
                className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5"
              >
                <option value="">— Không —</option>
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block font-bold mb-1">Chú thích ảnh *</label>
            <input
              required
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Mô tả khoảnh khắc đáng nhớ..."
              className="w-full border border-[#D4CCB8] bg-white px-3 py-1.5"
            />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold">Chọn ảnh</span>
              <label className="inline-flex items-center gap-1 px-2 py-1 border border-[#D4CCB8] bg-white cursor-pointer">
                <Upload className="w-3 h-3" /> {uploading ? 'Đang tải...' : 'Tải từ máy'}
                <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
              </label>
            </div>
            <MagazineImage src={imageUrl} alt="Preview" className="w-full h-32 object-cover border border-[#D4CCB8]" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="px-3 py-1.5 border border-[#D4CCB8] bg-white cursor-pointer">
              Hủy
            </button>
            <button type="submit" className="px-4 py-1.5 bg-[#0B192C] text-white font-bold cursor-pointer">
              Đăng ảnh
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

// =========================================================================
// ADD RECOGNITION MODAL (Group Admin only)
// =========================================================================
export const AddRecognitionModal: React.FC<{
  open: boolean;
  vendors: Vendor[];
  onClose: () => void;
  onAdd: (rec: Omit<MagazineRecognition, 'id'>) => { ok: boolean; error?: string };
  onNotify: (msg: string) => void;
}> = ({ open, vendors, onClose, onAdd, onNotify }) => {
  const [category, setCategory] = useState<RecognitionCategory>('Gương mặt tiêu biểu');
  const [honoreeName, setHonoreeName] = useState('');
  const [roleOrDept, setRoleOrDept] = useState('');
  const [vendorId, setVendorId] = useState<VendorId>(vendors[0]?.id || 'KHV');
  const [period, setPeriod] = useState('Tháng 12/2026');
  const [achievement, setAchievement] = useState('');
  const [isSpotlight, setIsSpotlight] = useState(false);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const res = onAdd({
            category,
            honoreeName: honoreeName.trim(),
            roleOrDept: roleOrDept.trim() || 'Thành viên Outsourcing Group',
            vendorId,
            period: period.trim(),
            achievement: achievement.trim(),
            isSpotlight,
            photoUrl: NHIP_CAU_IMAGES.inspiringWorker,
          });
          if (res.ok) {
            setHonoreeName('');
            setAchievement('');
            onNotify('Đã thêm vinh danh mới vào Bảng Vinh Danh.');
            onClose();
          } else {
            onNotify(res.error || 'Error');
          }
        }}
        className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-md w-full shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#B45309] text-white px-5 py-3 flex items-center justify-between">
          <span className="text-sm font-bold">Thêm Vinh danh mới</span>
          <button type="button" onClick={onClose} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-bold mb-1">Hạng mục</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as RecognitionCategory)}
                className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5"
              >
                {RECOGNITION_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1">Vendor</label>
              <select
                value={vendorId}
                onChange={(e) => setVendorId(e.target.value as VendorId)}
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
            <label className="block font-bold mb-1">Cá nhân / Tập thể *</label>
            <input
              required
              value={honoreeName}
              onChange={(e) => setHonoreeName(e.target.value)}
              className="w-full border border-[#D4CCB8] bg-white px-3 py-1.5"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-bold mb-1">Bộ phận / Chức vụ</label>
              <input
                value={roleOrDept}
                onChange={(e) => setRoleOrDept(e.target.value)}
                className="w-full border border-[#D4CCB8] bg-white px-3 py-1.5"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Kỳ vinh danh</label>
              <input
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="w-full border border-[#D4CCB8] bg-white px-3 py-1.5"
              />
            </div>
          </div>
          <div>
            <label className="block font-bold mb-1">Thành tích nổi bật *</label>
            <textarea
              required
              rows={2}
              value={achievement}
              onChange={(e) => setAchievement(e.target.value)}
              className="w-full border border-[#D4CCB8] bg-white px-3 py-1.5"
            />
          </div>
          <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={isSpotlight}
              onChange={(e) => setIsSpotlight(e.target.checked)}
              className="accent-[#B45309]"
            />
            Đặt làm Vinh danh Tiêu điểm trên Trang chủ
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="px-3 py-1.5 border border-[#D4CCB8] bg-white cursor-pointer">
              Hủy
            </button>
            <button type="submit" className="px-4 py-1.5 bg-[#0B192C] text-white font-bold cursor-pointer">
              Lưu vinh danh
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
