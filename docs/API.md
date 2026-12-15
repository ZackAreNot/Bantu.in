# REST API Contract — bantu.in (Express Backend)

> **Base URL (Localhost):** `http://localhost:3001/api`  
> **Shared TypeScript Contracts:** `shared/src/contracts.ts`  
> **Validation:** Zod di boundary controller; transaksi di `backend/src/domain/`

---

## 1. Konvensi Response & Error Envelope

### Response Sukses
```json
{
  "data": {},
  "meta": {
    "timestamp": "2026-12-03T09:00:00.000Z"
  }
}
```

### Response Daftar dengan Pagination
```json
{
  "data": [],
  "meta": {
    "page": 1,
    "limit": 5,
    "total": 14,
    "totalPages": 3,
    "timestamp": "2026-12-03T09:00:00.000Z"
  }
}
```

### Response Error
```json
{
  "error": {
    "code": "INSUFFICIENT_BALANCE",
    "message": "Saldo pemesan tidak mencukupi untuk menahan dana escrow sebesar Rp 620.000.",
    "fieldErrors": {}
  },
  "meta": {
    "timestamp": "2026-12-03T09:00:00.000Z"
  }
}
```

### Katalog Error Code Standar
| HTTP | `error.code` | Kapan Digunakan |
| ---: | --- | --- |
| 400 | `VALIDATION_FAILED` | Payload/query tidak lolos validasi Zod (isi `fieldErrors` per field) |
| 401 | `UNAUTHORIZED` | Token Bearer tidak ada, tidak valid, atau kedaluwarsa |
| 401 | `INVALID_CREDENTIALS` | Email atau kata sandi saat login tidak cocok |
| 403 | `FORBIDDEN` | Peran akun tidak berwenang melakukan aksi atau mengubah milik pengguna lain |
| 409 | `EMAIL_ALREADY_EXISTS` | Email sudah digunakan akun lain saat registrasi |
| 409 | `PHONE_ALREADY_EXISTS` | Nomor HP sudah dipakai oleh pemesan atau mitra, termasuk bila format penulisannya berbeda |
| 400 | `KYC_REQUIRED` | Pemesan atau Mitra belum terverifikasi KYC (`isKycVerified === false`) |
| 400 | `INSUFFICIENT_BALANCE` | Saldo pemesan kurang dari `escrowAmount` |
| 400 | `SKILL_MISMATCH` | Mitra tidak memiliki keahlian kategori pesanan di `WorkerCategory` |
| 404 | `NOT_FOUND` | Pesanan / Kategori / Pemesan / Mitra tidak ditemukan |
| 409 | `INVALID_STATE_TRANSITION` | Transisi status melanggar state machine atau request aksi diulang |
| 409 | `WORKER_UNAVAILABLE` | Mitra sedang tidak tersedia (`isAvailable === false`) |
| 409 | `QUOTA_FULL` | Jumlah mitra yang ditugaskan sudah mencapai `workersNeeded` |
| 409 | `DUPLICATE_ASSIGNMENT` | Mitra yang sama sudah ditugaskan ke pesanan tersebut |
| 409 | `RESOURCE_IN_USE` | Gagal hapus kategori/pemesan/mitra yang masih direferensikan pesanan |
| 500 | `INTERNAL_ERROR` | Error tak terduga (tidak boleh membocorkan stack trace / SQL mentah) |

---

## 2. Health Check & Autentikasi
- `GET /api/health` → `{ "data": { "status": "ok", "database": "connected" } }`
- `POST /api/auth/login` → masuk dengan `{ email, password }`, mengembalikan `{ token, user }`.
- `POST /api/auth/register` → registrasi `CUSTOMER` atau `WORKER` (`name`, `email`, `password`, `area`, `phone`, `customerType` / `categoryIds`), membuat `User` + profil terkait dalam 1 `prisma.$transaction`, mengembalikan `{ token, user }`.
- `GET /api/auth/me` *(Bearer token wajib)* → mengambil profil akun terkini (termasuk saldo dompet, status KYC, ketersediaan, & keahlian M:N).
- `PUT /api/auth/me` *(Bearer token wajib)* → memperbarui nama profil akun aktif (serta menyinkronkan nama profil `Customer`/`Worker` terkait dalam 1 transaksi).

---

## 3. Master Data & Sumber Dropdown (CRUD)

Seluruh dropdown di formulir dan filter frontend mengambil data dari endpoint berikut. Daftar pemesan dan mitra serta penambahan dan penghapusan data master memerlukan akun Admin. Kategori dapat dibaca publik. Pemesan dapat mengubah profil dan mengisi saldo sendiri. Mitra dapat memperbarui profilnya sendiri.

`phone` menerima nomor seluler Indonesia dengan awalan `08`, `62`, atau `+62`. Spasi, tanda hubung, titik, dan tanda kurung diabaikan. Nomor baru disimpan dengan awalan `08` dan harus unik di antara pemesan dan mitra. Aturan ini juga berlaku saat registrasi dan perubahan nomor.

### 3.1 Kategori Pekerjaan (`/api/categories`)
- `GET /api/categories?activeOnly=true|false` — daftar kategori & premi asuransi mikro (`insuranceFeePerDay`, `workerCount`, `orderCount`).
- `POST /api/categories` — buat kategori baru (`name`, `slug`, `description`, `insuranceFeePerDay`).
- `PUT /api/categories/:id` — ubah kategori / tarif / status `isActive`.
- `DELETE /api/categories/:id` — hapus kategori jika belum dipakai pesanan (`409 RESOURCE_IN_USE` jika sudah dipakai).

### 3.2 Pencari Jasa (`/api/customers`)
- `GET /api/customers` — daftar pemesan (dipakai dropdown Form Buat Pesanan & halaman Master).
- `POST /api/customers` — tambah pemesan (`name`, `type`, `area`, `phone`, `isKycVerified`, `walletBalance`).
- `PUT /api/customers/:id` — edit profil/status KYC.
- `POST /api/customers/:id/top-up` — simulasi tambah saldo dompet (`{ amount: number }`, minimal Rp 10.000).
- `DELETE /api/customers/:id` — hapus jika belum memiliki pesanan.

### 3.3 Mitra Pekerja (`/api/workers`)
- `GET /api/workers?categoryId=&availableOnly=true|false` — daftar mitra lengkap dengan relasi `categories` (`WorkerCategory`). Dipakai dropdown **Pilih Mitra** di Detail Pesanan (filter otomatis berdasarkan `categoryId` & `availableOnly=true`) maupun halaman Master.
- `POST /api/workers` — tambah mitra + daftar `categoryIds: string[]` (disimpan ke `Worker` & `WorkerCategory` dalam 1 transaksi).
- `PUT /api/workers/:id` — edit profil, `isKycVerified`, `isAvailable`, dan perbarui `categoryIds` (sinkronisasi M:N `WorkerCategory` dalam 1 transaksi).
- `DELETE /api/workers/:id` — hapus jika belum pernah ditugaskan.

---

## 4. Pesanan Utama — Daftar, Detail, & CRUD (`/api/orders`)

### 4.1 Daftar Pesanan (Search, Filter, Sort, Pagination)
`GET /api/orders`

| Query Param | Tipe | Default | Keterangan |
| --- | --- | --- | --- |
| `search` | string | `""` | Cari *case-insensitive* pada `orderCode`, `title`, `locationArea`, atau `customer.name` |
| `status` | `OrderStatus` | *(semua)* | Filter berdasarkan status |
| `categoryId` | UUID | *(semua)* | Filter berdasarkan kategori |
| `customerId` | UUID | *(semua)* | Filter pesanan milik pemesan tertentu (dipakai ruang kerja Pencari Jasa) |
| `workerId` | UUID | *(semua)* | Filter pesanan yang menugaskan mitra tertentu (dipakai ruang kerja Mitra) |
| `sortBy` | `createdAt` \| `workDate` \| `escrowAmount` | `createdAt` | Kolom pengurutan |
| `sortOrder` | `asc` \| `desc` | `desc` | Arah pengurutan |
| `page` | integer ≥ 1 | `1` | Nomor halaman |
| `limit` | integer 1..50 | `5` | Jumlah item per halaman (default `5` agar pagination mudah didemokan) |

### 4.2 Detail Pesanan (Parameter URL)
`GET /api/orders/:id`
- Mengembalikan data lengkap `Order`, relasi `customer`, `category`, daftar `assignments` (beserta info `worker`, status polis asuransi mikro, `payoutAmount`), daftar `activityLogs` urut terbaru, serta daftar `allowedActions` berdasarkan status saat ini untuk Admin, pemesan pemilik, dan mitra yang terkait. Tampilan publik menyertakan ringkasan lowongan tanpa data penugasan pribadi, log, dan alasan sengketa.

### 4.3 Buat Pesanan (Transaksional + Hold Escrow)
`POST /api/orders`
```json
{
  "customerId": "uuid",
  "categoryId": "uuid",
  "title": "Bantuan Staf Booth Bazar Akhir Pekan",
  "taskScope": "Menjaga kasir, merapikan stok minuman, dan membantu bongkar muat ringan (08.00–16.00).",
  "locationArea": "Sukolilo, Surabaya",
  "workDate": "2026-12-10",
  "dailyRate": 160000,
  "durationDays": 2,
  "workersNeeded": 2
}
```
- **Transaksi**: validasi `dailyRate` (integer Rupiah Rp 20.000–Rp 5.000.000/hari), cek KYC & saldo → kurangi `Customer.walletBalance` → simpan `Order` (`MENUNGGU_MITRA`) dengan `dailyRateSnapshot` → tulis `ActivityLog`.
- `workDate` menggunakan format `YYYY-MM-DD` dan harus hari ini atau setelahnya menurut waktu Asia/Jakarta.
- **Anti double-submit**: baris `Customer` dikunci (`SELECT ... FOR UPDATE`) selama transaksi dan pesanan identik dari pemesan yang sama dalam 15 detik terakhir tidak dibuat ulang. Request kedua mengembalikan pesanan yang sama dengan `200` (bukan `201`), sehingga saldo hanya terpotong sekali.
- **Negative Case**: saldo kurang → `400 INSUFFICIENT_BALANCE` (rollback total).

### 4.4 Edit Info Pesanan Terbatas
`PUT /api/orders/:id`
- Hanya diizinkan saat `status === MENUNGGU_MITRA`. Hanya mengubah `title`, `taskScope`, `locationArea`, dan `workDate`. Jika tanggal diubah, tanggal baru harus hari ini atau setelahnya menurut waktu Asia/Jakarta.

---

## 5. Operasi Bisnis Transaksional (Named Actions)

Aksi dan perubahan pesanan membutuhkan sesi Bearer. Peran pada log diambil dari akun yang masuk.

- Admin dapat menugaskan mitra, menjalankan tindakan operasional, dan memutuskan mediasi.
- Pemesan dapat membuat pesanan serta mengedit, membatalkan, menyelesaikan, atau melaporkan SOS pada pesanannya sendiri.
- Mitra dapat mengambil pekerjaan untuk dirinya, lalu check-in atau melapor SOS pada tugasnya sendiri. Nilai `workerId` berasal dari sesi saat mitra mengambil pekerjaan.
- Mediasi hanya dapat diputuskan Admin. Isi catatan mediasi minimal lima karakter.

Aksi berikut memvalidasi status dan batas data serta mencatat `ActivityLog` dalam satu transaksi.

| Method & Endpoint | Body Request | Efek Transaksi | Negative Case Utama |
| --- | --- | --- | --- |
| `POST /api/orders/:id/assign` | `{ workerId } untuk Admin` | Buat `OrderAssignment`, set `worker.isAvailable = false`, jika kuota penuh ubah `Order` → `TERKONFIRMASI`, tulis log | `409 QUOTA_FULL`, `409 DUPLICATE_ASSIGNMENT`, `409 WORKER_UNAVAILABLE`, `400 SKILL_MISMATCH`, `400 KYC_REQUIRED` |
| `POST /api/orders/:id/check-in` | `{ note? }` | `TERKONFIRMASI` → `BERLANGSUNG`, set `CHECKED_IN` + `insuranceActive = true` + `insurancePolicyCode` pada tiap assignment, tulis log | `409 INVALID_STATE_TRANSITION` (misal masih `MENUNGGU_MITRA` atau sudah `BERLANGSUNG`) |
| `POST /api/orders/:id/complete` | `{ note? }` | `BERLANGSUNG` → `SELESAI`, cairkan upah ke tiap `Worker.walletBalance`, `completedJobsCount + 1`, `isAvailable = true`, tutup polis, tulis log | `409 INVALID_STATE_TRANSITION` (termasuk **request berulang** saat sudah `SELESAI` atau terblokir `SENGKETA`) |
| `POST /api/orders/:id/cancel` | `{ reason }` | `MENUNGGU_MITRA` → `DIBATALKAN` (refund 100%); `TERKONFIRMASI` → `DIBATALKAN` (kompensasi 20% tarif 1 hari per mitra + refund sisanya + bebaskan mitra), tulis log | `409 INVALID_STATE_TRANSITION` (sudah `BERLANGSUNG` / `SELESAI` / `DIBATALKAN`) |
| `POST /api/orders/:id/report-sos` | `{ reason }` | `BERLANGSUNG` → `SENGKETA` (simpan `disputeReason`, escrow tertahan), tulis log | `409 INVALID_STATE_TRANSITION` |
| `POST /api/orders/:id/resolve-dispute` | `{ decision: "RELEASE_TO_WORKERS" \| "REFUND_CUSTOMER", note }` | `SENGKETA` → `SELESAI` (cairkan upah) atau `DIBATALKAN` (refund penuh ke pemesan), bebaskan mitra & tutup polis, tulis log | `409 INVALID_STATE_TRANSITION`, `400 VALIDATION_FAILED` |

---

## 6. Dashboard Monitoring (Agregasi Global)

`GET /api/dashboard/summary?categoryId=&status=` memerlukan akun Admin.

- Menghitung agregasi langsung di PostgreSQL menggunakan `groupBy` / `aggregate` terhadap **seluruh baris** yang cocok dengan filter (tidak terpengaruh `page`/`limit` pagination).
- Struktur response:
```json
{
  "data": {
    "totals": {
      "totalOrders": 14,
      "activeEscrowAmount": 1860000,
      "disbursedWagesAmount": 2100000,
      "activeInsurancePolicies": 4,
      "availableWorkersCount": 5,
      "totalWorkersCount": 8
    },
    "byStatus": [
      { "status": "MENUNGGU_MITRA", "count": 3, "escrowAmount": 930000 }
    ],
    "byCategory": [
      {
        "categoryId": "uuid",
        "categoryName": "Staf Operasional UMKM",
        "count": 4,
        "escrowAmount": 1550000
      }
    ],
    "recentLogs": []
  },
  "meta": {
    "timestamp": "2026-12-03T09:00:00.000Z"
  }
}
```
