# School LinkHub & Drive Portal

Aplikasi web modern bergaya **Futuristic Glassmorphism Linktree Dashboard** untuk mengelola profil sekolah, tautan penting, dan direktori Google Drive sekolah secara terstruktur, cepat, dan responsif.

## Fitur Utama
- **Dual Mode:** Mode **Admin Dashboard** (CRUD lengkap, *drag-and-drop* urutan tautan, analitik mingguan, kustomisasi tampilan) dan Mode **Public View** (`/?mode=public`) yang bersih untuk wali murid, guru, dan pengawas.
- **Smart Google Drive Parser:** Klasifikasi otomatis URL Google Drive (`Folder Drive`, `Google Sheets`, `Google Docs`, `Google Forms`, `Google Slides`, `File Drive`) beserta ikon & warna tema kartu.
- **Database Google Apps Script (Google Sheets):** Backend gratis tanpa server di [backend/apps-script/Code.gs](backend/apps-script/Code.gs) dengan dukungan sinkronisasi otomatis dan variabel lingkungan `VITE_APPS_SCRIPT_URL`.
- **Backup & Reset Demo:** Ekspor/impor JSON serta fitur *Reset Data Demo* di menu **Settings**.

---

## Pengembangan Lokal

```bash
npm install
npm run dev
```

Build produksi:

```bash
npm run build
```

---

## Upload ke GitHub

```bash
git remote add origin https://github.com/USERNAME/NAMA-REPO.git
git push -u origin main
```

---

## Deploy ke Vercel (`*.vercel.app`)

1. Buka [vercel.com/new](https://vercel.com/new) dan impor repository GitHub ini.
2. Vercel otomatis membaca konfigurasi dari [vercel.json](vercel.json) (`Framework: Vite`, `Build Command: npm run build`, `Output Directory: dist`).
3. *(Opsional namun direkomendasikan agar pengunjung publik langsung membaca database Google Sheets)* Tambahkan **Environment Variables** di dashboard Vercel:
   - `VITE_APPS_SCRIPT_URL`: URL Web App `/exec` dari Google Apps Script Anda
   - `VITE_APPS_SCRIPT_TOKEN`: Token keamanan (kosongkan jika `EXPECTED_TOKEN` di `Code.gs` kosong)
4. Klik **Deploy** untuk mendapatkan domain publik `https://<project>.vercel.app`.
