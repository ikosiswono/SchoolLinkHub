import React from 'react';
import { Palette, Sun, Moon, LayoutList, Sparkles, Pencil } from 'lucide-react';
import { useLinksStore } from '../../store/useLinksStore';

export default function AppearanceView({ onOpenProfileModal }) {
  const { appState, updateAppearance, addToast } = useLinksStore();
  const { appearance, links } = appState;

  const setDensity = (cardDensity) => {
    updateAppearance({ cardDensity });
    addToast(
      cardDensity === 'compact' ? 'Mode kartu padat diaktifkan' : 'Mode kartu nyaman diaktifkan',
      'info'
    );
  };

  return (
    <div className="space-y-6 mt-2">
      <div className="rounded-3xl glass-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-purple-500 to-blue-600 text-white flex items-center justify-center shadow-lg shadow-purple-500/25">
            <Palette className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
              Tampilan &amp; Tema Glassmorphism
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Sesuaikan tema Light/Dark, kepadatan kartu tautan, dan sorotan Drive prioritas.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenProfileModal}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full btn-3d-primary text-xs font-bold cursor-pointer shrink-0"
        >
          <Pencil className="w-3.5 h-3.5" />
          <span>Ubah Banner &amp; Avatar</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Theme Mode */}
        <div className="rounded-3xl glass-card p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
            Mode Warna Kanvas
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => updateAppearance({ darkMode: false })}
              className={`p-4 rounded-2xl text-left cursor-pointer btn-3d-glass ${
                !appearance.darkMode
                  ? 'ring-2 ring-blue-500 border-blue-500'
                  : 'opacity-80'
              }`}
            >
              <Sun className="w-6 h-6 text-amber-500 mb-2" />
              <div className="text-sm font-bold text-slate-900 dark:text-white">Light Ice Glass</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-300 mt-0.5">
                Cerah, bersih &amp; ramah mata
              </div>
            </button>

            <button
              type="button"
              onClick={() => updateAppearance({ darkMode: true })}
              className={`p-4 rounded-2xl text-left cursor-pointer btn-3d-glass-navy bg-gradient-to-b from-[#11244d] to-[#081229] text-white ${
                appearance.darkMode
                  ? 'ring-2 ring-blue-400 border-blue-400'
                  : 'opacity-85'
              }`}
            >
              <Moon className="w-6 h-6 text-cyan-300 mb-2" />
              <div className="text-sm font-bold">Dark Navy Glass</div>
              <div className="text-[11px] text-blue-200/75 mt-0.5">
                Elegan &amp; futuristik malam hari
              </div>
            </button>
          </div>
        </div>

        {/* Card Density */}
        <div className="rounded-3xl glass-card p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <LayoutList className="w-4 h-4 text-blue-600" />
            <span>Kepadatan Kartu Tautan</span>
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setDensity('comfortable')}
              className={`p-4 rounded-2xl text-left cursor-pointer btn-3d-glass ${
                appearance.cardDensity === 'comfortable'
                  ? 'ring-2 ring-blue-500 border-blue-500'
                  : 'opacity-80'
              }`}
            >
              <div className="text-sm font-bold text-slate-900 dark:text-white">Nyaman</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-300 mt-0.5">
                Ruang lega &amp; thumbnail besar
              </div>
            </button>

            <button
              type="button"
              onClick={() => setDensity('compact')}
              className={`p-4 rounded-2xl text-left cursor-pointer btn-3d-glass ${
                appearance.cardDensity === 'compact'
                  ? 'ring-2 ring-blue-500 border-blue-500'
                  : 'opacity-80'
              }`}
            >
              <div className="text-sm font-bold text-slate-900 dark:text-white">Padat</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Menampilkan lebih banyak link di layar
              </div>
            </button>
          </div>

          <label className="flex items-center justify-between p-3 rounded-xl bg-white/60 dark:bg-white/5 border border-white/80 dark:border-white/10 cursor-pointer">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
              Tampilkan jumlah klik pada kartu Admin
            </span>
            <input
              type="checkbox"
              checked={Boolean(appearance.showClickCounts)}
              onChange={(e) => updateAppearance({ showClickCounts: e.target.checked })}
              className="rounded text-blue-600"
            />
          </label>
        </div>
      </div>

      {/* Drive Highlight Card Selector */}
      <div className="rounded-3xl glass-card p-5 sm:p-6 space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-500" />
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
            Kartu Sorotan Drive Prioritas (Sidebar Kanan)
          </h2>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Pilih folder atau tautan utama yang disorot pada kartu gradien biru tua di Dashboard.
        </p>
        <select
          value={appearance.highlightLinkId || ''}
          onChange={(e) => {
            updateAppearance({ highlightLinkId: e.target.value });
            addToast('Tautan sorotan utama diperbarui', 'info');
          }}
          className="w-full max-w-md h-11 px-4 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-slate-200 dark:border-white/15 text-sm font-semibold text-slate-800 dark:text-white"
        >
          {links.map((l) => (
            <option key={l.id} value={l.id}>
              {l.title} ({l.customBadge || l.category})
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
