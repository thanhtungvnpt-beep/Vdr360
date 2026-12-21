/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useEffect, useState } from 'react';
import { Lock } from 'lucide-react';
import { PlatformProvider, usePlatform } from './context/PlatformContext';
import { GlobalNav } from './components/GlobalNav';
import {
  ArticleModal,
  GlobalSearchModal,
  NotificationsDrawer,
  ProfileAndRbacModal,
  SettingsModal,
  VendorDossierDrawer,
} from './components/DetailDrawers';
import { NewsComposerModal } from './components/NewsComposerModal';
import { BriefingModeOverlay, CsvImportModal } from './components/EnterpriseModals';
import { VendorDailyPage } from './pages/VendorDailyPage';
import { EqmPage } from './pages/EqmPage';
import { QualityPage } from './pages/QualityPage';
import { ProductionPage } from './pages/ProductionPage';
import { ManpowerPage } from './pages/ManpowerPage';
import { MaterialPage } from './pages/MaterialPage';
import { NewModelPage } from './pages/NewModelPage';
import { KaizenPage } from './pages/KaizenPage';
import { IssueCenterPage } from './pages/IssueCenterPage';
import { AiAdvisorPage } from './pages/AiAdvisorPage';
import { ReportsPage } from './pages/ReportsPage';
import { WorkflowPage } from './pages/WorkflowPage';
import { NhipCauPage } from './pages/NhipCauPage';

const WorkspaceShell: React.FC = () => {
  const {
    activePage,
    setActivePage,
    language,
    setLanguage,
    authStatus,
    isAuthenticatedSession,
    loginWithPassword,
    users,
    vendors,
    authError,
  } = usePlatform();
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [csvOpen, setCsvOpen] = useState(false);
  const [gateUserId, setGateUserId] = useState('u-admin');
  const [gatePassword, setGatePassword] = useState('');
  const [gateBusy, setGateBusy] = useState(false);
  const isKo = language === 'ko';

  useEffect(() => {
    try {
      const savedTheme = window.localStorage.getItem('vendor360_font_theme_v1');
      if (savedTheme === 'broadsheet' || savedTheme === 'vintage' || savedTheme === 'default') {
        document.documentElement.dataset.fontTheme = savedTheme;
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  if (authStatus.strictLoginGate && !isAuthenticatedSession) {
    const activeUsers = users.filter((u) => u.active !== false);
    return (
      <div className="min-h-screen bg-[#EDE6D6] flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#FAF7F0] border-2 border-[#14181F] shadow-xl">
          <div className="bg-[#0B192C] text-white px-5 py-4 flex items-center justify-between">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#94A3B8]">
                OUTSOURCING OPERATIONS · VENDOR 360°
              </div>
              <h1 className="font-serif-editorial text-xl font-bold mt-0.5">
                {isKo ? '엔터프라이즈 로그인 게이트' : 'CỔNG ĐĂNG NHẬP VENDOR 360°'}
              </h1>
            </div>
            <div className="flex border border-[#334155] text-[11px]">
              <button
                type="button"
                onClick={() => setLanguage('vi')}
                className={`px-2 py-1 font-bold cursor-pointer ${
                  language === 'vi' ? 'bg-[#B91C1C] text-white' : 'text-[#CBD5E1]'
                }`}
              >
                VN
              </button>
              <button
                type="button"
                onClick={() => setLanguage('ko')}
                className={`px-2 py-1 font-bold cursor-pointer ${
                  language === 'ko' ? 'bg-[#B91C1C] text-white' : 'text-[#CBD5E1]'
                }`}
              >
                KR
              </button>
            </div>
          </div>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setGateBusy(true);
              const ok = await loginWithPassword(gateUserId, gatePassword);
              setGateBusy(false);
              if (ok) setGatePassword('');
            }}
            className="p-6 space-y-4 text-xs"
          >
            <div className="flex items-start gap-2.5 bg-white border border-[#D4CCB8] p-3 text-[#475569]">
              <Lock className="w-4 h-4 text-[#B91C1C] shrink-0 mt-0.5" />
              <div>
                {isKo
                  ? '관리자가 전사 로그인 게이트를 활성화했습니다. 본인 계정과 비밀번호로 인증하세요.'
                  : 'Quản trị viên đã bật chế độ Enterprise Login Gate. Vui lòng đăng nhập đúng tài khoản Vendor/Phòng ban để truy cập hệ thống.'}
              </div>
            </div>
            <div>
              <label className="block font-bold mb-1 text-[#14181F]">
                {isKo
                  ? `계정 선택 (${vendors.length}개 벤더 · 부서)`
                  : `Chọn tài khoản (${vendors.length} Vendor / Phòng ban)`}
              </label>
              <select
                value={gateUserId}
                onChange={(e) => setGateUserId(e.target.value)}
                className="w-full border border-[#D4CCB8] bg-white px-3 py-2 font-semibold"
              >
                {activeUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.role} — {u.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1 text-[#14181F]">
                {isKo ? '비밀번호' : 'Mật khẩu truy cập'}
              </label>
              <input
                type="password"
                required
                value={gatePassword}
                onChange={(e) => setGatePassword(e.target.value)}
                placeholder="••••••••"
                className="w-full border border-[#D4CCB8] bg-white px-3 py-2"
              />
            </div>
            {authError && (
              <div className="bg-[#FEE2E2] border border-[#FECACA] text-[#B91C1C] px-3 py-2 font-semibold">
                {authError}
              </div>
            )}
            <button
              type="submit"
              disabled={gateBusy}
              className="w-full py-2.5 bg-[#0B192C] text-white font-bold text-sm hover:bg-[#1E3A5F] cursor-pointer"
            >
              {gateBusy
                ? isKo
                  ? '인증 중...'
                  : 'Đang xác thực...'
                : isKo
                  ? 'VENDOR 360° 로그인'
                  : 'ĐĂNG NHẬP HỆ THỐNG'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const renderPage = () => {
    switch (activePage) {
      case 'vendor-daily':
        return <VendorDailyPage />;
      case 'eqm':
        return <EqmPage />;
      case 'quality':
        return <QualityPage />;
      case 'production':
        return <ProductionPage />;
      case 'manpower':
        return <ManpowerPage />;
      case 'material':
        return <MaterialPage />;
      case 'new-model':
        return <NewModelPage />;
      case 'kaizen':
        return <KaizenPage />;
      case 'control-tower':
        return <IssueCenterPage />;
      case 'ai-advisor':
        return <AiAdvisorPage />;
      case 'reports':
        return <ReportsPage />;
      case 'workflow':
        return (
          <WorkflowPage
            onOpenCsvImport={() => setCsvOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
            onOpenProfile={() => setProfileOpen(true)}
          />
        );
      case 'nhip-cau':
        return <NhipCauPage />;
      default:
        return <VendorDailyPage />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#EDE6D6]">
      <GlobalNav
        onOpenSearch={() => setSearchOpen(true)}
        onOpenNotifications={() => setNotifOpen(true)}
        onOpenProfile={() => setProfileOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-2 sm:px-4 py-4">
        <div className="paper-sheet bg-[#FAF7F0] border border-[#C8BEA8] shadow-sm px-4 sm:px-6 py-5">
          {renderPage()}
        </div>
      </main>

      <footer className="no-print max-w-[1440px] w-full mx-auto px-4 pb-6 pt-1 text-[11px] text-[#475569] flex flex-wrap items-center justify-between gap-2">
        <div>
          <strong className="font-serif-editorial text-[#14181F]">VENDOR 360° – VENDOR DAILY</strong> ·
          Outsourcing Group Vietnam ·{' '}
          {isKo ? '표시 데이터는 ' : 'Dữ liệu hiển thị là '}
          <strong>DEMO DATA</strong>
        </div>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setActivePage('vendor-daily')}
            className="hover:text-[#14181F] underline cursor-pointer"
          >
            {isKo ? '메인 뉴스' : 'Trang nhất'}
          </button>
          <button
            type="button"
            onClick={() => setActivePage('reports')}
            className="hover:text-[#14181F] underline cursor-pointer"
          >
            {isKo ? '경영 보고서' : 'Báo cáo điều hành'}
          </button>
          <button
            type="button"
            onClick={() => setActivePage('workflow')}
            className="hover:text-[#14181F] underline cursor-pointer"
          >
            {isKo ? '운영 워크플로우' : 'Luồng công việc'}
          </button>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="hover:text-[#14181F] underline cursor-pointer"
          >
            VOMS PRO / ETMS PRO / GMES
          </button>
        </div>
      </footer>

      <ArticleModal />
      <NewsComposerModal />
      <VendorDossierDrawer />
      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
      <NotificationsDrawer open={notifOpen} onClose={() => setNotifOpen(false)} />
      <ProfileAndRbacModal open={profileOpen} onClose={() => setProfileOpen(false)} />
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onOpenCsvImport={() => setCsvOpen(true)}
      />
      <CsvImportModal open={csvOpen} onClose={() => setCsvOpen(false)} />
      <BriefingModeOverlay />
    </div>
  );
};

export default function App() {
  return (
    <PlatformProvider>
      <WorkspaceShell />
    </PlatformProvider>
  );
}
