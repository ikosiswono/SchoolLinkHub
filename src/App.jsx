import React, { useState } from 'react';
import {
  LayoutDashboard,
  Link2,
  Plus,
  BarChart3,
  Eye,
} from 'lucide-react';
import { LinksStoreProvider, useLinksStore } from './store/useLinksStore';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import FooterBar from './components/FooterBar';
import LinkModal from './components/LinkModal';
import ProfileModal from './components/ProfileModal';
import ShareModal from './components/ShareModal';
import ConfirmModal from './components/ConfirmModal';
import AuthModal from './components/AuthModal';
import ToastContainer from './components/ToastContainer';
import DashboardWorkspace from './components/Views/DashboardWorkspace';
import DriveLinksView from './components/Views/DriveLinksView';
import CategoriesView from './components/Views/CategoriesView';
import AnalyticsView from './components/Views/AnalyticsView';
import AppearanceView from './components/Views/AppearanceView';
import SettingsView from './components/Views/SettingsView';
import PublicPortalView from './components/Views/PublicPortalView';

function PortalShell() {
  const {
    appState,
    currentUser,
    hasRegisteredAdmin,
    activeNav,
    setActiveNav,
    isPublicMode,
    togglePublicMode,
    registerAccount,
    loginAccount,
    updateProfile,
    uploadProfileImage,
    upsertLink,
    deleteLink,
    deleteCategory,
    resetAnalyticsOnly,
    clearDemoData,
    addToast,
  } = useLinksStore();

  const effectivePublicMode = !currentUser || isPublicMode;

  const [linkModalState, setLinkModalState] = useState({
    open: false,
    editingLink: null,
  });
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [authModalState, setAuthModalState] = useState({
    open: false,
    tab: 'login',
  });
  const [confirmState, setConfirmState] = useState({
    open: false,
    title: '',
    message: '',
    confirmLabel: 'Hapus',
    danger: true,
    onConfirm: null,
  });

  const openAddLink = () => setLinkModalState({ open: true, editingLink: null });
  const openEditLink = (link) => setLinkModalState({ open: true, editingLink: link });

  const requestDeleteLink = (link) => {
    setConfirmState({
      open: true,
      title: 'Hapus Tautan?',
      message: `Tautan "${link.title}" akan dihapus secara permanen dari daftar portal sekolah.`,
      confirmLabel: 'Ya, Hapus Tautan',
      danger: true,
      onConfirm: () => {
        deleteLink(link.id);
        setConfirmState((prev) => ({ ...prev, open: false }));
      },
    });
  };

  const requestDeleteCategory = (cat) => {
    setConfirmState({
      open: true,
      title: 'Hapus Kategori?',
      message: `Kategori "${cat.name}" akan dihapus. Tautan yang ada di dalamnya akan dipindahkan ke kategori lain secara aman.`,
      confirmLabel: 'Ya, Hapus Kategori',
      danger: true,
      onConfirm: () => {
        deleteCategory(cat.id);
        setConfirmState((prev) => ({ ...prev, open: false }));
      },
    });
  };

  const requestResetAnalytics = () => {
    setConfirmState({
      open: true,
      title: 'Reset Statistik Analytics ke 0?',
      message:
        'Seluruh hitungan Total Klik, Pengunjung, Klik Unik, grafik mingguan, dan log aktivitas akan direset ke 0 tanpa menghapus daftar tautan Anda.',
      confirmLabel: 'Reset ke 0',
      danger: true,
      onConfirm: () => {
        resetAnalyticsOnly();
        setConfirmState((prev) => ({ ...prev, open: false }));
      },
    });
  };

  const openAuthModal = (tab = 'login') => setAuthModalState({ open: true, tab });

  const requestClearDemo = () => {
    setConfirmState({
      open: true,
      title: 'Bersihkan Semua Tautan & Statistik?',
      message:
        'Seluruh daftar tautan dan statistik klik akan dihapus & direset ke 0 tanpa mengubah profil sekolah Anda.',
      confirmLabel: 'Ya, Bersihkan Semua',
      danger: true,
      onConfirm: () => {
        clearDemoData();
        setConfirmState((prev) => ({ ...prev, open: false }));
      },
    });
  };

  const renderMainContent = () => {
    if (effectivePublicMode) {
      return <PublicPortalView />;
    }

    switch (activeNav) {
      case 'links':
        return (
          <DriveLinksView
            onOpenAddLink={openAddLink}
            onEditLink={openEditLink}
            onRequestDeleteLink={requestDeleteLink}
          />
        );
      case 'categories':
        return <CategoriesView onRequestDeleteCategory={requestDeleteCategory} />;
      case 'analytics':
        return <AnalyticsView />;
      case 'appearance':
        return <AppearanceView onOpenProfileModal={() => setProfileModalOpen(true)} />;
      case 'settings':
        return (
          <SettingsView
            onRequestResetAnalytics={requestResetAnalytics}
            onRequestClearDemo={requestClearDemo}
          />
        );
      case 'dashboard':
      default:
        return (
          <DashboardWorkspace
            onOpenAddLink={openAddLink}
            onEditLink={openEditLink}
            onRequestDeleteLink={requestDeleteLink}
            onOpenProfileModal={() => setProfileModalOpen(true)}
            onOpenShareModal={() => setShareModalOpen(true)}
            onOpenAuthModal={openAuthModal}
          />
        );
    }
  };

  return (
    <div className="min-h-screen app-canvas relative overflow-x-hidden text-slate-900 dark:text-slate-100">
      {/* Subtle Ambient Corner Glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-24 right-[-6rem] w-96 h-96 rounded-full bg-blue-400/20 dark:bg-blue-600/15 blur-3xl" />
        <div className="absolute bottom-[-6rem] left-[14rem] w-96 h-96 rounded-full bg-cyan-300/20 dark:bg-indigo-600/15 blur-3xl" />
      </div>

      {/* Left Sidebar (Admin Only - Blocked in Public View) */}
      {!effectivePublicMode && <Sidebar onOpenProfileModal={() => setProfileModalOpen(true)} />}

      {/* Main Content Wrapper */}
      <div
        className={`relative z-10 min-h-screen flex flex-col transition-all duration-300 ${
          effectivePublicMode ? '' : 'lg:pl-[260px]'
        }`}
      >
        <div
          className={`flex-1 w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 ${
            effectivePublicMode ? 'pb-6' : 'pb-24 lg:pb-6'
          }`}
        >
          <Topbar
            onOpenShareModal={() => setShareModalOpen(true)}
            onOpenAuthModal={openAuthModal}
          />

          <main>{renderMainContent()}</main>

          <FooterBar />
        </div>
      </div>

      {/* Mobile Bottom Nav (Admin Mode on < lg screens) */}
      {!effectivePublicMode && (
        <nav
          className="fixed bottom-3 inset-x-3 z-40 lg:hidden rounded-2xl glass-card px-2 py-1.5 flex items-center justify-around shadow-2xl border border-white/90 dark:border-white/15"
          aria-label="Navigasi Cepat Mobile"
        >
          <button
            type="button"
            onClick={() => setActiveNav('dashboard')}
            className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-bold cursor-pointer ${
              activeNav === 'dashboard'
                ? 'text-[#1668FF] dark:text-blue-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>Home</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveNav('links')}
            className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-bold cursor-pointer ${
              activeNav === 'links'
                ? 'text-[#1668FF] dark:text-blue-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Link2 className="w-4 h-4" />
            <span>Links</span>
          </button>

          <button
            type="button"
            onClick={openAddLink}
            className="flex items-center justify-center w-11 h-11 -mt-4 rounded-full btn-3d-primary cursor-pointer"
            aria-label="Tambah Link Cepat"
          >
            <Plus className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => setActiveNav('analytics')}
            className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-bold cursor-pointer ${
              activeNav === 'analytics'
                ? 'text-[#1668FF] dark:text-blue-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>Stats</span>
          </button>

          <button
            type="button"
            onClick={() => togglePublicMode(true)}
            className="flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-bold text-slate-500 dark:text-slate-400 cursor-pointer"
          >
            <Eye className="w-4 h-4" />
            <span>Publik</span>
          </button>
        </nav>
      )}

      {/* Admin Modals (Never rendered for unauthenticated/public visitors) */}
      {!effectivePublicMode && (
        <>
          <LinkModal
            isOpen={linkModalState.open}
            editingLink={linkModalState.editingLink}
            categories={appState.categories}
            onClose={() => setLinkModalState({ open: false, editingLink: null })}
            onSave={upsertLink}
          />

          <ProfileModal
            isOpen={profileModalOpen}
            profile={appState.profile}
            onClose={() => setProfileModalOpen(false)}
            onSave={updateProfile}
            onUploadMedia={uploadProfileImage}
          />

          <ConfirmModal
            isOpen={confirmState.open}
            title={confirmState.title}
            message={confirmState.message}
            confirmLabel={confirmState.confirmLabel}
            danger={confirmState.danger}
            onCancel={() => setConfirmState((prev) => ({ ...prev, open: false }))}
            onConfirm={confirmState.onConfirm}
          />
        </>
      )}

      <ShareModal
        isOpen={shareModalOpen}
        profile={appState.profile}
        canSwitchPublic={!effectivePublicMode}
        onClose={() => setShareModalOpen(false)}
        onCopyUrl={(msg, type = 'success') => addToast(msg, type)}
        onSwitchPublic={() => togglePublicMode(true)}
      />

      <AuthModal
        isOpen={authModalState.open}
        initialTab={authModalState.tab}
        hasRegisteredAdmin={hasRegisteredAdmin}
        onClose={() => setAuthModalState((prev) => ({ ...prev, open: false }))}
        onLoginSuccess={loginAccount}
        onRegisterSuccess={registerAccount}
      />

      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <LinksStoreProvider>
      <PortalShell />
    </LinksStoreProvider>
  );
}
