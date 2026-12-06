import React, { useMemo } from 'react';
import { FolderOpen, Globe2, RotateCcw, SearchX, Shield } from 'lucide-react';
import ProfileHero from '../ProfileHero';
import LinkCard from '../LinkCard';
import { useLinksStore, useSearchFilter } from '../../store/useLinksStore';

export default function PublicPortalView() {
  const {
    appState,
    currentUser,
    togglePublicMode,
    copyLinkUrl,
    recordLinkAction,
  } = useLinksStore();

  const { searchQuery, setSearchQuery, activeCategory, setActiveCategory } =
    useSearchFilter();

  const { links, categories, appearance } = appState;

  // Strictly display ONLY links explicitly shared to public
  const publicLinks = useMemo(
    () => (links || []).filter((link) => Boolean(link && link.visible)),
    [links]
  );

  // Only show category pills that actually have shared public links
  const filterPills = useMemo(() => {
    if (publicLinks.length === 0) return [];
    const pills = [{ id: 'Semua', label: 'Semua' }];
    if (publicLinks.some((l) => l.linkType !== 'website')) {
      pills.push({ id: 'Google Drive', label: 'Google Drive' });
    }
    const categoryNamesInLinks = new Set(publicLinks.map((l) => l.category).filter(Boolean));
    categories.forEach((cat) => {
      if (categoryNamesInLinks.has(cat.name)) {
        pills.push({ id: cat.name, label: cat.name });
      }
    });
    return pills.length > 1 ? pills : [];
  }, [publicLinks, categories]);

  const effectiveCategory =
    filterPills.some((p) => p.id === activeCategory) ? activeCategory : 'Semua';

  const filteredLinks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const matched = publicLinks.filter((link) => {
      if (effectiveCategory === 'Google Drive') {
        if (link.linkType === 'website') return false;
      } else if (effectiveCategory !== 'Semua') {
        if (link.category !== effectiveCategory) return false;
      }

      if (!q) return true;
      const haystack = [
        link.title,
        link.subtitle,
        link.category,
        link.customBadge,
        link.ownerName,
        ...(link.tags || []),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });

    const pinned = matched.filter((l) => l.pinned);
    const regular = matched.filter((l) => !l.pinned);
    return [...pinned, ...regular];
  }, [publicLinks, effectiveCategory, searchQuery]);

  const handleOpenLink = (link) => {
    recordLinkAction(link.id, 'Public Portal');
  };

  return (
    <div className="max-w-4xl mx-auto">
      <ProfileHero />

      {/* Public Status Strip + Available Category Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full glass-card text-xs font-bold text-slate-700 dark:text-slate-200">
          <Globe2 className="w-3.5 h-3.5 text-emerald-500" />
          <span>Link Publik Dibagikan</span>
          <span className="px-2 py-0.5 rounded-full bg-emerald-100/90 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300 text-[11px] font-extrabold">
            {publicLinks.length}
          </span>
        </div>

        {filterPills.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto sm:overflow-visible sm:flex-wrap max-w-full [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {filterPills.map((pill) => {
              const isActive = effectiveCategory === pill.id;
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
        )}
      </div>

      {/* Public Shared Links Stack */}
      {filteredLinks.length > 0 ? (
        <div className="space-y-3">
          {filteredLinks.map((link, idx) => (
            <LinkCard
              key={link.id}
              link={link}
              isPublicMode={true}
              density={appearance?.cardDensity || 'comfortable'}
              showClickCounts={false}
              onCopy={copyLinkUrl}
              onOpenLink={handleOpenLink}
              index={idx}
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
          <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
            {publicLinks.length === 0
              ? 'Belum Ada Link Publik yang Dibagikan'
              : 'Tidak ada link publik yang cocok'}
          </h3>
          <p className="text-xs sm:text-[13px] text-slate-500 dark:text-slate-400 mt-1.5 max-w-md mx-auto leading-relaxed">
            {publicLinks.length === 0
              ? currentUser
                ? 'Anda belum membagikan tautan ke halaman publik. Kembali ke Dashboard dan aktifkan opsi "Bagikan ke Publik" pada tautan Anda.'
                : 'Pengguna belum membagikan tautan publik saat ini. Pengunjung tanpa akun hanya dapat melihat tautan yang dibagikan secara publik.'
              : 'Coba ubah kata kunci pencarian atau pilih kategori filter lainnya.'}
          </p>

          {publicLinks.length === 0 && currentUser ? (
            <button
              type="button"
              onClick={() => togglePublicMode(false)}
              className="mt-4 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full btn-3d-primary text-xs font-bold cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Kembali ke Dashboard</span>
            </button>
          ) : (
            (searchQuery || effectiveCategory !== 'Semua') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveCategory('Semua');
                }}
                className="mt-4 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full btn-3d-primary text-xs font-bold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Pencarian</span>
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
}
