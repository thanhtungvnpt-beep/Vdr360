import React, { useState } from 'react';
import {
  Bell,
  Home,
  Lock,
  Menu,
  Search,
  Settings,
  Tv,
  X,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { NAV_LABELS_I18N } from '../i18n/translations';
import { PageId } from '../types/platform';

const NAV_IDS: PageId[] = [
  'vendor-daily',
  'control-tower',
  'production',
  'eqm',
  'quality',
  'manpower',
  'material',
  'new-model',
  'kaizen',
  'reports',
  'ai-advisor',
  'workflow',
  'nhip-cau',
];

export const GlobalNav: React.FC<{
  onOpenSearch: () => void;
  onOpenNotifications: () => void;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
}> = ({ onOpenSearch, onOpenNotifications, onOpenProfile, onOpenSettings }) => {
  const {
    activePage,
    setActivePage,
    notifications,
    currentUser,
    isVendorLocked,
    setBriefingMode,
    language,
    setLanguage,
  } = usePlatform();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const unreadCount = notifications.filter(
    (n) => !n.read && (!isVendorLocked || currentUser.vendorScope === 'ALL' || n.vendorId === currentUser.vendorScope)
  ).length;
  const navLabels = NAV_LABELS_I18N[language];

  const handleNav = (id: PageId) => {
    setActivePage(id);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="no-print sticky top-0 z-40 bg-[#0B192C] text-white border-b border-[#1E293B]">
      <div className="max-w-[1440px] mx-auto px-3 md:px-5 h-13 flex items-center justify-between gap-2">
        {/* Left Brand + Home */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleNav('vendor-daily')}
            className="flex items-center gap-2 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-white"
          >
            <span className="inline-flex items-center justify-center w-7 h-7 bg-white text-[#0B192C] font-serif-editorial font-black text-xs tracking-tighter">
              V360
            </span>
            <span className="font-bold tracking-tight text-sm md:text-base whitespace-nowrap">
              VENDOR 360°
            </span>
          </button>

          <button
            type="button"
            aria-label={language === 'ko' ? '메인 화면' : 'Trang nhất Vendor Daily'}
            onClick={() => handleNav('vendor-daily')}
            className="p-1.5 text-[#CBD5E1] hover:text-white hover:bg-[#1E293B] transition-colors cursor-pointer"
          >
            <Home className="w-4 h-4" />
          </button>
        </div>

        {/* Center 10 Navigation Links */}
        <nav
          aria-label="Global Navigation"
          className="hidden xl:flex items-center gap-0.5 overflow-x-auto"
        >
          {NAV_IDS.map((id) => {
            const isActive = activePage === id;
            const isNhipCau = id === 'nhip-cau';
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNav(id)}
                className={`px-2 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? isNhipCau
                      ? 'bg-[#D97706] text-white'
                      : 'bg-[#B91C1C] text-white'
                    : isNhipCau
                      ? 'text-[#FDE68A] hover:text-white hover:bg-[#B45309]'
                      : 'text-[#CBD5E1] hover:text-white hover:bg-[#1E293B]'
                }`}
              >
                {navLabels[id]}
              </button>
            );
          })}
        </nav>

        {/* Right Controls: Language Switch (VN/KR), Search, Notifications, Settings, Profile */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div
            className="flex items-center border border-[#334155] bg-[#162D4C] shrink-0"
            role="group"
            aria-label={language === 'ko' ? '언어 전환' : 'Chuyển đổi ngôn ngữ'}
          >
            <button
              type="button"
              onClick={() => setLanguage('vi')}
              className={`px-2 py-1 text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                language === 'vi'
                  ? 'bg-[#FAF7F0] text-[#0B192C]'
                  : 'text-[#CBD5E1] hover:text-white'
              }`}
              title="Tiếng Việt"
            >
              VN
            </button>
            <button
              type="button"
              onClick={() => setLanguage('ko')}
              className={`px-2 py-1 text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                language === 'ko'
                  ? 'bg-[#FAF7F0] text-[#0B192C]'
                  : 'text-[#CBD5E1] hover:text-white'
              }`}
              title="한국어"
            >
              KR
            </button>
          </div>

          <button
            type="button"
            aria-label={language === 'ko' ? 'TV 브리핑 모드' : 'Chế độ Giao ban (TV Briefing)'}
            onClick={() => setBriefingMode(true)}
            className="hidden sm:inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold bg-[#162D4C] border border-[#334155] text-[#FDE68A] hover:bg-[#1E3A5F] transition-colors cursor-pointer"
            title={language === 'ko' ? '아침 브리핑 TV 모드' : 'Mở chế độ Giao ban TV Wallboard'}
          >
            <Tv className="w-3.5 h-3.5" />
            <span>TV</span>
          </button>

          <button
            type="button"
            aria-label={language === 'ko' ? '통합 검색' : 'Tìm kiếm toàn hệ thống'}
            onClick={onOpenSearch}
            className="p-2 text-[#CBD5E1] hover:text-white hover:bg-[#1E293B] transition-colors cursor-pointer"
            title={language === 'ko' ? '통합 검색' : 'Global Search'}
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            type="button"
            aria-label={language === 'ko' ? '운영 알림' : 'Thông báo điều hành'}
            onClick={onOpenNotifications}
            className="relative p-2 text-[#CBD5E1] hover:text-white hover:bg-[#1E293B] transition-colors cursor-pointer"
            title={language === 'ko' ? '알림' : 'Notifications'}
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 bg-[#DC2626] text-white text-[10px] font-bold font-mono-data flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>

          <button
            type="button"
            aria-label={language === 'ko' ? '시스템 설정' : 'Cài đặt hệ thống'}
            onClick={onOpenSettings}
            className="p-2 text-[#CBD5E1] hover:text-white hover:bg-[#1E293B] transition-colors cursor-pointer"
            title={language === 'ko' ? '설정' : 'Settings'}
          >
            <Settings className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenProfile}
            className="ml-0.5 flex items-center gap-2 px-2 py-1 bg-[#1E293B] hover:bg-[#334155] border border-[#334155] transition-colors cursor-pointer"
            title={language === 'ko' ? '사용자 및 권한' : 'User Profile & Role'}
          >
            <span className="w-6 h-6 bg-[#FAF7F0] text-[#0B192C] text-[11px] font-bold flex items-center justify-center">
              {currentUser.initials}
            </span>
            <span className="hidden sm:inline text-xs font-medium text-[#E2E8F0] whitespace-nowrap">
              {currentUser.role === 'Central Group Admin'
                ? language === 'ko'
                  ? '그룹 관리자'
                  : 'Group Admin'
                : currentUser.role.split(' ')[0]}
            </span>
            {isVendorLocked && <Lock className="w-3 h-3 text-[#FDE68A]" />}
          </button>

          <button
            type="button"
            aria-label={language === 'ko' ? '메뉴 열기' : 'Mở menu điều hướng'}
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="xl:hidden p-2 text-[#CBD5E1] hover:text-white hover:bg-[#1E293B] cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Tablet & Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="xl:hidden bg-[#0F233D] border-t border-[#1E293B] px-4 py-3 grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {NAV_IDS.map((id) => {
            const isActive = activePage === id;
            const isNhipCau = id === 'nhip-cau';
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNav(id)}
                className={`px-3 py-2 text-xs font-semibold text-left transition-colors cursor-pointer ${
                  isActive
                    ? isNhipCau
                      ? 'bg-[#D97706] text-white'
                      : 'bg-[#B91C1C] text-white'
                    : isNhipCau
                      ? 'bg-[#1E3A5F] text-[#FDE68A] hover:bg-[#B45309] hover:text-white'
                      : 'bg-[#162D4C] text-[#E2E8F0] hover:bg-[#1E3A5F]'
                }`}
              >
                {navLabels[id]}
              </button>
            );
          })}
        </div>
      )}
    </header>
  );
};
