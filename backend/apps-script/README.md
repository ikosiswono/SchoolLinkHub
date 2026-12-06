# Backend Database Google Apps Script (Google Sheets)

Folder ini berisi kode backend siap publish untuk menghubungkan **School LinkHub & Drive Portal** langsung ke database **Google Sheets** gratis tanpa server tambahan.

## Langkah Publish (Web App)

1. Buka [https://script.google.com](https://script.google.com) menggunakan akun Google sekolah/operator, lalu klik **New Project** (atau buka dari Google Sheets melalui **Extensions -> Apps Script**).
2. Salin seluruh isi [Code.gs](Code.gs) ke editor Apps Script dan simpan (`Ctrl+S`).
3. *(Opsional)* Untuk langsung melihat file Spreadsheet database, pilih fungsi `setupDatabase` di toolbar lalu klik **Run** dan izinkan akses Google Sheets. Jika dilewati, Spreadsheet bernama `Database School LinkHub & Drive Portal` akan otomatis dibuat pada request pertama.
4. Klik **Deploy -> New deployment**:
   - **Select type:** `Web app`
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
5. Klik **Deploy**, lalu salin **Web App URL** (`https://script.google.com/macros/s/.../exec`).
6. Di aplikasi **School LinkHub**, buka **Settings -> Konektor Backend**:
   - Pilih **Google Apps Script (Google Sheets)**
   - Tempel **Web App URL**
   - Klik **Simpan & Tes Koneksi**, lalu klik **Push Data ke Spreadsheet** untuk mengirim struktur tautan/profil awal Anda ke Google Sheets.
