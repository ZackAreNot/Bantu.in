# Technical Architecture & System Flow Documentation — bantu.in

> **Proyek:** bantu.in — Platform Job-Matching Instan Harian (1–7 Hari)  
> **Mata Kuliah:** Final Project Pemrograman Web (`ET234305`) · Departemen Teknologi Informasi ITS  
> **Arsitektur:** TypeScript Monorepo (`npm workspaces`) · React SPA + Express REST API + Prisma ORM + Neon PostgreSQL

Dokumen ini menjadi referensi teknis menyeluruh bagi seluruh anggota tim untuk memahami arsitektur sistem, struktur kode backend & frontend, mekanisme keamanan, transaksi basis data atomik, hingga alur lengkap (*end-to-end flow*) setiap proses bisnis.

---

## 1. Gambaran Besar Arsitektur Sistem

**bantu.in** menerapkan arsitektur **3-tier full-stack** dengan pemisahan kontrak tipe bersama (*shared contract*), backend berlapis (*layered architecture*), dan frontend berbasis komponen React yang berkomunikasi murni via **Native Fetch API**.

```mermaid
flowchart LR
    subgraph Client["Frontend SPA (Vite + React 19 + React Router + Tailwind)"]
        PUB["Zona Publik\n(/, /explore, /explore/:id)"]
        AUTHUI["Zona Auth\n(/login, /register)"]
        WS["Ruang Kerja per Peran\n(AppShell: /orders, /orders/new,\n/orders/:id, /wallet, /profile,\n/dashboard, /master)"]
        APICLIENT["api.ts (Native Fetch API)\n+ Bearer Token + auth-context.tsx"]
        PUB --> APICLIENT
        AUTHUI --> APICLIENT
        WS --> APICLIENT
    end

    subgraph Shared["@bantuin/shared (TypeScript Murni)"]
        CONTRACTS["contracts.ts\nEnum, DTO, Error Codes,\nState Machine Map, Pricing Formula"]
    end

    subgraph Server["Backend REST API (Express 5 + TypeScript + Zod)"]
        MW["Global Middleware\nCORS + JSON 1MB + attachAuthUser"]
        ROUTES["Express Routers (7 Resource)\n+ requireAuth / requireRole RBAC"]
        CTRL["Controllers\nValidasi Zod + Ownership Check\n+ Envelope Formatter"]
        DOMAIN["Domain Layer\nlifecycle.ts + order-service.ts\n(prisma.$transaction + FOR UPDATE)"]
        ERR["errorHandler Terpusat\nAppError / Zod / Prisma / SQL Trigger"]
        MW --> ROUTES --> CTRL --> DOMAIN
        ROUTES -.error.-> ERR
        CTRL -.error.-> ERR
        DOMAIN -.error.-> ERR
    end

    subgraph DB["Database (Neon PostgreSQL)"]
        POOL["Pooled URL (-pooler)\nRuntime Query & Transaksi"]
        DIRECT["Direct URL (unpooled)\nPrisma Migrate"]
        TABLES["8 Tabel Relasional\n+ Trigger Validasi Nomor HP"]
        POOL --> TABLES
        DIRECT --> TABLES
    end

    APICLIENT -- "HTTP JSON + Authorization: Bearer" --> MW
    DOMAIN -- "Prisma Client 6" --> POOL
    CTRL -- "Prisma Client 6" --> POOL
    CONTRACTS -.type & logic.-> Client
    CONTRACTS -.type & logic.-> Server
```

### Struktur Monorepo & Aturan Batas Modul

```text
Bantu.in/
├── shared/src/contracts.ts          # Single Source of Truth (tanpa dependency eksternal)
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma            # 8 model PostgreSQL + enum + indeks
│   │   ├── migrations/              # 4 migrasi SQL terkomit (termasuk trigger telepon)
│   │   └── seed.ts                  # Seed idempoten (5 kat, 5 cust, 8 mitra, 14 order, 14 akun)
│   └── src/
│       ├── index.ts                 # Entrypoint local server (guard !process.env.VERCEL)
│       ├── app.ts                   # createApp(): CORS, JSON, attachAuthUser, routers, errorHandler
│       ├── lib/                     # env.ts, prisma.ts, auth.ts, app-error.ts, response.ts, profile-phone.ts
│       ├── middlewares/             # auth.ts, validate.ts, error-handler.ts
│       ├── domain/                  # lifecycle.ts (state machine), order-service.ts (prisma.$transaction)
│       ├── controllers/             # auth, categories, customers, workers, orders, dashboard
│       └── routes/                  # health, auth, categories, customers, workers, orders, dashboard
└── frontend/
    ├── index.html                   # Entrypoint HTML + Google Fonts Figtree + favicon SVG
    ├── public/
    │   ├── brand/                   # Logo vektor resmi Figma (default & inverse)
    │   └── visuals/                 # Foto editorial lokal hero & halaman masuk
    └── src/
        ├── main.tsx & App.tsx       # BrowserRouter, AuthProvider, 12 definisi rute
        ├── lib/                     # api.ts (Fetch wrapper), auth-context.tsx, format.ts
        ├── components/              # brand/, layout/ (PublicLayout, AppShell), jobs/ (JobCard), ui/
        ├── features/                # dashboard/, orders/ (ActionPanel, Timeline), master/ (3 Tab CRUD)
        └── pages/                   # 11 halaman React
```

**Aturan ketergantungan (Dependency Boundaries):**
1. `shared/` murni TypeScript (tidak boleh mengimpor `express`, `@prisma/client`, atau `react`).
2. `backend/src/domain/` terisolasi dari HTTP/Express (tidak mengimpor `Request`/`Response`) sehingga seluruh logika bisnis & transaksi mudah diuji.
3. `backend/src/controllers/` bertanggung jawab mem-parse input dengan Zod, memeriksa kepemilikan resource, memanggil domain/Prisma, lalu membungkus hasil ke envelope `{ data, meta }`.
4. `frontend/` seluruh komunikasi jaringan terpusat melalui `frontend/src/lib/api.ts` (tidak ada `fetch()` tersebar di komponen).

---

## 2. Shared Contract Layer (`@bantuin/shared`)

File [shared/src/contracts.ts](../shared/src/contracts.ts) dikompilasi ke `shared/dist/` dan diimpor oleh backend maupun frontend agar tidak pernah terjadi ketidaksinkronan tipe atau rumus bisnis:

- **Enum & Label Domain:** `ORDER_STATUSES` (6 status), `ASSIGNMENT_STATUSES` (4 status), `CUSTOMER_TYPES` (`INDIVIDUAL`, `UMKM`), `USER_ROLES` (`CUSTOMER`, `WORKER`, `ADMIN`), `ACTOR_ROLES`, `DISPUTE_DECISIONS`, `ORDER_ACTIONS`.
- **State Machine Map:** `ORDER_TRANSITIONS` dan `ALLOWED_ACTIONS_BY_STATUS` dipakai backend (`lifecycle.ts`) dan frontend (`OrderActionPanel`).
- **Katalog Error Code:** `VALIDATION_FAILED`, `UNAUTHORIZED`, `FORBIDDEN`, `INVALID_CREDENTIALS`, `EMAIL_ALREADY_EXISTS`, `KYC_REQUIRED`, `INSUFFICIENT_BALANCE`, `SKILL_MISMATCH`, `NOT_FOUND`, `INVALID_STATE_TRANSITION`, `WORKER_UNAVAILABLE`, `QUOTA_FULL`, `DUPLICATE_ASSIGNMENT`, `RESOURCE_IN_USE`, `INTERNAL_ERROR`.
- **Batasan & Rumus Finansial (Integer Rupiah Bulat — Tanpa Float):**
  - `MIN_ORDER_DAILY_RATE = 20000` (Rp 20.000/hari) dan `MAX_ORDER_DAILY_RATE = 5000000` (Rp 5.000.000/hari).
  - `calculateOrderPricing({ dailyRate, insuranceFeePerDay, durationDays, workersNeeded })`:
    - `wageSubtotal = dailyRate × durationDays × workersNeeded`
    - `insuranceTotal = insuranceFeePerDay × durationDays × workersNeeded`
    - `escrowAmount = wageSubtotal + insuranceTotal`
    - `payoutPerWorker = dailyRate × durationDays` *(upah bersih per mitra tanpa potongan asuransi)*
  - `calculateCancelCompensation({ status, dailyRateSnapshot, escrowAmount, assignedWorkersCount })`:
    - Jika `MENUNGGU_MITRA`: kompensasi `0`, refund `100%` (`escrowAmount`) ke Pemesan.
    - Jika `TERKONFIRMASI`: `compensationPerWorker = Math.floor((dailyRateSnapshot × 20) / 100)`, `totalCompensation = compensationPerWorker × assignedWorkersCount`, `refundToCustomer = escrowAmount - totalCompensation`.
- **Helper Lintas Platform:** `getJakartaDate()` (memastikan validasi tanggal kerja memakai zona waktu `Asia/Jakarta`) dan `normalizeMobilePhone()` (menormalisasi format `+62`/`62`/`08...`).

---

## 3. Arsitektur Database (Neon PostgreSQL + Prisma 6)

### Koneksi Dual URL Neon
- `DATABASE_URL` (endpoint `-pooler` / PgBouncer): dipakai oleh `PrismaClient` saat runtime Express agar efisien menangani koneksi konkuren.
- `DIRECT_URL` (endpoint non-pooler): dipakai oleh `prisma migrate` agar DDL migrasi berjalan stabil tanpa hambatan transaction pooling.

### Skema 8 Tabel Relasional

```mermaid
erDiagram
    User |o--o| Customer : "1:1 opsional (SetNull)"
    User |o--o| Worker : "1:1 opsional (SetNull)"
    Category ||--o{ WorkerCategory : "M:N keahlian (Cascade)"
    Worker ||--o{ WorkerCategory : "M:N keahlian (Cascade)"
    Category ||--o{ Order : "1:N kategori (Restrict)"
    Customer ||--o{ Order : "1:N pemesan (Restrict)"
    Order ||--o{ OrderAssignment : "Induk-Detail (Cascade)"
    Worker ||--o{ OrderAssignment : "M:N penugasan (Restrict)"
    Order ||--o{ ActivityLog : "Induk-Detail audit (Cascade)"
```

| Tabel (`@@map`) | Peran & Kolom Kunci | Integritas & Aturan Hapus |
| --- | --- | --- |
| `users` | Akun login (`email` unique, `passwordHash`, `role`, `customerId` unique, `workerId` unique) | `onDelete: SetNull` ke `Customer`/`Worker` |
| `categories` | Kategori kerja (`slug` unique, `name`, `description`, `insuranceFeePerDay`, `isActive`). Tidak memiliki tarif tetap — upah ditentukan Pemesan per pesanan | `ON DELETE RESTRICT` dari `orders` → gagal hapus (`409 RESOURCE_IN_USE`) bila sudah dipakai |
| `customers` | Profil Pencari Jasa (`type`, `area`, `phone`, `isKycVerified`, `walletBalance` Int) | `ON DELETE RESTRICT` dari `orders`; trigger validasi & keunikan `phone` |
| `workers` | Profil Mitra (`area`, `phone`, `isKycVerified`, `isAvailable`, `completedJobsCount`, `walletBalance` Int) | `ON DELETE RESTRICT` dari `order_assignments`; trigger validasi & keunikan `phone` |
| `worker_categories` | Tabel penghubung **Many-to-Many #1** (`@@id([workerId, categoryId])`) | `ON DELETE CASCADE` dari `workers` & `categories` |
| `orders` | **Tabel Induk** pesanan (`orderCode` unique, `dailyRateSnapshot`, `insuranceFeeSnapshot`, `wageSubtotal`, `insuranceTotal`, `escrowAmount`, `cancelCompensation`, `disputeReason`, `status`) | Composite index `@@index([status, categoryId, createdAt])` |
| `order_assignments` | **Tabel Detail + Many-to-Many #2** (`@@unique([orderId, workerId])`, `status`, `insurancePolicyCode`, `insuranceActive`, `checkedInAt`, `checkedOutAt`, `payoutAmount`) | Mencegah mitra sama ditugaskan 2x (`409 DUPLICATE_ASSIGNMENT`); index `@@index([workerId, status])` |
| `activity_logs` | **Audit Trail Atomik** (`action`, `fromStatus`, `toStatus`, `actorRole`, `note`, `metadata` JSON) | Ditulis di dalam transaksi yang sama pada setiap mutasi status; index `@@index([orderId, createdAt])` |

### Trigger & Advisory Lock PostgreSQL (`validate_profile_phones`)
Migrasi [20261214090000_validate_profile_phones/migration.sql](../backend/prisma/migrations/20261214090000_validate_profile_phones/migration.sql) menerapkan proteksi langsung di level database:
1. Fungsi `normalize_profile_phone(value)` membersihkan spasi/strip/tanda kurung dan menormalisasi awalan `+62`/`62`/`0` ke format `08...` (9–13 digit).
2. Trigger `BEFORE INSERT OR UPDATE OF "phone"` pada `customers` dan `workers` menjalankan `enforce_profile_phone()`:
   - Mengunci nomor hasil normalisasi memakai `pg_advisory_xact_lock(142025, hashtext(normalized))` untuk mencegah *race condition* pendaftaran nomor HP identik secara bersamaan.
   - Memastikan keunikan nomor HP **lintas kedua tabel** (`customers` dan `workers`).
   - Melempar `check_violation` (`profile_phone_format`) atau `unique_violation` (`profile_phone_unique`) yang kemudian diterjemahkan rapi oleh `errorHandler` menjadi HTTP `400`/`409`.

### Riwayat 4 Migrasi Prisma
1. `20261208025202_init_bantuin` — Inisialisasi 7 tabel utama, enum, relasi, dan indeks.
2. `20261213121526_add_user_auth` — Penambahan enum `UserRole` dan tabel `users` (menjadi 8 tabel).
3. `20261214090000_validate_profile_phones` — Trigger normalisasi & keunikan nomor HP lintas profil dengan advisory lock.
4. `20261214103000_remove_category_daily_rate` — Penghapusan kolom `dailyRate` dari `categories` agar upah harian bebas ditentukan Pemesan per pesanan.

---

## 4. Arsitektur Backend Express (`backend/`)

### 4.1 Siklus Request HTTP (`app.ts`)
Setiap request ke `/api/*` melewati pipeline berikut di [backend/src/app.ts](../backend/src/app.ts):
1. **CORS Middleware:** Membaca daftar origin dari `FRONTEND_ORIGIN` (comma-separated, default `http://localhost:5175,http://localhost:5173`), mengizinkan metode `GET, POST, PUT, DELETE, OPTIONS` dan header `Content-Type, Authorization`.
2. **JSON Body Parser:** `express.json({ limit: "1mb" })`.
3. **Global Auth Hydration (`attachAuthUser`):** Mengekstrak header `Authorization: Bearer <token>` bila ada, memverifikasi signature + masa berlaku + `canUseAccount`, lalu memuat ulang data `User` terkini (beserta `customer` atau `worker` + `categories`) dari PostgreSQL ke `req.authUser`.
4. **Resource Routers:** `/api/health`, `/api/auth`, `/api/categories`, `/api/customers`, `/api/workers`, `/api/orders`, `/api/dashboard`.
5. **Fallback & Error Handler:** `notFoundHandler` (`404`) → `errorHandler` (menormalkan semua error ke format `{ error: { code, message, fieldErrors? }, meta: { timestamp } }`).

### 4.2 Sistem Autentikasi, Password Hashing, & Otorisasi (RBAC)

Implementasi di [backend/src/lib/auth.ts](../backend/src/lib/auth.ts), [backend/src/middlewares/auth.ts](../backend/src/middlewares/auth.ts), dan [backend/src/controllers/auth.controller.ts](../backend/src/controllers/auth.controller.ts):

- **Password Hashing (`scrypt`):**
  - `hashPassword()`: menghasilkan random salt 16 byte (`crypto.randomBytes(16).toString("hex")`) unik per user, lalu menghitung kunci 64 byte dengan `crypto.scryptSync(password, salt, 64)` dan menyimpannya dalam format `<salt_hex>:<key_hex>`.
  - `verifyPassword()`: melakukan derivasi ulang dan perbandingan *constant-time* menggunakan `crypto.timingSafeEqual()` untuk mencegah *timing attack*.
  - `serializeAuthUser()` memastikan `passwordHash` **tidak pernah** dikirim dalam response JSON.
- **Session Token (`JWT HS256`):**
  - `signAuthToken()` membentuk JWT 3 segmen (`header.payload.signature`) dengan payload `{ sub, role, iat, exp }` (masa berlaku **7 hari**), ditandatangani HMAC-SHA256 menggunakan `AUTH_SECRET`.
  - Di mode production (`env.production`), server menolak start jika `AUTH_SECRET` kurang dari 32 karakter ([env.ts](../backend/src/lib/env.ts)), dan akun fixture seed (`44444444-...`) otomatis diblokir oleh `canUseAccount()`.
- **Registrasi Aman (`POST /api/auth/register`):**
  - Schema Zod hanya mengizinkan `role: "CUSTOMER" | "WORKER"` (mencegah *privilege escalation* ke `ADMIN`).
  - Berjalan di dalam `prisma.$transaction`: membuat record `Customer` (dengan saldo awal simulasi Rp 1.000.000) atau `Worker` + `WorkerCategory` M:N, lalu membuat record `User` secara atomik.
- **Anti User Enumeration (`POST /api/auth/login`):** Email tidak ditemukan atau kata sandi salah sama-sama mengembalikan `401 INVALID_CREDENTIALS` dengan pesan identik.

#### Matriks Otorisasi Endpoint (RBAC & Ownership)

| Endpoint | Akses Middleware | Validasi Kepemilikan / Aturan Tambahan |
| --- | --- | --- |
| `GET /api/health` | Publik | Cek koneksi Neon (`SELECT 1`) |
| `POST /api/auth/login`, `/register` | Publik | Registrasi hanya `CUSTOMER` / `WORKER` |
| `GET /api/auth/me` | `requireAuth` | Mengembalikan data live user dari DB |
| `GET /api/categories` | Publik | Mendukung `?activeOnly=true` |
| `POST/PUT/DELETE /api/categories` | `ADMIN` | `DELETE` ditolak `409 RESOURCE_IN_USE` bila dipakai pesanan |
| `GET/POST/DELETE /api/customers` | `ADMIN` | `DELETE` ditolak `409` bila punya riwayat pesanan |
| `PUT /api/customers/:id`, `POST /:id/top-up` | `CUSTOMER` \| `ADMIN` | `CUSTOMER` hanya boleh mengubah/top-up milik sendiri; field `isKycVerified` & `walletBalance` dibuang saat `PUT` oleh non-Admin |
| `GET/POST/DELETE /api/workers` | `ADMIN` | `GET` mendukung `?categoryId=&availableOnly=true` (hanya `isAvailable && isKycVerified`) |
| `PUT /api/workers/:id` | `WORKER` \| `ADMIN` | `WORKER` hanya boleh edit profil/ketersediaan/keahlian M:N milik sendiri; tidak bisa ubah `isKycVerified` |
| `GET /api/orders` | Publik | Mendukung `search`, `status`, `categoryId`, `customerId`, `workerId`, `sortBy`, `sortOrder`, `page`, `limit` |
| `GET /api/orders/:id` | Publik *(terfilter)* | Data privat (`assignments`, `activityLogs`, `disputeReason`, `allowedActions`) **hanya** dikirim ke Admin, Pemesan pemilik, atau Mitra yang ditugaskan |
| `POST /api/orders` | `CUSTOMER` \| `ADMIN` | `CUSTOMER` otomatis dipaksa `customerId = authUser.customerId`; validasi `dailyRate` Rp 20.000–Rp 5.000.000 & `workDate >= hari ini (WIB)` |
| `PUT /api/orders/:id` | `CUSTOMER` \| `ADMIN` | Hanya saat `MENUNGGU_MITRA`; `CUSTOMER` harus pemilik pesanan |
| `POST /api/orders/:id/assign` | `WORKER` \| `ADMIN` | `WORKER` otomatis dipaksa `workerId = authUser.workerId` (hanya mengambil untuk diri sendiri) |
| `POST /api/orders/:id/check-in` | `WORKER` \| `ADMIN` | `WORKER` harus tercatat pada penugasan aktif pesanan tersebut |
| `POST /api/orders/:id/complete` | `CUSTOMER` \| `ADMIN` | `CUSTOMER` harus pemilik pesanan |
| `POST /api/orders/:id/cancel` | `CUSTOMER` \| `ADMIN` | `CUSTOMER` harus pemilik pesanan |
| `POST /api/orders/:id/report-sos` | `requireAuth` | `CUSTOMER` pemilik, `WORKER` yang ditugaskan, atau `ADMIN` |
| `POST /api/orders/:id/resolve-dispute` | `ADMIN` | Khusus Admin / Mediator |
| `GET /api/dashboard/summary` | `ADMIN` | Agregasi global PostgreSQL atas seluruh data terfilter |

### 4.3 State Machine & Transaksi Atomik (`domain/`)

Seluruh perpindahan status pesanan **wajib** melalui endpoint operasi bernama dan melewati `assertOrderTransition(from, to)` di [backend/src/domain/lifecycle.ts](../backend/src/domain/lifecycle.ts).

```mermaid
stateDiagram-v2
    [*] --> MENUNGGU_MITRA : POST /orders\n[Cek KYC & Saldo, Potong ke Escrow]

    MENUNGGU_MITRA --> MENUNGGU_MITRA : POST /assign\n[Kuota belum penuh]
    MENUNGGU_MITRA --> TERKONFIRMASI : POST /assign\n[Kuota pekerja terpenuhi]
    MENUNGGU_MITRA --> DIBATALKAN : POST /cancel\n[Refund 100% Escrow ke Pemesan]

    TERKONFIRMASI --> BERLANGSUNG : POST /check-in\n[Terbitkan & Aktifkan Polis Mikro]
    TERKONFIRMASI --> DIBATALKAN : POST /cancel\n[Kompensasi 20% ke Mitra + Sisa Refund]

    BERLANGSUNG --> SELESAI : POST /complete\n[Cairkan Upah ke Mitra, Nonaktifkan Polis,\nBebaskan Status Mitra]
    BERLANGSUNG --> SENGKETA : POST /report-sos\n[Tahan Dana Escrow untuk Mediasi]

    SENGKETA --> SELESAI : POST /resolve-dispute\n[RELEASE_TO_WORKERS]
    SENGKETA --> DIBATALKAN : POST /resolve-dispute\n[REFUND_CUSTOMER]

    SELESAI --> [*]
    DIBATALKAN --> [*]
```

#### Pola Keamanan Konkurensi di [backend/src/domain/order-service.ts](../backend/src/domain/order-service.ts)
Setiap operasi mutasi berjalan di dalam `prisma.$transaction(async (tx) => { ... })` dengan 4 lapisan pengaman:
1. **Row-Level Locking (`lockOrder`):** Mengeksekusi `SELECT "id" FROM "orders" WHERE "id" = ${orderId} FOR UPDATE` sehingga dua request paralel pada pesanan yang sama diproses secara serial di PostgreSQL (mencegah *double assign* melewati kuota atau *double payout*).
2. **Conditional Atomic Update (`updateMany`):**
   - Pemotongan saldo saat buat pesanan memakai `where: { id, isKycVerified: true, walletBalance: { gte: escrowAmount } }` → mustahil saldo menjadi minus.
   - Pengambilan tugas oleh Mitra mengunci ketersediaan memakai `updateMany({ where: { id: workerId, isAvailable: true, isKycVerified: true }, data: { isAvailable: false } })` → satu mitra tidak mungkin ganda mengambil 2 tugas berbeda di milidetik yang sama.
3. **Validasi 3 Aturan Bisnis Backend:**
   - **KYC & Saldo Escrow:** Wajib `isKycVerified === true` (Pemesan & Mitra) dan `walletBalance >= escrowAmount`.
   - **Keahlian M:N & Kuota:** Mitra wajib memiliki record di `worker_categories` sesuai `order.categoryId`, berstatus `isAvailable === true`, belum terdaftar di pesanan sama, dan kuota `< workersNeeded`.
   - **Perlindungan Finansial & Audit:** Polis mikro (`POL-<orderCode>-01`) otomatis aktif saat check-in dan nonaktif saat selesai/batal; pembatalan sepihak di `TERKONFIRMASI` otomatis membayar 20% upah harian ke tiap mitra; setiap aksi selalu menulis 1 baris `ActivityLog` di transaksi yang sama.
4. **Rollback Otomatis:** Jika salah satu validasi gagal dan melempar `AppError`, Prisma membatalkan seluruh perubahan SQL di dalam transaksi tersebut.

### 4.4 Agregasi Dashboard Global (`dashboard.controller.ts`)
Endpoint `GET /api/dashboard/summary` menjalankan **10 query paralel** (`Promise.all`) langsung di PostgreSQL (tidak menghitung dari array hasil pagination):
- `totalOrders` (`count`)
- `activeEscrowAmount` (`aggregate _sum` untuk status `MENUNGGU_MITRA`, `TERKONFIRMASI`, `BERLANGSUNG`, `SENGKETA`)
- `disbursedWagesAmount` (`orderAssignment.aggregate _sum payoutAmount`)
- `activeInsurancePolicies` (`orderAssignment.count` di mana `insuranceActive: true`)
- `availableWorkersCount` (`worker.count` di mana `isAvailable: true` **dan** `isKycVerified: true`) & `totalWorkersCount`
- `byStatus` (`order.groupBy status`) & `byCategory` (`order.groupBy categoryId`)
- `recentLogs` (8 `ActivityLog` terbaru lintas pesanan).

### 4.5 Error Handling Terpusat (`error-handler.ts`)
Semua pengecualian ditangkap di [backend/src/middlewares/error-handler.ts](../backend/src/middlewares/error-handler.ts) tanpa membocorkan stack trace atau SQL mentah:
- `AppError` → status & `error.code` domain persis (`400`/`401`/`403`/`404`/`409`).
- `ZodError` → `400 VALIDATION_FAILED` + `fieldErrors` per nama field.
- Prisma `P2002` → `409 DUPLICATE_ASSIGNMENT` (duplikat `orderId+workerId`) atau `409 RESOURCE_IN_USE`.
- Prisma `P2003` & PostgreSQL SQLSTATE `23001` (`ON DELETE RESTRICT`) → `409 RESOURCE_IN_USE`.
- Trigger PostgreSQL `profile_phone_format` / `profile_phone_unique` → pesan validasi telepon yang jelas ke user.

---

## 5. Arsitektur Frontend React (`frontend/`)

### 5.1 Peta Rute & Layout (`App.tsx`)
Aplikasi dibagi menjadi **3 zona rute** yang jelas ([frontend/src/App.tsx](../frontend/src/App.tsx)):

| Zona | Layout | Rute | Akses | Fungsi Utama |
| --- | --- | --- | --- | --- |
| **Publik** | `PublicLayout` (header frosted + footer `#143d24`) | `/` | Semua | Landing page, pencarian hero ke `/explore`, daftar kategori aktif dari DB, area Surabaya, alur kerja |
| **Publik** | `PublicLayout` | `/explore` | Semua | Portal pencarian pekerjaan 2 kolom (sticky filter rail kiri + `JobCard` kanan + pagination URL) |
| **Publik** | `PublicLayout` | `/explore/:id` | Semua | Detail lowongan publik + kartu aksi kontekstual (Guest: ajakan login; Mitra: 1-klik **Ambil Pekerjaan Ini**; Pemesan/Admin: tautan ke ruang kerja) |
| **Auth** | Tanpa sidebar | `/login`, `/register` | Guest | Form masuk email/sandi & form registrasi pilih peran (`CUSTOMER`/`WORKER` + keahlian M:N) |
| **Workspace** | `AppShell` (guard login + sidebar per peran + topbar saldo & logout) | `/orders` | Login | Terfilter otomatis: *Pesanan saya* (`customerId`), *Tugas saya* (`workerId`), atau *Semua pesanan* (Admin) |
| **Workspace** | `AppShell` | `/orders/new` | `CUSTOMER`, `ADMIN` | Formulir buat pesanan + input **upah harian bebas (min. Rp 20.000)** + kalkulator escrow live |
| **Workspace** | `AppShell` | `/orders/:id` | Login | Detail operasional lengkap, rincian escrow, daftar mitra & nomor polis, `OrderActionPanel` sesuai peran, & `OrderActivityTimeline` |
| **Workspace** | `AppShell` | `/wallet` | `CUSTOMER` | Saldo escrow live, badge KYC, & simulasi top-up cepat/kustom |
| **Workspace** | `AppShell` | `/profile` | `WORKER` | Dompet upah cair, jumlah pekerjaan selesai, toggle ketersediaan, & editor keahlian M:N |
| **Workspace** | `AppShell` | `/dashboard` | `ADMIN` | Dashboard monitoring global + filter kategori/status + auto-refresh tiap 15 detik (`setInterval` + pause saat tab tidak aktif) |
| **Workspace** | `AppShell` | `/master` | `ADMIN` | CRUD 3 tab: Kategori & Asuransi (`CategoriesTab`), Pemesan + Top-up (`CustomersTab`), Mitra & Keahlian M:N (`WorkersTab`) |

### 5.2 Komunikasi API & Manajemen Sesi
- **[frontend/src/lib/api.ts](../frontend/src/lib/api.ts):**
  - Menggunakan **Native Fetch API** (`fetch`) dengan `API_BASE_URL` (`VITE_API_BASE_URL` atau `http://localhost:3001/api` di dev, `/api` di production).
  - Otomatis menyisipkan `Authorization: Bearer <token>` dari `localStorage` (`bantuin_auth_token`).
  - Mengubah response error HTTP menjadi `ApiClientError(status, code, message, fieldErrors)` agar dapat dirender seragam oleh komponen `<ErrorAlert />`.
- **[frontend/src/lib/auth-context.tsx](../frontend/src/lib/auth-context.tsx):**
  - Saat aplikasi dimuat, jika token tersimpan di `localStorage`, otomatis memanggil `GET /api/auth/me` untuk menyinkronkan profil & saldo terbaru; jika `401`, token usang dibersihkan otomatis.
  - Menyediakan `refreshUser()` yang dipanggil setiap kali Pemesan/Mitra melakukan transaksi (buat pesanan, top-up, selesaikan pesanan, ubah profil) sehingga angka saldo di topbar & sidebar selalu akurat secara instan.
- **State Sinkronisasi URL (`useSearchParams`):**
  - Halaman `/explore` dan `/orders` menyimpan `search` (dengan debounce ~320–350ms), `status`, `categoryId`, `sortBy`, `sortOrder`, `page`, dan `limit` di query URL sehingga tautan bisa di-refresh atau dibagikan tanpa kehilangan state filter.
- **4 Kondisi UI Wajib di Setiap Halaman Data:**
  1. *Loading State:* `CardSkeleton` / `TableSkeleton` / shimmer card.
  2. *Empty State:* komponen `<EmptyState />` dengan tombol aksi lanjutan (Reset filter / Buat pesanan / Cari pekerjaan).
  3. *Error & API Validation State:* komponen `<ErrorAlert />` yang menampilkan `error.message`, rincian `fieldErrors`, dan tombol *Coba lagi*.
  4. *Submitting State:* tombol aksi dinonaktifkan (`disabled={submitting}`) saat mutasi berlangsung.

### 5.3 Identitas Visual & Aset Brand
- Palet **Rintara Light**: kanvas `#F6F8F6`, kartu `#FFFFFF`, aksen primer Forest `#1C7C54` / `#176646`, footer Deep Pine `#143D24`, highlight Chalk `#DEF4C6` & Mint `#73E2A7`, destruktif `#B42318`, tipografi `Figtree` dengan `tabular-nums` untuk seluruh nominal Rupiah & angka metrik.
- **Logo Vektor Resmi (`BantuinLogo.tsx`):** Memakai aset SVG lokal dari desain Figma di `frontend/public/brand/`:
  - `tone="default"` (latar terang): `bantuin-mark.svg` + `bantuin-wordmark.svg`.
  - `tone="inverse"` (footer `#143d24`): `bantuin-mark-inverse.svg` + `bantuin-wordmark-inverse.svg` (putih + chalk + mint).
  - Favicon tab browser: `/brand/bantuin-mark.svg` di `frontend/index.html`.

---

## 6. End-to-End Business Flows Lengkap

### Flow 1 — Autentikasi (Register & Login + Proteksi Route)

```mermaid
sequenceDiagram
    actor U as Pengguna (Browser)
    participant FE as React (Register/Login + AuthContext)
    participant API as Express (/api/auth)
    participant DB as Neon PostgreSQL

    U->>FE: Isi form daftar (CUSTOMER / WORKER + keahlian M:N)
    FE->>API: POST /api/auth/register
    API->>API: Validasi Zod (role != ADMIN, email, password >= 6, HP)
    API->>DB: prisma.$transaction: buat Customer/Worker (+ trigger HP) + User (scrypt hash)
    DB-->>API: User + relasi tersimpan
    API-->>FE: 201 { token (JWT HS256), user }
    FE->>FE: Simpan token di localStorage, setUser(user)
    FE->>U: Redirect ke beranda peran (/orders, /explore, atau /dashboard)

    Note over U,DB: Kunjungan berikutnya ke halaman terproteksi (/orders, /wallet, dll.)
    U->>FE: Buka /orders
    FE->>API: GET /api/auth/me (Header Authorization: Bearer)
    API->>API: verifyAuthToken (HMAC-SHA256 + exp + timingSafeEqual)
    API->>DB: Query ulang User + saldo/profil terbaru
    DB-->>API: AuthUserDto
    API-->>FE: 200 { data: user }
    FE->>U: Render AppShell sesuai role
```

### Flow 2 — Golden Path Dua Sisi (Buat Pesanan → Ambil Tugas → Check-in → Selesai & Cair)

```mermaid
sequenceDiagram
    actor C as Pencari Jasa (CUSTOMER)
    actor W as Mitra Pekerja (WORKER)
    participant FE as Frontend SPA
    participant API as Express + order-service.ts
    participant DB as Neon PostgreSQL

    Note over C,DB: Tahap 1 — Pemesan membuat pesanan dengan upah harian bebas
    C->>FE: Buka /orders/new, pilih kategori, input upah (min Rp 20rb), durasi 1–7 hr, kuota
    FE->>API: POST /api/orders (Bearer CUSTOMER)
    API->>DB: [TX] Cek KYC, hitung escrow, debit saldo kondisional (updateMany), insert Order + ActivityLog
    DB-->>API: Order (MENUNGGU_MITRA)
    API-->>FE: 201 OrderDetailDto
    FE->>FE: refreshUser() -> saldo Pemesan berkurang langsung di header

    Note over W,DB: Tahap 2 — Mitra menemukan lowongan di portal publik & mengambil tugas
    W->>FE: Buka /explore -> klik JobCard -> /explore/:id -> klik "Ambil Pekerjaan Ini"
    FE->>API: POST /api/orders/:id/assign (Bearer WORKER)
    API->>DB: [TX + FOR UPDATE] Cek KYC, cek skill M:N, kunci Worker isAvailable=false, insert OrderAssignment
    API->>DB: [TX] Jika kuota penuh -> ubah status jadi TERKONFIRMASI + tulis ActivityLog
    DB-->>API: Order (TERKONFIRMASI)
    API-->>FE: 200 OrderDetailDto

    Note over W,DB: Tahap 3 — Mitra tiba di lokasi & Check-in (Aktifkan Asuransi Mikro)
    W->>FE: Buka /orders/:id -> klik "Check-in & Aktifkan Polis"
    FE->>API: POST /api/orders/:id/check-in (Bearer WORKER)
    API->>DB: [TX + FOR UPDATE] assertOrderTransition(TERKONFIRMASI -> BERLANGSUNG)
    API->>DB: [TX] Terbitkan POL-BNT-..., insuranceActive=true, status=BERLANGSUNG + ActivityLog
    DB-->>API: Order (BERLANGSUNG)

    Note over C,DB: Tahap 4 — Pemesan konfirmasi selesai & cairkan upah
    C->>FE: Buka /orders/:id -> klik "Check-out & Selesaikan Pesanan"
    FE->>API: POST /api/orders/:id/complete (Bearer CUSTOMER)
    API->>DB: [TX + FOR UPDATE] assertOrderTransition(BERLANGSUNG -> SELESAI)
    API->>DB: [TX] Tambah walletBalance tiap Mitra (+dailyRate × durationDays), completedJobsCount +1, isAvailable=true, nonaktifkan polis + ActivityLog
    DB-->>API: Order (SELESAI)
    API-->>FE: 200 OrderDetailDto (dompet Mitra otomatis bertambah)
```

### Flow 3 — Percabangan Pembatalan (`POST /api/orders/:id/cancel`)
1. **Dibatalkan saat `MENUNGGU_MITRA`** (kuota belum penuh):
   - Transaksi `FOR UPDATE` mengubah status → `DIBATALKAN`.
   - Jika sudah ada mitra sebagian yang ter-assign, status penugasan mereka diubah ke `CANCELLED` dan `Worker.isAvailable` dikembalikan ke `true`.
   - **Refund 100%** `escrowAmount` dikembalikan ke `Customer.walletBalance` + catat `ActivityLog`.
2. **Dibatalkan sepihak saat `TERKONFIRMASI`** (kuota sudah penuh):
   - Sistem menghitung kompensasi ongkos jalan: `20% × dailyRateSnapshot` per mitra yang sudah ditugaskan.
   - Setiap mitra menerima kompensasi ke `Worker.walletBalance`, `payoutAmount` dicatat di `OrderAssignment`, status penugasan → `CANCELLED`, dan `Worker.isAvailable = true`.
   - Sisa dana (`escrowAmount - totalCompensation`) di-refund ke `Customer.walletBalance`, `cancelCompensation` disimpan di `Order`, status → `DIBATALKAN` + catat `ActivityLog`.

### Flow 4 — Percabangan Laporan SOS & Mediasi Sengketa
1. Saat pesanan `BERLANGSUNG`, Pemesan pemilik atau Mitra tertugaskan mengirim alasan kendala (min. 5 karakter) via `POST /api/orders/:id/report-sos`.
2. Transaksi mengubah status → `SENGKETA`, menyimpan `disputeReason`, dan **menahan dana escrow** (tombol *Complete* otomatis terkunci karena bukan transisi legal dari `SENGKETA`).
3. **Admin / Mediator** membuka menu **Mediasi SOS** (`/orders?status=SENGKETA`), meninjau kronologi di `ActivityLog`, lalu memanggil `POST /api/orders/:id/resolve-dispute` dengan salah satu keputusan:
   - `RELEASE_TO_WORKERS` → status menjadi `SELESAI`, upah cair penuh ke dompet tiap mitra, polis nonaktif, mitra kembali tersedia.
   - `REFUND_CUSTOMER` → status menjadi `DIBATALKAN`, escrow penuh dikembalikan ke dompet Pemesan, polis nonaktif, mitra kembali tersedia.

### Flow 5 — Skenario Negative Cases & Mekanisme Rollback

| Skenario Uji | Request / Aksi | Respons Backend | Dampak Database |
| --- | --- | --- | --- |
| **Saldo Tidak Cukup** | `dedi@bantu.in` (saldo Rp 80rb) buat pesanan escrow > Rp 80rb | `400 INSUFFICIENT_BALANCE` | **Rollback total:** saldo tetap Rp 80rb, order tidak tersimpan |
| **Belum Verifikasi KYC** | `tokobaru@bantu.in` buat pesanan atau `rizal@bantu.in` ambil tugas | `400 KYC_REQUIRED` | **Rollback total:** saldo & penugasan tidak berubah |
| **Upah Di Bawah Minimal** | Kirim `dailyRate: 15000` (< Rp 20.000) | `400 VALIDATION_FAILED` (`fieldErrors.dailyRate`) | Ditolak Zod sebelum menyentuh transaksi DB |
| **Keahlian Tidak Cocok** | Mitra ART mencoba ambil pesanan kategori Tukang | `400 SKILL_MISMATCH` | Penugasan ditolak, status mitra tetap tersedia |
| **Transisi Status Ilegal** | `POST /check-in` saat `MENUNGGU_MITRA` atau `POST /complete` saat `SENGKETA` | `409 INVALID_STATE_TRANSITION` | Status & saldo tidak berubah |
| **Request Ganda (*Double Submit*)** | Kirim `POST /complete` 2x bersamaan atau ulang pada pesanan `SELESAI` | `409 INVALID_STATE_TRANSITION` | Row lock `FOR UPDATE` memastikan upah mitra hanya cair **tepat 1 kali** |
| **Pelanggaran Hak Peran / Kepemilikan** | Mitra coba `POST /orders` atau `POST /resolve-dispute`; Pemesan coba top-up dompet orang lain | `403 FORBIDDEN` | Ditolak sebelum eksekusi mutasi |
| **Hapus Master Masih Terpakai** | Admin hapus kategori/pemesan/mitra yang punya riwayat pesanan | `409 RESOURCE_IN_USE` | Dijaga cek `_count` proaktif & `ON DELETE RESTRICT` |

---

## 7. Lingkungan Eksekusi (Localhost & Vercel Production)

- **Localhost Development:**
  - `npm run dev` menjalankan 3 proses paralel lewat `concurrently`: `@bantuin/shared` (`tsc --watch`), Backend Express (`tsx watch` di `http://localhost:3001/api`), dan Frontend Vite (`http://localhost:5175`).
  - Dapat juga dijalankan terpisah dengan `npm run dev:backend` dan `npm run dev:frontend`.
- **Production Multi-Service (`vercel.json`):**
  - Menggunakan Vercel Native Services: service `frontend` (Vite static bundle `frontend/dist`) dan service `backend` (Express ESM serverless entrypoint `backend/dist/app.js` dengan `binaryTargets = ["native", "rhel-openssl-3.0.x"]` untuk Prisma Linux).
  - Route `/api/*` di-rewrite langsung ke service Express backend, sementara seluruh rute SPA lain diarahkan ke `index.html`.
