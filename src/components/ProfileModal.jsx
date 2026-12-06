import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  UserCheck,
  Upload,
  ImagePlus,
  Loader2,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  School,
} from 'lucide-react';
import DriveImage from './DriveImage';
import { prepareProfileImageForUpload } from '../utils/driveMedia';
import { normalizeUrl } from '../utils/driveParser';

export default function ProfileModal({
  isOpen,
  profile,
  onClose,
  onSave,
  onUploadMedia,
}) {
  const [form, setForm] = useState(profile);
  const [uploadingType, setUploadingType] = useState(null); // 'avatar' | 'banner' | null
  const [uploadNotice, setUploadNotice] = useState(null); // { ok, message }
  const avatarInputRef = useRef(null);
  const bannerInputRef = useRef(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      setForm(structuredClone(profile));
      setUploadingType(null);
      setUploadNotice(null);
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, profile]);

  if (!isOpen) return null;

  const initials = (form.name || 'OP')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const updateSocial = (idx, field, value) => {
    setForm((prev) => ({
      ...prev,
      socials: prev.socials.map((s, i) => (i === idx ? { ...s, [field]: value } : s)),
    }));
  };

  const handleImagePicked = async (e, mediaType) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadingType(mediaType);
    setUploadNotice(null);

    try {
      const prepared = await prepareProfileImageForUpload(file, mediaType);
      const field = mediaType === 'banner' ? 'bannerUrl' : 'avatarUrl';

      // Preview optimized image immediately
      setForm((prev) => ({ ...prev, [field]: prepared.previewDataUrl }));

      if (onUploadMedia) {
        const res = await onUploadMedia(prepared);
        const resolvedUrl = res?.displayImageUrl || prepared.previewDataUrl;
        setForm((prev) => ({ ...prev, [field]: resolvedUrl }));
        setUploadNotice({
          ok: true,
          message: res?.localOnly
            ? `${mediaType === 'banner' ? 'Banner' : 'Avatar'} diperbarui di cache lokal.`
            : `${mediaType === 'banner' ? 'Banner' : 'Avatar'} berhasil diunggah & didata di Google Sheets!`,
        });
      }
    } catch (err) {
      setUploadNotice({
        ok: false,
        message: err.message || 'Gagal mengunggah gambar.',
      });
    } finally {
      setUploadingType(null);
    }
  };

  const handleResetMedia = (mediaType) => {
    const field = mediaType === 'banner' ? 'bannerUrl' : 'avatarUrl';
    const fallbackUrl =
      mediaType === 'banner' ? '/images/school-banner.jpg' : '/images/avatar-operator.jpg';
    setForm((prev) => ({ ...prev, [field]: fallbackUrl }));
    setUploadNotice({
      ok: true,
      message: `${mediaType === 'banner' ? 'Banner' : 'Avatar'} dikembalikan ke bawaan (klik Simpan Profil untuk menyimpan).`,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (uploadingType) return;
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
      <div className="relative w-full max-w-2xl rounded-3xl glass-card card-3d-surface p-6 sm:p-7 shadow-2xl my-auto max-h-[92vh] overflow-y-auto">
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
                Edit Profil, Avatar &amp; Banner
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Upload foto avatar &amp; banner langsung tersimpan terpisah per pengguna dan tampil di profil.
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
          {/* Avatar & Banner Upload Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Avatar Upload */}
            <div className="p-3.5 rounded-2xl bg-white/65 dark:bg-slate-900/50 border border-slate-200/90 dark:border-white/10 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 dark:text-white">
                  Foto Avatar Profil
                </span>
                <button
                  type="button"
                  disabled={Boolean(uploadingType)}
                  onClick={() => handleResetMedia('avatar')}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white cursor-pointer disabled:opacity-40"
                  title="Kembalikan avatar bawaan"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              </div>

              <div className="flex items-center gap-3.5">
                <div className="w-16 h-16 rounded-full p-1 bg-gradient-to-br from-cyan-400 to-blue-600 shrink-0 shadow-md">
                  <div className="w-full h-full rounded-full overflow-hidden bg-blue-700 flex items-center justify-center">
                    <DriveImage
                      src={form.avatarUrl}
                      alt={form.name || 'Avatar'}
                      className="w-full h-full object-cover"
                      fallback={
                        <span className="text-sm font-extrabold text-white">{initials}</span>
                      }
                    />
                  </div>
                </div>

                <div className="flex-1 min-w-0 space-y-1.5">
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={(e) => handleImagePicked(e, 'avatar')}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={Boolean(uploadingType)}
                    onClick={() => avatarInputRef.current?.click()}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl btn-3d-primary text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    {uploadingType === 'avatar' ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Mengunggah...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Avatar</span>
                      </>
                    )}
                  </button>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
                    JPG/PNG/WebP • Otomatis tersimpan ke folder pengguna Anda.
                  </p>
                </div>
              </div>
            </div>

            {/* Banner Upload */}
            <div className="p-3.5 rounded-2xl bg-white/65 dark:bg-slate-900/50 border border-slate-200/90 dark:border-white/10 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 dark:text-white">
                  Gambar Banner Profil
                </span>
                <button
                  type="button"
                  disabled={Boolean(uploadingType)}
                  onClick={() => handleResetMedia('banner')}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white cursor-pointer disabled:opacity-40"
                  title="Kembalikan banner bawaan"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              </div>

              <div className="relative h-16 w-full rounded-xl overflow-hidden bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-700 border border-slate-200/80 dark:border-white/10">
                <DriveImage
                  src={form.bannerUrl}
                  alt="Preview Banner"
                  className="w-full h-full object-cover object-center"
                  fallback={
                    <div className="w-full h-full flex items-center justify-center">
                      <School className="w-7 h-7 text-white/40" />
                    </div>
                  }
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  ref={bannerInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={(e) => handleImagePicked(e, 'banner')}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={Boolean(uploadingType)}
                  onClick={() => bannerInputRef.current?.click()}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl btn-3d-amber text-xs font-extrabold cursor-pointer disabled:opacity-60"
                >
                  {uploadingType === 'banner' ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Mengunggah...</span>
                    </>
                  ) : (
                    <>
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>Upload Banner</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {uploadNotice && (
            <div
              className={`flex items-center gap-2 p-3 rounded-xl text-xs font-semibold border ${
                uploadNotice.ok
                  ? 'bg-emerald-50/90 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-400/25 text-emerald-700 dark:text-emerald-300'
                  : 'bg-rose-50/90 dark:bg-rose-500/15 border-rose-200 dark:border-rose-400/25 text-rose-700 dark:text-rose-300'
              }`}
            >
              {uploadNotice.ok ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{uploadNotice.message}</span>
            </div>
          )}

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
                Slug URL Publik Unik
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

          {/* Social Links (Shown if configured) */}
          {(form.socials || []).length > 0 && (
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
          )}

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
              disabled={Boolean(uploadingType)}
              className="px-6 py-2.5 rounded-full btn-3d-primary text-xs font-bold cursor-pointer disabled:opacity-60"
            >
              {uploadingType ? 'Menunggu Unggahan...' : 'Simpan Profil'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
