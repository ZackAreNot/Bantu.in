---
name: bantu.in
description: Platform job-matching instan jangka pendek (1–7 hari) berbasis lokasi dengan standar tarif, escrow, dan perlindungan kerja mikro.
appearance: light-only
colors:
  primary: "#0F766E"          # Deep Teal — aksi utama & kepercayaan operasional
  primary-hover: "#115E59"
  primary-soft: "#CCFBF1"     # Highlight aktif & badge positif/terverifikasi
  primary-ink: "#134E4A"
  accent: "#D97706"           # Warm Amber — escrow hold, menunggu mitra, peringatan
  accent-soft: "#FEF3C7"
  accent-ink: "#92400E"
  canvas: "#F8FAFC"           # Latar aplikasi tenang
  surface: "#FFFFFF"          # Kartu, tabel, formulir
  muted: "#F1F5F9"            # Grouping tonal & header tabel
  border: "#E2E8F0"
  ink: "#0F172A"
  ink-muted: "#475569"
  success: "#15803D"
  success-soft: "#DCFCE7"
  danger: "#B91C1C"
  danger-soft: "#FEE2E2"
  info: "#1D4ED8"
  info-soft: "#DBEAFE"
typography:
  fontFamily: "Plus Jakarta Sans, ui-sans-serif, system-ui, sans-serif"
  numerals: "tabular-nums"
radius:
  badge: "6px"
  control: "8px"
  surface: "12px"
---

# Design System: bantu.in

## 1. Prinsip Desain Operasional
Diadaptasi dari disiplin operasional bersih (tanpa efek berlebihan, mudah dipindai, fokus pada status dan angka):
- **Light-only & tenang**: latar `#F8FAFC`, permukaan putih `#FFFFFF`, border halus `#E2E8F0`, tanpa *glassmorphism*, *neon glow*, atau animasi berat.
- **Tonal grouping**: pisahkan blok informasi memakai warna latar lembut (`#F1F5F9` / `#CCFBF1`) dan spasi lega, bukan garis pembatas bertumpuk.
- **Kejelasan angka & uang**: semua nominal Rupiah, jumlah pekerja, durasi hari, dan ringkasan dashboard wajib memakai `tabular-nums` dan helper format `Rp 150.000`.
- **Status tidak hanya mengandalkan warna**: setiap `StatusBadge` wajib menampilkan **teks status + ikon kecil + latar tonal** yang konsisten di seluruh halaman.

---

## 2. Pemetaan Warna Status Pesanan (`OrderStatus`)

| Status | Label UI | Latar | Teks | Makna Operasional |
| --- | --- | --- | --- | --- |
| `MENUNGGU_MITRA` | Menunggu Mitra | `#FEF3C7` | `#92400E` | Escrow tertahan, menunggu penugasan mitra hingga kuota penuh |
| `TERKONFIRMASI` | Terkonfirmasi | `#DBEAFE` | `#1E40AF` | Kuota mitra lengkap, siap check-in pada tanggal kerja |
| `BERLANGSUNG` | Berlangsung | `#CCFBF1` | `#134E4A` | Mitra sudah check-in & asuransi mikro harian aktif |
| `SELESAI` | Selesai | `#DCFCE7` | `#166534` | Check-out terkonfirmasi, upah cair ke dompet mitra |
| `SENGKETA` | Sengketa (SOS) | `#FEE2E2` | `#991B1B` | Laporan SOS aktif, pencairan escrow ditahan untuk mediasi |
| `DIBATALKAN` | Dibatalkan | `#F1F5F9` | `#475569` | Pesanan dibatalkan (refund penuh atau dengan kompensasi) |

---

## 3. Tata Letak Halaman Utama

1. **AppShell (Sidebar + Topbar)**:
   - Sidebar kiri (desktop) / drawer (mobile) dengan 4 menu utama:
     - **Dashboard** (`/`)
     - **Pesanan** (`/orders`)
     - **Buat Pesanan** (`/orders/new`)
     - **Master Data** (`/master`) — tab Kategori & Tarif, Pemesan, Mitra Pekerja
   - Topbar menampilkan judul halaman, **Demo Role Switcher** (`Pencari Jasa` / `Mitra` / `Admin/Mediator`) sebagai penanda konteks aktor untuk pencatatan `ActivityLog`, serta indikator koneksi API.
2. **Dashboard Monitoring (`/`)**:
   - Baris atas: 4 kartu KPI (Total Pesanan, Dana Escrow Aktif, Total Upah Cair, Mitra Tersedia).
   - Filter global (Kategori & Status) yang langsung memperbarui seluruh rekap di dashboard.
   - Grid 2 kolom: Ringkasan per Status (bar proporsi + jumlah) dan Ringkasan per Kategori (jumlah pesanan + nilai transaksi).
   - Bar info **Auto-refresh** (menampilkan waktu pembaruan terakhir + tombol refresh manual).
3. **Daftar Pesanan (`/orders`)**:
   - Bar kontrol: kolom pencarian (judul/kode/area), dropdown filter Status, dropdown filter Kategori (dari API), pilihan Urutkan (*terbaru*, *tanggal kerja*, *nilai escrow*), dan tombol `+ Buat Pesanan`.
   - Tabel responsif dengan pagination bawah (`Halaman X dari Y · Total Z pesanan`).
4. **Formulir Pesanan (`/orders/new`)**:
   - Layout 2 kolom: form input di kiri (dropdown Pemesan & Kategori dari API, judul, rincian tugas/lingkup, area, tanggal kerja, durasi 1–7 hari, jumlah pekerja) + **Ringkasan Biaya & Escrow Live** di kanan (tarif harian standar × durasi × jumlah pekerja + asuransi mikro + status kecukupan saldo pemesan).
5. **Detail Pesanan (`/orders/:id`)**:
   - Header: Kode pesanan, judul, `StatusBadge`, dan **Panel Aksi Kontekstual** (hanya menampilkan tombol aksi yang legal pada status saat ini + konfirmasi sebelum aksi sensitif).
   - Konten 2 kolom:
     - Kiri: Info Pesanan, Rincian Escrow & Kompensasi, Daftar Penugasan Mitra (`OrderAssignment` beserta status asuransi mikro & nomor polis).
     - Kanan: **Timeline `ActivityLog`** kronologis (membuktikan jejak transaksi DB secara visual saat demo!).

---

## 4. Disiplin State Antarmuka & Aksesibilitas
Setiap halaman/komponen data wajib mendukung:
- **Loading**: skeleton rapi (bukan layar kosong berkedip).
- **Empty**: ilustrasi/ikon tenang + penjelasan + tombol CTA (misal "Reset Filter" atau "Buat Pesanan").
- **Error & Validasi API**: banner merah dengan `error.message` dan pesan per field dari `error.fieldErrors` tanpa menghapus isian form yang sudah benar.
- **Submitting**: tombol berubah menjadi state memuat (`disabled`) selama `fetch` berjalan.
- **Aksesibilitas dasar**: label eksplisit (`htmlFor`) pada tiap input, kontras teks minimal AA, tinggi kontrol minimal `40px–44px`, dan responsif di layar laptop demo maupun mobile.
