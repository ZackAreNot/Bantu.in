# Product Requirements Document (PRD) — bantu.in

> **Versi:** 1.0  
> **Mata Kuliah:** Pemrograman Web (ET234305) · Semester 3 · Departemen Teknologi Informasi ITS  
> **Tim:** 4 Mahasiswa · Demo di `localhost` Minggu ke-16  
> **Stack:** TypeScript Monorepo · React (Vite + React Router + Tailwind CSS + Fetch API) · Express · Prisma · Neon PostgreSQL  

---

## 1. Ringkasan Eksekutif

**bantu.in** adalah platform *on-demand job matching* jangka pendek (**harian / 1–7 hari**) berbasis lokasi yang menghubungkan **Pencari Jasa** (individu/rumah tangga dan pelaku UMKM) dengan **Mitra Pekerja Informal** (ART pengganti, tukang perbaikan ringan, tenaga angkut pindahan, petugas kebersihan, dan staf operasional harian).

Alih-alih mengandalkan rekrutmen mulut ke mulut yang lambat dan rentan perselisihan, **bantu.in** menyelesaikan satu proses bisnis penuh dari awal hingga akhir:
1. Pemesan memilih kategori pekerjaan (tarif harian terstandarisasi), durasi (1–7 hari), jumlah pekerja, lingkup tugas, dan lokasi → dana ditahan otomatis di **Escrow**.
2. Sistem mencocokkan/menugaskan **Mitra terverifikasi** yang tersedia dan memiliki keahlian sesuai kategori hingga kuota pekerja terpenuhi (**Terkonfirmasi**).
3. Saat pelaksanaan dimulai, Mitra melakukan **Check-in** dan **Asuransi Kecelakaan Kerja Mikro** aktif otomatis (**Berlangsung**).
4. Setelah **Check-out** & konfirmasi selesai, dana upah dari Escrow otomatis cair ke dompet masing-masing Mitra, status ketersediaan Mitra kembali aktif, dan jumlah pekerjaan selesai bertambah (**Selesai**).
5. Sistem menyediakan percabangan proteksi nyata: **Pembatalan** (refund penuh sebelum mitra terkonfirmasi, atau **kompensasi ongkos jalan 20%** untuk mitra bila dibatalkan sepihak setelah terkonfirmasi) dan **Laporan SOS / Mediasi Sengketa** (menahan pencairan escrow hingga mediasi selesai).

---

## 2. Analisis Masalah & Kebutuhan Pengguna

### 2.1 Target Pengguna & Pain Points

| Kelompok Pengguna | Profil | Masalah Utama (Pain Points) | Kebutuhan yang Diselesaikan |
| --- | --- | --- | --- |
| **Pencari Jasa** | Individu/rumah tangga (ART sementara, tukang, pindahan) & UMKM/event kecil (staf harian saat karyawan absen/lonjakan order) | Sulit mencari tenaga mendadak; tarif harian & keahlian tidak jelas; khawatir keamanan mendatangkan orang asing tanpa identitas terverifikasi | Pemesanan cepat 1–7 hari (bisa multi-pekerja), tarif standar transparan, mitra berstatus KYC terverifikasi, dan escrow yang aman jika batal |
| **Mitra Pekerja Informal** | Pekerja harian lepas (ART, tukang, kuli angkut, kebersihan, staf UMKM) dengan waktu luang fleksibel | Upah sering ditunda/dipotong/tidak dibayar; tidak ada jaminan kecelakaan kerja; rugi ongkos jika pesanan dibatalkan mendadak; tugas melebihi kesepakatan | Kepastian upah cair otomatis via escrow, perlindungan kecelakaan kerja mikro otomatis saat on-duty, kompensasi pembatalan sepihak, lingkup tugas terkunci, dan riwayat kerja tercatat |
| **Admin / Mediator** *(Operasional)* | Pengelola platform | Tidak ada data ringkas status pesanan, dana escrow, dan sengketa lapangan | Kelola master kategori & tarif standar, pantau Dashboard Monitoring otomatis, dan selesaikan laporan sengketa (SOS) |

---

## 3. Batasan Ruang Lingkup (MVP vs Simulasi vs Out-of-Scope)

Agar realistis dikerjakan dalam 2 minggu oleh 4 mahasiswa dan 100% memenuhi ketentuan teknis Brief:

### 3.1 Dibangun Penuh (Core MVP — Wajib Berjalan End-to-End)
- **Manajemen Master Data (CRUD)**: Kategori Pekerjaan & Standarisasi Tarif Harian, Data Pencari Jasa (dengan status KYC & saldo dompet), serta Data Mitra Pekerja (dengan status KYC, ketersediaan, dompet upah, dan **keahlian many-to-many** ke kategori).
- **Proses Bisnis Pesanan Multi-Pekerja & Multi-Hari (1–7 Hari)**:
  - Buat pesanan + validasi KYC & saldo + penahanan dana **Escrow** atomik.
  - Penugasan 1 atau lebih Mitra sesuai keahlian & ketersediaan (relasi **induk–detail** `Order` → `OrderAssignment`).
  - Siklus **6 status** (`MENUNGGU_MITRA`, `TERKONFIRMASI`, `BERLANGSUNG`, `SELESAI`, `SENGKETA`, `DIBATALKAN`) dengan **3 percabangan keputusan** (batal awal, batal sepihak dengan kompensasi, dan SOS/mediasi).
  - Aktivasi **Polis Asuransi Mikro** otomatis saat `check-in` & pencairan upah otomatis saat `complete`.
  - Pencatatan **`ActivityLog`** di dalam transaksi basis data pada setiap aksi.
- **Daftar Pesanan Lengkap**: pencarian (*search*), filter (status & kategori), pengurutan (*sort*), dan *pagination* di backend Express.
- **Dashboard Monitoring Otomatis**: rekap jumlah pesanan & nilai transaksi berdasarkan status dan kategori (mengagregasi **seluruh data** di PostgreSQL, bukan hanya halaman pagination aktif) + *auto-refresh* berkala.

### 3.2 Disimulasikan Secara Terkontrol di Backend & DB
- **Escrow & Dompet (`walletBalance`)**: simulasi saldo Rupiah integer di tabel `Customer` & `Worker` (termasuk fitur top-up saldo demo di Master Data agar mudah menguji *positive* & *negative case* saldo tidak cukup).
- **Verifikasi Identitas Dua Arah (KYC)**: disimulasikan lewat flag `isKycVerified` yang divalidasi ketat di backend sebelum transaksi.
- **Check-in / Check-out GPS & Asuransi Mikro**: disimulasikan lewat timestamp `checkedInAt`/`checkedOutAt`, status `insuranceActive`, dan nomor polis otomatis `POL-<orderCode>-<urutan>`.
- **Konteks Peran (Demo Role Switcher)**: pergantian konteks aktor (`Pencari Jasa`, `Mitra`, `Admin/Mediator`) di topbar untuk merekam `actorRole` pada `ActivityLog` tanpa perlu login berlapis (mempercepat demo *end-to-end* di 1 browser).

### 3.3 Explicitly Out of Scope (Jangan Dibangun di MVP)
- Integrasi payment gateway nyata (Midtrans/Xendit/VA bank).
- Peta live / pelacakan koordinat GPS kontinyu.
- Upload file KTP / verifikasi OCR / integrasi API BPJS asli.
- Chat realtime / WebSocket / notifikasi SMS/WhatsApp.
- Sistem bidding/negosiasi harga (tarif mengacu pada standar kategori).

---

## 4. Persyaratan Fungsional (Pemetaan ke 6 Ketentuan Brief)

| ID | Fitur / Persyaratan | Kriteria Penerimaan (Acceptance Criteria) | Memenuhi Ketentuan Brief |
| --- | --- | --- | --- |
| **FR-01** | CRUD Master Kategori, Pemesan, & Mitra | Bisa tambah, ubah, lihat, dan nonaktifkan/hapus kategori (tarif harian & premi asuransi), pemesan (KYC & top-up saldo), serta mitra beserta pilihan banyak keahlian (`WorkerCategory`). | #2 Database (M:N), #4 API CRUD & Dropdown |
| **FR-02** | Buat Pesanan & Hold Escrow | Form mengambil dropdown pemesan & kategori dari API. Backend hitung tarif standar × durasi (1–7) × jumlah pekerja + asuransi, cek KYC & saldo cukup, potong saldo, simpan `Order`, dan tulis `ActivityLog` dalam 1 `prisma.$transaction`. | #1 Proses Bisnis, #3 Transaksi & Batas Data, #5 Formulir |
| **FR-03** | Penugasan Mitra Multi-Pekerja | Backend hanya mengizinkan mitra `isKycVerified`, `isAvailable = true`, punya keahlian di kategori pesanan, belum ditugaskan di pesanan ini, dan kuota belum penuh. Saat kuota penuh, `Order.status` otomatis menjadi `TERKONFIRMASI`. | #2 Induk–Detail & M:N, #3 Batas Data & Anti Ganda |
| **FR-04** | Check-in & Aktivasi Asuransi Mikro | Hanya valid saat status `TERKONFIRMASI`. Dalam 1 transaksi: status menjadi `BERLANGSUNG`, seluruh `OrderAssignment` menjadi `CHECKED_IN`, `insuranceActive = true`, nomor polis dibuat, dan `ActivityLog` ditulis. | #1 Alur Status, #3 State Machine & Transaksi |
| **FR-05** | Selesaikan Tugas & Pencairan Escrow | Hanya valid saat status `BERLANGSUNG` (ditolak jika `SENGKETA` atau sudah `SELESAI`). Dalam 1 transaksi: status `SELESAI`, dompet tiap mitra bertambah sesuai upah, `completedJobsCount` +1, `isAvailable = true`, polis selesai, dan `ActivityLog` ditulis. | #3 Transaksi Atomik & Anti Aksi Ganda |
| **FR-06** | Percabangan: Pembatalan & SOS Mediasi | Batal di `MENUNGGU_MITRA` → refund 100%. Batal di `TERKONFIRMASI` → kompensasi 20% tarif 1 hari per mitra + sisa refund ke pemesan + mitra kembali tersedia. SOS di `BERLANGSUNG` → `SENGKETA` (escrow ditahan), lalu `resolve-dispute` memutuskan ke `SELESAI` atau `DIBATALKAN`. | #1 Percabangan Keputusan, #3 State Machine & Transaksi |
| **FR-07** | Daftar Pesanan + Detail Parameter URL | Halaman `/orders` mendukung pencarian (`search`), filter (`status`, `categoryId`), urutkan (`sortBy`, `sortOrder`), dan pagination (`page`, `limit`). Klik baris membuka `/orders/:id` menampilkan detail, daftar mitra, tombol aksi legal, dan timeline `ActivityLog`. | #4 Search/Filter/Sort/Pagination, #5 React Router & Detail URL |
| **FR-08** | Dashboard Monitoring Auto-Update | Halaman `/dashboard` menampilkan KPI (total pesanan, escrow aktif, upah cair, mitra tersedia) + rekap per status & kategori dari `/api/dashboard/summary` (agregasi seluruh data DB), mendukung filter global, dan *auto-refresh* setiap 15 detik. | #6 Dashboard Monitoring |

---

## 5. Persyaratan Non-Fungsional

1. **Integritas Transaksi**: tidak boleh ada kondisi saldo terpotong tapi pesanan gagal terbuat, atau upah cair dua kali pada request berulang.
2. **Keandalan Antarmuka**: setiap halaman menampilkan *loading skeleton*, *empty state*, pesan error & validasi per-field dari API, dan proteksi tombol saat *submitting*.
3. **Keterbacaan Kode (25% Nilai Individu)**: kode terstruktur rapi per layer (`routes` → `controllers` → `domain` → `prisma`), minim abstraksi rumit, memakai TypeScript ketat dengan kontrak bersama di `shared/src/contracts.ts`.
4. **Siap Demo di Localhost**: cukup 1 perintah `npm run dev` di root monorepo untuk menyalakan Express (`:3001`) dan Vite React (`:5173`) yang terhubung ke Neon PostgreSQL.

---

## 6. Tiga Skenario Uji Wajib (Bukti Pengumpulan)

1. **Skenario 1 — Alur Berhasil (End-to-End via UI)**:
   - Buat pesanan baru (misal UMKM pesan 2 Staf Operasional, durasi 2 hari) → verifikasi saldo pemesan berkurang sebesar escrow & status `MENUNGGU_MITRA`.
   - Tugaskan 2 mitra sesuai keahlian → status otomatis `TERKONFIRMASI` & kedua mitra menjadi `tidak tersedia`.
   - Klik **Mulai Kerja (Check-in)** → status `BERLANGSUNG` & polis asuransi mikro aktif untuk kedua mitra.
   - Klik **Konfirmasi Selesai** → status `SELESAI`, dompet kedua mitra bertambah tepat sesuai upah, kedua mitra kembali `tersedia`, `completedJobsCount` bertambah, dan semua jejak tercatat di `ActivityLog`.
2. **Skenario 2 — Positive Case & Negative Case**:
   - *Negative A (Batas Saldo + Rollback)*: Buat pesanan saat saldo pemesan < total escrow → API menolak `400 INSUFFICIENT_BALANCE`; verifikasi pesanan **tidak** tersimpan dan saldo pemesan **tidak** berubah.
   - *Negative B (Transisi Status Ilegal)*: Kirim `POST /api/orders/:id/check-in` pada pesanan `MENUNGGU_MITRA` atau `POST /api/orders/:id/complete` saat `SENGKETA` → API menolak `409 INVALID_STATE_TRANSITION`.
   - *Negative C (Permintaan Berulang / Aksi Ganda)*: Kirim ulang `POST /api/orders/:id/complete` pada pesanan yang sudah `SELESAI` (via Postman/`curl`) → API menolak `409 INVALID_STATE_TRANSITION`; verifikasi saldo dompet mitra **tetap sama** (tidak cair 2x).
   - *Positive Percabangan*: Batalkan pesanan berstatus `TERKONFIRMASI` → verifikasi mitra mendapat kompensasi ongkos jalan 20% dan pemesan menerima sisa refund 100% akurat.
3. **Skenario 3 — Kesesuaian Dashboard Monitoring**:
   - Seed minimal 12–15 pesanan sehingga daftar pesanan memiliki > 1 halaman pagination (misal `limit=5` → 3 halaman).
   - Terapkan filter kategori/status di Dashboard dan bandingkan angka rekap Dashboard dengan total seluruh data di halaman 1, 2, dan 3 — angkanya wajib cocok 100%.

---

## 7. Pemetaan Rubrik Penilaian & Pembagian Kerja 4 Anggota

### Pemetaan Rubrik (100 Poin)
- **Analisis masalah & kebutuhan pengguna (25 poin)**: terdokumentasi di `docs/PRD.md` & `README.md` (berakar dari `FP PEMWEB.pdf`).
- **Pemodelan & rancangan solusi (30 poin)**: terdokumentasi di `docs/ERD.md`, `docs/BUSINESS_RULES.md`, `docs/API.md`, dan `shared/src/contracts.ts`.
- **Implementasi & pengujian (20 poin)**: aplikasi full-stack berjalan mulus di `localhost` + bukti 3 skenario uji + screenshot.
- **Pemahaman kode individu (25 poin)**: setiap anggota memiliki modul kepemilikan jelas dan kode mudah ditelusuri.

### Pembagian Kerja 4 Anggota (2 Minggu: Minggu 14 → 16)

| Anggota | Area Kepemilikan | Deliverable Utama |
| --- | --- | --- |
| **Anggota 1 — Putri Permata Sabila (`5027251047`)** | Product, Pemodelan, **UI/UX Design FE**, QA & Presentasi (`docs/`, `README.md`, `backend/prisma/seed.ts`, `docs/screenshots/`) | Analisis masalah (25 poin), pemodelan ERD/state machine/wireframe 5 halaman (30 poin), penyempurnaan data demo `seed.ts`, eksekusi 3 skenario uji + Postman/`curl` + screenshot, dan slide presentasi |
| **Anggota 2 — Maulana Zaki Putra Zakaria (`5027251009`)** | Tech Lead: Database, Seluruh Backend Express & Pondasi FE (`shared/`, `backend/prisma/schema.prisma`, `backend/src/**`, `frontend/src/lib/`, `frontend/src/components/`) | Kontrak TS bersama, skema Prisma 7 tabel & migrasi Neon, state machine `lifecycle.ts`, 7 aksi `prisma.$transaction`, seluruh REST API & `/api/dashboard/summary`, deploy Vercel, plus setup Vite/Router/Tailwind, `api.ts` (Fetch API), `PublicLayout`, `LandingPage`, `AppShell`, & komponen UI dasar |
| **Anggota 3 — Tafidah Hasna Mumtazah (`5027251025`)** | Frontend — Monitoring & Alur Pemesanan (`frontend/src/features/dashboard/`, `DashboardPage`, `OrdersPage`, `OrderFormPage`) | Halaman Dashboard Monitoring (KPI, filter global, rekap status/kategori, auto-refresh 15 detik), Daftar Pesanan (search/filter/sort/pagination), dan Form Buat Pesanan + live kalkulator escrow |
| **Anggota 4 — Azita Zahwa Zahida Asmoro (`5027251058`)** | Frontend — Eksekusi Pesanan & Master Data (`frontend/src/features/orders/` detail/aksi, `frontend/src/features/master/`, `OrderDetailPage`, `MasterPage`) | Halaman Detail Pesanan (`/orders/:id`, panel aksi status kontekstual, penugasan mitra, polis asuransi, timeline `ActivityLog`) dan Master Data CRUD 3 tab (Kategori & Tarif, Pemesan + Top-up Saldo, Mitra + keahlian M:N) |

### Timeline Singkat
- **Hari 1–3 (Fondasi)**: Setup monorepo + koneksi Neon + migrasi/seed Prisma + `shared/src/contracts.ts` + state machine.
- **Hari 4–7 (Core Build)**: Seluruh endpoint Express + seluruh halaman React terhubung via Fetch API.
- **Hari 8–10 (Integrasi & QA)**: Uji 3 skenario (termasuk *negative case* via Postman/`curl`), verifikasi akurasi Dashboard lintas halaman pagination, poles UI & state error/loading/empty.
- **Hari 11–12 (Finalisasi & Latihan Demo)**: Lengkapi `README.md` + screenshot + sesi *code walkthrough* internal 4 anggota agar semua siap untuk 25 poin pemahaman kode.
