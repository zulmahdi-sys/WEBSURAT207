# DataKu — Website CRUD Spreadsheet + Vercel

Paket website aplikasi data umum dan administrasi surat dengan frontend statis siap deploy ke **Vercel** dan backend **Google Apps Script** yang menyimpan data ke **Google Spreadsheet**.

Desainnya profesional dan responsif untuk Android, iOS, tablet, laptop, dan PC. Tabel berubah menjadi kartu pada layar ponsel agar mudah dibaca dan disentuh.

## Isi paket

| File | Fungsi |
|---|---|
| `index.html` | Frontend lengkap: login/logout admin, dashboard data umum, Surat Masuk, Surat Keluar, Arsip Surat Masuk/Keluar, pencarian surat, laporan bulanan/triwulan/tahunan siap cetak/PDF, CRUD, import/export CSV, tema terang/gelap, mode demo lokal |
| `Lambang_UIN_Ar-Raniry.png` | Logo pada kop laporan cetak/PDF |
| `Code.gs` | Backend Google Apps Script: `doGet`/`doPost`, CRUD data umum dan surat, sheet Data/SuratMasuk/SuratKeluar, validasi, LockService, JSON/JSONP, token opsional |
| `vercel.json` | Konfigurasi Vercel dan header keamanan dasar |
| `README.md` | Panduan pemasangan dan deploy |

## Fitur frontend

- Beranda publik bergaya landing page dapat dibuka tanpa login, dengan navigasi ke arsip bulanan dan pencarian Surat Masuk/Keluar.
- Beranda publik menampilkan informasi aktif yang dikelola admin melalui menu **Input Informasi**.
- Pengunjung publik hanya melihat nomor, tanggal, kategori, dan status surat. Login admin diperlukan untuk melihat serta mengelola rincian surat.
- Menu admin **Input Informasi** menggantikan Dashboard Admin lama. Informasi yang disimpan admin tampil pada Beranda Publik.
- Admin dapat mengunggah beberapa banner PNG/JPG/WebP maksimal 2 MB per gambar; banner disimpan di folder Google Drive yang ditentukan dan bergantian di sisi kiri halaman login.
- Password awal admin: `1122`.
- Sesi login tersimpan di browser sampai admin menekan **Logout**.
- Status **Admin login** tampil di bagian atas dashboard, lengkap dengan tombol logout di topbar dan panel status koneksi.
- Tambah, edit, hapus, import CSV, export CSV, dan unduh template hanya dapat dilakukan saat admin login.

- Dashboard statistik: total data, aktif/proses, selesai, total jumlah.
- Tambah, edit, dan hapus data.
- Pencarian nama, kategori, status, jumlah, dan keterangan.
- Filter kategori dan status.
- Urutan berdasarkan waktu, nama, atau jumlah.
- Pagination dan pilihan jumlah data per halaman.
- Export CSV sesuai hasil filter.
- Import CSV, termasuk tombol unduh template.
- Validasi form dan pesan kesalahan per kolom.
- Modal konfirmasi sebelum menghapus.
- Toast pemberitahuan berhasil/gagal.
- Tema terang dan gelap yang tersimpan di browser.
- Mode demo lokal memakai `localStorage` bila URL Apps Script belum dipasang.
- Status koneksi demo/Spreadsheet tampil di bagian atas.

## Struktur data Spreadsheet

Backend otomatis membuat sheet bernama **Data** dengan header:

| Kolom | Isi |
|---|---|
| ID | ID unik otomatis |
| Waktu Dibuat | Waktu data pertama dibuat |
| Waktu Diubah | Waktu perubahan terakhir |
| Nama | Nama data |
| Kategori | Kategori bebas, misalnya Umum, Operasional, Inventaris |
| Status | `Aktif`, `Proses`, `Selesai`, atau `Arsip` |
| Jumlah | Angka 0 atau lebih |
| Keterangan | Catatan tambahan |

Jangan mengubah nama sheet dan urutan header setelah aplikasi dipakai, kecuali kode backend juga disesuaikan.

## Sheet Informasi

Backend juga membuat sheet **Informasi** untuk konten Beranda Publik:

| Kolom | Isi |
|---|---|
| ID | ID unik otomatis |
| Waktu Dibuat / Waktu Diubah | Jejak pembuatan dan perubahan |
| Judul | Judul informasi |
| Isi | Isi informasi |
| Gambar | Link gambar publik opsional |
| Tautan | Link detail opsional |
| Status | `Tampil` atau `Sembunyikan` |

Admin mengelola sheet ini melalui menu **Input Informasi**. Hanya baris dengan status `Tampil` yang ditampilkan di Beranda Publik.

## Menu Surat, Arsip, dan Laporan

Dashboard admin kini memiliki menu tambahan di sidebar desktop dan bottom navigation ponsel:

- **Surat Masuk** — form lengkap nomor surat, tanggal surat, tanggal diterima, pengirim, perihal, kategori, status (`Baru`, `Diproses`, `Selesai`, `Arsip`), disposisi, link file atau unggahan langsung maksimal 2 MB per file, dan keterangan. Daftar surat dapat dicari, diedit, diarsipkan, dan dihapus.
- **Surat Keluar** — form lengkap nomor surat, tanggal surat, tanggal dikirim, penerima, perihal, kategori, status (`Draft`, `Terkirim`, `Selesai`, `Arsip`), penanggung jawab, link file atau unggahan langsung maksimal 2 MB per file, dan keterangan.
- **Arsip Surat Masuk** dan **Arsip Surat Keluar** — tersedia untuk publik dengan filter bulan, pencarian nomor/tanggal/kategori/status, kategori, status, dan rentang tanggal. Tampilan publik hanya memuat nomor, tanggal, kategori, dan status; admin login dapat melihat rincian dan aksi edit, arsipkan, dan hapus.
- **Laporan** — laporan **bulanan**, **triwulan**, dan **tahunan** berdasarkan tanggal surat. Laporan berisi total surat masuk/keluar, ringkasan per status dan kategori, daftar surat periode tersebut, tombol **Cetak / PDF** memakai dialog print browser, dan **Export CSV** laporan.
- Kop laporan cetak/PDF menampilkan logo UIN Ar-Raniry.

### Struktur sheet surat

Backend otomatis membuat sheet **SuratMasuk** dan **SuratKeluar** dengan header yang sama:

| Kolom | Isi |
|---|---|
| ID | ID unik otomatis |
| Waktu Dibuat / Waktu Diubah | Jejak pembuatan dan perubahan |
| Nomor Surat | Nomor resmi surat |
| Tanggal Surat | Tanggal pada surat, format `YYYY-MM-DD` |
| Tanggal Terima/Kirim | Tanggal diterima untuk surat masuk, tanggal dikirim untuk surat keluar |
| Pengirim/Penerima | Pengirim surat masuk atau penerima surat keluar |
| Perihal | Pokok surat |
| Kategori | Misalnya Umum, Undangan, Keputusan, Permohonan, Laporan |
| Status | Surat masuk: `Baru/Diproses/Selesai/Arsip`; surat keluar: `Draft/Terkirim/Selesai/Arsip` |
| Disposisi | Disposisi surat masuk atau penanggung jawab surat keluar |
| Keterangan | Catatan tambahan |
| Link File | Tautan file surat, misalnya Google Drive, diawali `http://` atau `https://` |

File yang diunggah langsung dikirim sebagai multipart tanpa konversi Base64, lalu disimpan ke folder Google Drive `1Gtr5bdmm9iILq6aek7SeWs217F9Lxgrr` milik akun yang menjalankan Apps Script. Akun Apps Script harus memiliki akses editor atau akses yang cukup pada folder tersebut. Link berbagi dibuat dengan akses **siapa pun yang memiliki link dapat melihat**; jangan unggah surat rahasia atau data pribadi. Unggahan langsung hanya tersedia setelah `APPS_SCRIPT_URL` tersambung, dan batas 2 MB per file divalidasi di frontend serta backend. Pengguna juga tetap dapat memasukkan tautan file yang sudah ada.

Banner halaman login dapat diunggah admin dari panel **Banner halaman login** pada Dashboard Admin. Pilih beberapa gambar PNG, JPG, atau WebP, maksimal 2 MB per gambar. Gambar dikirim langsung sebagai multipart, disimpan ke folder Drive yang sama dengan file surat, dan diberi akses siapa pun yang memiliki link. Banner ditampilkan bergantian di sisi kiri halaman login.

Jangan mengubah nama sheet dan urutan header setelah aplikasi dipakai. Bila backend lama sudah terdeploy, tempel `Code.gs` terbaru lalu buat **New version** pada deployment Apps Script agar action surat aktif; URL `/exec` biasanya tetap sama. Jalankan `setupSpreadsheet` sekali bila ingin ketiga sheet dibuat sebelum website dibuka.


---

# Login admin

Saat website pertama dibuka, halaman login admin tampil sebelum dashboard. Password awalnya adalah:

```text
1122
```

Setelah login berhasil, sesi tersimpan di browser perangkat tersebut, sehingga dashboard tetap terbuka saat halaman dimuat ulang. Tekan **Logout** di bagian atas dashboard atau **Logout Admin** pada panel status koneksi untuk mengakhiri sesi dan kembali ke halaman login.

## Mengganti password admin

Buka `index.html`, cari konfigurasi di awal `<script>`:

```js
const ADMIN_PASSWORD = "1122";
```

Ganti `1122` dengan password baru, simpan, lalu deploy ulang frontend ke Vercel. Password lama tidak berlaku lagi setelah versi baru terdeploy. Sesi yang sudah login di browser lama tetap tersimpan sampai logout, jadi tekan **Logout** setelah mengganti password bila perangkat dipakai bersama.

> **Peringatan keamanan:** password pada frontend statis **bukan keamanan yang kuat**. Siapa pun yang membuka source halaman dapat menemukan `ADMIN_PASSWORD`, dan login ini hanya penghalang tampilan/akses kasual. Jangan memakai password yang sama dengan akun penting. Untuk perlindungan lebih baik, aktifkan juga token backend opsional di bawah, batasi siapa yang mengetahui URL website dan URL `/exec`, dan gunakan autentikasi sungguhan di backend/serverless sebelum menyimpan data sensitif.

# Langkah 1 — Buat Google Spreadsheet

1. Buka [Google Sheets](https://sheets.google.com/).
2. Buat spreadsheet baru, misalnya bernama **Database DataKu**.
3. Tidak perlu membuat kolom manual. Backend akan membuat sheet **Data**, **SuratMasuk**, dan **SuratKeluar** beserta headernya otomatis.

# Langkah 2 — Pasang backend Apps Script

1. Di Spreadsheet, klik **Extensions → Apps Script**.
2. Hapus seluruh isi editor bawaan.
3. Buka file `Code.gs` dari paket ini, salin seluruh isinya, lalu tempel ke editor Apps Script.
4. Klik ikon **Save**.
5. Pilih fungsi `setupSpreadsheet`, klik **Run**, lalu izinkan akses Spreadsheet dan Google Drive bila Google memintanya. Sheet **Data**, **SuratMasuk**, **SuratKeluar**, dan **Informasi** akan dibuat, lalu fungsi memeriksa akses ke folder Drive yang ditentukan.
6. Klik **Deploy → New deployment**.
7. Klik ikon roda gigi di **Select type**, pilih **Web app**.
8. Isi:
   - **Description:** `API DataKu`
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
9. Klik **Deploy** dan selesaikan otorisasi Google.
10. Salin **Web app URL** yang berakhiran `/exec`.

Contoh bentuk URL:

```text
https://script.google.com/macros/s/AKfycxxxxxxxxxxxxxxxxxxxxxxxx/exec
```

> Gunakan URL `/exec`, bukan URL editor Apps Script dan bukan URL `/dev`.

# Langkah 3 — Sambungkan frontend

Buka `index.html`, cari bagian konfigurasi di awal `<script>`:

```js
const APPS_SCRIPT_URL = "GANTI_DENGAN_URL_WEB_APP_APPS_SCRIPT_ANDA";
const API_TOKEN = "";
```

Ganti placeholder dengan URL `/exec` Anda:

```js
const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycxxxxxxxxxxxxxxxxxxxxxxxx/exec";
const API_TOKEN = "";
```

Simpan file. Setelah URL terpasang, status di website berubah menjadi **Terhubung Spreadsheet** dan mode demo lokal tidak lagi dipakai.

## Token opsional

Bila ingin memakai token:

1. Di `Code.gs`, ubah:

   ```js
   const API_TOKEN = 'TOKEN_RAHASIA_ANDA';
   ```

2. Di `index.html`, isi token yang sama persis:

   ```js
   const API_TOKEN = "TOKEN_RAHASIA_ANDA";
   ```

3. Deploy ulang Apps Script sebagai versi baru.
4. Deploy ulang frontend ke Vercel.

Catatan keamanan: token pada website statis dapat dilihat dari source halaman oleh pengunjung. Token dan login admin frontend hanya penghalang ringan, bukan autentikasi aman. Endpoint Apps Script yang dipublikasikan dengan akses **Anyone** tetap dapat dipanggil langsung; jangan simpan atau tampilkan data rahasia melalui endpoint publik. Untuk kontrol akses sungguhan, gunakan backend terautentikasi dan batasi akses Spreadsheet.

# Langkah 4 — Deploy ke Vercel

Pilih salah satu cara.

## Cara A: Drag and drop

1. Buka [Vercel Dashboard](https://vercel.com/dashboard) dan masuk.
2. Klik **Add New → Project**.
3. Pilih opsi upload/drag and drop bila tersedia di akun Anda.
4. Unggah folder paket ini atau ZIP-nya.
5. Framework Preset pilih **Other**.
6. Root Directory biarkan folder paket ini.
7. Build Command dan Output Directory kosongkan karena ini website statis.
8. Klik **Deploy**.
9. Setelah selesai, buka domain `*.vercel.app` yang diberikan.

## Cara B: GitHub

1. Buat repository GitHub baru.
2. Unggah `index.html`, `Lambang_UIN_Ar-Raniry.png`, `vercel.json`, dan `README.md` ke repository.
   - `Code.gs` boleh ikut disimpan sebagai dokumentasi backend, tetapi tidak dijalankan oleh Vercel.
3. Di Vercel klik **Add New → Project**, lalu import repository tersebut.
4. Framework Preset: **Other**.
5. Build Command dan Output Directory kosongkan.
6. Klik **Deploy**.

Setiap perubahan yang di-push ke branch utama GitHub akan dideploy ulang otomatis oleh Vercel.

# Langkah 5 — Uji CRUD

Setelah website Vercel terbuka:

1. Login dengan password admin awal `1122` (atau password baru bila sudah diganti).
2. Pastikan status atas bertuliskan **Terhubung Spreadsheet**.
3. Klik **Tambah Data**, isi nama, kategori, status, jumlah, dan keterangan, lalu simpan.
4. Buka Google Spreadsheet dan periksa sheet **Data**. Baris baru harus muncul.
5. Di website, klik **Edit**, ubah status menjadi `Selesai`, lalu simpan. Periksa kolom **Waktu Diubah** di Spreadsheet.
6. Gunakan pencarian dan filter kategori/status.
7. Klik **Export CSV** dan buka file hasilnya.
8. Unduh **Template CSV**, isi beberapa baris, lalu gunakan **Import CSV**.
9. Hapus satu data uji melalui tombol **Hapus** dan konfirmasi modal.
10. Buka menu **Surat Masuk**, tambah surat uji, lalu periksa sheet **SuratMasuk** di Spreadsheet.
11. Buka menu **Surat Keluar**, tambah surat uji, lalu periksa sheet **SuratKeluar**.
12. Uji **Arsip Surat Masuk/Keluar**: pencarian, filter kategori/status, dan rentang tanggal.
13. Buka **Laporan**, pilih bulanan/triwulan/tahunan, lalu uji **Cetak / PDF** dan **Export CSV**.
14. Uji tampilan dari ponsel Android/iOS dan komputer, lalu uji tombol **Logout** dan login kembali.

Format CSV import:

```csv
Nama,Kategori,Status,Jumlah,Keterangan
Contoh data,Umum,Aktif,10,Catatan contoh
```

Status CSV harus salah satu dari `Aktif`, `Proses`, `Selesai`, atau `Arsip`. Status lain otomatis diubah menjadi `Aktif`.

# Memperbarui backend

Setelah mengubah `Code.gs`:

1. Simpan perubahan di editor Apps Script.
2. Klik **Deploy → Manage deployments**.
3. Klik ikon edit pada deployment Web App.
4. Pada **Version**, pilih **New version**.
5. Pastikan **Execute as: Me** dan **Who has access: Anyone**.
6. Klik **Deploy**.

URL `/exec` biasanya tetap sama bila deployment yang sama diperbarui.

# Memperbarui frontend

- **Drag and drop:** unggah ulang folder/ZIP terbaru ke proyek Vercel.
- **GitHub:** commit dan push perubahan; Vercel deploy otomatis.
- Setelah deploy, lakukan hard refresh bila browser masih menampilkan versi lama.

# Troubleshooting

## Status masih “Mode demo lokal”

- `APPS_SCRIPT_URL` masih placeholder.
- URL tidak diawali `https://script.google.com/macros/s/`.
- URL tidak berakhiran `/exec`.
- File yang dideploy ke Vercel adalah versi lama.

## Data tidak masuk Spreadsheet

- Pastikan deployment Apps Script memakai **Execute as: Me**.
- Pastikan **Who has access: Anyone**.
- Pastikan Apps Script dibuat dari **Extensions → Apps Script** di Spreadsheet tujuan, bukan proyek Apps Script mandiri.
- Jalankan fungsi `setupSpreadsheet` sekali dari editor dan selesaikan otorisasi.
- Periksa sheet bernama **Data**.

## Muncul “Token API tidak valid”

- Samakan `API_TOKEN` di `index.html` dan `Code.gs`.
- Setelah mengubah token backend, deploy Apps Script sebagai versi baru.
- Bila tidak ingin token, kosongkan keduanya.

## Perubahan Code.gs tidak terasa

- Buat **New version** pada deployment Apps Script.
- Jangan hanya menyimpan editor; deployment lama tetap menjalankan versi lama.

## Import CSV gagal

- Pastikan header memiliki kolom `Nama`.
- Gunakan template CSV dari website.
- Simpan CSV dengan encoding UTF-8.
- Jumlah harus angka 0 atau lebih.
- Frontend mengirim import dalam kelompok 20 baris; backend menerima maksimal 100 baris per permintaan.

## Website Vercel kosong atau 404

- Pastikan `index.html` berada di root folder yang dideploy.
- Root Directory Vercel harus menunjuk folder berisi `index.html`.
- Framework Preset gunakan **Other**.
- Build Command dan Output Directory kosongkan untuk paket statis ini.

# Catatan keamanan dan batasan

- Endpoint publik `listPublicLetters` hanya mengirim nomor, tanggal, kategori, dan status untuk arsip umum. Namun deployment Apps Script **Anyone** dan endpoint admin tetap bukan batas keamanan; siapa pun yang mengetahui URL `/exec` dapat mencoba memanggil API.
- Deployment Apps Script **Anyone** berarti siapa pun yang mengetahui URL `/exec` dapat memanggil API. Gunakan hanya untuk data umum/internal berisiko rendah, atau tambahkan autentikasi sungguhan sebelum memakai data sensitif.
- Token frontend bukan rahasia karena terlihat di source website.
- Password login admin frontend (`ADMIN_PASSWORD`) juga terlihat di source website dan bukan keamanan kuat; ganti password awal `1122` sebelum dipublikasikan dan aktifkan token backend opsional sebagai penghalang tambahan.
- Jangan membagikan akses edit Spreadsheet kepada publik. Akses Spreadsheet cukup untuk pemilik/admin; website mengaksesnya melalui Apps Script sebagai pemilik.
- Lakukan backup berkala Spreadsheet melalui **File → Make a copy** atau unduh sebagai Excel/CSV.
- Google Apps Script dan Spreadsheet memiliki kuota layanan Google. Paket ini cocok untuk aplikasi data umum skala kecil-menengah, bukan pengganti database transaksional besar.
- Hapus data bersifat permanen dari sheet. Gunakan status `Arsip` bila data masih perlu disimpan.

# Menjalankan lokal sebelum deploy

Buka `index.html` langsung di browser untuk mencoba mode demo. Untuk pengujian yang lebih mirip Vercel, jalankan server statis dari folder paket, misalnya:

```bash
python3 -m http.server 8000
```

Lalu buka `http://localhost:8000`.

## Desain UI/UX Modern

Frontend memakai skema UI/UX modern: sidebar navigasi gelap di desktop (Dashboard, Surat Masuk, Surat Keluar, Arsip Masuk, Arsip Keluar, Laporan, Koneksi) yang berubah menjadi bottom navigation yang dapat digeser di ponsel, topbar lengket dengan status koneksi/admin dan tombol Logout, login split-screen, kartu statistik berikon dan berwarna, tabel dengan badge status, kartu data di layar kecil, tema terang/gelap, animasi halus yang menghormati `prefers-reduced-motion`, serta fokus keyboard yang jelas untuk aksesibilitas. Password admin awal tetap `1122`.
