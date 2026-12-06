import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Sparkles,
  Wand2,
  Link2,
  Eye,
  Pin,
  AlertCircle,
} from 'lucide-react';
import IconResolver, { ICON_OPTIONS } from './IconResolver';
import { CARD_THEMES, isValidUrl, parseDriveUrl } from '../utils/driveParser';

export default function LinkModal({
  isOpen,
  editingLink,
  categories,
  onClose,
  onSave,
}) {
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [url, setUrl] = useState('');
  const [category, setCategory] = useState('Administrasi & Surat');
  const [theme, setTheme] = useState('blue');
  const [iconName, setIconName] = useState('FolderOpen');
  const [customBadge, setCustomBadge] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [tags, setTags] = useState('');
  const [visible, setVisible] = useState(true);
  const [pinned, setPinned] = useState(false);
  const [error, setError] = useState('');
  const [autoDetectedOnce, setAutoDetectedOnce] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingLink) {
      setTitle(editingLink.title || '');
      setSubtitle(editingLink.subtitle || '');
      setUrl(editingLink.url || '');
      setCategory(editingLink.category || categories[0]?.name || 'Website & Layanan');
      setTheme(editingLink.theme || 'blue');
      setIconName(editingLink.iconName || 'Globe');
      setCustomBadge(editingLink.customBadge || '');
      setThumbnailUrl(editingLink.thumbnailUrl || '');
      setTags(Array.isArray(editingLink.tags) ? editingLink.tags.join(', ') : '');
      setVisible(editingLink.visible !== undefined ? Boolean(editingLink.visible) : true);
      setPinned(Boolean(editingLink.pinned));
      setAutoDetectedOnce(true);
    } else {
      setTitle('');
      setSubtitle('');
      setUrl('');
      setCategory(categories[0]?.name || 'Administrasi & Surat');
      setTheme('blue');
      setIconName('FolderOpen');
      setCustomBadge('');
      setThumbnailUrl('');
      setTags('');
      setVisible(true);
      setPinned(false);
      setAutoDetectedOnce(false);
    }
  }, [isOpen, editingLink, categories]);

  const parsedPreview = useMemo(() => {
    if (!url.trim()) return null;
    return parseDriveUrl(url);
  }, [url]);

  // Auto-apply Smart Drive detection when creating a new link and typing a Drive URL
  useEffect(() => {
    if (!isOpen || editingLink || !parsedPreview || autoDetectedOnce) return;
    if (parsedPreview.isDrive) {
      setTheme(parsedPreview.accentTheme);
      setIconName(parsedPreview.iconName);
      setCustomBadge(parsedPreview.shortBadge);
      if (categories.some((c) => c.name === parsedPreview.suggestedCategory)) {
        setCategory(parsedPreview.suggestedCategory);
      }
      setAutoDetectedOnce(true);
    }
  }, [isOpen, editingLink, parsedPreview, autoDetectedOnce, categories]);

  const applySmartDetection = () => {
    if (!parsedPreview) return;
    setTheme(parsedPreview.accentTheme);
    setIconName(parsedPreview.iconName);
    setCustomBadge(parsedPreview.shortBadge);
    if (categories.some((c) => c.name === parsedPreview.suggestedCategory)) {
      setCategory(parsedPreview.suggestedCategory);
    }
  };

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Judul tautan wajib diisi.');
      return;
    }
    if (!isValidUrl(url)) {
      setError('Format URL tidak valid. Contoh: https://drive.google.com/drive/folders/...');
      return;
    }

    onSave({
      id: editingLink?.id,
      clicks: editingLink?.clicks || 0,
      createdAt: editingLink?.createdAt,
      title,
      subtitle,
      url,
      category,
      theme,
      iconName,
      customBadge: customBadge.trim() || parsedPreview?.shortBadge || 'Tautan',
      thumbnailUrl,
      tags,
      visible,
      pinned,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="link-modal-title"
    >
      <div className="relative w-full max-w-2xl rounded-3xl glass-card p-6 sm:p-7 shadow-2xl my-auto max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-200/70 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#1668FF] to-indigo-600 text-white flex items-center justify-center shadow-md shadow-blue-500/30">
              <Link2 className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="link-modal-title"
                className="text-lg font-extrabold text-slate-900 dark:text-white"
              >
                {editingLink ? 'Edit Tautan / Folder' : 'Tambah Tautan Baru'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tempel URL Google Drive untuk klasifikasi tipe &amp; warna otomatis.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-white/10 cursor-pointer"
            aria-label="Tutup modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-400/30 text-xs font-semibold text-rose-700 dark:text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* URL Field + Smart Drive Parser Banner */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                URL Tujuan / Google Drive *
              </label>
              <div className="flex items-center gap-1.5 text-[11px]">
                <span className="text-slate-400">Contoh cepat:</span>
                <button
                  type="button"
                  onClick={() => {
                    setUrl('https://drive.google.com/drive/folders/1contoh-arsip-sekolah');
                    setAutoDetectedOnce(false);
                  }}
                  className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-300 font-semibold hover:underline cursor-pointer"
                >
                  Drive Folder
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setUrl('https://docs.google.com/spreadsheets/d/1contoh-rekap-nilai/edit');
                    setAutoDetectedOnce(false);
                  }}
                  className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 font-semibold hover:underline cursor-pointer"
                >
                  Sheets
                </button>
              </div>
            </div>
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://drive.google.com/drive/folders/..."
              className="w-full h-11 px-4 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
            />

            {parsedPreview && (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-blue-50/90 dark:bg-blue-500/15 border border-blue-200/70 dark:border-blue-400/25">
                <div className="flex items-center gap-2 text-xs">
                  <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    Deteksi Pintar:
                  </span>
                  <span className="font-bold text-blue-700 dark:text-blue-300">
                    {parsedPreview.label}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400 hidden sm:inline">
                    ({parsedPreview.description})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={applySmartDetection}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full btn-3d-primary text-[11px] font-bold cursor-pointer"
                >
                  <Wand2 className="w-3 h-3" />
                  <span>Terapkan Ikon &amp; Warna</span>
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                Judul Tautan *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Misal: Arsip Surat Dinas 2026"
                className="w-full h-11 px-4 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                Kategori Folder
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
              Subjudul / Deskripsi Singkat
            </label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="Deskripsi isi folder atau kegunaan tautan..."
              className="w-full h-11 px-4 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                Label Badge Tipe
              </label>
              <input
                type="text"
                value={customBadge}
                onChange={(e) => setCustomBadge(e.target.value)}
                placeholder="Misal: Folder Drive, Spreadsheet, Album Foto"
                className="w-full h-10 px-3.5 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                URL Thumbnail Opsional
              </label>
              <input
                type="text"
                value={thumbnailUrl}
                onChange={(e) => setThumbnailUrl(e.target.value)}
                placeholder="/images/school-banner.jpg (kosongkan untuk ikon)"
                className="w-full h-10 px-3.5 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              />
            </div>
          </div>

          {/* Theme Color Picker */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-2">
              Warna Tema Kartu
            </label>
            <div className="flex flex-wrap gap-2">
              {Object.values(CARD_THEMES).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTheme(t.id)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                    theme === t.id
                      ? 'border-blue-600 ring-2 ring-blue-500/30 bg-white dark:bg-slate-800 text-slate-900 dark:text-white'
                      : 'border-slate-200 dark:border-white/10 bg-white/60 dark:bg-slate-900/40 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <span className={`w-3 h-3 rounded-full ${t.dotColor}`} />
                  <span>{t.label.split(' ')[0]}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Icon Selector */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-2">
              Ikon Tautan
            </label>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
              {ICON_OPTIONS.map((opt) => (
                <button
                  key={opt.name}
                  type="button"
                  onClick={() => setIconName(opt.name)}
                  title={opt.label}
                  className={`flex flex-col items-center justify-center p-2 rounded-xl border transition-all cursor-pointer ${
                    iconName === opt.name
                      ? 'border-blue-600 bg-blue-50 dark:bg-blue-500/20 text-blue-600 dark:text-blue-300 ring-2 ring-blue-500/25'
                      : 'border-slate-200/80 dark:border-white/10 bg-white/60 dark:bg-slate-900/40 text-slate-600 dark:text-slate-300 hover:border-blue-300'
                  }`}
                >
                  <IconResolver name={opt.name} className="w-4 h-4" />
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                Tag Pencarian (pisahkan koma)
              </label>
              <input
                type="text"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="surat, dapodik, 2026"
                className="w-full h-10 px-3.5 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              />
            </div>

            <div className="flex items-end gap-3 pb-1">
              <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/70 dark:bg-slate-900/50 border border-slate-200 dark:border-white/10 cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-200 flex-1">
                <input
                  type="checkbox"
                  checked={visible}
                  onChange={(e) => setVisible(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-blue-500"
                />
                <Eye className="w-3.5 h-3.5 text-blue-500" />
                <span>Tampil Publik</span>
              </label>

              <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/70 dark:bg-slate-900/50 border border-slate-200 dark:border-white/10 cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-200 flex-1">
                <input
                  type="checkbox"
                  checked={pinned}
                  onChange={(e) => setPinned(e.target.checked)}
                  className="rounded text-amber-500 focus:ring-amber-500"
                />
                <Pin className="w-3.5 h-3.5 text-amber-500" />
                <span>Pin ke Atas</span>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-200/70 dark:border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-full btn-3d-glass text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-full btn-3d-primary text-xs font-bold cursor-pointer"
            >
              {editingLink ? 'Simpan Perubahan' : 'Tambahkan Tautan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
