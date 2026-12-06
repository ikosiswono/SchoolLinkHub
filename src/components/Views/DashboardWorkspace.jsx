import React, { useMemo, useState } from 'react';
import { Plus, RotateCcw, SearchX, FolderOpen, UserPlus, LogIn } from 'lucide-react';
import ProfileHero from '../ProfileHero';
import LinkCard from '../LinkCard';
import AnalyticsWidget from '../AnalyticsWidget';
import QuickActions from '../QuickActions';
import DriveHighlightCard from '../DriveHighlightCard';
import { useLinksStore, useSearchFilter } from '../../store/useLinksStore';

export default function DashboardWorkspace({
  onOpenAddLink,
  onEditLink,
  onRequestDeleteLink,
  onOpenProfileModal,
  onOpenShareModal,
  onOpenAuthModal,
}) {
  const {
    appState,
    currentUser,
    hasRegisteredAdmin,
    isPublicMode,
    togglePublicMode,
    setActiveNav,
    copyLinkUrl,
    recordLinkAction,
    togglePinLink,
    toggleVisibilityLink,
    reorderLinks,
    moveLinkStep,
  } = useLinksStore();

  const { searchQuery, setSearchQuery, activeCategory, setActiveCategory } =
    useSearchFilter();

  const [draggedId, setDraggedId] = useState(null);

  const { links, categories, analytics, appearance } = appState;

  const realTotalClicks = useMemo(
    () => links.reduce((sum, l) => sum + (Number(l.clicks) || 0), 0),
    [links]
  );

  const filterPills = useMemo(() => {
    const dynamicCats = categories.map((c) => ({
      id: c.name,
      label: c.name,
    }));
    return [
      { id: 'Semua', label: 'Semua' },
      { id: 'Google Drive', label: 'Google Drive' },
      ...dynamicCats,
    ];
  }, [categories]);

  const filteredLinks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const matched = links.filter((link) => {
      if (isPublicMode && !link.visible) return false;

      if (activeCategory === 'Google Drive') {
        if (link.linkType === 'website') return false;
      } else if (activeCategory !== 'Semua') {
        if (link.category !== activeCategory) return false;
      }

      if (!q) return true;
      const haystack = [
        link.title,
        link.subtitle,
        link.category,
        link.customBadge,
        ...(link.tags || []),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });

    // Keep pinned links at top while preserving relative order
    const pinned = matched.filter((l) => l.pinned);
    const regular = matched.filter((l) => !l.pinned);
    return [...pinned, ...regular];
  }, [links, isPublicMode, activeCategory, searchQuery]);

  const handleOpenLink = (link) => {
    recordLinkAction(link.id, isPublicMode ? 'Public Portal' : 'Admin Dashboard');
  };

  return (
    <div className={isPublicMode ? 'max-w-4xl mx-auto' : ''}>
      <ProfileHero onOpenProfileModal={onOpenProfileModal} />

      <div
        className={`grid gap-6 ${
          isPublicMode
            ? 'grid-cols-1'
            : 'grid-cols-1 lg:grid-cols-12 items-start'
        }`}
      >
        {/* Left Column (65% -> 8/12 on lg, or full width in public mode) */}
        <div className={isPublicMode ? 'w-full' : 'lg:col-span-7 xl:col-span-8 min-w-0'}>
          {/* Category Filter Pills + Quick Add */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 mb-4">
            <div className="flex items-center gap-2 overflow-x-auto sm:overflow-visible sm:flex-wrap max-w-full [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {filterPills.map((pill) => {
                const isActive = activeCategory === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setActiveCategory(pill.id)}
                    className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                      isActive
                        ? 'btn-3d-primary'
                        : 'btn-3d-glass text-slate-600 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-300'
                    }`}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>

            {!isPublicMode && (
              <button
                type="button"
                onClick={onOpenAddLink}
                className="shrink-0 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full btn-3d-primary text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Link</span>
              </button>
            )}
          </div>

          {/* Links Stack */}
          {filteredLinks.length > 0 ? (
            <div className="space-y-3">
              {filteredLinks.map((link, idx) => (
                <LinkCard
                  key={link.id}
                  link={link}
                  isPublicMode={isPublicMode}
                  density={appearance.cardDensity}
                  showClickCounts={appearance.showClickCounts}
                  onCopy={copyLinkUrl}
                  onOpenLink={handleOpenLink}
                  onEdit={onEditLink}
                  onDelete={onRequestDeleteLink}
                  onTogglePin={togglePinLink}
                  onToggleVisibility={toggleVisibilityLink}
                  onMoveStep={moveLinkStep}
                  isFirst={idx === 0}
                  isLast={idx === filteredLinks.length - 1}
                  index={idx}
                  draggableProps={
                    isPublicMode
                      ? {}
                      : {
                          draggable: true,
                          onDragStart: () => setDraggedId(link.id),
                          onDragOver: (e) => e.preventDefault(),
                          onDrop: () => {
                            if (draggedId && draggedId !== link.id) {
                              reorderLinks(draggedId, link.id);
                            }
                            setDraggedId(null);
                          },
                          onDragEnd: () => setDraggedId(null),
                        }
                  }
                />
              ))}
            </div>
          ) : (
            <div className="rounded-3xl glass-card card-3d-surface card-3d-enter p-10 text-center">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-3">
                {searchQuery ? (
                  <SearchX className="w-6 h-6" />
                ) : (
                  <FolderOpen className="w-6 h-6" />
                )}
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {links.length === 0
                  ? hasRegisteredAdmin
                    ? 'Belum ada tautan yang dipublikasikan'
                    : 'Portal Sekolah Siap Dikelola'
                  : 'Tidak ada tautan yang cocok'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto leading-relaxed">
                {links.length === 0
                  ? !currentUser && !hasRegisteredAdmin
                    ? 'Daftarkan Akun Google asli pengelola sekolah untuk mulai menambahkan tautan resmi & Google Drive. Data pendaftaran tersimpan otomatis di Google Sheets.'
                    : !currentUser
                    ? 'Pengelola dapat login dengan Akun Google terdaftar untuk menambahkan folder Google Drive dan tautan sekolah.'
                    : 'Tambahkan folder Google Drive atau website sekolah pertama Anda.'
                  : 'Coba ubah kata kunci pencarian atau pilih kategori filter lainnya.'}
              </p>
              {links.length === 0 && !isPublicMode ? (
                <button
                  type="button"
                  onClick={onOpenAddLink}
                  className="mt-4 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full btn-3d-primary text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Tautan Pertama</span>
                </button>
              ) : links.length === 0 && isPublicMode && !currentUser ? (
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onOpenAuthModal(hasRegisteredAdmin ? 'login' : 'register')}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full btn-3d-primary text-xs font-bold cursor-pointer"
                  >
                    {hasRegisteredAdmin ? (
                      <LogIn className="w-3.5 h-3.5" />
                    ) : (
                      <UserPlus className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {hasRegisteredAdmin
                        ? 'Login Pengelola'
                        : 'Daftar Akun Google Sekarang'}
                    </span>
                  </button>
                </div>
              ) : links.length === 0 && isPublicMode && currentUser ? (
                <button
                  type="button"
                  onClick={() => togglePublicMode(false)}
                  className="mt-4 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full btn-3d-primary text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Buka Dashboard &amp; Tambah Tautan</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setActiveCategory('Semua');
                  }}
                  className="mt-4 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full btn-3d-primary text-xs font-bold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Filter</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right Column (Smart Widgets — Admin Mode only) */}
        {!isPublicMode && (
          <div className="lg:col-span-5 xl:col-span-4 space-y-5">
            <AnalyticsWidget
              analytics={analytics}
              totalClicks={realTotalClicks}
              onViewDetail={() => setActiveNav('analytics')}
            />

            <QuickActions
              onEditProfile={onOpenProfileModal}
              onAddLink={onOpenAddLink}
              onViewPublic={() => togglePublicMode(true)}
              onShareQr={onOpenShareModal}
            />

            <DriveHighlightCard />
          </div>
        )}
      </div>
    </div>
  );
}
