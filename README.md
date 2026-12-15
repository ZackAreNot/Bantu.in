# bantu.in — Platform Job-Matching Instan Harian (1–7 Hari)

Final Project Mata Kuliah **Pemrograman Web (ET234305)** · Semester 3 · Departemen Teknologi Informasi ITS.

**bantu.in** adalah aplikasi web full-stack yang menghubungkan **Pencari Jasa** (individu/rumah tangga & pelaku UMKM) dengan **Mitra Pekerja Informal** untuk kebutuhan kerja jangka pendek (1–7 hari), dilengkapi standarisasi tarif harian, simulasi **Escrow Payment**, aktivasi **Asuransi Kecelakaan Kerja Mikro** saat check-in, **Kompensasi Pembatalan Sepihak**, dan **Mediasi Sengketa (SOS)**.

---

## Tautan Repositori & Layanan

| Komponen / Layanan | Lokasi / Tautan |
| --- | --- |
| **Repositori Utama (Monorepo)** | https://github.com/ZackAreNot/Bantu.in |
| **Frontend** (React + Vite + Tailwind CSS) | [`frontend/`](https://github.com/ZackAreNot/Bantu.in/tree/main/frontend) |
| **Backend** (Express + Prisma + Zod) | [`backend/`](https://github.com/ZackAreNot/Bantu.in/tree/main/backend) |
| **Shared Contracts** (DTO, Enum, State Map) | [`shared/`](https://github.com/ZackAreNot/Bantu.in/tree/main/shared) |
| **Koleksi Uji API (Postman)** | [`docs/bantuin.postman_collection.json`](./docs/bantuin.postman_collection.json) |

---

## Dokumentasi Proyek (Single Source of Truth)

| Dokumen | Isi |
| --- | --- |
| [AGENTS.md](./AGENTS.md) | Panduan arsitektur, aturan main AI/vibecoding, dan Definition of Done |
| [docs/PRD.md](./docs/PRD.md) | Analisis masalah, target pengguna, ruang lingkup MVP, skenario uji, & pembagian kerja |
| [docs/BUSINESS_RULES.md](./docs/BUSINESS_RULES.md) | State machine (6 status), 3 aturan bisnis backend, rumus escrow, & transaksi atomik |
| [docs/ERD.md](./docs/ERD.md) | Diagram ERD (Mermaid), 8 tabel Prisma (`User`, master, transaksi, log), relasi induk–detail & M:N |
| [docs/API.md](./docs/API.md) | Kontrak REST API Express (CRUD, search/filter/sort/pagination, aksi transaksional, dashboard) |
| [docs/TECHNICAL.md](./docs/TECHNICAL.md) | Penjelasan arsitektur rinci (backend, frontend, database, keamanan auth, transaksi atomik, & flow lengkap) |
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

![Diagram ERD bantu.in](./docs/screenshots/erd-bantuin.png)

---

## Tech Stack

- **Monorepo**: npm workspaces (`shared/`, `backend/`, `frontend/`) dengan **TypeScript**
- **Frontend**: React + Vite + React Router + Tailwind CSS + Fetch API (`useState`, `useEffect`)
- **Backend**: Express.js + Zod + Prisma ORM (`prisma.$transaction`)
- **Database**: Neon PostgreSQL (`DATABASE_URL` pooled + `DIRECT_URL` direct)

---

## Cara Menjalankan Aplikasi (Localhost)

### 1. Setup Awal (Sekali di Laptop Baru)
1. **Install dependency di root monorepo:**
   ```bash
   npm install
   ```
2. **Siapkan environment variable:**
   - Salin `backend/.env.example` menjadi `backend/.env` lalu isi `DATABASE_URL` (pooled Neon), `DIRECT_URL` (direct Neon), `FRONTEND_ORIGIN=http://localhost:5175,http://localhost:5173`, dan `AUTH_SECRET` dengan nilai acak minimal 32 karakter.
   - Salin `frontend/.env.example` menjadi `frontend/.env` (`VITE_API_BASE_URL=http://localhost:3001/api`).
3. **Generate Prisma Client & terapkan migrasi database:**
   ```bash
   npm run db:generate
   npm run db:migrate:deploy
   ```
   *(Gunakan `npm run db:migrate` bila ingin membuat migrasi baru saat development.)*

### 2. Reset Data Demo (Sebelum Presentasi / Pengujian)
Jalankan seed pada database pengujian agar 5 kategori, 5 pemesan, 8 mitra (M:N), 14 pesanan lintas 6 status, dan 14 akun login kembali ke kondisi awal yang rapi *(proses seed akan mengganti data uji yang ada)*:
```bash
npm run db:seed
```

### 3. Menjalankan Backend & Frontend

- **Opsi A — 1 Terminal Sekaligus (Direkomendasikan):**
  Menjalankan `@bantuin/shared` (watch), Backend Express (`:3001`), dan Frontend Vite (`:5175`) bersamaan:
  ```bash
  npm run dev
  ```

- **Opsi B — 2 Terminal Terpisah (Pantau Log Backend & Frontend Secara Terpisah):**
  - Terminal 1 (Backend Express — port `3001`):
    ```bash
    npm run dev:backend
    ```
  - Terminal 2 (Frontend Vite — port `5175`):
    ```bash
    npm run dev:frontend
    ```

- **Opsional — Buka Prisma Studio (Inspeksi Tabel Neon Saat Tanya-Jawab):**
  ```bash
  npm run db:studio
  ```

### 4. Daftar URL Lokal
- **Beranda Publik:** `http://localhost:5175/`
- **Portal Pencarian Kerja Publik:** `http://localhost:5175/explore`
- **Halaman Masuk:** `http://localhost:5175/login`
- **Halaman Daftar:** `http://localhost:5175/register`
- **Health Check Backend + Neon:** `http://localhost:3001/api/health` *(harus mengembalikan `"status": "ok", "database": "connected"`)*

---

## Akun Demo & Pengujian (Hasil `npm run db:seed`)

Masukkan email dan kata sandi berikut pada halaman `http://localhost:5175/login`. Akun ini khusus untuk pengujian & demo lokal; jalankan `npm run db:seed` hanya pada database pengujian karena prosesnya mengosongkan dan mengisi ulang data.

| Peran | Nama Akun | Email | Kata Sandi | Keterangan |
| --- | --- | --- | --- | --- |
| Pencari Jasa (Individu) | Keluarga Ibu Rina | `rina@bantu.in` | `demo123` | Saldo Rp 2.500.000 · KYC Terverifikasi |
| Pencari Jasa (UMKM) | Warung Makan Bu Tini | `warung@bantu.in` | `demo123` | Saldo Rp 4.000.000 · Pemilik pesanan bazar |
| Pencari Jasa (UMKM) | Kopi Seduh Ruko ITS | `kopi@bantu.in` | `demo123` | Saldo Rp 3.200.000 · KYC Terverifikasi |
| Pencari Jasa *(Negative Test)* | Bapak Dedi (Saldo Minim) | `dedi@bantu.in` | `demo123` | Saldo Rp 80.000 · Uji `INSUFFICIENT_BALANCE` (400 + rollback) |
| Pencari Jasa *(Negative Test)* | Toko Baru (Belum KYC) | `tokobaru@bantu.in` | `demo123` | Belum KYC · Uji `KYC_REQUIRED` (400 + rollback) |
| Mitra Pekerja | Siti Aminah | `siti@bantu.in` | `demo123` | Tersedia · Keahlian: ART Harian, Petugas Kebersihan |
| Mitra Pekerja | Joko Prasetyo | `joko@bantu.in` | `demo123` | Tersedia · Keahlian: Tenaga Angkut, Staf UMKM |
| Mitra Pekerja | Hendra Wijaya | `hendra@bantu.in` | `demo123` | Tersedia · Keahlian: Tukang, Tenaga Angkut, Kebersihan |
| Mitra Pekerja | Sri Ningsih | `ningsih@bantu.in` | `demo123` | Tersedia · Keahlian: ART Harian, Staf UMKM |
| Mitra Pekerja | Agus Santoso | `agus@bantu.in` | `demo123` | Sedang bertugas (`TERKONFIRMASI`) · Siap uji Check-in |
| Mitra Pekerja | Dewi Lestari | `dewi@bantu.in` | `demo123` | Sedang bertugas (`BERLANGSUNG`) · Polis asuransi aktif |
| Mitra Pekerja | Fajar Ramadhan | `fajar@bantu.in` | `demo123` | Sedang dalam pesanan `SENGKETA` (SOS) |
| Mitra Pekerja *(Negative Test)* | Rizal (Belum KYC) | `rizal@bantu.in` | `demo123` | Belum KYC · Uji penolakan `KYC_REQUIRED` saat ambil tugas |
| Admin / Mediator | Admin Operasional bantu.in | `admin@bantu.in` | `admin123` | Dashboard Monitoring, Mediasi SOS, & Master Data |

---

## Bukti Skenario Uji (Wajib Pengumpulan)

Untuk uji mediasi, masuk sebagai Admin / Mediator, lalu buka **Mediasi SOS** di menu. Pilih keputusan dan isi catatan minimal lima karakter sebelum menyimpan. Pencari Jasa dan Mitra bisa melaporkan SOS pada pesanannya atau tugasnya, dan Admin memutuskan hasilnya.

Untuk database yang sudah berisi data, terapkan migrasi dengan `npm run db:migrate:deploy`. Nomor lama yang tidak valid atau ganda dapat diperbarui dari **Master data** setelah nomor yang benar diketahui.

### 1. Alur Berhasil (End-to-End)
Buat pesanan (saldo terpotong ke escrow) → Tugaskan mitra hingga `TERKONFIRMASI` → Check-in (polis mikro aktif, `BERLANGSUNG`) → Selesaikan (upah cair ke dompet mitra, mitra kembali tersedia, `SELESAI`) + `ActivityLog` tercatat di tiap tahap.

- **Pembuatan pesanan & perhitungan escrow** (`Keluarga Ibu Rina`, saldo terpotong Rp 55.000):

  ![Form Buat Pesanan](./docs/screenshots/02-buat-pesanan.png)

- **Pesanan tersimpan & tercatat pada `ActivityLog`** (`BNT-2026-0019`):

  ![Detail Pesanan dan ActivityLog](./docs/screenshots/03-detail-pesanan-riwayat.png)

### 2. Positive Case & Negative Case
- **Positive Case**:
  - Pencari Jasa terverifikasi KYC dengan saldo mencukupi (`rina@bantu.in`) membuat pesanan baru → pesanan `BNT-2026-0019` berhasil disimpan, dana escrow Rp 55.000 ditahan, dan `ActivityLog` tercatat (*lihat bukti pada Skenario 1 di atas*).
- **Negative Case**:
  - *Batas data / Saldo tidak mencukupi (`400` + rollback)*: Akun `dedi@bantu.in` (saldo Rp 80.000) mencoba membuat pesanan dengan total escrow Rp 310.000 → ditolak dengan pesan error dan pesanan tidak tersimpan:

    ![Negative Case Saldo Kurang](./docs/screenshots/08-negative-saldo-kurang.png)

  - *Validasi duplikat data pendaftaran & profil (`409`)*: Pendaftaran akun atau pembaruan profil menggunakan nomor HP/WhatsApp atau email yang sudah terdaftar ditolak oleh backend:

    ![Negative Case Duplikat Nomor HP](./docs/screenshots/09-negative-register-duplikat-hp.png)
    ![Negative Case Duplikat Email](./docs/screenshots/10-negative-register-duplikat-email.png)

  - *Transisi ilegal & permintaan berulang (`409`)*: Percobaan `POST /api/orders/:id/check-in` saat status masih `MENUNGGU_MITRA`, `complete` saat `SENGKETA`, atau mengirim ulang `POST /api/orders/:id/complete` pada pesanan yang sudah `SELESAI` ditolak `409` oleh state machine sehingga saldo mitra tidak bertambah dua kali (skenario API tersedia pada [koleksi Postman](./docs/bantuin.postman_collection.json)).

### 3. Dashboard Sesuai Data (Lintas Filter & Halaman Lain)
Endpoint `GET /api/dashboard/summary` menghitung agregasi langsung dari PostgreSQL atas seluruh data yang memenuhi filter (termasuk data di luar halaman pagination ke-1 pada `GET /api/orders`), sehingga angka KPI dan rekap per status/kategori di `/dashboard` selalu sinkron dengan total data di `/orders` lintas halaman.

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

### Beranda Publik (`/`)
![Beranda Publik bantu.in](./docs/screenshots/01-landing-page.png)

### Halaman Profil & Pengaturan Akun (`/profile`)
![Halaman Profil dan Pengaturan Akun](./docs/screenshots/04-profil-pengaturan.png)

### Master Data — Kategori & Asuransi (`/master`)
![Master Data Kategori dan Asuransi](./docs/screenshots/05-master-kategori.png)

### Master Data — Pemesan, KYC & Top-Up (`/master`)
![Master Data Pemesan](./docs/screenshots/06-master-pemesan.png)

### Master Data — Mitra & Keahlian M:N (`/master`)
![Master Data Mitra dan Keahlian](./docs/screenshots/07-master-mitra.png)
