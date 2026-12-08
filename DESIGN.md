---
name: bantu.in
description: Platform job-matching instan jangka pendek (1–7 hari) dengan tarif standar, escrow, dan perlindungan kerja mikro.
appearance: light-only
colors:
  forest: "#1C7C54"
  forest-hero: "#176646"
  mint: "#73E2A7"
  chalk: "#DEF4C6"
  deep-forest: "#1B512D"
  deep-pine: "#143D24"
  leaf: "#B1CF5F"
  background: "#F6F8F6"
  band-hero: "#EDF2EE"
  band-soft: "#F2F6F2"
  band-area: "#E5F1E8"
  band-gateway: "#E8F0E9"
  band-mid: "#DCECDF"
  foreground: "#10251B"
  card: "#FFFFFF"
  muted: "#EEF2EE"
  muted-foreground: "#4B6253"
  border: "#D9E1DA"
  border-card: "#D4DED6"
  input: "#AAB9AD"
  opportunity-soft: "#F0F7DF"
  success-soft: "#E7F7EC"
  sidebar-foreground: "#32473A"
  sidebar-accent: "#E7F3EB"
  sidebar-accent-foreground: "#17462D"
  destructive: "#B42318"
typography:
  display:
    fontFamily: "Figtree, ui-sans-serif, system-ui, sans-serif"
    fontSize: "3rem"
    fontWeight: 600
    lineHeight: 1.06
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Figtree, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Figtree, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Figtree, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.75
  label:
    fontFamily: "Figtree, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.25
  numerals: "tabular-nums"
rounded:
  compact: "8px"
  control: "10px"
  surface: "12px"
  hero: "24px"
  full: "9999px"
---

# Design System: bantu.in (Diselaraskan dengan Rintara)

## 1. Gambaran Umum & Prinsip Visual
**bantu.in** menggunakan pendekatan desain *light-only* yang tenang, operasional, dan bebas gimmick — selaras dengan *design system* Rintara namun membawa identitas merek **bantu.in** (ikon geometris **B**) dan domain **kerja harian 1–7 hari dengan Escrow, Asuransi Mikro, KYC, Kompensasi Batal 20%, & SOS**.

- **Dua dunia yang saling terhubung**:
  1. **Public Gateway (`PublicLayout`)** di `/` — beranda marketplace yang memperkenalkan penawaran, form pencarian kerja (`search` + `categoryId` → `/orders`), kategori & tarif aktif dari Neon DB, gateway 2 sisi (*Mitra Pekerja* vs *Pencari Jasa*), dan 3 mekanisme inti *bantu.in*.
  2. **Operational Workspace (`AppShell`)** di `/dashboard`, `/orders`, `/orders/new`, `/orders/:id`, dan `/master` — sidebar netral, header ringkas, *Demo Role Switcher*, tabel tenang, dan timeline `ActivityLog`.
- **Aturan Tonal Grouping**: utamakan perubahan warna latar hijau lembut (`#F6F8F6`, `#EDF2EE`, `#F2F6F2`, `#E5F1E8`, `#E8F0E9`, `#DEF4C6`) dan jarak lega dibanding garis pembatas bertumpuk.
- **Tanpa klaim palsu & tanpa efek berlebihan**: dilarang memakai *neon glow*, *glassmorphism* berlebihan, gradient text, testimoni fiktif, atau animasi scroll-reveal yang menunda konten.
- **Tipografi Figtree tunggal**: seluruh heading, body (`>= 16px`), label, dan tabel memakai **Figtree**. Semua nominal Rupiah (`Rp 150.000`), durasi, kuota, dan angka KPI wajib menggunakan `tabular-nums` (`.tabular`).

---

## 2. Identitas Merek (`BantuinLogo`)
- Simbol geometris **B** berwarna Forest (`#1C7C54`) dengan aksen Chalk/Mint, dipasangkan dengan wordmark **`bantu.in`** warna Deep Forest (`#1B512D`).
- Pada permukaan gelap (`#1B512D` / `#143D24`), simbol berubah ke Mint (`#73E2A7`) dan wordmark menjadi putih (`#FFFFFF`).

---

## 3. Pemetaan Warna Status Pesanan (`OrderStatus`)
Status **tidak pernah** mengandalkan warna saja — selalu kombinasi **border halus + latar tonal + ikon + teks label**:

| Status | Label UI | Tone | Latar | Border | Teks |
| --- | --- | --- | --- | --- | --- |
| `MENUNGGU_MITRA` | Menunggu Mitra | `warning` | `#F0F7DF` (`opportunity-soft`) | `#B1CF5F` (55%) | `#1B512D` |
| `TERKONFIRMASI` | Terkonfirmasi | `info` | `#DEF4C6` (`secondary` / Chalk) | `#1C7C54` (25%) | `#1B512D` |
| `BERLANGSUNG` | Berlangsung | `active` | `#E7F7EC` (`success-soft`) | `#1C7C54` (35%) | `#17462D` |
| `SELESAI` | Selesai | `success` | `#DCFCE7` / `#E7F7EC` | `#1C7C54` (40%) | `#10251B` |
| `SENGKETA` | Sengketa (SOS) | `danger` | `color-mix(#B42318 9%, #FFF)` | `#B42318` (30%) | `#B42318` |
| `DIBATALKAN` | Dibatalkan | `neutral` | `#EEF2EE` (`muted`) | `#D9E1DA` (`border`) | `#4B6253` |

---

## 4. Navigasi & Rute Aplikasi

### Public Navigation (`PublicLayout` — `/`)
- Header publik selebar `max-w-[80rem]` di atas halaman; dalam `220px` pertama scroll, header menyusut (*condense*) halus menjadi *floating frosted bar* dengan border `#D9E1DA` dan bayangan struktural tipis (menggunakan `requestAnimationFrame` dan menghormati `prefers-reduced-motion`).
- Menu desktop: **Kategori**, **Untuk mitra**, **Cara kerja**, **Daftar pesanan**, **Dashboard**, ditambah tombol aksi utama Forest **Buat pesanan** (`/orders/new`).
- Footer berwarna Deep Pine (`#143D24`) dengan `BantuinLogo tone="inverse"` dan 3 kolom tautan nyata.

### Operational Workspace (`AppShell`)
- `/dashboard` — **Dashboard Monitoring** (Anggota 3: KPI, filter global, rekap status & kategori, auto-refresh 15 detik).
- `/orders` — **Daftar Pesanan** (Anggota 3: search, filter status/kategori, sort, pagination via `useSearchParams`).
- `/orders/new` — **Buat Pesanan** (Anggota 3: form dropdown API + live ringkasan biaya escrow).
- `/orders/:id` — **Detail Pesanan** (Anggota 4: info escrow, penugasan mitra & polis asuransi mikro, panel aksi kontekstual, timeline `ActivityLog`).
- `/master` — **Master Data** (Anggota 4: 3 tab CRUD — Kategori & Tarif, Pemesan + Top-up Saldo, Mitra + keahlian M:N).

---

## 5. Komponen, Ukuran Kontrol, & Aksesibilitas
- **Tinggi sentuh minimum**: tombol, input, select, dan link navigasi minimal `44px` (`min-h-11` / `h-11`); input & tombol hero search `48px` (`h-12`).
- **Focus visible**: ring hijau jelas (`3px solid color-mix(in srgb, #1C7C54 48%, transparent)`).
- **4 State UI wajib di setiap halaman data**:
  1. **Loading** (`CardSkeleton` / `TableSkeleton`)
  2. **Empty** (`EmptyState` dengan CTA yang jelas)
  3. **Error & Validasi API** (`ErrorAlert` menampilkan `code`, `message`, `fieldErrors` tanpa menghapus isian form yang valid)
  4. **Submitting** (disable tombol saat `fetch` berlangsung, sambil tetap mengandalkan validasi transaksional backend)
- **Motion**: transisi warna/border/opacity `150ms–200ms`; `prefers-reduced-motion` menonaktifkan transisi bergerak; `backdrop-blur` dinonaktifkan otomatis di layar sempit (`< 48rem`) demi performa perangkat kelas menengah/bawah.
