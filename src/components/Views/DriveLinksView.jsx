import React, { useMemo, useState } from 'react';
import { Plus, Link2, FolderOpen, Eye } from 'lucide-react';
import LinkCard from '../LinkCard';
import { useLinksStore, useSearchFilter } from '../../store/useLinksStore';

const TYPE_FILTERS = [
  { id: 'all', label: 'Semua Tipe' },
  { id: 'drive_folder', label: 'Folder Drive' },
  { id: 'google_sheets', label: 'Google Sheets' },
  { id: 'google_docs', label: 'Google Docs' },
  { id: 'google_forms', label: 'Google Forms' },
  { id: 'drive_file', label: 'File / Album' },
  { id: 'website', label: 'Website' },
];

export default function DriveLinksView({
  onOpenAddLink,
  onEditLink,
  onRequestDeleteLink,
}) {
  const {
    appState,
    copyLinkUrl,
    recordLinkAction,
    togglePinLink,
    toggleVisibilityLink,
    reorderLinks,
    moveLinkStep,
  } = useLinksStore();

  const { searchQuery } = useSearchFilter();
  const [typeFilter, setTypeFilter] = useState('all');
  const [visFilter, setVisFilter] = useState('all');
  const [draggedId, setDraggedId] = useState(null);

  const { links, appearance } = appState;

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return links.filter((l) => {
      if (typeFilter !== 'all' && l.linkType !== typeFilter) return false;
      if (visFilter === 'public' && !l.visible) return false;
      if (visFilter === 'archived' && l.visible) return false;
      if (!q) return true;
      return `${l.title} ${l.subtitle} ${l.category} ${(l.tags || []).join(' ')}`
        .toLowerCase()
        .includes(q);
    });
  }, [links, typeFilter, visFilter, searchQuery]);

  return (
    <div className="space-y-5 mt-2">
      <div className="rounded-3xl glass-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#1668FF] to-indigo-600 text-white flex items-center justify-center shadow-lg shadow-blue-500/25">
            <Link2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
              Manajemen Drive &amp; Tautan
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Kelola seluruh direktori Google Drive, formulir, spreadsheet, dan situs resmi sekolah.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenAddLink}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full btn-3d-primary text-xs font-bold cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Tautan Drive</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto sm:overflow-visible sm:flex-wrap max-w-full [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {TYPE_FILTERS.map((tf) => (
            <button
              key={tf.id}
              type="button"
              onClick={() => setTypeFilter(tf.id)}
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                typeFilter === tf.id
                  ? 'btn-3d-primary'
                  : 'btn-3d-glass text-slate-600 dark:text-slate-200'
              }`}
            >
              {tf.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 glass-card-subtle p-1 rounded-full">
          {[
            { id: 'all', label: 'Semua' },
            { id: 'public', label: 'Publik' },
            { id: 'archived', label: 'Arsip' },
          ].map((vf) => (
            <button
              key={vf.id}
              type="button"
              onClick={() => setVisFilter(vf.id)}
              className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold cursor-pointer ${
                visFilter === vf.id
                  ? 'btn-3d-primary'
                  : 'text-slate-600 dark:text-slate-300 hover:text-blue-600'
              }`}
            >
              {vf.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length > 0 ? (
        <div className="space-y-3">
          {filtered.map((link, idx) => (
            <LinkCard
              key={link.id}
              link={link}
              isPublicMode={false}
              density={appearance.cardDensity}
              showClickCounts={appearance.showClickCounts}
              onCopy={copyLinkUrl}
              onOpenLink={(item) => recordLinkAction(item.id, 'Drive & Links View')}
              onEdit={onEditLink}
              onDelete={onRequestDeleteLink}
              onTogglePin={togglePinLink}
              onToggleVisibility={toggleVisibilityLink}
              onMoveStep={moveLinkStep}
              isFirst={idx === 0}
              isLast={idx === filtered.length - 1}
              index={idx}
              draggableProps={{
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
              }}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-3xl glass-card p-10 text-center">
          <FolderOpen className="w-8 h-8 text-blue-500 mx-auto mb-2" />
          <p className="text-sm font-bold text-slate-800 dark:text-white">
            Belum ada tautan untuk filter ini
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Gunakan tombol &ldquo;Tambah Tautan Drive&rdquo; untuk menambahkan folder atau dokumen baru.
          </p>
        </div>
      )}

      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 px-1">
        <Eye className="w-3.5 h-3.5" />
        <span>
          Tips: Seret kartu tautan atau gunakan panah atas/bawah untuk mengatur urutan tampilan di portal publik.
        </span>
      </div>
    </div>
  );
}
