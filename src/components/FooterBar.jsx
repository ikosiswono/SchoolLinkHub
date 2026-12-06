import React, { useState } from 'react';
import { Link2, Heart, X } from 'lucide-react';
import SocialIcon from './SocialIcon';
import { useLinksStore } from '../store/useLinksStore';

const HELP_CONTENT = {
  terms: {
    title: 'Ketentuan Penggunaan Portal Sekolah',
    body: 'Portal School LinkHub ini digunakan untuk memusatkan akses tautan resmi, dokumentasi kegiatan, transparansi pembangunan, dan direktori Google Drive UPTD SDN 1 Gabuskulon. Seluruh dokumen yang ditautkan tunduk pada kebijakan tata kelola arsip sekolah.',
  },
  privacy: {
    title: 'Kebijakan Privasi & Penyimpanan Data',
    body: 'Konfigurasi tautan disimpan secara lokal di peramban operator (localStorage) atau terhubung ke endpoint backend sekolah yang Anda tetapkan sendiri di Settings. Tidak ada data pribadi siswa atau wali murid yang dikirim ke pihak ketiga.',
  },
  help: {
    title: 'Panduan Cepat Operator & Pengunjung',
    body: '• Pengunjung: Gunakan kolom pencarian di atas atau pil kategori untuk menemukan folder Drive, jadwal, maupun album dokumentasi.\n• Operator: Tempel URL Google Drive di menu Add Link untuk deteksi otomatis tipe folder/dokumen, gunakan tombol salin cepat untuk membagikan ke WhatsApp, dan ekspor JSON secara berkala di Settings.',
  },
};

export default function FooterBar() {
  const { appState } = useLinksStore();
  const [infoKey, setInfoKey] = useState(null);
  const { profile } = appState;

  const footerIcons = ['youtube', 'instagram', 'tiktok', 'github', 'email'];

  const socialLookup = Object.fromEntries(
    (profile.socials || []).map((s) => [s.id, s])
  );

  return (
    <>
      <footer className="mt-8 mb-4 rounded-2xl glass-card px-5 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-300">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
          <span className="inline-flex items-center gap-1.5 font-extrabold text-slate-900 dark:text-white">
            <span className="w-5 h-5 rounded-md bg-[#1668FF] text-white inline-flex items-center justify-center">
              <Link2 className="w-3 h-3" />
            </span>
            School LinkHub
          </span>
          <span className="text-slate-300 dark:text-slate-600">|</span>
          <span className="inline-flex items-center gap-1">
            Made with <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" /> for{' '}
            <span className="font-semibold text-blue-600 dark:text-blue-400">
              {profile.institution}
            </span>
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4">
          <div className="flex items-center gap-4 font-medium">
            <button
              type="button"
              onClick={() => setInfoKey('terms')}
              className="hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
            >
              Terms
            </button>
            <button
              type="button"
              onClick={() => setInfoKey('privacy')}
              className="hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
            >
              Privacy
            </button>
            <button
              type="button"
              onClick={() => setInfoKey('help')}
              className="hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
            >
              Help
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {footerIcons.map((id) => {
              const target = socialLookup[id];
              if (!target || !target.enabled || !target.url) return null;
              const isMail = target.url.startsWith('mailto:');
              return (
                <a
                  key={id}
                  href={target.url}
                  target={isMail ? undefined : '_blank'}
                  rel={isMail ? undefined : 'noopener noreferrer'}
                  aria-label={target.label}
                  className="w-7 h-7 rounded-full bg-gradient-to-b from-slate-700 to-slate-950 dark:from-slate-600 dark:to-slate-900 text-white flex items-center justify-center btn-3d-social cursor-pointer"
                >
                  <SocialIcon id={id} className="w-3.5 h-3.5" />
                </a>
              );
            })}
          </div>
        </div>
      </footer>

      {infoKey && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-3xl glass-card p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                {HELP_CONTENT[infoKey].title}
              </h3>
              <button
                type="button"
                onClick={() => setInfoKey(null)}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                aria-label="Tutup informasi"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 whitespace-pre-line leading-relaxed">
              {HELP_CONTENT[infoKey].body}
            </p>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setInfoKey(null)}
                className="px-5 py-2.5 rounded-full btn-3d-primary text-xs font-bold cursor-pointer"
              >
                Mengerti
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
