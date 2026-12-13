# Business Rules & Transaction Specification — bantu.in

Dokumen ini menjadi acuan normatif untuk seluruh aturan domain, state machine, perhitungan keuangan escrow, dan batas transaksi basis data (`prisma.$transaction`) di backend Express.

---

## 1. Status Pesanan & State Machine (`OrderStatus`)

Terdapat **6 status** (syarat Brief: minimal 4 status) dan **3 percabangan keputusan** (syarat Brief: minimal 1 percabangan):

```text
                       ┌────────────────(cancel: refund 100%)──────────────────┐
                       │                                                       ▼
MENUNGGU_MITRA ──(assign cukup kuota)──► TERKONFIRMASI ──(cancel: kompensasi)─► DIBATALKAN
                                               │                               ▲
                                          (check-in)                           │
                                               ▼                               │
                                          BERLANGSUNG ──(complete)──► SELESAI  │
                                               │                         ▲     │
                                          (report-sos)                   │     │
                                               ▼                         │     │
                                           SENGKETA ──(resolve-dispute)──┴─────┘
```

### Peta Transisi Legal (`ORDER_TRANSITIONS`)
| Status Awal | Transisi yang Diizinkan | Operasi / Endpoint |
| --- | --- | --- |
| `MENUNGGU_MITRA` | `TERKONFIRMASI` *(otomatis saat kuota penuh)*, `DIBATALKAN` | `POST /assign`, `POST /cancel` |
| `TERKONFIRMASI` | `BERLANGSUNG`, `DIBATALKAN` | `POST /check-in`, `POST /cancel` |
| `BERLANGSUNG` | `SELESAI`, `SENGKETA` | `POST /complete`, `POST /report-sos` |
| `SENGKETA` | `SELESAI`, `DIBATALKAN` | `POST /resolve-dispute` |
| `SELESAI` | *(terminal — tidak boleh berubah)* | — |
| `DIBATALKAN` | *(terminal — tidak boleh berubah)* | — |

### Tindakan yang Diizinkan pada Setiap Status
| Status | Edit Info Pesanan | Assign Mitra | Check-in | Complete | Cancel | Report SOS | Resolve Dispute |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `MENUNGGU_MITRA` | Ya *(teks non-biaya)* | Ya | Tidak | Tidak | Ya *(refund 100%)* | Tidak | Tidak |
| `TERKONFIRMASI` | Tidak | Tidak | Ya | Tidak | Ya *(kompensasi 20%)* | Tidak | Tidak |
| `BERLANGSUNG` | Tidak | Tidak | Tidak | Ya | Tidak | Ya | Tidak |
| `SENGKETA` | Tidak | Tidak | Tidak | Tidak *(terblokir)* | Tidak | Tidak | Ya *(Admin/Mediator)* |
| `SELESAI` | Tidak | Tidak | Tidak | Tidak | Tidak | Tidak | Tidak |
| `DIBATALKAN` | Tidak | Tidak | Tidak | Tidak | Tidak | Tidak | Tidak |

---

## 2. Tiga Aturan Bisnis Wajib di Backend

### Aturan 1 — Batasi Perpindahan Status (State Machine Guard)
- Tidak ada endpoint generik `PATCH /api/orders/:id { status }`.
- Setiap aksi wajib memanggil `assertOrderTransition(currentStatus, targetStatus)` dari `backend/src/domain/lifecycle.ts`.
- Penugasan mitra dilakukan oleh Admin. Mitra dapat mengambil lowongan untuk dirinya sendiri. Keputusan mediasi hanya bisa disimpan Admin yang telah masuk dan mengisi catatan mediasi.
- Transisi di luar `ORDER_TRANSITIONS` (termasuk mencoba `complete` saat `SENGKETA` atau `check-in` saat `MENUNGGU_MITRA`) wajib mengembalikan **`409 Conflict`** dengan kode `INVALID_STATE_TRANSITION`.

### Aturan 2 — Periksa Batas Berdasarkan Data Tersimpan
Semua pengecekan membaca kondisi terbaru dari PostgreSQL **di dalam transaksi**:
1. **Validasi Buat Pesanan (`createOrder`)**:
   - `Category` harus ada dan `isActive === true`.
   - `Customer` harus ada dan `isKycVerified === true` (jika tidak → `400 KYC_REQUIRED`).
   - Tanggal mulai harus hari ini atau setelahnya menurut waktu Asia/Jakarta. Jika jadwal pesanan lama diubah, aturan yang sama berlaku pada tanggal baru.
   - `durationDays` wajib integer `1..7`; `workersNeeded` wajib integer `1..10`.
   - Hitung `escrowAmount` di server (abaikan nominal dari client).
   - Wajib `customer.walletBalance >= escrowAmount` (jika kurang → `400 INSUFFICIENT_BALANCE`, seluruh transaksi di-*rollback*).
2. **Validasi Penugasan Mitra (`assignWorker`)**:
   - `Order.status` wajib `MENUNGGU_MITRA`.
   - Jumlah penugasan aktif saat ini wajib `< order.workersNeeded` (jika penuh → `409 QUOTA_FULL`).
   - `Worker` wajib `isKycVerified === true` (`400 KYC_REQUIRED`).
   - `Worker` wajib `isAvailable === true` (`409 WORKER_UNAVAILABLE`).
   - `Worker` wajib memiliki relasi di `WorkerCategory` untuk `order.categoryId` (`400 SKILL_MISMATCH`).
3. **Validasi Check-in (`checkInOrder`)**:
   - `Order.status` wajib `TERKONFIRMASI` dan jumlah `OrderAssignment` aktif `=== order.workersNeeded`.

### Aturan 3 — Cegah Tindakan Ganda atau Bertentangan
1. **Anti Penugasan Ganda**: `@@unique([orderId, workerId])` pada `OrderAssignment` + pengecekan dalam transaksi mencegah 1 mitra ditugaskan 2 kali pada pesanan yang sama (`409 DUPLICATE_ASSIGNMENT`).
   Transaksi penugasan dan pembatalan mengunci baris pesanan sebelum membaca penugasan aktif agar kuota dan ketersediaan mitra tetap konsisten saat aksi bersamaan.
2. **Anti Aksi Berulang (*Double Complete / Double Cancel / Double Check-in*)**:
   - Di dalam `prisma.$transaction`, baca ulang `order` terbaru (atau gunakan *conditional update* `where: { id, status: expectedStatus }`).
   - Jika `updateMany` mengembalikan `count === 0` (karena status sudah berubah oleh request pertama), lempar `409 INVALID_STATE_TRANSITION` sehingga transaksi batal dan **upah mitra tidak pernah cair 2x** / **refund tidak pernah masuk 2x**.
3. **Blokir Penyelesaian Saat Sengketa**:
   - Saat status `SENGKETA`, pemanggilan `POST /complete` atau `POST /cancel` ditolak (`409 INVALID_STATE_TRANSITION`); penyelesaian hanya boleh melalui `POST /resolve-dispute`.

---

## 3. Rumus Keuangan & Escrow (Integer Rupiah)

Semua nominal uang menggunakan bilangan bulat (`Int`) dalam satuan Rupiah agar bebas dari kesalahan pembulatan floating-point:

- **Snapshot saat buat pesanan**:
  - `dailyRateSnapshot = category.dailyRate`
  - `insuranceFeeSnapshot = category.insuranceFeePerDay`
  - `wageSubtotal = dailyRateSnapshot * durationDays * workersNeeded`
  - `insuranceTotal = insuranceFeeSnapshot * durationDays * workersNeeded`
  - `escrowAmount = wageSubtotal + insuranceTotal`
- **Pencairan upah saat `SELESAI` (per mitra yang bertugas)**:
  - `payoutPerWorker = dailyRateSnapshot * durationDays`
  - Total yang dicairkan ke seluruh mitra = `payoutPerWorker * workersNeeded === wageSubtotal`
  - `insuranceTotal` dicatat sebagai alokasi premi asuransi mikro harian.
- **Pembatalan di `MENUNGGU_MITRA`**:
  - `cancelCompensation = 0`
  - `refundToCustomer = escrowAmount` (100% dikembalikan ke `Customer.walletBalance`).
  - *(Jika sudah ada sebagian mitra yang sempat ditugaskan sebelum kuota penuh, status `OrderAssignment` diubah ke `CANCELLED` dan `Worker.isAvailable` dikembalikan ke `true`.)*
- **Pembatalan sepihak di `TERKONFIRMASI`**:
  - Kompensasi ongkos jalan per mitra = `Math.floor((dailyRateSnapshot * 20) / 100)` (20% dari 1 hari tarif standar).
  - `cancelCompensation = compensationPerWorker * assignedWorkers.length`
  - `refundToCustomer = escrowAmount - cancelCompensation`
  - Invarian terjaga mutlak: `cancelCompensation + refundToCustomer === escrowAmount`.
- **Resolusi Mediasi (`resolve-dispute` dari `SENGKETA`)**:
  - Keputusan `RELEASE_TO_WORKERS` → transisi ke `SELESAI` (upah cair penuh ke mitra, sama seperti `complete`).
  - Keputusan `REFUND_CUSTOMER` → transisi ke `DIBATALKAN` (refund 100% `escrowAmount` ke pemesan, `payoutAmount = 0`, mitra dibebaskan).

---

## 4. Batas Transaksi Basis Data (`prisma.$transaction`)

Seluruh 7 aksi di bawah berjalan atomik — jika 1 langkah gagal, **seluruh perubahan di-rollback**:

| Operasi | Record yang Diubah dalam 1 `prisma.$transaction` | Log yang Dicatat |
| --- | --- | --- |
| `createOrder` | 1) Cek `Customer` & `Category`, 2) Kurangi `Customer.walletBalance`, 3) Buat `Order` (`MENUNGGU_MITRA`), 4) Tulis `ActivityLog` | `ORDER_CREATED` |
| `assignWorker` | 1) Cek `Order`, kuota, `Worker`, & `WorkerCategory`, 2) Buat `OrderAssignment` (`ASSIGNED`), 3) Set `Worker.isAvailable = false`, 4) Jika jumlah penugasan `=== workersNeeded`, ubah `Order.status = TERKONFIRMASI`, 5) Tulis `ActivityLog` | `WORKER_ASSIGNED` (kuota belum penuh) atau `ORDER_CONFIRMED` (kuota penuh) |
| `checkInOrder` | 1) Update kondisional `Order` (`TERKONFIRMASI` → `BERLANGSUNG`), 2) Update tiap `OrderAssignment` (`CHECKED_IN`, `checkedInAt`, `insuranceActive = true`, `insurancePolicyCode`), 3) Tulis `ActivityLog` | `WORK_CHECKED_IN` |
| `completeOrder` | 1) Update kondisional `Order` (`BERLANGSUNG` → `SELESAI`), 2) Untuk tiap `OrderAssignment`: set `CHECKED_OUT`, `checkedOutAt`, `insuranceActive = false`, `payoutAmount`, tambah `Worker.walletBalance`, `completedJobsCount + 1`, set `Worker.isAvailable = true`, 3) Tulis `ActivityLog` | `ORDER_COMPLETED` |
| `cancelOrder` | 1) Update kondisional `Order` (`MENUNGGU_MITRA` \| `TERKONFIRMASI` → `DIBATALKAN`), 2) Hitung kompensasi (0 jika `MENUNGGU_MITRA`, 20%/mitra jika `TERKONFIRMASI`), 3) Tambah `Customer.walletBalance` sebesar refund, 4) Tambah `Worker.walletBalance` (jika ada kompensasi), set `OrderAssignment = CANCELLED` dengan `payoutAmount` = kompensasi per mitra (0 bila `MENUNGGU_MITRA`), set `Worker.isAvailable = true`, 5) Tulis `ActivityLog` | `ORDER_CANCELLED` |
| `reportSos` | 1) Update kondisional `Order` (`BERLANGSUNG` → `SENGKETA`, simpan `disputeReason`), 2) Tulis `ActivityLog` | `SOS_REPORTED` |
| `resolveDispute` | 1) Update kondisional `Order` (`SENGKETA` → `SELESAI` atau `DIBATALKAN`), 2) Eksekusi pencairan upah atau refund penuh + bebaskan mitra & tutup polis, 3) Tulis `ActivityLog` | `DISPUTE_RESOLVED` |
