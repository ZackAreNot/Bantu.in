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

---

## 3. Master Data & Sumber Dropdown (CRUD)

Seluruh dropdown di formulir dan filter frontend **wajib** mengambil data dari endpoint berikut:

### 3.1 Kategori Pekerjaan (`/api/categories`)
- `GET /api/categories?activeOnly=true|false` — daftar kategori & tarif standar (`dailyRate`, `insuranceFeePerDay`, `workerCount`, `orderCount`).
- `POST /api/categories` — buat kategori baru (`name`, `slug`, `description`, `dailyRate`, `insuranceFeePerDay`).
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
- Mengembalikan data lengkap `Order`, relasi `customer`, `category`, daftar `assignments` (beserta info `worker`, status polis asuransi mikro, `payoutAmount`), daftar `activityLogs` urut terbaru, serta daftar `allowedActions` berdasarkan status saat ini.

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
  "durationDays": 2,
  "workersNeeded": 2,
  "actorRole": "CUSTOMER"
}
```
- **Transaksi**: cek KYC & saldo → kurangi `Customer.walletBalance` → simpan `Order` (`MENUNGGU_MITRA`) → tulis `ActivityLog`.
- **Negative Case**: saldo kurang → `400 INSUFFICIENT_BALANCE` (rollback total).

### 4.4 Edit Info Pesanan Terbatas
`PUT /api/orders/:id`
- Hanya diizinkan saat `status === MENUNGGU_MITRA`. Hanya mengubah `title`, `taskScope`, `locationArea`, dan `workDate` (tidak boleh mengubah `status` atau nominal biaya/escrow secara langsung).

---

## 5. Operasi Bisnis Transaksional (Named Actions)

Semua endpoint berikut berjalan dalam `prisma.$transaction`, memvalidasi state machine & batas data di dalam transaksi, dan menulis `ActivityLog`:

| Method & Endpoint | Body Request | Efek Transaksi | Negative Case Utama |
| --- | --- | --- | --- |
| `POST /api/orders/:id/assign` | `{ workerId, actorRole? }` | Buat `OrderAssignment`, set `worker.isAvailable = false`, jika kuota penuh ubah `Order` → `TERKONFIRMASI`, tulis log | `409 QUOTA_FULL`, `409 DUPLICATE_ASSIGNMENT`, `409 WORKER_UNAVAILABLE`, `400 SKILL_MISMATCH`, `400 KYC_REQUIRED` |
| `POST /api/orders/:id/check-in` | `{ actorRole?, note? }` | `TERKONFIRMASI` → `BERLANGSUNG`, set `CHECKED_IN` + `insuranceActive = true` + `insurancePolicyCode` pada tiap assignment, tulis log | `409 INVALID_STATE_TRANSITION` (misal masih `MENUNGGU_MITRA` atau sudah `BERLANGSUNG`) |
| `POST /api/orders/:id/complete` | `{ actorRole?, note? }` | `BERLANGSUNG` → `SELESAI`, cairkan upah ke tiap `Worker.walletBalance`, `completedJobsCount + 1`, `isAvailable = true`, tutup polis, tulis log | `409 INVALID_STATE_TRANSITION` (termasuk **request berulang** saat sudah `SELESAI` atau terblokir `SENGKETA`) |
| `POST /api/orders/:id/cancel` | `{ actorRole?, reason }` | `MENUNGGU_MITRA` → `DIBATALKAN` (refund 100%); `TERKONFIRMASI` → `DIBATALKAN` (kompensasi 20% tarif 1 hari per mitra + refund sisanya + bebaskan mitra), tulis log | `409 INVALID_STATE_TRANSITION` (sudah `BERLANGSUNG` / `SELESAI` / `DIBATALKAN`) |
| `POST /api/orders/:id/report-sos` | `{ actorRole?, reason }` | `BERLANGSUNG` → `SENGKETA` (simpan `disputeReason`, escrow tertahan), tulis log | `409 INVALID_STATE_TRANSITION` |
| `POST /api/orders/:id/resolve-dispute` | `{ decision: "RELEASE_TO_WORKERS" \| "REFUND_CUSTOMER", note, actorRole? }` | `SENGKETA` → `SELESAI` (cairkan upah) atau `DIBATALKAN` (refund penuh ke pemesan), bebaskan mitra & tutup polis, tulis log | `409 INVALID_STATE_TRANSITION`, `400 VALIDATION_FAILED` |

---

## 6. Dashboard Monitoring (Agregasi Global)

`GET /api/dashboard/summary?categoryId=&status=`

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
