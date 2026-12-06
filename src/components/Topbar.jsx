import React, { useEffect, useRef, useState } from 'react';
import {
  Search,
  Bell,
  Sun,
  Moon,
  Share2,
  Menu,
  X,
  Shield,
  CheckCheck,
  Sparkles,
  LogIn,
  UserPlus,
} from 'lucide-react';
import { useLinksStore, useSearchFilter } from '../store/useLinksStore';

export default function Topbar({ onOpenShareModal, onOpenAuthModal }) {
  const {
    appState,
    currentUser,
    isPublicMode,
    togglePublicMode,
    toggleDarkMode,
    setIsMobileSidebarOpen,
    markNotificationsRead,
  } = useLinksStore();
  const { searchQuery, setSearchQuery } = useSearchFilter();

  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef(null);

  const isDark = Boolean(appState?.appearance?.darkMode);
  const notifications = appState.notifications || [];
  const unreadCount = notifications.filter((n) => n.unread).length;

  useEffect(() => {
    const handleOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <header className="sticky top-0 z-30 pt-3 pb-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Left: Mobile drawer button + Search bar */}
        <div className="flex items-center gap-2.5 flex-1 min-w-[220px] max-w-xl">
          {!isPublicMode && (
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              className="lg:hidden flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl btn-3d-glass text-slate-700 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}

          {isPublicMode && (
            <div className="hidden sm:flex items-center gap-2 px-3.5 py-2.5 rounded-2xl glass-card shrink-0">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                {currentUser ? 'Pratinjau Publik' : 'Tampilan Publik • Link Dibagikan'}
              </span>
            </div>
          )}

          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isPublicMode
                  ? 'Cari tautan publik yang dibagikan...'
                  : 'Search links atau folder Drive...'
              }
              aria-label="Cari tautan publik atau folder"
              className="w-full h-11 pl-11 pr-10 rounded-full glass-card text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 cursor-pointer"
                aria-label="Bersihkan pencarian"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2.5">
          {isPublicMode && currentUser && (
            <button
              type="button"
              onClick={() => togglePublicMode(false)}
              className="flex items-center gap-1.5 h-10 px-4 rounded-full btn-3d-glass text-xs font-bold text-blue-700 dark:text-blue-300 cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Dashboard Admin</span>
            </button>
          )}

          {isPublicMode && !currentUser && (
            <>
              <button
                type="button"
                onClick={() => onOpenAuthModal('login')}
                className="flex items-center gap-1.5 h-10 px-3.5 sm:px-4 rounded-full btn-3d-glass text-xs font-bold text-blue-700 dark:text-blue-300 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Login</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenAuthModal('register')}
                className="flex items-center gap-1.5 h-10 px-3.5 sm:px-4 rounded-full btn-3d-amber text-xs font-extrabold cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Daftar</span>
              </button>
            </>
          )}

          {/* Notifications (Admin Mode) */}
          {!isPublicMode && (
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative flex h-10 w-10 items-center justify-center rounded-full btn-3d-glass text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
                aria-label="Notifikasi"
              >
                <Bell className="w-[18px] h-[18px]" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white shadow-sm">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2.5 w-80 max-w-[calc(100vw-2rem)] rounded-2xl glass-card p-3.5 shadow-2xl z-50">
                  <div className="flex items-center justify-between pb-2.5 mb-2 border-b border-slate-200/70 dark:border-white/10">
                    <div className="flex items-center gap-1.5 text-sm font-bold text-slate-800 dark:text-white">
                      <Sparkles className="w-4 h-4 text-blue-500" />
                      <span>Aktivitas Portal</span>
                    </div>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markNotificationsRead}
                        className="flex items-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        Tandai dibaca
                      </button>
                    )}
                  </div>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {notifications.length > 0 ? (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`p-2.5 rounded-xl text-xs transition-colors ${
                            n.unread
                              ? 'bg-blue-50/80 dark:bg-blue-500/15 border border-blue-100 dark:border-blue-400/20'
                              : 'bg-slate-50/60 dark:bg-white/5'
                          }`}
                        >
                          <div className="font-semibold text-slate-800 dark:text-slate-100">
                            {n.title}
                          </div>
                          <p className="text-slate-500 dark:text-slate-300 mt-0.5 leading-snug">
                            {n.description}
                          </p>
                          <span className="inline-block text-[10px] text-slate-400 mt-1">
                            {n.time}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-4">
                        Belum ada notifikasi aktivitas.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleDarkMode}
            className="flex h-10 w-10 items-center justify-center rounded-full btn-3d-glass text-slate-700 dark:text-amber-300 hover:text-blue-600 cursor-pointer"
            aria-label={isDark ? 'Aktifkan Light Mode' : 'Aktifkan Dark Mode'}
            title={isDark ? 'Light Mode' : 'Dark Mode'}
          >
            {isDark ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
          </button>

          {/* Share Profile CTA */}
          <button
            type="button"
            onClick={onOpenShareModal}
            className="flex items-center gap-2 h-10 px-4 sm:px-5 rounded-full btn-3d-primary text-xs sm:text-sm font-bold cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            <span className="hidden sm:inline">
              {isPublicMode ? 'Bagikan Link' : 'Share Profile'}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
