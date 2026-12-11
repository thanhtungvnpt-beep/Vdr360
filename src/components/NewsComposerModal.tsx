import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  FileEdit,
  Languages,
  Newspaper,
  Pin,
  Send,
  Upload,
  X,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { IMAGE_ASSETS } from '../data/demoData';
import {
  DEPT_LABELS_I18N,
  NAV_LABELS_I18N,
  trArticle,
  trArticleCategory,
} from '../i18n/translations';
import {
  DepartmentId,
  NewsArticle,
  PageId,
  VendorId,
} from '../types/platform';

const CATEGORY_OPTIONS: NewsArticle['category'][] = [
  'RỦI RO',
  'CẢNH BÁO',
  'TÍCH CỰC',
  'THIẾT BỊ',
  'CHẤT LƯỢNG',
  'VẬT TƯ',
  'MODEL MỚI',
];

const LINKED_PAGES: PageId[] = [
  'vendor-daily',
  'control-tower',
  'production',
  'eqm',
  'quality',
  'manpower',
  'material',
  'new-model',
  'kaizen',
];

export const NewsComposerModal: React.FC = () => {
  const {
    isNewsComposerOpen,
    newsComposerPreset,
    closeNewsComposer,
    publishArticle,
    vendors,
    currentUser,
    isVendorLocked,
    language,
    setActiveArticle,
    getAuthHeaders,
    uploadEvidenceFile,
  } = usePlatform();

  const isKo = language === 'ko';
  const canPublishDirect = currentUser.vendorScope === 'ALL' && currentUser.canCreate;
  const selectableVendors = isVendorLocked
    ? vendors.filter((v) => v.id === currentUser.vendorScope)
    : vendors;

  const [category, setCategory] = useState<NewsArticle['category']>('CẢNH BÁO');
  const [vendorId, setVendorId] = useState<VendorId>('KTECH');
  const [department, setDepartment] = useState<DepartmentId>('Production');
  const [linkedPage, setLinkedPage] = useState<PageId>('control-tower');
  const [imageUrl, setImageUrl] = useState<string>(IMAGE_ASSETS.heroSmt);
  const [uploadedPhotoName, setUploadedPhotoName] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadPhotoError, setUploadPhotoError] = useState<string | null>(null);
  const [headline, setHeadline] = useState('');
  const [summary, setSummary] = useState('');
  const [bodyText, setBodyText] = useState('');
  const [koHeadline, setKoHeadline] = useState('');
  const [koSummary, setKoSummary] = useState('');
  const [koBodyText, setKoBodyText] = useState('');
  const [pinned, setPinned] = useState(false);
  const [showKoFields, setShowKoFields] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [translateError, setTranslateError] = useState<string | null>(null);
  const [translateSuccess, setTranslateSuccess] = useState(false);

  useEffect(() => {
    if (!isNewsComposerOpen) return;
    setCategory(newsComposerPreset?.category || 'CẢNH BÁO');
    setVendorId(
      newsComposerPreset?.vendorId ||
        (currentUser.vendorScope !== 'ALL' ? currentUser.vendorScope : 'KTECH')
    );
    setDepartment(
      newsComposerPreset?.department ||
        (currentUser.departmentScope !== 'ALL' ? currentUser.departmentScope : 'Production')
    );
    setLinkedPage(newsComposerPreset?.linkedPage || 'control-tower');
    setImageUrl(newsComposerPreset?.imageUrl || IMAGE_ASSETS.heroSmt);
    setHeadline(newsComposerPreset?.headline || '');
    setSummary(newsComposerPreset?.summary || '');
    setBodyText(
      newsComposerPreset?.fullText ? newsComposerPreset.fullText.join('\n\n') : ''
    );
    setKoHeadline(newsComposerPreset?.koHeadline || '');
    setKoSummary(newsComposerPreset?.koSummary || '');
    setKoBodyText(
      newsComposerPreset?.koFullText ? newsComposerPreset.koFullText.join('\n\n') : ''
    );
    setPinned(Boolean(newsComposerPreset?.pinned));
    setShowKoFields(Boolean(newsComposerPreset?.koHeadline || isKo));
    setUploadedPhotoName(null);
    setUploadPhotoError(null);
    setTranslateError(null);
    setTranslateSuccess(false);
  }, [isNewsComposerOpen, newsComposerPreset, currentUser, isKo]);

  if (!isNewsComposerOpen) return null;

  const handleAiTranslate = async (targetLang: 'ko' | 'vi') => {
    setTranslating(true);
    setTranslateError(null);
    setTranslateSuccess(false);
    try {
      const sourceFields =
        targetLang === 'ko'
          ? {
              headline: headline.trim() || 'Tin điều hành',
              summary: summary.trim() || headline.trim(),
              body: bodyText.trim() || summary.trim() || headline.trim(),
            }
          : {
              headline: koHeadline.trim() || '운영 뉴스',
              summary: koSummary.trim() || koHeadline.trim(),
              body: koBodyText.trim() || koSummary.trim() || koHeadline.trim(),
            };

      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ fields: sourceFields, targetLang }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      const tr = data.translated || {};
      if (targetLang === 'ko') {
        if (tr.headline) setKoHeadline(tr.headline);
        if (tr.summary) setKoSummary(tr.summary);
        if (tr.body) setKoBodyText(tr.body);
        setShowKoFields(true);
      } else {
        if (tr.headline) setHeadline(tr.headline);
        if (tr.summary) setSummary(tr.summary);
        if (tr.body) setBodyText(tr.body);
      }
      setTranslateSuccess(true);
    } catch (err: unknown) {
      setTranslateError(
        err instanceof Error
          ? err.message
          : isKo
            ? 'AI 번역 서버에 연결할 수 없습니다.'
            : 'Không thể kết nối dịch vụ AI dịch thuật.'
      );
    } finally {
      setTranslating(false);
    }
  };

  const IMAGE_CHOICES = [
    { label: isKo ? 'SMT 자동화 라인' : 'Dây chuyền SMT tự động', url: IMAGE_ASSETS.heroSmt },
    { label: isKo ? 'CNC 정밀 가공' : 'Trung tâm CNC', url: IMAGE_ASSETS.eqmCnc },
    { label: isKo ? 'AOI 광학 검사' : 'Phòng kiểm tra AOI', url: IMAGE_ASSETS.qualityLab },
    { label: isKo ? '조립 라인 전경' : 'Dây chuyền lắp ráp', url: IMAGE_ASSETS.manpowerTeam },
    { label: isKo ? 'SMD 자재 창고' : 'Kho linh kiện SMD', url: IMAGE_ASSETS.materialWarehouse },
    { label: isKo ? '신모델 JIG 셋업' : 'Setup JIG Model mới', url: IMAGE_ASSETS.newModelSetup },
  ];

  const handleSubmit = (requestedStatus: NewsArticle['publishStatus']) => {
    if (!headline.trim() && !koHeadline.trim()) return;
    const paragraphs = bodyText
      .split(/\n+/)
      .map((p) => p.trim())
      .filter(Boolean);
    const koParagraphs = koBodyText
      .split(/\n+/)
      .map((p) => p.trim())
      .filter(Boolean);

    const created = publishArticle(
      {
        category,
        vendorId,
        department,
        linkedPage,
        imageUrl,
        headline: headline.trim() || koHeadline.trim(),
        summary: summary.trim() || headline.trim() || koSummary.trim(),
        fullText:
          paragraphs.length > 0
            ? paragraphs
            : [summary.trim() || headline.trim() || koSummary.trim()],
        koHeadline: koHeadline.trim() || undefined,
        koSummary: koSummary.trim() || undefined,
        koFullText: koParagraphs.length > 0 ? koParagraphs : undefined,
        sourceType: newsComposerPreset?.sourceType || 'Editorial',
        pinned,
      },
      requestedStatus
    );
    closeNewsComposer();
    if (created.publishStatus === 'Published') {
      setActiveArticle(created);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-3 sm:p-5"
      onClick={closeNewsComposer}
    >
      <div
        className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-3xl w-full max-h-[92vh] overflow-y-auto shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#0B192C] text-white px-5 py-3.5 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-2">
            <Newspaper className="w-4 h-4 text-[#FDE68A]" />
            <div>
              <div className="text-[10px] uppercase tracking-widest text-[#94A3B8]">
                {isKo ? 'VENDOR DAILY 뉴스룸 편집국' : 'TÒA SOẠN VENDOR DAILY · PHÁT HÀNH BẢN TIN'}
              </div>
              <h3 className="font-serif-editorial text-base font-bold">
                {isKo ? '운영 뉴스 작성 및 발행' : 'Biên tập & Xuất bản Bản tin Điều hành'}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={closeNewsComposer}
            className="p-1 text-[#CBD5E1] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          {/* Role Publishing Rule Strip */}
          <div className="bg-[#F2EDE1] border border-[#D4CCB8] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-bold text-[#0B192C]">{currentUser.name}</span>{' '}
              <span className="text-[#475569]">({currentUser.role})</span>
            </div>
            <div className="text-[11px] font-semibold text-[#14181F]">
              {canPublishDirect
                ? isKo
                  ? '권한: 즉시 발행 또는 초안 저장 가능'
                  : 'Quyền hạn: Xuất bản trực tiếp hoặc lưu nháp'
                : isKo
                  ? '권한: 기사 제출 시 중앙 편집국(Admin) 승인 후 1면에 게시됩니다'
                  : 'Quyền hạn: Bài gửi từ Vendor sẽ vào hàng chờ Central Group Admin duyệt'}
            </div>
          </div>

          {/* Metadata Selectors */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block font-bold mb-1 text-[#334155]">
                {isKo ? '카테고리' : 'Chuyên mục'}
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as NewsArticle['category'])}
                className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5 font-semibold"
              >
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {trArticleCategory(c, language)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1 text-[#334155]">Vendor</label>
              <select
                value={isVendorLocked ? currentUser.vendorScope : vendorId}
                disabled={isVendorLocked}
                onChange={(e) => setVendorId(e.target.value as VendorId)}
                className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5 font-semibold disabled:bg-[#FEF3C7] disabled:cursor-not-allowed"
              >
                {selectableVendors.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.id}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1 text-[#334155]">
                {isKo ? '관련 부서' : 'Bộ phận'}
              </label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value as DepartmentId)}
                className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5 font-semibold"
              >
                {(Object.keys(DEPT_LABELS_I18N.vi) as DepartmentId[]).map((d) => (
                  <option key={d} value={d}>
                    {DEPT_LABELS_I18N[language][d]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1 text-[#334155]">
                {isKo ? '연결 페이지' : 'Trang liên kết'}
              </label>
              <select
                value={linkedPage}
                onChange={(e) => setLinkedPage(e.target.value as PageId)}
                className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5 font-semibold"
              >
                {LINKED_PAGES.map((p) => (
                  <option key={p} value={p}>
                    {NAV_LABELS_I18N[language][p]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Vietnamese Primary Copy */}
          <div className="bg-white border border-[#D4CCB8] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5DEC9] pb-2">
              <span className="font-bold uppercase tracking-wider text-[#0B192C]">
                {isKo ? '기사 본문 (베트남어 / 기본)' : 'Nội dung bản tin (Tiếng Việt)'}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={translating || (!headline.trim() && !summary.trim() && !bodyText.trim())}
                  onClick={() => handleAiTranslate('ko')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#0B192C] text-white text-[11px] font-bold hover:bg-[#1E3A5F] disabled:opacity-40 cursor-pointer"
                >
                  <Languages className="w-3.5 h-3.5 text-[#FDE68A]" />
                  {translating
                    ? isKo
                      ? '번역 중...'
                      : 'Đang dịch AI...'
                    : isKo
                      ? 'AI 번역 VI → KO'
                      : 'AI Dịch sang tiếng Hàn (KO)'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowKoFields((v) => !v)}
                  className="text-[11px] font-semibold text-[#0B192C] underline cursor-pointer"
                >
                  {showKoFields
                    ? isKo
                      ? '한국어 입력 닫기'
                      : 'Ẩn phần tiếng Hàn'
                    : isKo
                      ? '+ 한국어 입력 열기'
                      : '+ Mở ô tiếng Hàn (KO)'}
                </button>
              </div>
            </div>
            {translateError && (
              <div className="bg-[#FEE2E2] border border-[#FECACA] text-[#B91C1C] px-3 py-2 text-xs">
                {translateError}
              </div>
            )}
            {translateSuccess && (
              <div className="bg-[#DCFCE7] border border-[#BBF7D0] text-[#15803D] px-3 py-1.5 text-xs font-semibold">
                {isKo
                  ? 'Gemini AI 이중 언어 번역이 완료되었습니다.'
                  : 'Gemini AI đã tự động dịch song ngữ Việt ↔ Hàn thành công!'}
              </div>
            )}
            <div>
              <label className="block font-bold mb-1">
                {isKo ? '제목 (Headline)' : 'Tiêu đề bài báo (Headline)'} *
              </label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder={
                  isKo
                    ? '예: KTECH CNC ON3 라인 베어링 교체 완료, 정상 가동 재개'
                    : 'VD: KTECH hoàn tất thay vòng bi CNC-KTC-014, khôi phục Line KTC-L03'
                }
                className="w-full border border-[#D4CCB8] bg-[#FAF7F0] px-3 py-2 text-sm font-serif-editorial font-bold"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">
                {isKo ? '요약 (Executive Summary)' : 'Tóm tắt điều hành (Summary)'}
              </label>
              <input
                type="text"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder={
                  isKo
                    ? '1~2문장으로 핵심 영향 및 조치 결과를 요약하세요.'
                    : 'Tóm tắt tác động vận hành và kết quả hành động trong 1–2 câu.'
                }
                className="w-full border border-[#D4CCB8] bg-[#FAF7F0] px-3 py-1.5"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">
                {isKo ? '상세 본문 (단락 구분은 빈 줄 사용)' : 'Nội dung chi tiết (Mỗi đoạn cách nhau bằng Enter)'}
              </label>
              <textarea
                rows={4}
                value={bodyText}
                onChange={(e) => setBodyText(e.target.value)}
                placeholder={
                  isKo
                    ? '현장 상황, 수치 근거 및 후속 일정을 작성하세요...'
                    : 'Mô tả bối cảnh hiện trường, số liệu đối soát và kế hoạch tiếp theo...'
                }
                className="w-full border border-[#D4CCB8] bg-[#FAF7F0] px-3 py-2 leading-relaxed"
              />
            </div>
          </div>

          {/* Optional Korean Bilingual Fields */}
          {showKoFields && (
            <div className="bg-white border border-[#D4CCB8] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5DEC9] pb-2">
                <span className="font-bold uppercase tracking-wider text-[#0B192C]">
                  {isKo ? '한국어 동시 발행 (KO)' : 'Phiên bản song ngữ tiếng Hàn (KO)'}
                </span>
                <button
                  type="button"
                  disabled={translating || (!koHeadline.trim() && !koSummary.trim() && !koBodyText.trim())}
                  onClick={() => handleAiTranslate('vi')}
                  className="inline-flex items-center gap-1 px-2 py-0.5 border border-[#0B192C] bg-[#FAF7F0] text-[#0B192C] text-[11px] font-semibold hover:bg-[#F2EDE1] disabled:opacity-40 cursor-pointer"
                >
                  <Languages className="w-3 h-3" />
                  {isKo ? 'AI 번역 KO → VI' : 'AI Dịch ngược KO → VI'}
                </button>
              </div>
              <div>
                <label className="block font-bold mb-1">한국어 제목</label>
                <input
                  type="text"
                  value={koHeadline}
                  onChange={(e) => setKoHeadline(e.target.value)}
                  className="w-full border border-[#D4CCB8] bg-[#FAF7F0] px-3 py-1.5"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">한국어 요약</label>
                <input
                  type="text"
                  value={koSummary}
                  onChange={(e) => setKoSummary(e.target.value)}
                  className="w-full border border-[#D4CCB8] bg-[#FAF7F0] px-3 py-1.5"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">한국어 본문</label>
                <textarea
                  rows={3}
                  value={koBodyText}
                  onChange={(e) => setKoBodyText(e.target.value)}
                  className="w-full border border-[#D4CCB8] bg-[#FAF7F0] px-3 py-1.5"
                />
              </div>
            </div>
          )}

          {/* Photo & Pin Controls */}
          <div className="bg-white border border-[#D4CCB8] p-3 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
              <div>
                <label className="block font-bold mb-1">
                  {isKo ? '현장 보도 사진 선택 또는 업로드' : 'Chọn ảnh mẫu hoặc tải ảnh hiện trường'}
                </label>
                <select
                  value={IMAGE_CHOICES.some((i) => i.url === imageUrl) ? imageUrl : ''}
                  onChange={(e) => {
                    if (e.target.value) {
                      setImageUrl(e.target.value);
                      setUploadedPhotoName(null);
                    }
                  }}
                  className="w-full border border-[#D4CCB8] bg-[#FAF7F0] px-2.5 py-1.5 font-semibold"
                >
                  {!IMAGE_CHOICES.some((i) => i.url === imageUrl) && (
                    <option value="">{uploadedPhotoName || (isKo ? '업로드된 현장 사진' : 'Ảnh hiện trường đã tải lên')}</option>
                  )}
                  {IMAGE_CHOICES.map((img) => (
                    <option key={img.url} value={img.url}>
                      {img.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-4">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#0B192C] bg-[#FAF7F0] text-[#0B192C] font-bold hover:bg-[#F2EDE1] cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>
                    {uploadingPhoto
                      ? isKo
                        ? '업로드 중...'
                        : 'Đang tải...'
                      : isKo
                        ? '현장 사진 업로드'
                        : 'Tải ảnh thật (PNG/JPG)'}
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={uploadingPhoto}
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      if (file.size > 3 * 1024 * 1024) {
                        setUploadPhotoError(isKo ? '최대 3MB 이미지까지 지원됩니다.' : 'Ảnh tối đa 3 MB.');
                        return;
                      }
                      setUploadingPhoto(true);
                      setUploadPhotoError(null);
                      try {
                        const ev = await uploadEvidenceFile(file);
                        setImageUrl(ev.url);
                        setUploadedPhotoName(ev.name);
                      } catch {
                        setUploadPhotoError(isKo ? '사진 업로드에 실패했습니다.' : 'Không thể tải ảnh lên.');
                      } finally {
                        setUploadingPhoto(false);
                        e.target.value = '';
                      }
                    }}
                  />
                </label>
                {canPublishDirect && (
                  <label className="inline-flex items-center gap-2 font-semibold text-[#14181F] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pinned}
                      onChange={(e) => setPinned(e.target.checked)}
                      className="w-4 h-4 accent-[#B91C1C]"
                    />
                    <Pin className="w-3.5 h-3.5 text-[#B91C1C]" />
                    <span>{isKo ? '1면 상단 고정 (Pin)' : 'Ghim lên đầu trang nhất'}</span>
                  </label>
                )}
              </div>
            </div>
            {uploadPhotoError && (
              <div className="bg-[#FEE2E2] border border-[#FECACA] text-[#B91C1C] px-2.5 py-1 text-[11px]">
                {uploadPhotoError}
              </div>
            )}
            {uploadedPhotoName && (
              <div className="flex items-center gap-3 bg-[#FAF7F0] border border-[#E5DEC9] p-2">
                <img src={imageUrl} alt={uploadedPhotoName} className="w-16 h-12 object-cover border border-[#D4CCB8]" />
                <div className="text-[11px]">
                  <div className="font-bold text-[#15803D]">{isKo ? '현장 사진 업로드 완료' : 'Đã đính kèm ảnh hiện trường'}</div>
                  <div className="font-mono-data text-[#475569]">{uploadedPhotoName}</div>
                </div>
              </div>
            )}
          </div>

          {/* Actions Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#D4CCB8]">
            <button
              type="button"
              onClick={closeNewsComposer}
              className="px-3 py-2 border border-[#D4CCB8] bg-white font-semibold cursor-pointer"
            >
              {isKo ? '취소' : 'Hủy bỏ'}
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleSubmit('Draft')}
                className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#0B192C] bg-white text-[#0B192C] font-semibold hover:bg-[#F2EDE1] cursor-pointer"
              >
                <FileEdit className="w-3.5 h-3.5" />
                {isKo ? '초안 저장' : 'Lưu nháp'}
              </button>
              {canPublishDirect ? (
                <button
                  type="button"
                  onClick={() => handleSubmit('Published')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#B91C1C] text-white font-bold hover:bg-[#991B1B] cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {isKo ? '즉시 발행 (Publish)' : 'Xuất bản ngay lên Vendor Daily'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleSubmit('Pending Review')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B192C] text-white font-bold hover:bg-[#1E3A5F] cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  {isKo ? '편집국 승인 요청' : 'Gửi Tòa soạn duyệt'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const NewsArchiveModal: React.FC<{ open: boolean; onClose: () => void }> = ({
  open,
  onClose,
}) => {
  const {
    articles,
    setActiveArticle,
    openNewsComposer,
    setActivePage,
    currentUser,
    isVendorLocked,
    selectedVendorFilter,
    language,
  } = usePlatform();
  const [filterCat, setFilterCat] = useState<string>('ALL');

  if (!open) return null;
  const isKo = language === 'ko';

  const publishedList = articles
    .filter((a) => (a.publishStatus ?? 'Published') === 'Published')
    .filter((a) => !isVendorLocked || a.vendorId === currentUser.vendorScope)
    .filter((a) => selectedVendorFilter === 'ALL' || a.vendorId === selectedVendorFilter)
    .filter((a) => filterCat === 'ALL' || a.category === filterCat)
    .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#0B192C] text-white px-5 py-3.5 flex items-center justify-between sticky top-0 z-10">
          <div>
            <div className="text-[10px] uppercase tracking-widest text-[#94A3B8]">
              VENDOR DAILY ARCHIVE · {publishedList.length}{' '}
              {isKo ? '건의 발행 기사' : 'BẢN TIN ĐÃ XUẤT BẢN'}
            </div>
            <h3 className="font-serif-editorial text-lg font-bold">
              {isKo ? '전체 운영 뉴스 아카이브' : 'Kho lưu trữ Toàn bộ Bản tin Vận hành'}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            {currentUser.canCreate && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  openNewsComposer();
                }}
                className="px-3 py-1 bg-[#B91C1C] text-white text-xs font-bold cursor-pointer"
              >
                + {isKo ? '새 기사 작성' : 'Đăng tin mới'}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1 text-[#CBD5E1] hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="px-5 py-2.5 bg-[#F2EDE1] border-b border-[#D4CCB8] flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFilterCat('ALL')}
              className={`px-2.5 py-1 font-semibold cursor-pointer ${
                filterCat === 'ALL'
                  ? 'bg-[#0B192C] text-white'
                  : 'bg-white border border-[#D4CCB8] text-[#334155]'
              }`}
            >
              {isKo ? '전체' : 'Tất cả'}
            </button>
            {CATEGORY_OPTIONS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setFilterCat(c)}
                className={`px-2.5 py-1 font-semibold cursor-pointer ${
                  filterCat === c
                    ? 'bg-[#0B192C] text-white'
                    : 'bg-white border border-[#D4CCB8] text-[#334155]'
                }`}
              >
                {trArticleCategory(c, language)}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              onClose();
              setActivePage('control-tower');
            }}
            className="text-xs font-bold text-[#0B192C] underline cursor-pointer"
          >
            {isKo ? '뉴스룸 관리(Control Tower) →' : 'Mở Tòa soạn (Control Tower) →'}
          </button>
        </div>

        <div className="p-5 divide-y divide-[#D4CCB8]">
          {publishedList.map((raw) => {
            const art = trArticle(raw, language);
            return (
              <button
                key={art.id}
                type="button"
                onClick={() => {
                  onClose();
                  setActiveArticle(raw);
                }}
                className="w-full py-3.5 text-left hover:bg-white px-3 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2 cursor-pointer"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-data text-[#64748B]">
                    <span className="font-bold text-[#14181F]">
                      {trArticleCategory(art.category, language)}
                    </span>
                    <span>·</span>
                    <span className="font-bold text-[#0B192C]">{art.vendorId}</span>
                    <span>·</span>
                    <span>{art.date}</span>
                    <span>·</span>
                    <span>{art.author}</span>
                    {raw.pinned && (
                      <>
                        <span>·</span>
                        <span className="text-[#B91C1C] font-bold">
                          {isKo ? '고정됨 (PINNED)' : 'GHIM TRANG NHẤT'}
                        </span>
                      </>
                    )}
                    {raw.sourceType && raw.sourceType !== 'Editorial' && (
                      <>
                        <span>·</span>
                        <span className="text-[#B45309] font-bold">{raw.sourceType}</span>
                      </>
                    )}
                  </div>
                  <div className="font-serif-editorial text-base font-bold text-[#14181F]">
                    {art.headline}
                  </div>
                  <div className="text-xs text-[#475569] line-clamp-1">{art.summary}</div>
                </div>
                <span className="text-xs font-semibold text-[#0B192C] shrink-0">
                  {isKo ? '읽기 →' : 'Đọc chi tiết →'}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
