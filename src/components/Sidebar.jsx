import React from 'react';
import {
  LayoutDashboard,
  Link2,
  FolderKanban,
  BarChart3,
  Palette,
  Settings,
  HardDrive,
  ChevronRight,
  Eye,
  X,
  ArrowRight,
  CheckCircle2,
  LogOut,
} from 'lucide-react';
import DriveImage from './DriveImage';
import { useLinksStore } from '../store/useLinksStore';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'links', label: 'Drive & Links', icon: Link2 },
  { id: 'categories', label: 'Kategori Folder', icon: FolderKanban },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ onOpenProfileModal }) {
  const {
    appState,
    currentUser,
    activeNav,
    setActiveNav,
    togglePublicMode,
    logoutAccount,
    isMobileSidebarOpen,
    setIsMobileSidebarOpen,
  } = useLinksStore();

  const { profile, links } = appState;
  const driveCount = links.filter((l) => l.linkType !== 'website').length;
  const activeCount = links.filter((l) => l.visible).length;
  const capacityPct = Math.min(100, Math.round((links.length / 20) * 100));

  const handleNavClick = (navId) => {
    setActiveNav(navId);
    setIsMobileSidebarOpen(false);
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileSidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm lg:hidden"
          onClick={() => setIsMobileSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`sidebar-navy-glass fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col justify-between text-white transition-transform duration-300 ease-out lg:translate-x-0 ${
          isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Navigasi Utama"
      >
        {/* Top Brand + Nav */}
        <div className="flex flex-col px-4 pt-6 pb-4 overflow-y-auto">
          <div className="flex items-center justify-between px-2 mb-7">
            <button
              type="button"
              onClick={() => handleNavClick('dashboard')}
              className="flex items-center gap-3 text-left cursor-pointer group focus:outline-none"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-b from-[#3b8bff] via-[#1668FF] to-[#0c4fd6] shadow-[0_3.5px_0_#083aa3,0_8px_16px_rgba(22,104,255,0.4),inset_0_1.5px_0_rgba(255,255,255,0.45)] ring-1 ring-white/25 transition-transform group-hover:scale-105">
                <Link2 className="w-5 h-5 text-white" strokeWidth={2.5} />
              </div>
              <div>
                <div className="text-lg font-bold tracking-tight leading-none text-white">
                  School LinkHub
                </div>
                <div className="text-[11px] font-medium text-blue-200/75 mt-1">
                  Drive &amp; Portal Sekolah
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(false)}
              className="p-1.5 rounded-lg text-blue-200/70 hover:text-white hover:bg-white/10 lg:hidden cursor-pointer"
              aria-label="Tutup menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm transition-all duration-150 cursor-pointer ${
                    isActive
                      ? 'nav-pill-active text-white font-bold'
                      : 'text-blue-100/75 font-medium hover:text-white hover:bg-white/10 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] active:translate-y-[1px]'
                  }`}
                >
                  <Icon
                    className={`w-[18px] h-[18px] shrink-0 ${
                      isActive ? 'text-white' : 'text-blue-300/80'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                  {item.id === 'links' && (
                    <span className="ml-auto text-[11px] px-2 py-0.5 rounded-full bg-white/15 text-blue-100 font-semibold">
                      {links.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Status & Drive Summary Card */}
          <div className="mt-7 rounded-2xl bg-gradient-to-br from-[#0e2a66]/90 to-[#091c47]/95 border border-white/12 p-4 shadow-xl relative overflow-hidden">
            <div className="absolute -right-6 -top-6 h-20 w-20 rounded-full bg-blue-400/15 blur-xl pointer-events-none" />
            <div className="flex items-center justify-center w-10 h-10 mx-auto mb-2.5 rounded-xl bg-gradient-to-br from-amber-300 to-amber-500 text-slate-900 shadow-lg shadow-amber-500/25">
              <HardDrive className="w-5 h-5" />
            </div>
            <div className="text-center">
              <div className="text-sm font-bold text-white flex items-center justify-center gap-1.5">
                Status Portal Drive
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              </div>
              <p className="text-[11px] text-blue-200/75 mt-1 leading-relaxed">
                {driveCount} tautan Drive &amp; {activeCount} link aktif siap diakses publik.
              </p>
            </div>

            <div className="mt-3">
              <div className="flex items-center justify-between text-[10px] font-medium text-blue-200/70 mb-1">
                <span>Slot Terpakai</span>
                <span>{links.length}/20 Link</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-amber-400 transition-all duration-500"
                  style={{ width: `${capacityPct}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => togglePublicMode(true)}
              className="mt-3.5 w-full flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-full btn-3d-amber text-xs font-extrabold cursor-pointer"
            >
              <span>Lihat Mode Publik</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Bottom Mini Profile & Public Switch */}
        <div className="px-4 pb-5 pt-3 border-t border-white/10 space-y-2.5 bg-[#071535]/60">
          <button
            type="button"
            onClick={onOpenProfileModal}
            className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-white/10 transition-colors text-left cursor-pointer group"
          >
            <div className="w-9 h-9 rounded-full overflow-hidden ring-2 ring-cyan-400/60 shrink-0 bg-blue-900 flex items-center justify-center">
              <DriveImage
                src={profile.avatarUrl}
                alt={profile.name}
                className="w-full h-full object-cover"
                fallback={
                  <span className="text-xs font-extrabold text-white">
                    {(currentUser?.fullName || profile.name || 'OP').slice(0, 2).toUpperCase()}
                  </span>
                }
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-white truncate">
                {currentUser?.fullName || profile.name}
              </div>
              <div className="text-[11px] text-blue-200/70 truncate">
                {currentUser?.googleEmail || 'Operator Sekolah'}
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-blue-200/60 group-hover:translate-x-0.5 transition-transform" />
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => togglePublicMode(true)}
              className="flex items-center justify-center gap-1.5 px-2.5 py-2.5 rounded-xl btn-3d-glass-navy text-[11px] font-semibold text-blue-100 hover:text-white cursor-pointer"
              title="Pratinjau Halaman Publik"
            >
              <Eye className="w-3.5 h-3.5 text-cyan-300" />
              <span>Publik</span>
            </button>

            <button
              type="button"
              onClick={logoutAccount}
              className="flex items-center justify-center gap-1.5 px-2.5 py-2.5 rounded-xl btn-3d-glass-navy text-[11px] font-semibold text-rose-200 hover:text-white cursor-pointer"
              title="Keluar dari sesi Admin"
            >
              <LogOut className="w-3.5 h-3.5 text-rose-300" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
