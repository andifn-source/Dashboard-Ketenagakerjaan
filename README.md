# Dashboard Eksekutif UUPK 27/2026 & Bank Data Ketenagakerjaan (v2 — Real-Time Google Sheets)

Versi lanjutan dengan backend **Google Apps Script (`gas/Code.gs`) + Google Sheets** sehingga seluruh editan **Admin** (tambah/edit/hapus Bank Data, Regulasi, Turunan, Pidana, & Pengaturan) langsung tersimpan *real-time* ke Google Sheets dan otomatis tampil di layar seluruh **Guest** tanpa perlu unggah ulang JSON ke GitHub.

## Struktur File
```text
├── index.html             # Aplikasi Web Utama (12 Modul + RBAC Admin/Guest + Cloud Sync)
├── data/
│   └── uupk-data.json     # Data bawaan & penyimpanan URL Google Apps Script (gasApiUrl)
├── gas/
│   └── Code.gs            # Backend Google Apps Script untuk Google Sheets (5 Tab Otomatis)
├── .nojekyll              # Penanda standar GitHub Pages
└── README.md              # Panduan lengkap deploy
```

## Langkah 1: Pasang Backend Google Sheets (`gas/Code.gs`)
1. Buka Google Sheets baru di **https://sheets.new**, beri nama `Database UUPK 27/2026`.
2. Klik menu **Ekstensi (Extensions) → Apps Script**. *(Penting: buka dari dalam Google Sheets agar tidak muncul error `getSheetByName` dari null).*
3. Hapus kode bawaan, lalu salin-tempel seluruh isi file `gas/Code.gs`.
4. Simpan (`Ctrl + S`), pilih fungsi **`setupSheets`** pada dropdown di toolbar atas, lalu klik **Jalankan (Run)** dan berikan izin akses (*Review Permissions → Advanced → Go to project*).
   - 5 tab akan dibuat otomatis: `Meta`, `BankData`, `Regulasi`, `Turunan`, dan `Pidana`.
5. Klik tombol **Terapkan (Deploy) → Deployment baru (New deployment)**:
   - Jenis: **Aplikasi web (Web app)**
   - Jalankan sebagai (*Execute as*): **Saya (Me)**
   - Yang memiliki akses (*Who has access*): **Siapa saja (Anyone)**
   - Klik **Terapkan**, lalu salin **URL Aplikasi Web** (berakhiran `/exec`).

## Langkah 2: Deploy Frontend ke GitHub Pages (atau Vercel)
1. Upload isi folder ZIP ini (`index.html`, `data/`, `gas/`, `.nojekyll`, `README.md`) ke root repository GitHub Anda.
2. Aktifkan GitHub Pages di **Settings → Pages → Branch: `main` / `(root)`**.

## Langkah 3: Hubungkan Frontend ke Google Sheets (Cukup 1 Kali)
1. Buka aplikasi web Anda → klik **Login Admin** (`admin` / `admin2026`).
2. Masuk ke menu **12. Panel Admin & GitHub**.
3. Tempel **URL Aplikasi Web (`/exec`)** ke kolom **Koneksi Backend Real-Time**, lalu klik **Simpan & Tes Koneksi**.
4. Klik **Push Data Awal ke Sheets** untuk mengisi otomatis 25 Bank Data, 13 Regulasi, 26 Turunan, dan 31 Pasal Pidana ke Google Sheets.
5. Klik **Unduh `uupk-data.json`** lalu timpa file `data/uupk-data.json` di repository GitHub Anda **1 kali saja** (agar URL GAS tersimpan untuk publik).
   - *Alternatif cepat di GitHub Web:* Buka `data/uupk-data.json` → klik ikon pensil (Edit) → tempel URL `/exec` di baris `"gasApiUrl": "https://script.google.com/macros/s/.../exec"` → **Commit changes**.
6. Selesai! Mulai saat ini, setiap kali Admin menambah/mengedit data di web, **seluruh Guest langsung melihat data terbaru secara real-time dari Google Sheets**.
