import React, { useState } from 'react';
import { FolderKanban, Plus, Trash2, ArrowRight } from 'lucide-react';
import IconResolver from '../IconResolver';
import { useLinksStore, useSearchFilter } from '../../store/useLinksStore';
import { CARD_THEMES, formatCompactNumber, getCardTheme } from '../../utils/driveParser';

export default function CategoriesView({ onRequestDeleteCategory }) {
  const { appState, addCategory, setActiveNav } = useLinksStore();
  const { setActiveCategory } = useSearchFilter();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [theme, setTheme] = useState('blue');
  const [iconName, setIconName] = useState('FolderOpen');

  const { categories, links } = appState;

  const handleAdd = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    addCategory({ name, description, theme, iconName });
    setName('');
    setDescription('');
  };

  return (
    <div className="space-y-6 mt-2">
      <div className="rounded-3xl glass-card p-5 sm:p-6 flex items-center gap-3.5">
        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white flex items-center justify-center shadow-lg shadow-cyan-500/25">
          <FolderKanban className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
            Kategori Folder Sekolah
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Kelompokkan arsip administrasi, dokumentasi kegiatan, sarpras, dan layanan website.
          </p>
        </div>
      </div>

      {/* Category Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {categories.map((cat) => {
          const catLinks = links.filter((l) => l.category === cat.name);
          const totalClicks = catLinks.reduce((sum, l) => sum + (Number(l.clicks) || 0), 0);
          const themeObj = getCardTheme(cat.theme);

          return (
            <div
              key={cat.id}
              className="rounded-3xl glass-card p-5 flex flex-col justify-between gap-4 interactive-card"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center shadow-md shrink-0 ${themeObj.iconBg}`}
                  >
                    <IconResolver name={cat.iconName} className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                      {cat.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-300 mt-1 leading-relaxed">
                      {cat.description}
                    </p>
                  </div>
                </div>

                {categories.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onRequestDeleteCategory(cat)}
                    className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/15 cursor-pointer"
                    title="Hapus kategori"
                    aria-label={`Hapus kategori ${cat.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-200/70 dark:border-white/10">
                <div className="flex items-center gap-3 text-xs">
                  <span className="font-bold text-slate-800 dark:text-slate-100">
                    {catLinks.length} Tautan
                  </span>
                  <span className="text-slate-300 dark:text-slate-600">•</span>
                  <span className="text-slate-500 dark:text-slate-400">
                    {formatCompactNumber(totalClicks)} total klik
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setActiveCategory(cat.name);
                    setActiveNav('dashboard');
                  }}
                  className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  <span>Buka di Dashboard</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add New Category Form */}
      <form
        onSubmit={handleAdd}
        className="rounded-3xl glass-card p-5 sm:p-6 space-y-4"
      >
        <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
          <Plus className="w-4 h-4 text-blue-600" />
          <span>Buat Kategori Folder Baru</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nama Kategori (misal: Kurikulum & Rapor)"
            required
            className="h-10 px-3.5 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white"
          />

          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Deskripsi singkat kategori..."
            className="h-10 px-3.5 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white"
          />

          <div className="flex items-center gap-2">
            <select
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              className="flex-1 h-10 px-3 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-slate-200 dark:border-white/15 text-xs font-semibold text-slate-800 dark:text-white"
            >
              {Object.values(CARD_THEMES).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>

            <select
              value={iconName}
              onChange={(e) => setIconName(e.target.value)}
              className="h-10 px-3 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-slate-200 dark:border-white/15 text-xs font-semibold text-slate-800 dark:text-white"
            >
              <option value="FolderOpen">Folder</option>
              <option value="BookOpen">Kurikulum</option>
              <option value="Images">Media</option>
              <option value="HardHat">Sarpras</option>
              <option value="Globe">Website</option>
            </select>

            <button
              type="submit"
              className="h-10 px-5 rounded-xl btn-3d-primary text-xs font-bold cursor-pointer shrink-0"
            >
              Tambah
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
