# Draft Materi Presentasi (PPT) — bantu.in

> **Mata Kuliah:** Final Project Pemrograman Web (`ET234305`) · Semester 3 · Departemen Teknologi Informasi ITS  
> **Saran Tema Visual PPT:** Latar terang `#F6F8F6` / putih `#FFFFFF`, warna utama Forest Green `#1C7C54`, aksen Deep Pine `#143D24` & Chalk `#DEF4C6`, font **Figtree** (atau Plus Jakarta Sans/Inter), gunakan aset logo vektor dari `frontend/public/brand/bantuin-full.svg` (latar terang) dan `bantuin-mark-inverse.svg` + `bantuin-wordmark-inverse.svg` (slide gelap/penutup).

---

## Slide 1 — Cover / Judul
- **Judul Utama:** **bantu.in**
- **Subjudul:** Portal Job-Matching Kerja Informal Harian (1–7 Hari) Berbasis Escrow & Perlindungan Mikro
- **Identitas:** Final Project Pemrograman Web (`ET234305`) — Departemen Teknologi Informasi ITS
- **Anggota Kelompok:**
  1. Putri Permata Sabila (`5027251047`)
  2. Maulana Zaki Putra Zakaria (`5027251009`)
  3. Tafidah Hasna Mumtazah (`5027251025`)
  4. Azita Zahwa Zahida Asmoro (`5027251058`)
- **Visual Slide:** Logo penuh `bantuin-full.svg` + foto `frontend/public/visuals/bantuin-local-work.jpg`.

> **Catatan Pembicara (15 detik):** Perkenalkan nama kelompok dan aplikasi **bantu.in**, sebuah portal web full-stack untuk mempertemukan pencari bantuan harian (1–7 hari) dengan mitra pekerja informal secara aman dan transparan.

---

## Slide 2 — Latar Belakang & Permasalahan
**Judul Slide:** Mengapa bantu.in Dibutuhkan?

### Konteks Lapangan
Kebutuhan tenaga kerja mendadak berdurasi singkat (1–7 hari) — seperti ART pengganti, tukang perbaikan ringan, tenaga angkut pindahan, petugas kebersihan, hingga staf bantu UMKM/bazar — masih sangat bergantung pada informasi mulut ke mulut atau grup chat lokal.

### 4 Permasalahan Utama
| Sisi Pengguna | Permasalahan yang Sering Terjadi |
| --- | --- |
| **Pencari Jasa (Rumah Tangga & UMKM)** | Sulit menemukan tenaga siap pakai yang identitas & keahliannya terverifikasi secara cepat. |
| **Mitra Pekerja Informal** | Risiko upah ditunda, dipotong sepihak, atau pembatalan mendadak setelah sudah datang ke lokasi. |
| **Kesepakatan Kerja** | Lingkup tugas dan besaran upah tidak tercatat rapi sehingga rawan memicu perselisihan di lapangan. |
| **Perlindungan Kerja** | Tidak ada jaminan perlindungan kecelakaan kerja selama pekerjaan jangka pendek berlangsung. |

> **Catatan Pembicara (45 detik):** Tekankan bahwa masalah ini terjadi di dua sisi sekaligus — pemesan khawatir soal kejelasan identitas/keahlian pekerja, sementara pekerja informal sangat rentan terhadap ketidakpastian upah dan pembatalan sepihak.

---

## Slide 3 — Solusi & Nilai Utama bantu.in
**Judul Slide:** Solusi: Job Portal Dua Sisi dengan Transaksi Terproteksi

### 4 Pilar Solusi
1. **Portal Pencarian & Pencocokan Terverifikasi:** Pencari jasa memasang kebutuhan 1–7 hari dengan **upah harian bebas (minimal Rp 20.000/hari)**; mitra mengambil pekerjaan sesuai keahlian kategori yang dimilikinya (validasi KYC & M:N skill).
2. **Simulasi Escrow Payment:** Dana pemesan langsung ditahan saat pesanan dibuat dan otomatis cair ke dompet tiap mitra saat pekerjaan dikonfirmasi selesai.
3. **Polis Asuransi Mikro & Kompensasi Batal 20%:** Polis kecelakaan kerja mikro aktif otomatis saat mitra *check-in*; pembatalan sepihak setelah *terkonfirmasi* otomatis memberi kompensasi ongkos jalan 20% ke mitra.
4. **Laporan SOS & Mediasi Admin:** Jika terjadi kendala di lapangan, tombol SOS menahan dana escrow hingga Admin memutus mediasi (cair ke mitra atau refund ke pemesan) dengan jejak audit lengkap.

### Tech Stack Singkat (1 baris di bawah slide)
`React + Vite + React Router + Tailwind (Fetch API)` · `Express.js + Zod + Prisma ORM` · `Neon PostgreSQL`

> **Catatan Pembicara (45 detik):** Jelaskan bahwa fokus utama solusi kami adalah menjaga keadilan kedua belah pihak melalui alur transaksi basis data yang atomik — bukan sekadar papan iklan lowongan biasa.

---

## Slide 4 — Fitur Utama Secara Singkat (1/2): Portal Publik, Auth & Alur Pesanan
**Judul Slide:** Fitur Utama Berdasarkan Peran Pengguna

### 1. Portal Publik & Autentikasi
- **Beranda & Portal Cari Pekerjaan (`/`, `/explore`, `/explore/:id`):** Pencarian real-time, filter kategori/status, pengurutan, pagination URL, dan tampilan upah bersih per mitra.
- **Masuk & Daftar (`/login`, `/register`):** Registrasi pilih peran (**Pencari Jasa** atau **Mitra Pekerja** + pilih keahlian), password hash `scrypt` + random salt, sesi JWT `HS256`, dan pemisahan hak akses (RBAC) di server.

### 2. Ruang Kerja Pencari Jasa (`CUSTOMER`)
- **Buat Pesanan (`/orders/new`):** Pilih kategori, tentukan sendiri upah harian (min. Rp 20.000), durasi 1–7 hari, kuota 1–10 mitra, dan kalkulator escrow otomatis.
- **Pesanan Saya & Dompet (`/orders`, `/wallet`):** Pantau status pesanan, konfirmasi selesai (*check-out* + cairkan upah), batalkan pesanan, lapor SOS, dan simulasi top-up saldo escrow.

### 3. Ruang Kerja Mitra Pekerja (`WORKER`)
- **Ambil Pekerjaan & Check-in (`/explore/:id`, `/orders/:id`):** 1 klik ambil lowongan yang sesuai keahlian → *check-in* untuk mengaktifkan polis asuransi mikro.
- **Tugas Saya & Profil Dompet (`/orders`, `/profile`):** Pantau dompet upah cair, jumlah pekerjaan selesai, toggle ketersediaan, serta atur keahlian kategori (Many-to-Many).

---

## Slide 5 — Fitur Utama Secara Singkat (2/2): Monitoring, Transaksi & Batasan MVP
**Judul Slide:** Kendali Admin, Keamanan Transaksi & Ruang Lingkup MVP

### 4. Ruang Kerja Admin / Mediator (`ADMIN`)
- **Dashboard Monitoring (`/dashboard`):** Rekap global langsung dari PostgreSQL (total pesanan, dana escrow aktif, upah cair, polis aktif, mitra tersedia, breakdown status/kategori, log terbaru) + **auto-refresh 15 detik**.
- **Mediasi Sengketa SOS (`/orders?status=SENGKETA`):** Memutuskan pencairan upah ke mitra atau refund penuh ke pemesan.
- **Master Data CRUD (`/master`):** Kelola Kategori & Premi Asuransi, Pemesan (verifikasi KYC & top-up), serta Mitra & Keahlian (M:N) dengan proteksi `ON DELETE RESTRICT`.

### Alur Status Transaksi Atomik (`prisma.$transaction`)
`MENUNGGU_MITRA` → `TERKONFIRMASI` → `BERLANGSUNG` *(polis aktif)* → `SELESAI` *(upah cair)*  
*(Percabangan: `DIBATALKAN` [refund 100% / kompensasi 20%] & `SENGKETA` [SOS → Mediasi])*

### Batasan Simulasi MVP *(Transparan & Terkontrol)*
- **Disimulasikan di Database:** Top-up/dompet escrow *(tanpa payment gateway/withdraw bank)*, status KYC *(flag verifikasi Admin tanpa upload KTP)*, kode polis asuransi mikro *(tanpa API BPJS)*, dan check-in tombol manual *(tanpa GPS)*.
- **Pengembangan Lanjutan:** Chat real-time (WebSocket), notifikasi push/WA, rating & bukti foto kerja, serta kalender jadwal multi-tanggal.

> **Catatan Pembicara (1 menit):** Tunjukkan bahwa semua aturan bisnis penting (cek KYC, cek saldo, cek keahlian M:N, anti double-payout) benar-benar dijaga oleh backend + transaksi database, sementara integrasi pihak ketiga eksternal sengaja disimulasikan sesuai scope proyek.

---

## Slide 6 — Entity Relationship Diagram (ERD)
**Judul Slide:** Perancangan Basis Data (8 Tabel Relasional — Neon PostgreSQL)

*(Render diagram Mermaid berikut menggunakan Mermaid Live / screenshot untuk dimasukkan ke slide PPT)*

```mermaid
erDiagram
    User |o--o| Customer : "1:1 login pemesan"
    User |o--o| Worker : "1:1 login mitra"
    Category ||--o{ WorkerCategory : "M:N keahlian"
    Worker ||--o{ WorkerCategory : "M:N keahlian"
    Category ||--o{ Order : "1:N kategori"
    Customer ||--o{ Order : "1:N pemesan"
    Order ||--o{ OrderAssignment : "Induk-Detail penugasan"
    Worker ||--o{ OrderAssignment : "M:N dikerjakan"
    Order ||--o{ ActivityLog : "Induk-Detail audit log"

    User {
        uuid id PK
        string email UK
        string passwordHash
        enum role
        uuid customerId FK
        uuid workerId FK
    }

    Category {
        uuid id PK
        string slug UK
        string name
        int insuranceFeePerDay
        boolean isActive
    }

    Customer {
        uuid id PK
        string name
        enum type
        string phone
        boolean isKycVerified
        int walletBalance
    }

    Worker {
        uuid id PK
        string name
        string phone
        boolean isKycVerified
        boolean isAvailable
        int completedJobsCount
        int walletBalance
    }

    WorkerCategory {
        uuid workerId PK, FK
        uuid categoryId PK, FK
    }

    Order {
        uuid id PK
        string orderCode UK
        uuid customerId FK
        uuid categoryId FK
        int dailyRateSnapshot
        int escrowAmount
        enum status
    }

    OrderAssignment {
        uuid id PK
        uuid orderId FK
        uuid workerId FK
        string insurancePolicyCode
        boolean insuranceActive
        int payoutAmount
    }

    ActivityLog {
        uuid id PK
        uuid orderId FK
        string action
        enum fromStatus
        enum toStatus
        enum actorRole
    }
```

### Poin Kunci Desain Database (3 Bullet di Samping Diagram)
- **Relasi Induk–Detail:** `Order` → `OrderAssignment` (multi-mitra + status polis) & `ActivityLog` (audit setiap transaksi).
- **2 Relasi Many-to-Many (M:N):** `Worker` ↔ `Category` (`worker_categories`) dan `Order` ↔ `Worker` (`order_assignments`).
- **Integritas Data:** `ON DELETE RESTRICT` mencegah penghapusan master yang masih dipakai pesanan, *row lock* `FOR UPDATE` mencegah *double payout*, serta trigger PostgreSQL menjaga format & keunikan nomor HP lintas tabel.

---

## Slide 7 — Pembagian Tugas Anggota Kelompok
**Judul Slide:** Pembagian Tugas & Kontribusi Tim

| No | Nama & NRP | Peran Utama | Kontribusi Konkret |
| :---: | --- | --- | --- |
| **1** | **Putri Permata Sabila**<br>`5027251047` | Product, Pemodelan, UI/UX, QA & Presentasi | Analisis masalah & PRD (`docs/`), pemodelan ERD & alur state machine, desain antarmuka & penyempurnaan `seed.ts`, pengujian 3 skenario uji (positive/negative/dashboard), serta materi presentasi. |
| **2** | **Maulana Zaki Putra Zakaria**<br>`5027251009` | Tech Lead: Database, Backend & Pondasi Frontend | Setup monorepo, Neon PostgreSQL + Prisma (8 tabel, 4 migrasi, trigger HP), seluruh REST API Express (auth `scrypt`/JWT, RBAC, 7 aksi `prisma.$transaction`, dashboard agregasi), portal publik `/explore`, login/daftar, serta integrasi logo & deploy. |
| **3** | **Tafidah Hasna Mumtazah**<br>`5027251025` | Frontend — Monitoring & Alur Pemesanan | Halaman **Dashboard Monitoring** (KPI, filter global, rekap status/kategori, auto-refresh 15 detik), **Daftar Pesanan** (search/filter/sort/pagination berbasis URL), dan **Form Buat Pesanan** beserta kalkulator escrow real-time. |
| **4** | **Azita Zahwa Zahida Asmoro**<br>`5027251058` | Frontend — Eksekusi Pesanan & Master Data | Halaman **Detail Pesanan** (`/orders/:id`, panel aksi transaksi kontekstual & timeline `ActivityLog`) serta halaman **Master Data CRUD** 3 tab (Kategori & Asuransi, Pemesan + Top-up Saldo, Mitra & Keahlian M:N). |

---

## Slide 8 — Penutup & Live Demo (Opsional)
**Judul Slide:** Live Demo Localhost & Tanya Jawab

### Urutan Demo Cepat (3–4 Menit)
1. **Beranda & Portal Publik (`/`, `/explore`):** Tunjukkan pencarian & filter lowongan tanpa login.
2. **Alur Positif Dua Sisi:**
   - Masuk sebagai **Pencari Jasa** (`rina@bantu.in`) → buat pesanan dengan upah bebas (misal Rp 150.000/hari) → saldo escrow terpotong.
   - Masuk sebagai **Mitra Pekerja** (`siti@bantu.in`) → ambil pekerjaan di `/explore` → *check-in* → polis asuransi mikro aktif (`BERLANGSUNG`).
   - Kembali ke **Pencari Jasa** → konfirmasi selesai → status `SELESAI`, upah cair ke dompet Mitra, `ActivityLog` tercatat.
3. **Negative Case & Rollback:** Masuk `dedi@bantu.in` (saldo Rp 80.000) → buat pesanan > saldo → ditolak `400 INSUFFICIENT_BALANCE` & saldo tidak berubah.
4. **Admin Monitoring & Mediasi SOS:** Masuk `admin@bantu.in` → tunjukkan **Dashboard Monitoring** (angka cocok dengan DB + auto-refresh) & **Mediasi SOS**.

*(Tutup dengan logo `inverse` di latar Deep Pine `#143d24` — "Terima Kasih — Ada Pertanyaan?")*
