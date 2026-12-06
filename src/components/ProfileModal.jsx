import React, { useEffect, useState } from 'react';
import { X, UserCheck } from 'lucide-react';
import { normalizeUrl } from '../utils/driveParser';

export default function ProfileModal({ isOpen, profile, onClose, onSave }) {
  const [form, setForm] = useState(profile);

  useEffect(() => {
    if (isOpen) {
      setForm(structuredClone(profile));
    }
  }, [isOpen, profile]);

  if (!isOpen) return null;

  const updateSocial = (idx, field, value) => {
    setForm((prev) => ({
      ...prev,
      socials: prev.socials.map((s, i) => (i === idx ? { ...s, [field]: value } : s)),
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanedSocials = (form.socials || []).map((s) => ({
      ...s,
      url: s.url ? normalizeUrl(s.url) : '',
    }));
    onSave({
      ...form,
      socials: cleanedSocials,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
    >
      <div className="relative w-full max-w-2xl rounded-3xl glass-card p-6 sm:p-7 shadow-2xl my-auto max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-200/70 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 text-white flex items-center justify-center shadow-md">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="profile-modal-title"
                className="text-lg font-extrabold text-slate-900 dark:text-white"
              >
                Edit Profil &amp; Identitas Sekolah
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Informasi ini tampil di bagian Hero untuk admin dan pengunjung publik.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-white/10 cursor-pointer"
            aria-label="Tutup modal profil"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                Nama Operator / Pengelola *
              </label>
              <input
                type="text"
                required
                value={form.name || ''}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                className="w-full h-10 px-3.5 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                Jabatan / Peran
              </label>
              <input
                type="text"
                value={form.role || ''}
                onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
                className="w-full h-10 px-3.5 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                Nama Instansi / Sekolah
              </label>
              <input
                type="text"
                value={form.institution || ''}
                onChange={(e) => setForm((p) => ({ ...p, institution: e.target.value }))}
                className="w-full h-10 px-3.5 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                Lokasi (Kecamatan, Kabupaten)
              </label>
              <input
                type="text"
                value={form.location || ''}
                onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
                className="w-full h-10 px-3.5 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                Tagline / Moto
              </label>
              <input
                type="text"
                value={form.tagline || ''}
                onChange={(e) => setForm((p) => ({ ...p, tagline: e.target.value }))}
                className="w-full h-10 px-3.5 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                Slug URL Publik
              </label>
              <input
                type="text"
                value={form.publicSlug || ''}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    publicSlug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'),
                  }))
                }
                className="w-full h-10 px-3.5 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                URL Foto Avatar
              </label>
              <input
                type="text"
                value={form.avatarUrl || ''}
                onChange={(e) => setForm((p) => ({ ...p, avatarUrl: e.target.value }))}
                className="w-full h-10 px-3.5 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                URL Gambar Banner Sekolah
              </label>
              <input
                type="text"
                value={form.bannerUrl || ''}
                onChange={(e) => setForm((p) => ({ ...p, bannerUrl: e.target.value }))}
                className="w-full h-10 px-3.5 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {/* Social Links */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-2">
              Tautan Sosial &amp; Kontak Sekolah
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(form.socials || []).map((soc, idx) => (
                <div
                  key={soc.id}
                  className="flex items-center gap-2 p-2 rounded-xl bg-white/60 dark:bg-slate-900/40 border border-slate-200/80 dark:border-white/10"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(soc.enabled)}
                    onChange={(e) => updateSocial(idx, 'enabled', e.target.checked)}
                    aria-label={`Aktifkan ${soc.label}`}
                    className="rounded text-blue-600"
                  />
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 w-20 shrink-0">
                    {soc.label}
                  </span>
                  <input
                    type="text"
                    value={soc.url}
                    onChange={(e) => updateSocial(idx, 'url', e.target.value)}
                    placeholder="https://..."
                    className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-xs text-slate-800 dark:text-slate-100"
                  />
                </div>
              ))}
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
              Simpan Profil
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
