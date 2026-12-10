/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useState } from 'react';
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
import { IssueCenterPage } from './pages/IssueCenterPage';
import { AiAdvisorPage } from './pages/AiAdvisorPage';
import { ReportsPage } from './pages/ReportsPage';
import { WorkflowPage } from './pages/WorkflowPage';

const WorkspaceShell: React.FC = () => {
  const { activePage, setActivePage, language } = usePlatform();
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [csvOpen, setCsvOpen] = useState(false);
  const isKo = language === 'ko';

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
