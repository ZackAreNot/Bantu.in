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
| [docs/ERD.md](./docs/ERD.md) | Diagram ERD (Mermaid), 8 tabel Prisma (`User`, master, transaksi, log), relasi induk–detail & M:N |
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
    User |o--o| Customer : "login sebagai pemesan"
    User |o--o| Worker : "login sebagai mitra"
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

1. **Install dependency di root monorepo:**
   ```bash
   npm install
   ```
2. **Siapkan environment variable:**
   - Salin `backend/.env.example` menjadi `backend/.env` lalu isi `DATABASE_URL` (pooled Neon), `DIRECT_URL` (direct Neon), dan `AUTH_SECRET` dengan nilai acak minimal 32 karakter.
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
   - Frontend App: `http://localhost:5175`
   - Portal Pencarian Kerja Publik: `http://localhost:5175/explore`
   - Halaman masuk `http://localhost:5175/login`

---

## Akun Percobaan

Setelah menjalankan `npm run db:seed` pada database pengujian, masukkan email dan kata sandi berikut melalui halaman `/login`. Akun ini khusus untuk pengujian lokal. Akses admin production memakai akun operasional yang dikelola tim. Jalankan seed di database yang boleh dikosongkan karena prosesnya mengganti data yang sudah ada.

| Peran | Email | Kata Sandi | Keterangan |
| --- | --- | --- | --- |
| Pencari Jasa | `rina@bantu.in` | `demo123` | Saldo Rp 2.500.000 · KYC Terverifikasi |
| Pencari Jasa (UMKM) | `warung@bantu.in` | `demo123` | Saldo Rp 4.000.000 · Pemilik pesanan bazar |
| Pencari Jasa (uji saldo kurang) | `dedi@bantu.in` | `demo123` | Saldo Rp 80.000 · Uji `INSUFFICIENT_BALANCE` |
| Mitra Pekerja | `siti@bantu.in` | `demo123` | Tersedia · ART Harian & Kebersihan |
| Mitra Pekerja | `joko@bantu.in` | `demo123` | Tersedia · Tenaga Angkut & Staf UMKM |
| Mitra Pekerja | `agus@bantu.in` | `demo123` | Sedang bertugas · Siap uji Check-in |
| Admin / Mediator | `admin@bantu.in` | `admin123` | Dashboard Monitoring, Mediasi SOS, & Master Data |

---

## Bukti Skenario Uji (Wajib Pengumpulan)

Untuk uji mediasi, masuk sebagai Admin / Mediator, lalu buka **Mediasi SOS** di menu. Pilih keputusan dan isi catatan minimal lima karakter sebelum menyimpan. Pencari Jasa dan Mitra bisa melaporkan SOS pada pesanannya atau tugasnya, dan Admin memutuskan hasilnya.

Untuk database yang sudah berisi data, terapkan migrasi dengan `npm run db:migrate:deploy`. Nomor lama yang tidak valid atau ganda dapat diperbarui dari **Master data** setelah nomor yang benar diketahui.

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
| 1 | Putri Permata Sabila | 5027251047 | Analisis masalah, pemodelan (ERD/alur/spesifikasi `docs/`), UI/UX Design 5 halaman, data `seed.ts`, QA 3 skenario uji, & presentasi |
| 2 | Maulana Zaki Putra Zakaria | 5027251009 | Database Neon + Prisma, seluruh Backend Express (state machine, transaksi atomik, CRUD, dashboard API), deploy Vercel, & pondasi Frontend (`PublicLayout`, `LandingPage`, `AppShell`, Fetch API client, UI kit) |
| 3 | Tafidah Hasna Mumtazah | 5027251025 | Frontend Dashboard Monitoring (agregasi global + auto-refresh 15 detik), Daftar Pesanan (search/filter/sort/pagination via URL), & Form Buat Pesanan + live kalkulator escrow |
| 4 | Azita Zahwa Zahida Asmoro | 5027251058 | Frontend Detail Pesanan (`/orders/:id`, panel aksi transaksi & timeline `ActivityLog`) & Master Data CRUD (Kategori, Pemesan + top-up, Mitra M:N) |

---

## Tangkapan Layar Aplikasi

*(Tambahkan screenshot Beranda Publik, Dashboard Monitoring, Daftar Pesanan, Formulir Pesanan, Detail Pesanan + ActivityLog, Master Data, dan hasil pengujian positive/negative case di folder `docs/screenshots/` sebelum pengumpulan.)*
