# AGENTS.md — bantu.in Engineering & Vibecoding Guide

Dokumen ini adalah panduan utama bagi **AI coding agents** dan **seluruh 4 anggota tim** agar implementasi **bantu.in** tetap selaras dengan PRD, 100% memenuhi ketentuan Final Project Pemrograman Web (ET234305), aman secara transaksional, dan mudah dipahami bersama.

---

## 1. Misi & Golden Path MVP

Bangun aplikasi web full-stack **bantu.in** yang menyelesaikan satu proses bisnis *on-demand job matching* jangka pendek (1–7 hari) dari awal sampai akhir dengan transaksi basis data atomik:

```text
Pemesan buat pesanan (pilih kategori, durasi 1–7 hari, jumlah pekerja)
  → sistem cek KYC & saldo Pemesan, tahan dana ke Escrow, tulis ActivityLog [TX]
  → Mitra terverifikasi & sesuai keahlian ditugaskan hingga kuota terpenuhi (TERKONFIRMASI) [TX]
  → Pelaksanaan dimulai: Check-in & aktifkan Polis Asuransi Mikro otomatis (BERLANGSUNG) [TX]
  → Tugas selesai: Check-out, cairkan upah ke dompet tiap Mitra, bebaskan status Mitra, tulis ActivityLog (SELESAI) [TX]
  → Percabangan:
      • Batal di MENUNGGU_MITRA → refund 100% ke Pemesan (DIBATALKAN) [TX]
      • Batal sepihak di TERKONFIRMASI → kompensasi ongkos jalan (20% tarif harian) ke tiap Mitra + sisa refund ke Pemesan (DIBATALKAN) [TX]
      • Laporan SOS saat BERLANGSUNG → tahan Escrow (SENGKETA), lalu diselesaikan lewat mediasi ke SELESAI atau DIBATALKAN [TX]
```

Semua perubahan fitur harus mendukung golden path ini dan rubrik penilaian di `docs/PRD.md`.

---

## 2. Otoritas Dokumen

Baca dokumen terkait sebelum mengubah kode:

| Dokumen | Baca saat mengubah |
| --- | --- |
| `docs/PRD.md` | Ruang lingkup MVP, rubrik penilaian, skenario uji wajib, dan pembagian kerja 4 anggota |
| `docs/BUSINESS_RULES.md` | Status, transisi legal, 3 aturan bisnis backend, rumus escrow/kompensasi, dan transaksi |
| `docs/ERD.md` | Skema 7 tabel, relasi induk–detail, relasi many-to-many, constraint, dan migrasi Neon |
| `docs/API.md` | Kontrak endpoint Express, query search/filter/sort/pagination, envelope response, dan kode error |
| `DESIGN.md` | Palet warna, tipografi, komponen UI, aksesibilitas, dan state antarmuka wajib |
| `shared/src/contracts.ts` | Single source of truth untuk enum, DTO, error code, dan peta transisi lintas frontend–backend |

**Urutan prioritas jika terjadi konflik:**
1. Keputusan tim terbaru yang eksplisit
2. `docs/PRD.md`
3. `docs/BUSINESS_RULES.md`
4. `docs/ERD.md` dan `docs/API.md`
5. `shared/src/contracts.ts`

Jika mengubah kontrak data/API/status, perbarui dokumen terkait dan `shared/src/contracts.ts` pada perubahan yang sama.

---

## 3. Tech Stack Terkunci (Wajib Dipatuhi)

- **Monorepo**: `npm workspaces` (`shared`, `backend`, `frontend`)
- **Bahasa**: TypeScript (`strict: true`) di semua workspace
- **Frontend (`frontend/`)**:
  - Vite + React + TypeScript
  - **React Router** (`react-router-dom`) untuk routing halaman (`/` landing publik, `/dashboard`, `/orders`, `/orders/new`, `/orders/:id`, `/master`)
  - **Tailwind CSS** untuk styling
  - **Native Fetch API** (`fetch`), `useState`, `useEffect`, komponen, dan `props`
  - `lucide-react` untuk ikon
- **Backend (`backend/`)**:
  - **Express** + TypeScript (`tsx` untuk development)
  - **Prisma ORM** (migrasi, seed, `$transaction`)
  - **Zod** untuk validasi request
  - `cors`, `dotenv`
- **Database**: **Neon PostgreSQL**
  - `DATABASE_URL`: connection string **pooled** (`-pooler`) untuk runtime Express
  - `DIRECT_URL`: connection string **direct** (tanpa `-pooler`) untuk `prisma migrate`

### Dilarang Digunakan (Jangan Hallucinate / Tambah Tanpa Diskusi)
- **JANGAN** gunakan Next.js, Drizzle ORM, Supabase client, Axios, Redux, atau React Query.
- **JANGAN** tambahkan integrasi eksternal asli: payment gateway (Midtrans/Xendit), GPS live tracking/peta, upload KTP/KYC asli, integrasi API BPJS asli, WebSocket/chat realtime, atau microservice. Semua itu **disimulasikan secara terkontrol di backend & database** sesuai `docs/PRD.md`.
- **JANGAN** ganti `fetch` bawaan browser dengan library HTTP lain (Brief mewajibkan Fetch API).

---

## 4. Struktur Monorepo & Batas Kepemilikan

```text
Bantu.in/
├── AGENTS.md                   # Aturan main AI & tim (baca pertama!)
├── DESIGN.md                   # Panduan visual & state UI bantu.in
├── README.md                   # Dokumentasi pengumpulan tugas + ERD + cara jalan
├── package.json                # npm workspaces + script orkestrasi root
├── docs/
│   ├── PRD.md                  # Product Requirements Document & pembagian 4 anggota
│   ├── BUSINESS_RULES.md       # State machine, 3 aturan bisnis, rumus escrow, transaksi
│   ├── ERD.md                  # Mermaid ERD & spesifikasi 7 tabel Prisma
│   └── API.md                  # Kontrak REST API Express & katalog error
├── shared/                     # @bantuin/shared — kontrak TS murni (tanpa dependency eksternal)
│   └── src/
│       └── contracts.ts        # Enum status, DTO, API envelope, error codes, transition map
├── backend/                    # Express + Prisma + Neon PostgreSQL (port 3001)
│   ├── prisma/
│   │   ├── schema.prisma       # 7 model database
│   │   ├── migrations/         # Migrasi SQL terkomit
│   │   └── seed.ts             # Seed deterministik & idempoten
│   └── src/
│       ├── index.ts            # Bootstrap Express + CORS + error middleware
│       ├── lib/                # prisma.ts, env.ts, app-error.ts
│       ├── domain/             # lifecycle.ts (state machine) + order-service.ts (prisma.$transaction)
│       ├── controllers/        # Parse input Zod → panggil service → kirim envelope JSON
│       ├── routes/             # Definisi Express Router per resource
│       └── middlewares/        # error-handler.ts, validate.ts
└── frontend/                   # Vite + React + React Router + Tailwind CSS (port 5173)
    └── src/
        ├── main.tsx            # BrowserRouter + App mount
        ├── App.tsx             # Route definitions
        ├── lib/                # api.ts (Fetch API wrapper), format.ts (Rupiah & tanggal)
        ├── components/
        │   ├── layout/         # AppShell, Sidebar/Topbar, DemoRoleSwitcher
        │   └── ui/             # StatusBadge, EmptyState, LoadingSkeleton, ErrorAlert, Pagination
        ├── features/
        │   ├── dashboard/      # Kartu KPI, rekap status/kategori, auto-refresh hook
        │   ├── orders/         # Filter bar, tabel pesanan, panel aksi status, timeline log
        │   └── master/         # CRUD Kategori, Pemesan, dan Mitra + Keahlian (M:N)
        └── pages/              # DashboardPage, OrdersPage, OrderFormPage, OrderDetailPage, MasterPage
```

### Aturan Batas Modul (Dependency Rules)
1. `shared/` hanya boleh berisi tipe TypeScript murni, konstanta, dan helper murni (tanpa import `express`, `prisma`, atau `react`).
2. `backend/src/domain/` tidak boleh meng-import `express` (`Request`/`Response`); logika bisnis & `prisma.$transaction` tinggal di sini agar mudah diuji dan dijelaskan.
3. `backend/src/controllers/` bertugas mem-parse input (Zod), memanggil `domain/` atau `prisma`, lalu memformat response envelope.
4. `frontend/` hanya berkomunikasi dengan backend melalui `frontend/src/lib/api.ts` (Fetch API) — dilarang hardcode URL tersebar di komponen.

---

## 5. Aturan Wajib Backend (Penilaian Inti Brief)

1. **Operasi Bernama (Bukan Generic `PATCH /orders/:id { status }`)**:
   - Semua perpindahan status wajib lewat endpoint aksi eksplisit:
     - `POST /api/orders`
     - `POST /api/orders/:id/assign`
     - `POST /api/orders/:id/check-in`
     - `POST /api/orders/:id/complete`
     - `POST /api/orders/:id/cancel`
     - `POST /api/orders/:id/report-sos`
     - `POST /api/orders/:id/resolve-dispute`
2. **State Machine Terpusat**:
   - Gunakan `assertOrderTransition(from, to)` di `backend/src/domain/lifecycle.ts` yang merujuk pada `ORDER_TRANSITIONS` di `shared/src/contracts.ts`.
3. **Transaksi Atomik & Audit Log**:
   - Setiap mutasi lintas record wajib berada di dalam `prisma.$transaction(async (tx) => { ... })`.
   - Di dalam transaksi yang sama, **selalu** baca ulang state aktual dari database (untuk mencegah race condition / double request), validasi batas data tersimpan, update semua tabel terkait, dan tulis 1 record `ActivityLog`.
   - Jika salah satu langkah gagal, lempar `AppError` agar Prisma membatalkan (*rollback*) seluruh transaksi.
4. **Uang dalam Integer Rupiah**:
   - Seluruh nominal (`dailyRate`, `walletBalance`, `escrowAmount`, `payoutAmount`, `cancelCompensation`) disimpan sebagai `Int` Rupiah bulat — **jangan gunakan float/decimal**.
5. **Endpoint Daftar Utama & Dropdown**:
   - `GET /api/orders` wajib mendukung `search`, `status`, `categoryId`, `sortBy`, `sortOrder`, `page`, dan `limit`.
   - Semua dropdown di form/filter frontend wajib mengambil data dari endpoint backend (`/api/categories`, `/api/customers`, `/api/workers`).
6. **Dashboard Agregasi Global**:
   - `GET /api/dashboard/summary` wajib menghitung agregasi langsung dari PostgreSQL atas **seluruh data** yang memenuhi filter (termasuk data di luar halaman pagination saat ini).

---

## 6. Aturan Wajib Frontend

1. Wajib menggunakan **React Router** (`BrowserRouter`, `Routes`, `Route`, `useParams`, `useNavigate`, `useSearchParams`), **Tailwind CSS**, `useState`, `useEffect`, dan **Fetch API**.
2. Setiap halaman yang mengambil data wajib menangani 4 kondisi secara eksplisit:
   - **Loading state** (skeleton / indikator memuat)
   - **Empty state** (pesan jelas + aksi lanjut saat data kosong)
   - **Error & API Validation state** (tampilkan `error.message` dan `error.fieldErrors` dari backend)
   - **Submitting state** (disable tombol aksi saat request berjalan, sambil tetap mengandalkan validasi backend untuk *double request*)
3. Dashboard Monitoring wajib melakukan **auto-refresh** berkala (misal setiap 15 detik dengan `useEffect` + `setInterval` yang dibersihkan saat unmount) serta me-refresh saat kembali dari aksi mutasi.
4. Gunakan komponen yang ringkas dan mudah dibaca (target ≤ 250 baris per file komponen) agar semua 4 anggota tim paham alurnya saat evaluasi pemahaman kode.

---

## 7. Workflow Vibecoding & Definition of Done

### Sebelum Menulis / Mengubah Kode
1. Baca `docs/BUSINESS_RULES.md`, `docs/ERD.md`, dan `docs/API.md` untuk area yang disentuh.
2. Pastikan tipe request/response sudah sesuai `shared/src/contracts.ts`.
3. Jangan membuat perubahan destruktif pada migrasi yang sudah diterapkan.

### Definition of Done (Checklist Sebelum Commit)
- [ ] TypeScript lulus tanpa error di `shared`, `backend`, dan `frontend`.
- [ ] Perubahan skema Prisma disertai file migrasi baru dan update `seed.ts` bila perlu.
- [ ] Seluruh aksi status dijalankan dalam `prisma.$transaction` dan menulis `ActivityLog`.
- [ ] *Positive case* dan *negative case* (transisi ilegal, batas saldo/kuota, request ganda) diuji ke endpoint Express.
- [ ] UI menampilkan loading, empty, error/validasi API, dan angka dashboard cocok dengan data DB.
- [ ] Tidak ada rahasia/credentials (`.env` Neon) yang ikut ter-commit ke Git.
