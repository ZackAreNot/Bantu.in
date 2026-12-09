# bantu.in — Platform Job-Matching Instan Harian (1–7 Hari)

Final Project Mata Kuliah **Pemrograman Web (ET234305)** · Semester 3 · Departemen Teknologi Informasi ITS.

**bantu.in** adalah aplikasi web full-stack yang menghubungkan **Pencari Jasa** (individu/rumah tangga & pelaku UMKM) dengan **Mitra Pekerja Informal** untuk kebutuhan kerja jangka pendek (1–7 hari), dilengkapi standarisasi tarif harian, simulasi **Escrow Payment**, aktivasi **Asuransi Kecelakaan Kerja Mikro** saat check-in, **Kompensasi Pembatalan Sepihak**, dan **Mediasi Sengketa (SOS)**.

---

## Dokumentasi Proyek (Single Source of Truth)

| Dokumen | Isi |
| --- | --- |
| [AGENTS.md](./AGENTS.md) | Panduan arsitektur, aturan main AI/vibecoding, dan Definition of Done |
| [docs/PRD.md](./docs/PRD.md) | Analisis masalah, target pengguna, ruang lingkup MVP, skenario uji, & pembagian kerja |
| [docs/BUSINESS_RULES.md](./docs/BUSINESS_RULES.md) | State machine (6 status), 3 aturan bisnis backend, rumus escrow, & transaksi atomik |
| [docs/ERD.md](./docs/ERD.md) | Diagram ERD (Mermaid), 7 tabel Prisma, relasi induk–detail & many-to-many |
| [docs/API.md](./docs/API.md) | Kontrak REST API Express (CRUD, search/filter/sort/pagination, aksi transaksional, dashboard) |
| [DESIGN.md](./DESIGN.md) | Panduan visual, warna status, layout halaman, & state antarmuka |

---

## Analisis Singkat

- **Pengguna**:
  1. **Pencari Jasa** (rumah tangga & UMKM yang butuh tenaga mendadak 1–7 hari dengan tarif jelas dan identitas terverifikasi).
  2. **Mitra Pekerja Informal** (pekerja harian seperti ART, tukang, tenaga angkut, staf operasional yang butuh kepastian upah dan perlindungan kerja).
  3. **Admin / Mediator** (mengelola master kategori/tarif dan memediasi laporan SOS/sengketa).
- **Masalah Utama**: pencarian tenaga harian bergantung pada info mulut ke mulut, tarif tidak transparan, risiko upah ditunda/dipotong sepihak, serta tidak adanya perlindungan saat bekerja maupun pembatalan mendadak.
- **Hasil yang Dicapai**: alur pemesanan hingga pencairan upah terintegrasi dengan penahanan dana *escrow*, penugasan multi-pekerja, aktivasi polis mikro otomatis saat check-in, serta *dashboard monitoring* yang selalu sinkron dengan database PostgreSQL.

---

## Entity Relationship Diagram (Ringkas)

Detail lengkap kolom dan constraint tersedia di [docs/ERD.md](./docs/ERD.md).

```mermaid
erDiagram
    Category ||--o{ WorkerCategory : "dimiliki oleh"
    Worker ||--o{ WorkerCategory : "memiliki keahlian"
    Category ||--o{ Order : "mengkategorikan"
    Customer ||--o{ Order : "membuat"
    Order ||--o{ OrderAssignment : "induk-detail penugasan"
    Worker ||--o{ OrderAssignment : "ditugaskan pada"
    Order ||--o{ ActivityLog : "mencatat riwayat"
```

- **Relasi Induk–Detail**: `Order` (induk) → `OrderAssignment` (detail penugasan multi-pekerja) & `ActivityLog` (log transaksi).
- **Relasi Many-to-Many**: `Worker` ↔ `Category` melalui tabel penghubung `WorkerCategory`, serta `Order` ↔ `Worker` melalui `OrderAssignment`.

---

## Tech Stack

- **Monorepo**: npm workspaces (`shared/`, `backend/`, `frontend/`) dengan **TypeScript**
- **Frontend**: React + Vite + React Router + Tailwind CSS + Fetch API (`useState`, `useEffect`)
- **Backend**: Express.js + Zod + Prisma ORM (`prisma.$transaction`)
- **Database**: Neon PostgreSQL (`DATABASE_URL` pooled + `DIRECT_URL` direct)

---

## Cara Menjalankan Aplikasi (Localhost)

> *(Diperbarui otomatis saat scaffolding kode aplikasi selesai)*

1. **Install dependency di root monorepo:**
   ```bash
   npm install
   ```
2. **Siapkan environment variable:**
   - Salin `backend/.env.example` menjadi `backend/.env` lalu isi `DATABASE_URL` (pooled Neon) dan `DIRECT_URL` (direct Neon).
   - Salin `frontend/.env.example` menjadi `frontend/.env`.
3. **Jalankan migrasi & seed database:**
   ```bash
   npm run db:migrate
   npm run db:seed
   ```
4. **Jalankan backend & frontend bersamaan:**
   ```bash
   npm run dev
   ```
   - Backend API: `http://localhost:3001/api`
   - Frontend App: `http://localhost:5173`

---

## Bukti Skenario Uji (Wajib Pengumpulan)

1. **Alur Berhasil (End-to-End)**: Buat pesanan (saldo terpotong ke escrow) → Tugaskan mitra hingga `TERKONFIRMASI` → Check-in (polis mikro aktif, `BERLANGSUNG`) → Selesaikan (upah cair ke dompet mitra, mitra kembali tersedia, `SELESAI`) + `ActivityLog` tercatat di tiap tahap.
2. **Positive & Negative Case**:
   - *Negative 1 (Batas data)*: Buat pesanan saat saldo pemesan kurang dari total escrow → ditolak `400`, saldo tidak berubah & pesanan tidak tersimpan (*rollback*).
   - *Negative 2 (Transisi ilegal)*: Coba `check-in` saat status masih `MENUNGGU_MITRA` atau `complete` saat `SENGKETA` → ditolak `409`.
   - *Negative 3 (Aksi ganda)*: Kirim ulang request `POST /api/orders/:id/complete` pada pesanan yang sudah `SELESAI` → ditolak `409`, saldo dompet mitra tidak bertambah dua kali.
3. **Dashboard Sesuai Data**: Cocokkan angka rekap Dashboard Monitoring (per status & kategori) dengan total seluruh data yang memenuhi filter termasuk halaman pagination ke-2 dst.

---

## Kontribusi Anggota Kelompok

| No | Nama | NRP | Peran & Kontribusi |
| --- | --- | --- | --- |
| 1 | *(Isi Nama Anggota 1)* | *(NRP)* | Analisis masalah, pemodelan (ERD/alur), UI/UX Design 5 halaman, data `seed.ts`, QA 3 skenario uji, & presentasi |
| 2 | *(Isi Nama Anggota 2)* | *(NRP)* | Database Neon + Prisma, seluruh Backend Express (state machine, transaksi atomik, CRUD, dashboard API), & pondasi Frontend (`AppShell`, Fetch API client, UI kit) |
| 3 | *(Isi Nama Anggota 3)* | *(NRP)* | Frontend Dashboard Monitoring (`ArchivalFolderDeck` + auto-refresh 15 detik), Daftar Pesanan (search/filter/sort/pagination via URL), Form Buat Pesanan 4 langkah + live kalkulator escrow, & desain **Tactical Archival Dossier × Dark Editorial** + logo `bantu.in` |
| 4 | *(Isi Nama Anggota 4)* | *(NRP)* | Frontend Detail Pesanan (`/orders/:id`, panel aksi transaksi & timeline `ActivityLog`) & Master Data CRUD (Kategori, Pemesan, Mitra M:N) |

---

## Implementasi Anggota 3 (Branch `3` — Frontend Monitoring & Alur Pemesanan)

Bagian Anggota 3 berfokus pada pemantauan operasional, penelusuran arsip pesanan, alur pembuatan pesanan baru beserta kalkulasi escrow otomatis, serta perancangan sistem visual **Tactical Archival Dossier × Dark Editorial Photographic Showcase**.

### 1. Halaman & Route yang Dikerjakan
- **`/dashboard` (`Archive Dashboard`)** — `frontend/src/features/dashboard/DashboardPage.tsx` (terhubung via `frontend/src/pages/DashboardPage.tsx`)
  - **Agregasi Global PostgreSQL**: Mengambil data ringkasan seluruh pesanan dari `GET /api/dashboard/summary` dan mendukung filter global **Kategori** & **Status** (tidak terpengaruh batas pagination).
  - **`ArchivalFolderDeck` Interaktif**: 6 map arsip fisik berlapis (`ARCHIVE LOG`, `01 // MENUNGGU`, `02 // KONFIRMASI`, `03 // BERJALAN`, `04 // SELESAI`, `05 // SENGKETA`) dengan tab *die-cut* miring, *spine* vertikal, foto dokumenter, dan barcode SVG.
  - **Auto-Refresh 15 Detik**: Menggunakan `useEffect` + `setInterval` yang memperhatikan `document.visibilityState` serta tombol **Sync Sekarang** dan **Jeda / Lanjutkan**.
  - **Ledger & Rekap**: Distribusi 6 status siklus pesanan, peringatan antrian / sengketa SOS, rekap portofolio kategori berfoto, serta daftar arsip pesanan terbaru.
- **`/orders` (`Order Dossiers`)** — `frontend/src/features/orders/OrdersPage.tsx` (terhubung via `frontend/src/pages/OrdersPage.tsx`)
  - **Search, Filter, Sort, & Pagination**: Pencarian *debounced* 400 ms (`search`), filter 6 status (termasuk `SENGKETA`) & kategori, pengurutan (`createdAt`, `workDate`, `escrowAmount`), dan pemilihan jumlah baris per halaman (`5`, `10`, `20`).
  - **Sinkronisasi URL (`useSearchParams`)**: Kompatibel langsung dengan query pencarian dari beranda publik (`?search=&categoryId=`).
  - **Kartu Berkas Kasus (*Case-File Dossiers*)**: Kartu dokumen bergantian Ivory & Obsidian dengan tab berkas atas (`FILE // BTN-...`), foto kategori, ringkasan tabular, barcode SVG, dan tautan ke `/orders/:id`.
- **`/orders/new` (`New Dispatch`)** — `frontend/src/features/orders/OrderFormPage.tsx` (terhubung via `frontend/src/pages/OrderFormPage.tsx`)
  - **Wizard 4 Tahap**: `01 // KATEGORI` (kartu layanan berfoto dengan tarif standar & premi asuransi), `02 // JADWAL` (tanggal mulai, durasi 1–7 hari, kuota 1–10 mitra), `03 // LOKASI` (pencarian pemesan + badge KYC & saldo, judul, lokasi, rincian lingkup tugas), dan `04 // KONTRAK` (lembar kontrak escrow Ivory + rincian biaya).
  - **Kalkulasi Escrow & Validasi API**: Menghitung estimasi upah dan asuransi mikro secara real-time memakai `calculateOrderPricing(...)` dari `@bantuin/shared`, menyimpan draf otomatis di `sessionStorage`, mengirim `actorRole` aktif via `useDemoRole()`, serta menampilkan error bisnis (`KYC_REQUIRED`, `INSUFFICIENT_BALANCE`, `VALIDATION_FAILED`) lengkap dengan `fieldErrors` tanpa menghapus isian valid.

### 2. Lapisan API, Desain Visual, & Aset Pendukung
- **`frontend/src/features/orders/ordersApi.ts`**: Klien Fetch API yang selaras dengan kontrak DTO `@bantuin/shared` dan backend Express port `3001` (parsing envelope `{ error: { code, message, fieldErrors } }`, mapping 6 `OrderStatus`, helper foto & kode kategori), serta **Mode Preview Data** opsional untuk meninjau seluruh komponen UI saat server backend sedang offline.
- **`frontend/src/features/orders/bantuin.css` & `orderUi.tsx`**: Sistem komponen arsip (`PageShell` dengan hero dokumenter gelap, `DocumentSheet`, `Barcode` SVG deterministik, `StatusBadge`, `ErrorBox`, `EmptyState`, `SkeletonGrid`) dengan tipografi **`Archivo`**, **`IBM Plex Mono`**, dan **`Inter`**.
- **Pembaruan Shell & Identitas Visual**:
  - `frontend/index.html` & `frontend/src/index.css`: Konfigurasi font editorial dan palet Obsidian–Ivory–Crimson.
  - `frontend/src/components/brand/BantuinLogo.tsx` & `frontend/public/visuals/bantuin-icon.png`: Logo `BANTU.IN` bergaya industrial dengan ikon pin-b Obsidian–Ivory dan aksen pin lokasi Crimson.
  - `frontend/src/components/layout/AppShell.tsx`: Sidebar indeks gelap `01`–`04`, status koneksi API, dan selector `ACTOR //`.
  - `frontend/public/visuals/doc-umkm.jpg` & `doc-home.jpg`: Foto dokumenter 35mm untuk banner hero dan kartu kategori.

---

## Tangkapan Layar Aplikasi

*(Tambahkan screenshot Dashboard Monitoring, Daftar Pesanan, Formulir Pesanan, Detail Pesanan + ActivityLog, dan hasil pengujian positive/negative case di folder `docs/screenshots/` sebelum pengumpulan.)*
