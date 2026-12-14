# Entity Relationship Diagram & Database Design — bantu.in

> **Database:** Neon PostgreSQL  
> **ORM & Migrasi:** Prisma (`backend/prisma/schema.prisma`)  
> **Jumlah Tabel:** 8 tabel relasional (syarat Brief: minimal 4 tabel)

---

## 1. Entity Relationship Diagram (Mermaid)

```mermaid
erDiagram
    User |o--o| Customer : "akun login pemesan"
    User |o--o| Worker : "akun login mitra"
    Category ||--o{ WorkerCategory : "dimiliki mitra"
    Worker ||--o{ WorkerCategory : "punya keahlian"
    Category ||--o{ Order : "mengkategorikan"
    Customer ||--o{ Order : "memesan"
    Order ||--o{ OrderAssignment : "memuat penugasan (induk-detail)"
    Worker ||--o{ OrderAssignment : "mengerjakan"
    Order ||--o{ ActivityLog : "mencatat audit log"

    User {
        uuid id PK
        string email UK
        string passwordHash
        string name
        enum role "CUSTOMER | WORKER | ADMIN"
        uuid customerId FK, UK
        uuid workerId FK, UK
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
        string phone
        boolean isKycVerified
        int walletBalance
        datetime createdAt
        datetime updatedAt
    }

    Worker {
        uuid id PK
        string name
        string area
        string phone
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
        uuid orderId FK
        uuid workerId FK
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

## 2. Pemenuhan Syarat Relasi Database (Brief #2)

1. **Minimal 4 Tabel**: Proyek ini memiliki **8 tabel** yang seluruhnya aktif dipakai oleh aplikasi.
2. **Relasi Induk–Detail (1:N)**:
   - `Order` (induk) → `OrderAssignment` (detail): satu pesanan UMKM/rumah tangga dapat menugaskan beberapa pekerja sekaligus (`workersNeeded >= 1`), masing-masing memiliki status check-in/check-out, nomor polis asuransi mikro, dan nominal pencairan upah sendiri.
   - `Order` (induk) → `ActivityLog` (detail): setiap perubahan pada pesanan menulis jejak log kronologis di dalam transaksi yang sama.
3. **Relasi Many-to-Many (M:N) melalui Tabel Penghubung**:
   - **M:N #1**: `Worker` ↔ `Category` melalui tabel penghubung **`WorkerCategory`** (1 mitra bisa memiliki lebih dari satu keahlian, misalnya *ART Harian* + *Petugas Kebersihan*, dan 1 kategori memiliki banyak mitra).
   - **M:N #2**: `Order` ↔ `Worker` melalui tabel penghubung **`OrderAssignment`** (1 pesanan bisa mempekerjakan beberapa mitra, dan 1 mitra dapat mengerjakan banyak pesanan berbeda sepanjang waktu).

---

## 3. Constraint & Index Penting

| Tabel | Constraint / Index | Tujuan Bisnis |
| --- | --- | --- |
| `Category` | `@unique` pada `slug` | Mencegah duplikasi slug kategori |
| `Order` | `@unique` pada `orderCode` | Kode pesanan unik & mudah dicari (misal `BNT-2026-0001`) |
| `Order` | `@@index([status, categoryId, createdAt])` | Mempercepat query filter/sort/pagination `/api/orders` & agregasi `/api/dashboard/summary` |
| `WorkerCategory` | `@@id([workerId, categoryId])` | Mencegah keahlian ganda untuk mitra yang sama |
| `OrderAssignment` | `@@unique([orderId, workerId])` | **Safety boundary DB**: mencegah 1 mitra ditugaskan 2 kali pada pesanan yang sama |
| `OrderAssignment` | `@@index([workerId, status])` | Mempercepat pengecekan penugasan aktif mitra |
| `ActivityLog` | `@@index([orderId, createdAt])` | Mempercepat render timeline log di halaman Detail Pesanan |

### Nomor HP

Migrasi `validate_profile_phones` menormalkan dan memeriksa nomor HP saat profil dibuat atau nomornya diubah. Pemeriksaan mencakup kedua tabel, `customers` dan `workers`, dalam transaksi yang menahan kunci sampai selesai. Profil lama tetap disimpan, termasuk nomor yang tidak valid atau ganda. Admin dapat memperbaiki nomor lama setelah mendapat nomor yang benar.

### Aturan Delete Behavior (Foreign Keys)
- `Order` → `Customer` & `Category`: `onDelete: Restrict` (data kategori/pemesan yang sudah punya pesanan tidak boleh terhapus dan merusak riwayat transaksi; gunakan `isActive = false` untuk menonaktifkan kategori).
- `OrderAssignment` → `Order`: `onDelete: Cascade`; `OrderAssignment` → `Worker`: `onDelete: Restrict`.
- `WorkerCategory` → `Worker` & `Category`: `onDelete: Cascade`.
- `ActivityLog` → `Order`: `onDelete: Cascade`.

---

## 4. Konfigurasi Neon PostgreSQL + Prisma

Di `backend/prisma/schema.prisma`, datasource wajib menggunakan dua URL agar kompatibel penuh dengan PgBouncer Neon:

```prisma
datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL") // Neon Pooled Connection (-pooler) untuk runtime Express
  directUrl = env("DIRECT_URL")   // Neon Direct Connection (tanpa -pooler) untuk prisma migrate
}
```

### Strategi Seed Awal (`backend/prisma/seed.ts`)
Seed harus **deterministik** dan **idempoten** (aman dijalankan ulang) dengan minimal:
- **5 Kategori** standar (ART Harian, Tukang Perbaikan Ringan, Tenaga Angkut Pindahan, Petugas Kebersihan, Staf Operasional UMKM) lengkap dengan `insuranceFeePerDay` (upah harian ditentukan langsung oleh pemesan pada tiap pesanan).
- **5 Pemesan** (campuran `INDIVIDUAL` & `UMKM`, termasuk **1 pemesan bersaldo rendah** untuk langsung menguji *negative case* saldo tidak cukup, dan **1 pemesan belum KYC** untuk uji validasi KYC).
- **8 Mitra Pekerja** dengan kombinasi multi-keahlian di `WorkerCategory` (termasuk mitra tersedia & mitra sedang bertugas).
- **14 Pesanan** tersebar di seluruh 6 status (`MENUNGGU_MITRA`, `TERKONFIRMASI`, `BERLANGSUNG`, `SELESAI`, `SENGKETA`, `DIBATALKAN`) lengkap dengan `OrderAssignment` dan `ActivityLog` — sehingga halaman `/orders` otomatis memiliki minimal **3 halaman pagination** (`limit=5`) untuk pengujian akurasi Dashboard Monitoring.
