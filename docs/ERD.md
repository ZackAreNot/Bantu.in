# Entity Relationship Diagram & Database Design — bantu.in

> **Database:** Neon PostgreSQL (Serverless Cloud PostgreSQL)  
> **ORM & Migrasi:** Prisma 6 ([schema.prisma](file:///home/zaki/Kuliah/PemWeb/FP/Bantu.in/backend/prisma/schema.prisma))  
> **Jumlah Tabel:** 8 tabel relasional + 5 tipe `ENUM` + 1 PostgreSQL Trigger (syarat Brief: minimal 4 tabel)

---

## 1. Entity Relationship Diagram (Mermaid)

```mermaid
erDiagram
    User |o--o| Customer : "1:1 opsional (akun pemesan)"
    User |o--o| Worker : "1:1 opsional (akun mitra)"
    Category ||--o{ WorkerCategory : "1:N ke pivot keahlian"
    Worker ||--o{ WorkerCategory : "1:N ke pivot keahlian"
    Category ||--o{ Order : "1:N mengkategorikan"
    Customer ||--o{ Order : "1:N memesan"
    Order ||--o{ OrderAssignment : "1:N induk-detail penugasan"
    Worker ||--o{ OrderAssignment : "1:N dikerjakan mitra"
    Order ||--o{ ActivityLog : "1:N jejak audit"

    User {
        uuid id PK
        string email UK
        string passwordHash
        string name
        enum role "CUSTOMER | WORKER | ADMIN"
        uuid customerId FK, UK "nullable"
        uuid workerId FK, UK "nullable"
        datetime createdAt
        datetime updatedAt
    }

    Category {
        uuid id PK
        string slug UK
        string name
        string description
        int insuranceFeePerDay
        boolean isActive
        datetime createdAt
        datetime updatedAt
    }

    Customer {
        uuid id PK
        string name
        enum type "INDIVIDUAL | UMKM"
        string area
        string phone "dinormalisasi & unik lintas tabel via trigger"
        boolean isKycVerified
        int walletBalance
        datetime createdAt
        datetime updatedAt
    }

    Worker {
        uuid id PK
        string name
        string area
        string phone "dinormalisasi & unik lintas tabel via trigger"
        boolean isKycVerified
        boolean isAvailable
        int completedJobsCount
        int walletBalance
        datetime createdAt
        datetime updatedAt
    }

    WorkerCategory {
        uuid workerId PK, FK
        uuid categoryId PK, FK
        datetime createdAt
    }

    Order {
        uuid id PK
        string orderCode UK
        uuid customerId FK
        uuid categoryId FK
        string title
        string taskScope
        string locationArea
        datetime workDate
        int durationDays
        int workersNeeded
        int dailyRateSnapshot
        int insuranceFeeSnapshot
        int wageSubtotal
        int insuranceTotal
        int escrowAmount
        int cancelCompensation
        string disputeReason "nullable"
        enum status
        datetime createdAt
        datetime updatedAt
    }

    OrderAssignment {
        uuid id PK
        uuid orderId FK, UK "composite UK (orderId, workerId)"
        uuid workerId FK, UK "composite UK (orderId, workerId)"
        enum status "ASSIGNED | CHECKED_IN | CHECKED_OUT | CANCELLED"
        string insurancePolicyCode "nullable"
        boolean insuranceActive
        datetime checkedInAt "nullable"
        datetime checkedOutAt "nullable"
        int payoutAmount
        datetime createdAt
        datetime updatedAt
    }

    ActivityLog {
        uuid id PK
        uuid orderId FK
        string action
        enum fromStatus "nullable"
        enum toStatus "nullable"
        enum actorRole "CUSTOMER | WORKER | ADMIN | SYSTEM"
        string note
        json metadata "nullable"
        datetime createdAt
    }
```

---

## 2. Alasan Pemilihan Setiap Jenis Relasi (1:1, 1:N, dan M:N)

Setiap relasi di basis data **bantu.in** dirancang berdasarkan realitas proses bisnis *on-demand job matching* dan prinsip normalisasi relasional—bukan sekadar menambah tabel.

### A. Mengapa Memakai Many-to-Many (M:N) #1: `Worker` ↔ `Category` via `worker_categories`?

- **Realitas bisnis:** Satu Mitra Pekerja bisa memiliki **lebih dari satu keahlian** sekaligus (misalnya *Siti Aminah* bisa mengerjakan *ART Harian* sekaligus *Petugas Kebersihan*), sementara satu Kategori Pekerjaan dimiliki oleh **banyak Mitra**.
- **Kenapa tidak disimpan langsung di kolom `workers` (misal kolom teks `"ART, Kebersihan"` atau JSON array)?**
  1. **Melanggar Normalisasi 1NF (*First Normal Form*):** Setiap sel tabel relasional wajib bernilai atomik (1 nilai tunggal), bukan daftar yang digabung string/array.
  2. **Tidak ada integritas `Foreign Key`:** Jika disimpan sebagai string/array, PostgreSQL tidak dapat menjamin ID kategori tersebut benar-benar ada di tabel `categories`, sehingga mudah terjadi data yatim (*orphan data*).
  3. **Query validasi & filter lambat dan rawan salah:** Saat Mitra mengambil pesanan (`POST /api/orders/:id/assign`), backend harus memvalidasi aturan bisnis `SKILL_MISMATCH` (apakah Mitra memiliki keahlian sesuai `order.categoryId`). Dengan tabel penghubung `worker_categories`, pengecekan cukup berupa lookup indeks tepat pada pasangan `(workerId, categoryId)`.
- **Solusi relasional:** Dipecah menjadi dua relasi `1:N` menuju tabel penghubung **`worker_categories`**.

### B. Mengapa Memakai Many-to-Many (M:N) #2 sekaligus Induk–Detail (1:N): `Order` ↔ `Worker` via `order_assignments`?

- **Realitas bisnis:**
  1. Satu pesanan UMKM/pindahan dapat membutuhkan **lebih dari satu pekerja sekaligus** (`workersNeeded` antara `1` sampai `10` orang).
  2. Sebaliknya, satu Mitra akan mengerjakan **banyak pesanan berbeda** dari waktu ke waktu.
- **Kenapa tidak cukup menambahkan kolom `workerId` di tabel `orders`?**
  - Jika `orders` hanya punya satu `workerId`, sistem langsung gagal menangani pesanan multi-pekerja (misal *butuh 3 tenaga angkut pindahan*).
- **Kenapa `order_assignments` sekaligus menjadi tabel Induk–Detail (1:N) dari `orders`?**
  - Setiap pasangan `(Order, Worker)` memiliki **atribut transaksi miliknya sendiri** yang tidak bisa ditaruh di `orders` maupun di `workers` (jika dipaksakan akan melanggar **2NF/3NF**):
    - `status` penugasan per individu (`ASSIGNED`, `CHECKED_IN`, `CHECKED_OUT`, `CANCELLED`),
    - `insurancePolicyCode` unik per pekerja (misal `POL-BNT-2026-0001-01`, `-02`),
    - `insuranceActive`, `checkedInAt`, `checkedOutAt`,
    - `payoutAmount` (nominal upah atau kompensasi 20% yang dicairkan khusus ke mitra tersebut).

### C. Mengapa Memakai One-to-One Opsional (`1:0..1`): `User` ↔ `Customer` dan `User` ↔ `Worker`?

- **Pemisahan tanggung jawab (*Separation of Concerns*):**
  - Tabel **`users`** khusus menyimpan kredensial autentikasi (`email`, `passwordHash`, `role`).
  - Tabel **`customers`** khusus menyimpan atribut bisnis pencari jasa (`type` INDIVIDUAL/UMKM, `isKycVerified`, `walletBalance`).
  - Tabel **`workers`** khusus menyimpan atribut operasional mitra (`isAvailable`, `completedJobsCount`, `isKycVerified`, `walletBalance`).
- **Kenapa opsional (`nullable` / `0..1`)?**
  - Akun dengan `role = ADMIN` tidak memiliki profil `Customer` maupun `Worker`, sehingga `customerId` dan `workerId` keduanya bernilai `NULL`.
  - Akun `CUSTOMER` hanya mengisi `customerId` (`workerId = NULL`), sedangkan akun `WORKER` hanya mengisi `workerId` (`customerId = NULL`).
  - Selain itu, profil `Customer`/`Worker` yang dibuat lewat panel Master Data Admin tetap sah berada di database meskipun belum ditautkan ke akun login.

### D. Mengapa Memakai One-to-Many (`1:N`) pada Relasi Lainnya?

| Relasi | Kardinalitas | Alasan Bisnis |
| --- | --- | --- |
| `Customer` → `Order` | `1 : N` | 1 Pemesan dapat membuat banyak pesanan dari waktu ke waktu, tetapi 1 pesanan selalu dimiliki tepat oleh 1 Pemesan (`customerId` wajib terisi). |
| `Category` → `Order` | `1 : N` | 1 Kategori menaungi banyak pesanan, sedangkan 1 pesanan merujuk ke tepat 1 Kategori utama agar validasi keahlian Mitra & premi asuransi tegas. |
| `Order` → `ActivityLog` | `1 : N` (Induk–Detail) | 1 Pesanan mengalami banyak peristiwa berurutan (`ORDER_CREATED` → `WORKER_ASSIGNED` → `CHECKED_IN` → `ORDER_COMPLETED`). Menyimpannya di tabel terpisah membentuk *immutable audit trail* (jejak audit kronologis yang tidak saling menimpa). |

---

## 3. Penjelasan Rinci Kunci (`PK`, `FK`, `UK`) & Constraint Database

Bagian ini menjelaskan **apa fungsi masing-masing kunci** dan **mengapa wajib dipasang di level database PostgreSQL** (bukan hanya dicek di kode aplikasi).

### A. Mengapa Semua Primary Key (`PK`) Menggunakan `UUID` (Bukan Auto-Increment Integer)?

Kecuali `worker_categories` (yang memakai *Composite PK*), seluruh tabel menggunakan `id String @id @default(uuid())` (UUID v4):
1. **Keamanan anti *ID Enumeration*:** URL seperti `/orders/22222222-...` tidak bisa ditebak secara berurutan (`/orders/1`, `/orders/2`, `/orders/3`) untuk mengintip data orang lain atau menebak volume transaksi platform.
2. **Konsisten & aman untuk Cloud Database:** Tidak bergantung pada sequence counter global saat migrasi/seed ulang data deterministik.

### B. Mengapa `worker_categories` Memakai Composite Primary Key (`PK, FK`)?

- `@@id([workerId, categoryId])` menjadikan gabungan `workerId` + `categoryId` sekaligus sebagai **Primary Key**.
- **Alasannya:** Tabel pivot murni tidak membutuhkan kolom `id` tambahan (surrogate key) karena identitas unik barisnya memang pasangan Mitra–Kategori itu sendiri. Selain lebih hemat ruang dan indeks, Composite PK ini **secara otomatis mencegah 1 Mitra memiliki 2 baris keahlian yang sama** di level database.

### C. Daftar Lengkap Unique Key (`UK`) & Mengapa Wajib Unik

| Tabel | Kolom `UK` | Jenis | Alasan Bisnis & Risiko Jika Tidak Ada `UK` |
| --- | --- | --- | --- |
| `users` | `email` | Single `UK` | Identitas login unik. Tanpa `UK`, dua pengguna bisa mendaftar dengan email yang sama sehingga proses login menjadi ambigu. |
| `users` | `customerId` | Single `UK` (nullable) | **Penegak relasi `1:1`** antara `User` dan `Customer`. Di SQL, `FK` saja berarti `1:N`; menambahkan `UK` pada `FK` memastikan **1 profil/dompet Pemesan hanya bisa dimiliki paling banyak 1 akun login**. (PostgreSQL mengizinkan banyak nilai `NULL`, sehingga akun `ADMIN` dan `WORKER` tidak bentrok.) |
| `users` | `workerId` | Single `UK` (nullable) | **Penegak relasi `1:1`** antara `User` dan `Worker`. Mencegah dua akun login berbeda mengakses dompet upah & profil Mitra yang sama. |
| `categories` | `slug` | Single `UK` | Identifier kategori yang stabil untuk URL/mapping ikon frontend (mis. `art-harian`). Mencegah duplikasi kategori identik. |
| `orders` | `orderCode` | Single `UK` | Kode transaksi ramah manusia (`BNT-2026-0001`) yang tampil di tabel, detail pesanan, dan format nomor polis asuransi. Wajib unik agar tidak membingungkan saat mediasi/dukungan. |
| `order_assignments` | `(orderId, workerId)` | Composite `UK` | **Pengaman anti *double-assign* di level database.** Mencegah 1 Mitra yang sama ditugaskan dua kali pada 1 pesanan meskipun terjadi dua request paralel (*race condition*). |

### D. Daftar Lengkap Foreign Key (`FK`) & Alasan Perilaku `ON DELETE`

Setiap `FK` menjamin **integritas referensial** (*referential integrity*): baris anak tidak boleh menunjuk ke ID induk yang tidak ada di database.

| Tabel Asal | Kolom `FK` | Merujuk Ke (`PK`) | `ON DELETE` | Mengapa Dipilih Perilaku Ini? |
| --- | --- | --- | --- | --- |
| `users` | `customerId` | `customers.id` | **`SetNull`** | Jika profil master `Customer` yang belum punya transaksi dihapus Admin, baris `User` tidak ikut hilang mendadak; referensi cukup menjadi `NULL`. |
| `users` | `workerId` | `workers.id` | **`SetNull`** | Sama seperti `customerId`: memutus tautan profil secara aman tanpa merusak tabel autentikasi. |
| `worker_categories` | `workerId` | `workers.id` | **`Cascade`** | Baris keahlian di tabel pivot tidak punya arti tanpa Mitra-nya. Jika Mitra (yang belum pernah punya pesanan) dihapus, daftar keahliannya ikut dibersihkan otomatis. |
| `worker_categories` | `categoryId` | `categories.id` | **`Cascade`** | Jika Kategori baru (yang belum terpakai pesanan) dihapus, tautannya di tabel pivot ikut dibersihkan otomatis. |
| `orders` | `customerId` | `customers.id` | **`Restrict`** | **Pelindung riwayat keuangan:** Pemesan yang sudah pernah membuat pesanan **dilarang dihapus** (backend menangkap error `P2003` → mengembalikan HTTP `409`) agar catatan Escrow dan audit transaksi tidak pernah rusak. |
| `orders` | `categoryId` | `categories.id` | **`Restrict`** | Kategori yang sudah dipakai pada pesanan historis tidak boleh dihapus. Jika tidak ditawarkan lagi, Admin cukup menonaktifkannya lewat `isActive = false`. |
| `order_assignments` | `orderId` | `orders.id` | **`Cascade`** | `OrderAssignment` adalah detail milik `Order`. Bila suatu pesanan dihapus (misal saat pembersihan/seed), detail penugasannya wajib ikut terhapus agar tidak jadi *orphan row*. |
| `order_assignments` | `workerId` | `workers.id` | **`Restrict`** | **Pelindung riwayat kerja & pencairan upah:** Mitra yang sudah pernah terikat pada penugasan pesanan tidak boleh dihapus agar jejak polis asuransi dan payout tetap utuh. |
| `activity_logs` | `orderId` | `orders.id` | **`Cascade`** | Log aktivitas bergantung penuh pada siklus hidup `Order` induknya. |

### E. Mengapa Validasi Nomor HP Memakai Database Trigger (Bukan `UK` Biasa)?

Pada migrasi `20261214090000_validate_profile_phones`, validasi nomor HP ditegakkan lewat **PostgreSQL Trigger `enforce_profile_phone()`** pada `customers` dan `workers`:
1. **Unik lintas 2 tabel berbeda:** Constraint `UNIQUE` standar SQL hanya berlaku dalam 1 tabel. Padahal di **bantu.in**, satu nomor HP tidak boleh dipakai ganda baik di dalam `customers`, di dalam `workers`, maupun lintas keduanya.
2. **Normalisasi format otomatis di DB:** Nomor yang masuk dengan format `+62812...`, `62812...`, spasi, atau strip otomatis dinormalisasi menjadi format kanonik `0812...` (10–15 digit) sebelum disimpan.
3. **Aman dari *race condition*:** Trigger menggunakan `pg_advisory_xact_lock` di dalam transaksi sehingga dua pendaftaran paralel dengan nomor HP sama tidak bisa lolos bersamaan.

---

## 4. Spesifikasi Lengkap 8 Tabel & 5 Enum

### Enum PostgreSQL
- **`UserRole`**: `CUSTOMER`, `WORKER`, `ADMIN`
- **`CustomerType`**: `INDIVIDUAL`, `UMKM`
- **`OrderStatus`**: `MENUNGGU_MITRA`, `TERKONFIRMASI`, `BERLANGSUNG`, `SELESAI`, `SENGKETA`, `DIBATALKAN`
- **`AssignmentStatus`**: `ASSIGNED`, `CHECKED_IN`, `CHECKED_OUT`, `CANCELLED`
- **`ActorRole`**: `CUSTOMER`, `WORKER`, `ADMIN`, `SYSTEM`

### 1) `users` — Akun Autentikasi & Peran
| Kolom | Tipe | Kunci / Aturan | Fungsi |
| --- | --- | --- | --- |
| `id` | `uuid` | `PK` | Identitas unik akun login |
| `email` | `text` | `UK`, `NOT NULL` | Alamat email login (lowercase) |
| `passwordHash` | `text` | `NOT NULL` | Hash kata sandi format `<saltHex>:<hashHex>` (`scrypt`, 64-byte key) |
| `name` | `text` | `NOT NULL` | Nama tampilan pengguna |
| `role` | `UserRole` | `NOT NULL` | Menentukan hak akses RBAC (`CUSTOMER` / `WORKER` / `ADMIN`) |
| `customerId` | `uuid` | `FK`, `UK`, nullable | Tautan `1:1` ke `customers.id` (khusus `CUSTOMER`) |
| `workerId` | `uuid` | `FK`, `UK`, nullable | Tautan `1:1` ke `workers.id` (khusus `WORKER`) |
| `createdAt` / `updatedAt` | `timestamp` | `NOT NULL` | Waktu pembuatan & pembaruan akun |

### 2) `categories` — Master Kategori Pekerjaan
| Kolom | Tipe | Kunci / Aturan | Fungsi |
| --- | --- | --- | --- |
| `id` | `uuid` | `PK` | Identitas kategori |
| `slug` | `text` | `UK`, `NOT NULL` | Slug unik ramah URL (mis. `art-harian`) |
| `name` | `text` | `NOT NULL` | Nama kategori pekerjaan |
| `description` | `text` | `NOT NULL` | Deskripsi lingkup pekerjaan kategori |
| `insuranceFeePerDay` | `int` | `NOT NULL` | Premi asuransi kecelakaan kerja mikro per hari per pekerja (Rupiah bulat). *Kategori tidak menyimpan tarif upah tetap karena upah ditentukan langsung oleh Pemesan.* |
| `isActive` | `boolean` | default `true` | Soft-disable kategori agar tidak muncul di form baru tanpa menghapus histori |
| `createdAt` / `updatedAt` | `timestamp` | `NOT NULL` | Jejak waktu |

### 3) `customers` — Profil & Dompet Pemesan (Pencari Jasa)
| Kolom | Tipe | Kunci / Aturan | Fungsi |
| --- | --- | --- | --- |
| `id` | `uuid` | `PK` | Identitas profil pemesan |
| `name` | `text` | `NOT NULL` | Nama individu atau usaha UMKM |
| `type` | `CustomerType` | `NOT NULL` | Klasifikasi `INDIVIDUAL` atau `UMKM` |
| `area` | `text` | `NOT NULL` | Wilayah domisili/usaha |
| `phone` | `text` | Trigger `enforce_profile_phone()` | Nomor HP terformat `08...` dan unik lintas `customers` & `workers` |
| `isKycVerified` | `boolean` | default `true` | Penentu boleh/tidaknya membuat pesanan (hanya boleh diubah oleh `ADMIN`) |
| `walletBalance` | `int` | default `0` | Saldo dompet simulasi dalam **integer Rupiah** (dipotong atomik ke Escrow saat buat pesanan) |
| `createdAt` / `updatedAt` | `timestamp` | `NOT NULL` | Jejak waktu |

### 4) `workers` — Profil, Ketersediaan & Dompet Mitra Pekerja
| Kolom | Tipe | Kunci / Aturan | Fungsi |
| --- | --- | --- | --- |
| `id` | `uuid` | `PK` | Identitas profil mitra |
| `name` | `text` | `NOT NULL` | Nama lengkap mitra |
| `area` | `text` | `NOT NULL` | Area layanan mitra |
| `phone` | `text` | Trigger `enforce_profile_phone()` | Nomor HP terformat `08...` dan unik lintas tabel |
| `isKycVerified` | `boolean` | default `true` | Syarat wajib mengambil/ditugaskan pada pekerjaan |
| `isAvailable` | `boolean` | default `true` | Dikunci `false` saat sedang terikat pesanan aktif, dikembalikan `true` saat `SELESAI`/`DIBATALKAN` |
| `completedJobsCount` | `int` | default `0` | Jumlah pekerjaan tuntas (bertambah atomik saat `complete` / mediasi cair) |
| `walletBalance` | `int` | default `0` | Dompet penerimaan upah bersih & kompensasi batal 20% (integer Rupiah) |
| `createdAt` / `updatedAt` | `timestamp` | `NOT NULL` | Jejak waktu |

### 5) `worker_categories` — Tabel Penghubung M:N #1 (Keahlian Mitra)
| Kolom | Tipe | Kunci / Aturan | Fungsi |
| --- | --- | --- | --- |
| `workerId` | `uuid` | `PK`, `FK` → `workers.id` (`Cascade`) | Mitra pemilik keahlian |
| `categoryId` | `uuid` | `PK`, `FK` → `categories.id` (`Cascade`) | Kategori keahlian yang dikuasai mitra |
| `createdAt` | `timestamp` | default `now()` | Waktu keahlian ditambahkan |

### 6) `orders` — Tabel Induk Transaksi & Escrow
| Kolom | Tipe | Kunci / Aturan | Fungsi |
| --- | --- | --- | --- |
| `id` | `uuid` | `PK` | Identitas pesanan |
| `orderCode` | `text` | `UK`, `NOT NULL` | Nomor pesanan unik (mis. `BNT-2026-0001`) |
| `customerId` | `uuid` | `FK` → `customers.id` (`Restrict`) | Pemesan pemilik transaksi |
| `categoryId` | `uuid` | `FK` → `categories.id` (`Restrict`) | Kategori pekerjaan pesanan |
| `title`, `taskScope`, `locationArea` | `text` | `NOT NULL` | Judul lowongan, rincian tugas, dan lokasi kerja |
| `workDate` | `timestamp` | `NOT NULL` | Tanggal mulai pekerjaan |
| `durationDays` | `int` | `NOT NULL` (`1..7`) | Durasi kerja jangka pendek 1–7 hari |
| `workersNeeded` | `int` | `NOT NULL` (`1..10`) | Kuota pekerja yang dibutuhkan |
| `dailyRateSnapshot` | `int` | `NOT NULL` | **Snapshot upah harian** yang ditetapkan pemesan (min Rp 20.000/hari) |
| `insuranceFeeSnapshot` | `int` | `NOT NULL` | **Snapshot premi asuransi/hari** saat pesanan dibuat (tidak berubah meski master kategori diubah di masa depan) |
| `wageSubtotal` | `int` | `NOT NULL` | `dailyRateSnapshot × durationDays × workersNeeded` |
| `insuranceTotal` | `int` | `NOT NULL` | `insuranceFeeSnapshot × durationDays × workersNeeded` |
| `escrowAmount` | `int` | `NOT NULL` | Total dana ditahan di Escrow (`wageSubtotal + insuranceTotal`) |
| `cancelCompensation` | `int` | default `0` | Total kompensasi 20% yang dibayarkan jika batal sepihak di `TERKONFIRMASI` |
| `disputeReason` | `text` | nullable | Uraian laporan kendala SOS saat status `SENGKETA` |
| `status` | `OrderStatus` | default `MENUNGGU_MITRA` | Status state machine pesanan |
| `createdAt` / `updatedAt` | `timestamp` | `NOT NULL` | Jejak waktu |

> **Mengapa kolom finansial memakai `Int` Rupiah dan disimpan sebagai *snapshot* di `orders`?**
> 1. **Integer Rupiah (tanpa `Float`/`Decimal`):** Menghindari error pembulatan *floating-point* (`0.1 + 0.2 !== 0.3`) pada perhitungan Escrow, kompensasi 20%, dan pencairan upah.
> 2. ***Historical Snapshot*:** Jika Admin mengubah `categories.insuranceFeePerDay` bulan depan, nilai `insuranceFeeSnapshot` dan `escrowAmount` pada pesanan lama tetap akurat sesuai akad saat transaksi terjadi.

### 7) `order_assignments` — Tabel Detail Penugasan & M:N #2 (`Order` ↔ `Worker`)
| Kolom | Tipe | Kunci / Aturan | Fungsi |
| --- | --- | --- | --- |
| `id` | `uuid` | `PK` | Identitas penugasan |
| `orderId` | `uuid` | `FK` → `orders.id` (`Cascade`), `UK` komposit | Pesanan induk |
| `workerId` | `uuid` | `FK` → `workers.id` (`Restrict`), `UK` komposit | Mitra yang mengerjakan |
| `status` | `AssignmentStatus` | default `ASSIGNED` | Status kerja individu (`ASSIGNED` → `CHECKED_IN` → `CHECKED_OUT` / `CANCELLED`) |
| `insurancePolicyCode` | `text` | nullable | Kode polis asuransi mikro yang terbit otomatis saat Check-in (`POL-BNT-...-01`) |
| `insuranceActive` | `boolean` | default `false` | `true` selama status `BERLANGSUNG`, otomatis `false` saat `SELESAI`/`DIBATALKAN` |
| `checkedInAt` / `checkedOutAt` | `timestamp` | nullable | Stempel waktu mulai & selesai kerja |
| `payoutAmount` | `int` | default `0` | Nominal bersih yang dicairkan ke dompet Mitra ini (upah penuh atau kompensasi 20%) |
| `createdAt` / `updatedAt` | `timestamp` | `NOT NULL` | Jejak waktu |

### 8) `activity_logs` — Audit Trail Kronologis Pesanan
| Kolom | Tipe | Kunci / Aturan | Fungsi |
| --- | --- | --- | --- |
| `id` | `uuid` | `PK` | Identitas baris log |
| `orderId` | `uuid` | `FK` → `orders.id` (`Cascade`) | Pesanan terkait |
| `action` | `text` | `NOT NULL` | Kode aksi bisnis (mis. `ORDER_CREATED`, `WORKER_ASSIGNED`, `CHECKED_IN`, `ORDER_COMPLETED`, `SOS_REPORTED`, `DISPUTE_RESOLVED`) |
| `fromStatus` / `toStatus` | `OrderStatus` | nullable | Jejak perpindahan status sebelum dan sesudah mutasi |
| `actorRole` | `ActorRole` | default `SYSTEM` | Peran pemicu aksi (`CUSTOMER` / `WORKER` / `ADMIN` / `SYSTEM`) |
| `note` | `text` | `NOT NULL` | Ringkasan kejadian ramah manusia untuk timeline UI |
| `metadata` | `jsonb` | nullable | Detail tambahan terstruktur (ID mitra, nominal refund/kompensasi, kode polis, keputusan mediasi) |
| `createdAt` | `timestamp` | default `now()` | Waktu pencatatan di dalam `prisma.$transaction` yang sama |

---

## 5. Ringkasan Normalisasi & Strategi Index

### Kepatuhan Normalisasi (1NF → 3NF)
- **1NF (Atomik, tanpa repeating group):** Multi-keahlian Mitra dipisah ke `worker_categories`; multi-pekerja dalam 1 pesanan dipisah ke `order_assignments`; riwayat status dipisah ke `activity_logs`.
- **2NF (Tidak ada ketergantungan parsial):** Pada tabel ber-Composite Key (`worker_categories`), seluruh atribut bergantung pada pasangan `(workerId, categoryId)`; atribut khusus per pasangan pesanan–mitra (`insurancePolicyCode`, `payoutAmount`, `checkedInAt`) berada di `order_assignments`, bukan di `orders`.
- **3NF (Tidak ada ketergantungan transitif non-snapshot):** Data profil Pemesan/Mitra/Kategori tidak diduplikasi ke `orders`—hanya merujuk lewat `FK` (`customerId`, `categoryId`). Satu-satunya kolom turunan di `orders` adalah *immutable financial snapshot* (`dailyRateSnapshot`, `insuranceFeeSnapshot`, `escrowAmount`) yang sengaja dibekukan untuk integritas akuntansi historis.

### Daftar Index Performa
| Tabel | Index | Tujuan Query |
| --- | --- | --- |
| `orders` | `@@index([status, categoryId, createdAt])` | Mempercepat filter, sorting, & pagination di `GET /api/orders` serta 10 query agregasi di `GET /api/dashboard/summary` |
| `order_assignments` | `@@index([workerId, status])` | Mempercepat pengecekan penugasan aktif milik seorang Mitra |
| `activity_logs` | `@@index([orderId, createdAt])` | Mempercepat pengambilan timeline kronologis pada halaman Detail Pesanan |
| `users`, `categories`, `orders`, `order_assignments` | Unique Index otomatis dari `@unique` / `@@unique` | Menegakkan integritas unik sekaligus mempercepat lookup by `email`, `slug`, `orderCode`, dan `(orderId, workerId)` |

---

## 6. Konfigurasi Neon PostgreSQL + Prisma & Strategi Seed

Di [schema.prisma](file:///home/zaki/Kuliah/PemWeb/FP/Bantu.in/backend/prisma/schema.prisma), datasource wajib menggunakan dua URL agar kompatibel penuh dengan PgBouncer Neon:

```prisma
datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL") // Neon Pooled Connection (-pooler) untuk runtime Express
  directUrl = env("DIRECT_URL")   // Neon Direct Connection (tanpa -pooler) untuk prisma migrate
}
```

### Riwayat Migrasi (`backend/prisma/migrations/`)
1. `20261204000000_init` — Pembentukan 7 tabel awal, enum, FK, unique constraint, dan index.
2. `20261213121526_add_user_auth` — Penambahan tabel `users` + relasi `1:1` opsional (`customerId`, `workerId`) untuk autentikasi & RBAC.
3. `20261214090000_validate_profile_phones` — Penambahan fungsi & trigger `enforce_profile_phone()` untuk normalisasi `+62 → 08` dan keunikan nomor HP lintas `customers` & `workers`.
4. `20261214103000_remove_category_daily_rate` — Penghapusan kolom `categories.dailyRate` agar upah harian ditetapkan langsung oleh Pemesan pada setiap pesanan (minimal Rp 20.000/hari).

### Strategi Seed Awal ([seed.ts](file:///home/zaki/Kuliah/PemWeb/FP/Bantu.in/backend/prisma/seed.ts))
Seed bersifat **deterministik** (UUID tetap) dan **idempoten** (aman dijalankan ulang lewat `npm run db:seed`), mengisi:
- **14 Akun `User`** (`admin@bantu.in`, 5 akun `CUSTOMER`, dan 8 akun `WORKER`).
- **5 Kategori** standar lengkap dengan `insuranceFeePerDay`.
- **5 Pemesan** (campuran `INDIVIDUAL` & `UMKM`, termasuk 1 pemesan saldo rendah `dedi@bantu.in` dan 1 pemesan belum KYC `tokobaru@bantu.in` untuk pengujian *negative case*).
- **8 Mitra Pekerja** dengan kombinasi multi-keahlian di `worker_categories` (termasuk 1 mitra belum KYC `rizal@bantu.in`).
- **14 Pesanan** tersebar di seluruh 6 status (`MENUNGGU_MITRA`, `TERKONFIRMASI`, `BERLANGSUNG`, `SELESAI`, `SENGKETA`, `DIBATALKAN`) lengkap dengan `order_assignments` dan `activity_logs` — menghasilkan **3 halaman pagination** (`limit=5`) untuk memverifikasi akurasi agregasi global Dashboard Monitoring.
