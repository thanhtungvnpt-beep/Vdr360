import React, { useState } from 'react';
import {
  Bell,
  Home,
  Menu,
  Search,
  Settings,
  X,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { PageId } from '../types/platform';

const NAV_ITEMS: { id: PageId; label: string }[] = [
  { id: 'vendor-daily', label: 'VENDOR DAILY' },
  { id: 'control-tower', label: 'Control Tower' },
  { id: 'production', label: 'Production' },
  { id: 'eqm', label: 'EQM' },
  { id: 'quality', label: 'Quality' },
  { id: 'manpower', label: 'Manpower' },
  { id: 'material', label: 'Material' },
  { id: 'new-model', label: 'New Model' },
  { id: 'reports', label: 'Reports' },
  { id: 'ai-advisor', label: 'AI Advisor' },
];

export const GlobalNav: React.FC<{
  onOpenSearch: () => void;
  onOpenNotifications: () => void;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
}> = ({ onOpenSearch, onOpenNotifications, onOpenProfile, onOpenSettings }) => {
  const { activePage, setActivePage, notifications, currentUser } = usePlatform();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleNav = (id: PageId) => {
    setActivePage(id);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="no-print sticky top-0 z-40 bg-[#0B192C] text-white border-b border-[#1E293B]">
      <div className="max-w-[1440px] mx-auto px-3 md:px-5 h-13 flex items-center justify-between gap-3">
        {/* Left Brand + Home */}
        <div className="flex items-center gap-2.5 shrink-0">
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
            aria-label="Trang nhất Vendor Daily"
            onClick={() => handleNav('vendor-daily')}
            className="p-1.5 text-[#CBD5E1] hover:text-white hover:bg-[#1E293B] transition-colors cursor-pointer"
          >
            <Home className="w-4 h-4" />
          </button>
        </div>

        {/* Center 10 Navigation Links */}
        <nav
          aria-label="Global Navigation"
          className="hidden xl:flex items-center gap-1 overflow-x-auto"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-[#B91C1C] text-white'
                    : 'text-[#CBD5E1] hover:text-white hover:bg-[#1E293B]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Right Controls: Search, Notifications, Profile, Settings */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            aria-label="Tìm kiếm toàn hệ thống"
            onClick={onOpenSearch}
            className="p-2 text-[#CBD5E1] hover:text-white hover:bg-[#1E293B] transition-colors cursor-pointer"
            title="Global Search"
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            type="button"
            aria-label="Thông báo điều hành"
            onClick={onOpenNotifications}
            className="relative p-2 text-[#CBD5E1] hover:text-white hover:bg-[#1E293B] transition-colors cursor-pointer"
            title="Notifications"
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
            aria-label="Cài đặt hệ thống"
            onClick={onOpenSettings}
            className="p-2 text-[#CBD5E1] hover:text-white hover:bg-[#1E293B] transition-colors cursor-pointer"
            title="Settings & Integrations"
          >
            <Settings className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenProfile}
            className="ml-1 flex items-center gap-2 px-2 py-1 bg-[#1E293B] hover:bg-[#334155] border border-[#334155] transition-colors cursor-pointer"
            title="User Profile & Role"
          >
            <span className="w-6 h-6 bg-[#FAF7F0] text-[#0B192C] text-[11px] font-bold flex items-center justify-center">
              {currentUser.initials}
            </span>
            <span className="hidden sm:inline text-xs font-medium text-[#E2E8F0] whitespace-nowrap">
              {currentUser.role === 'Central Group Admin' ? 'Group Admin' : currentUser.role.split(' ')[0]}
            </span>
          </button>

          <button
            type="button"
            aria-label="Mở menu điều hướng"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="xl:hidden p-2 text-[#CBD5E1] hover:text-white hover:bg-[#1E293B] cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Tablet & Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="xl:hidden bg-[#0F233D] border-t border-[#1E293B] px-4 py-3 grid grid-cols-2 sm:grid-cols-5 gap-1.5">
          {NAV_ITEMS.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`px-3 py-2 text-xs font-semibold text-left transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#B91C1C] text-white'
                    : 'bg-[#162D4C] text-[#E2E8F0] hover:bg-[#1E3A5F]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      )}
    </header>
  );
};
