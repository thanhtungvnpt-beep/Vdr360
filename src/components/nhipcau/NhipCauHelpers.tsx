import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Cake,
  CalendarDays,
  Camera,
  Factory,
  Heart,
  Home,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  Language,
  MagazineArticleStatus,
  MagazineCategory,
  MagazineEventCategory,
  MagazineTabId,
  RecognitionCategory,
  UserProfile,
} from '../../types/platform';

export const MAGAZINE_CATEGORIES: {
  id: MagazineTabId;
  label: string;
  koLabel: string;
  shortLabel: string;
  icon: React.FC<{ className?: string }>;
  accent: string;
}[] = [
  { id: 'trang-chu', label: 'Trang chủ', koLabel: '홈', shortLabel: 'Trang chủ', icon: Home, accent: '#0B192C' },
  {
    id: 'hoat-dong-ket-noi',
    label: 'Hoạt động kết nối',
    koLabel: '소통 활동',
    shortLabel: 'Kết nối',
    icon: Users,
    accent: '#0F766E',
  },
  {
    id: 'guong-mat',
    label: 'Gương mặt Outsourcing',
    koLabel: '이달의 인물',
    shortLabel: 'Gương mặt',
    icon: Award,
    accent: '#B45309',
  },
  {
    id: 'sinh-nhat',
    label: 'Sinh nhật & Chúc mừng',
    koLabel: '생일·축하',
    shortLabel: 'Sinh nhật',
    icon: Cake,
    accent: '#C2410C',
  },
  {
    id: 'vi-cong-dong',
    label: 'Vì cộng đồng',
    koLabel: '사회 공헌',
    shortLabel: 'Cộng đồng',
    icon: Heart,
    accent: '#B91C1C',
  },
  {
    id: 'van-hoa-an-toan',
    label: 'Văn hóa & An toàn',
    koLabel: '문화·안전',
    shortLabel: 'Văn hóa & An toàn',
    icon: ShieldCheck,
    accent: '#1E3A8A',
  },
  {
    id: 'khoanh-khac-dep',
    label: 'Khoảnh khắc đẹp',
    koLabel: '포토 스토리',
    shortLabel: 'Khoảnh khắc',
    icon: Camera,
    accent: '#0369A1',
  },
  {
    id: 'chia-se-hoc-hoi',
    label: 'Chia sẻ & Học hỏi',
    koLabel: '지식 공유',
    shortLabel: 'Học hỏi',
    icon: BookOpen,
    accent: '#1D4ED8',
  },
  {
    id: 'su-kien-sap-toi',
    label: 'Sự kiện sắp tới',
    koLabel: '예정 행사',
    shortLabel: 'Sự kiện',
    icon: CalendarDays,
    accent: '#D97706',
  },
];

export const ARTICLE_CATEGORIES_ONLY = MAGAZINE_CATEGORIES.filter(
  (c): c is (typeof MAGAZINE_CATEGORIES)[number] & { id: MagazineCategory } =>
    c.id !== 'trang-chu'
);

export const EVENT_CATEGORIES: MagazineEventCategory[] = [
  'Thể thao',
  'Thiện nguyện',
  'Lễ hội & Gala',
  'Team Building',
  'Sinh nhật',
  'Văn hóa & Đào tạo',
];

export const RECOGNITION_CATEGORIES: RecognitionCategory[] = [
  'Gương mặt tiêu biểu',
  'Nhân viên xuất sắc',
  'Tập thể xuất sắc',
  'Sáng kiến cải tiến',
  'Thành tích nổi bật',
];

export function getCategoryLabel(cat: MagazineTabId, lang: Language): string {
  const found = MAGAZINE_CATEGORIES.find((c) => c.id === cat);
  if (!found) return cat;
  return lang === 'ko' ? found.koLabel : found.label;
}

export function getCategoryAccent(cat: MagazineCategory): string {
  return MAGAZINE_CATEGORIES.find((c) => c.id === cat)?.accent || '#0B192C';
}

export const WORKFLOW_STATUS_META: Record<
  MagazineArticleStatus,
  { label: string; koLabel: string; colorClass: string }
> = {
  DRAFT: {
    label: 'Bản nháp',
    koLabel: '초안',
    colorClass: 'bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]',
  },
  SUBMITTED: {
    label: 'Chờ tiếp nhận',
    koLabel: '제출됨',
    colorClass: 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]',
  },
  REVIEWING: {
    label: 'Đang biên tập',
    koLabel: '검토 중',
    colorClass: 'bg-[#DBEAFE] text-[#1D4ED8] border-[#BFDBFE]',
  },
  APPROVED: {
    label: 'Đã duyệt',
    koLabel: '승인됨',
    colorClass: 'bg-[#CCFBF1] text-[#0F766E] border-[#99F6E4]',
  },
  PUBLISHED: {
    label: 'Đã xuất bản',
    koLabel: '발행됨',
    colorClass: 'bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]',
  },
  REJECTED: {
    label: 'Cần chỉnh sửa',
    koLabel: '반려됨',
    colorClass: 'bg-[#FEE2E2] text-[#B91C1C] border-[#FECACA]',
  },
  ARCHIVED: {
    label: 'Lưu trữ',
    koLabel: '보관됨',
    colorClass: 'bg-[#E5E7EB] text-[#374151] border-[#D1D5DB]',
  },
};

export type NhipCauRoleLevel = 'group-admin' | 'vendor-admin' | 'employee';

export function getNhipCauRole(user: UserProfile): {
  level: NhipCauRoleLevel;
  label: string;
  canApprove: boolean;
  canCreateEvent: boolean;
  canManageFeatured: boolean;
} {
  if (user.role === 'Central Group Admin') {
    return {
      level: 'group-admin',
      label: 'Group Admin (Ban Biên Tập)',
      canApprove: true,
      canCreateEvent: true,
      canManageFeatured: true,
    };
  }
  if (user.role.startsWith('Vendor Manager') || (user.canCreate && user.canEdit)) {
    return {
      level: 'vendor-admin',
      label: 'Vendor Admin',
      canApprove: false,
      canCreateEvent: true,
      canManageFeatured: false,
    };
  }
  return {
    level: 'employee',
    label: 'Thành viên / Employee',
    canApprove: false,
    canCreateEvent: false,
    canManageFeatured: false,
  };
}

export function formatEventDateParts(isoDate: string): { month: string; day: string; full: string } {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return { month: 'DEC', day: '--', full: isoDate };
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const mIdx = Math.max(0, Math.min(11, Number(parts[1]) - 1));
  return {
    month: months[mIdx],
    day: parts[2],
    full: `${parts[2]}/${parts[1]}/${parts[0]}`,
  };
}

export const MagazineImage: React.FC<{
  src?: string;
  alt: string;
  className?: string;
}> = ({ src, alt, className = 'w-full h-44 object-cover' }) => {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div
        className={`${className} flex flex-col items-center justify-center bg-[#ECE4D3] text-[#475569] p-3 text-center`}
      >
        <Factory className="w-7 h-7 mb-1.5 opacity-60 text-[#0B192C]" />
        <span className="text-[11px] font-serif-editorial italic line-clamp-2">{alt}</span>
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
