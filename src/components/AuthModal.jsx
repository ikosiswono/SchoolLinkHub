import React, { useEffect, useState } from 'react';
import {
  X,
  LogIn,
  UserPlus,
  MailCheck,
  ShieldCheck,
  Lock,
  Eye,
  EyeOff,
  Building2,
  MapPin,
  User,
  Briefcase,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Database,
} from 'lucide-react';
import {
  hashAccountPassword,
  normalizeGoogleEmail,
  validateGoogleEmailFormat,
  verifyGoogleAccountStrict,
} from '../utils/googleAccountValidator';

export default function AuthModal({
  isOpen,
  initialTab = 'login',
  hasRegisteredAdmin = false,
  onClose,
  onLoginSuccess,
  onRegisterSuccess,
}) {
  const [tab, setTab] = useState(initialTab);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [showPass, setShowPass] = useState(false);

  // Login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Registration fields
  const [regEmail, setRegEmail] = useState('');
  const [regEmailConfirm, setRegEmailConfirm] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('Operator Layanan Operasional (TAS)');
  const [institution, setInstitution] = useState('');
  const [location, setLocation] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regPasswordConfirm, setRegPasswordConfirm] = useState('');
  const [emailStatus, setEmailStatus] = useState(null); // { ok, checking, message }

  useEffect(() => {
    if (!isOpen) return;
    setTab(initialTab || (hasRegisteredAdmin ? 'login' : 'register'));
    setError('');
    setSubmitting(false);
    setEmailStatus(null);
  }, [isOpen, initialTab, hasRegisteredAdmin]);

  if (!isOpen) return null;

  const handleCheckRegEmailBlur = async () => {
    const cleaned = normalizeGoogleEmail(regEmail);
    if (!cleaned) {
      setEmailStatus(null);
      return;
    }
    const quick = validateGoogleEmailFormat(cleaned);
    if (!quick.ok) {
      setEmailStatus({ ok: false, checking: false, message: quick.error });
      return;
    }
    setEmailStatus({ ok: false, checking: true, message: 'Memverifikasi Akun Google asli...' });
    const verified = await verifyGoogleAccountStrict(cleaned);
    if (verified.ok) {
      setEmailStatus({ ok: true, checking: false, message: verified.badgeLabel });
    } else {
      setEmailStatus({ ok: false, checking: false, message: verified.error });
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const formatCheck = validateGoogleEmailFormat(loginEmail);
    if (!formatCheck.ok) {
      setError(formatCheck.error);
      return;
    }
    if (!loginPassword) {
      setError('Password wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      const passwordHash = await hashAccountPassword(formatCheck.email, loginPassword);
      await onLoginSuccess({
        googleEmail: formatCheck.email,
        passwordHash,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Gagal masuk ke akun.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const emailA = normalizeGoogleEmail(regEmail);
    const emailB = normalizeGoogleEmail(regEmailConfirm);
    if (emailA !== emailB) {
      setError('Konfirmasi email Akun Google tidak sama. Periksa kembali agar tidak salah ketik.');
      return;
    }

    setSubmitting(true);
    try {
      setEmailStatus({ ok: false, checking: true, message: 'Memverifikasi Akun Google asli...' });
      const verified = await verifyGoogleAccountStrict(emailA);
      if (!verified.ok) {
        setEmailStatus({ ok: false, checking: false, message: verified.error });
        setError(verified.error);
        setSubmitting(false);
        return;
      }
      setEmailStatus({ ok: true, checking: false, message: verified.badgeLabel });

      if (fullName.trim().length < 2) {
        setError('Nama lengkap pengelola wajib diisi (minimal 2 karakter).');
        setSubmitting(false);
        return;
      }
      if (institution.trim().length < 2) {
        setError('Nama sekolah / instansi wajib diisi.');
        setSubmitting(false);
        return;
      }
      if (regPassword.length < 6) {
        setError('Password minimal 6 karakter.');
        setSubmitting(false);
        return;
      }
      if (regPassword !== regPasswordConfirm) {
        setError('Konfirmasi password tidak cocok.');
        setSubmitting(false);
        return;
      }

      const passwordHash = await hashAccountPassword(verified.email, regPassword);
      await onRegisterSuccess({
        googleEmail: verified.email,
        fullName: fullName.trim(),
        role: role.trim() || 'Operator Sekolah',
        institution: institution.trim(),
        location: location.trim(),
        passwordHash,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Gagal mendaftarkan akun ke Google Sheets.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="relative w-full max-w-lg rounded-3xl glass-card card-3d-surface p-6 sm:p-7 shadow-2xl my-auto max-h-[94vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-200/70 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-b from-[#3b8bff] via-[#1668FF] to-[#0c4fd6] text-white flex items-center justify-center shadow-[0_4px_0_#083aa3,0_8px_16px_rgba(22,104,255,0.35),inset_0_1.5px_0_rgba(255,255,255,0.45)]">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="auth-modal-title"
                className="text-lg font-extrabold text-slate-900 dark:text-white"
              >
                {tab === 'login' ? 'Masuk Dashboard Pengelola' : 'Daftar Akun Portal Sekolah'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Wajib memakai Akun Google asli • Tersimpan langsung di Google Sheets
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-white/10 cursor-pointer"
            aria-label="Tutup modal akun"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-slate-200/60 dark:bg-slate-900/60 mb-5">
          <button
            type="button"
            onClick={() => {
              setTab('login');
              setError('');
            }}
            className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold cursor-pointer ${
              tab === 'login'
                ? 'btn-3d-primary'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Masuk (Login)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTab('register');
              setError('');
            }}
            className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold cursor-pointer ${
              tab === 'register'
                ? 'btn-3d-primary'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Daftar Akun Baru</span>
          </button>
        </div>

        {error && (
          <div className="mb-4 flex items-start gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-400/30 text-xs font-semibold text-rose-700 dark:text-rose-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {tab === 'login' ? (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                Email Akun Google Terdaftar *
              </label>
              <div className="relative">
                <MailCheck className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="nama@gmail.com atau @belajar.id"
                  className="w-full h-11 pl-10 pr-4 rounded-xl bg-white/85 dark:bg-slate-900/65 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                Password Akun *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Masukkan password akun Anda"
                  className="w-full h-11 pl-10 pr-10 rounded-xl bg-white/85 dark:bg-slate-900/65 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((p) => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                  aria-label="Tampilkan atau sembunyikan password"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {!hasRegisteredAdmin && (
              <div className="p-3 rounded-xl bg-amber-50/90 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-400/25 text-xs text-amber-800 dark:text-amber-300">
                Belum ada akun terdaftar?{' '}
                <button
                  type="button"
                  onClick={() => setTab('register')}
                  className="font-bold underline cursor-pointer"
                >
                  Daftar Akun Google sekarang
                </button>{' '}
                untuk menyimpan data awal ke Google Sheets.
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-full btn-3d-glass text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full btn-3d-primary text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{submitting ? 'Memeriksa...' : 'Masuk ke Dashboard'}</span>
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-blue-50/90 dark:bg-blue-500/15 border border-blue-200/80 dark:border-blue-400/25 text-[11px] text-blue-800 dark:text-blue-200 leading-relaxed">
              <Database className="w-4 h-4 text-blue-600 dark:text-blue-300 shrink-0 mt-0.5" />
              <span>
                Wajib memakai <strong>Akun Google asli</strong> (<code>@gmail.com</code>,{' '}
                <code>@belajar.id</code>, atau domain Google Workspace aktif). Data akun dan profil
                sekolah langsung disimpan ke sheet <strong>Users</strong> &amp;{' '}
                <strong>Config</strong> saat mendaftar.
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                  Email Akun Google Asli *
                </label>
                <input
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => {
                    setRegEmail(e.target.value);
                    setEmailStatus(null);
                  }}
                  onBlur={handleCheckRegEmailBlur}
                  placeholder="operator@gmail.com"
                  className="w-full h-10 px-3.5 rounded-xl bg-white/85 dark:bg-slate-900/65 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                  Konfirmasi Email Google *
                </label>
                <input
                  type="email"
                  required
                  value={regEmailConfirm}
                  onChange={(e) => setRegEmailConfirm(e.target.value)}
                  placeholder="Ketik ulang email yang sama"
                  className="w-full h-10 px-3.5 rounded-xl bg-white/85 dark:bg-slate-900/65 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                />
              </div>
            </div>

            {emailStatus && (
              <div
                className={`flex items-center gap-2 px-3 py-2 rounded-xl text-[11px] font-semibold ${
                  emailStatus.checking
                    ? 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300'
                    : emailStatus.ok
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                    : 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                }`}
              >
                {emailStatus.checking ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                ) : emailStatus.ok ? (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>{emailStatus.message}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                  Nama Lengkap *
                </label>
                <div className="relative">
                  <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Nama lengkap pengelola"
                    className="w-full h-10 pl-9 pr-3 rounded-xl bg-white/85 dark:bg-slate-900/65 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                  Jabatan / Peran
                </label>
                <div className="relative">
                  <Briefcase className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="Operator Sekolah (TAS)"
                    className="w-full h-10 pl-9 pr-3 rounded-xl bg-white/85 dark:bg-slate-900/65 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                  Nama Sekolah / Instansi *
                </label>
                <div className="relative">
                  <Building2 className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    required
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                    placeholder="Contoh: SDN 1 ..."
                    className="w-full h-10 pl-9 pr-3 rounded-xl bg-white/85 dark:bg-slate-900/65 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                  Lokasi (Kecamatan, Kab/Kota)
                </label>
                <div className="relative">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Kecamatan, Kabupaten"
                    className="w-full h-10 pl-9 pr-3 rounded-xl bg-white/85 dark:bg-slate-900/65 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                  Password Akun (min 6 karakter) *
                </label>
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full h-10 px-3.5 rounded-xl bg-white/85 dark:bg-slate-900/65 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                  Ulangi Password *
                </label>
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  value={regPasswordConfirm}
                  onChange={(e) => setRegPasswordConfirm(e.target.value)}
                  placeholder="Konfirmasi password"
                  className="w-full h-10 px-3.5 rounded-xl bg-white/85 dark:bg-slate-900/65 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={showPass}
                onChange={(e) => setShowPass(e.target.checked)}
                className="rounded text-blue-600"
              />
              <span>Tampilkan password</span>
            </label>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200/70 dark:border-white/10">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-full btn-3d-glass text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full btn-3d-primary text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{submitting ? 'Menyimpan ke Sheet...' : 'Daftar & Simpan ke Sheet'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
