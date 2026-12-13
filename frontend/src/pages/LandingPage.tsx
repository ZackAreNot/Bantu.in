import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  Building2,
  Home,
  MapPin,
  PackageOpen,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
  UserRound,
  Wallet,
  Wrench,
} from "lucide-react";
import type { CategoryDto } from "@bantuin/shared";
import { categoriesApi } from "../lib/api";
import { formatRupiah } from "../lib/format";
import { PublicLayout } from "../components/layout/PublicLayout";
import { ErrorAlert } from "../components/ui/ErrorAlert";

const SAFEGUARD_POINTS = [
  {
    icon: Wallet,
    title: "Dana aman di escrow",
    description:
      "Saldo pemesan ditahan otomatis saat pesanan dibuat dan cair ke dompet mitra setelah check-out terkonfirmasi.",
  },
  {
    icon: ShieldCheck,
    title: "Asuransi mikro aktif otomatis",
    description:
      "Polis kecelakaan kerja harian diterbitkan saat mitra check-in hingga pekerjaan dinyatakan selesai.",
  },
  {
    icon: AlertTriangle,
    title: "Kompensasi & mediasi SOS",
    description:
      "Pembatalan sepihak setelah terkonfirmasi memberi kompensasi ongkos jalan 20%; laporan SOS menahan escrow.",
  },
] as const;

const MECHANISMS = [
  {
    icon: Wallet,
    title: "Pesan & tahan dana escrow",
    description:
      "Pilih kategori bertarif standar, durasi 1–7 hari, dan jumlah pekerja. Sistem mengecek KYC serta saldo lalu menahan dana dalam satu transaksi.",
  },
  {
    icon: ShieldCheck,
    title: "Cocokkan mitra & check-in",
    description:
      "Mitra terverifikasi sesuai keahlian ditugaskan hingga kuota penuh. Check-in langsung mengaktifkan polis asuransi kerja mikro.",
  },
  {
    icon: BadgeCheck,
    title: "Check-out & upah langsung cair",
    description:
      "Setelah konfirmasi selesai, upah berpindah otomatis ke dompet tiap mitra, status kembali tersedia, dan jejak tercatat di log aktivitas.",
  },
] as const;

const ACTIVE_AREAS = [
  "Sukolilo, Surabaya",
  "Mulyorejo, Surabaya",
  "Keputih, Surabaya",
  "Gubeng, Surabaya",
  "Rungkut, Surabaya",
] as const;

function getCategoryIcon(slug: string) {
  if (slug.includes("art")) return Home;
  if (slug.includes("tukang")) return Wrench;
  if (slug.includes("angkut")) return PackageOpen;
  if (slug.includes("bersih")) return Sparkles;
  if (slug.includes("umkm")) return Store;
  return BriefcaseBusiness;
}

export function LandingPage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const loadCategories = () => {
    setLoading(true);
    setError(null);
    categoriesApi
      .list(true)
      .then((rows) => setCategories(rows))
      .catch((err) => setError(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const handleHeroSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set("search", searchQuery.trim());
    if (selectedCategoryId) params.set("categoryId", selectedCategoryId);
    const qs = params.toString();
    navigate(qs ? `/explore?${qs}` : "/explore");
  };

  return (
    <PublicLayout>
      {/* Joined Forest search panel + documentary photography hero */}
      <section className="bg-[#edf2ee] px-4 py-5 sm:px-6 sm:py-7 lg:px-8 lg:py-9">
        <div className="mx-auto grid w-full max-w-[80rem] overflow-hidden rounded-[1.5rem] bg-[#176646] shadow-[0_28px_70px_-52px_rgb(27_81_45/0.75)] lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
          <div className="flex flex-col justify-center px-5 py-8 text-white sm:px-8 sm:py-10 lg:px-10 xl:px-12">
            <h1 className="max-w-[16ch] text-balance text-4xl font-semibold leading-[1.06] tracking-[-0.03em] sm:text-5xl">
              Tenaga harian lokal dengan tarif &amp; escrow jelas
            </h1>
            <p className="mt-4 max-w-lg text-base leading-7 text-white/80">
              Hubungkan kebutuhan kerja singkat 1–7 hari dengan mitra terverifikasi, tarif
              harian terstandarisasi, dan asuransi mikro otomatis.
            </p>

            <form
              onSubmit={handleHeroSearch}
              role="search"
              className="mt-7 grid gap-3 rounded-xl bg-white p-4 text-foreground shadow-[0_20px_48px_-36px_rgb(9_41_25/0.8)] xl:grid-cols-2"
            >
              <label className="grid gap-2" htmlFor="home-order-search">
                <span className="text-sm font-semibold text-foreground">
                  Cari tugas atau area
                </span>
                <span className="relative block">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <input
                    id="home-order-search"
                    type="search"
                    maxLength={120}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Misal: bazar, Sukolilo"
                    className="h-12 w-full rounded-[10px] border border-input bg-white pl-10 pr-3 text-base text-foreground outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
                  />
                </span>
              </label>

              <label className="grid gap-2" htmlFor="home-category-search">
                <span className="text-sm font-semibold text-foreground">
                  Kategori pekerjaan
                </span>
                <span className="relative block">
                  <BriefcaseBusiness
                    className="pointer-events-none absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <select
                    id="home-category-search"
                    value={selectedCategoryId}
                    onChange={(e) => setSelectedCategoryId(e.target.value)}
                    className="h-12 w-full rounded-[10px] border border-input bg-white pl-10 pr-8 text-base text-foreground outline-none transition-[border-color,box-shadow] duration-150 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
                  >
                    <option value="">Semua kategori</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </span>
              </label>

              <button
                type="submit"
                className="inline-flex h-12 items-center justify-center rounded-[10px] bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors duration-150 hover:bg-primary-hover xl:col-span-2"
              >
                Cari pekerjaan
              </button>
            </form>

            <Link
              to="/orders/new"
              className="mt-4 inline-flex min-h-11 w-fit flex-wrap items-center gap-2 rounded-lg px-1 text-base font-semibold text-white transition-colors duration-150 hover:text-[#def4c6]"
            >
              Sedang mencari tenaga bantuan?
              <span className="inline-flex items-center gap-1.5 text-[#def4c6]">
                Pasang pesanan 1–7 hari
                <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
              </span>
            </Link>
          </div>

          <div className="relative min-h-64 bg-[#1b512d] sm:min-h-80 lg:min-h-[34rem]">
            <img
              src="/visuals/bantuin-local-work.jpg"
              alt="Dua mitra kerja lokal bantu.in merapikan perlengkapan UMKM di pagi hari"
              className="h-full w-full object-cover object-center"
            />
          </div>
        </div>
      </section>

      {/* Factual safeguards row */}
      <section aria-label="Perlindungan transaksi bantu.in" className="bg-white">
        <div className="mx-auto w-full max-w-[80rem] px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex max-w-5xl flex-col gap-3 md:flex-row md:items-start md:gap-8">
            <h2 className="text-2xl font-semibold tracking-[-0.02em] md:w-[17rem] md:shrink-0">
              Yang dijaga sejak awal
            </h2>
            <p className="max-w-2xl text-base leading-7 text-muted-foreground">
              Setiap pesanan di bantu.in mengunci tarif harian, lingkup tugas, dan status
              escrow di backend agar pencari jasa dan mitra sama-sama terlindungi.
            </p>
          </div>

          <ul className="mt-7 grid gap-4 md:grid-cols-3">
            {SAFEGUARD_POINTS.map((point) => {
              const Icon = point.icon;
              return (
                <li
                  key={point.title}
                  className="grid grid-cols-[2.5rem_1fr] items-start gap-3.5 rounded-xl bg-[#f2f6f2] p-4 sm:p-5"
                >
                  <span className="grid size-10 place-items-center rounded-lg bg-[#def4c6] text-[#1b512d]">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="font-semibold text-foreground">{point.title}</p>
                    <p className="mt-1 text-base leading-6 text-muted-foreground">
                      {point.description}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Live categories & standard daily rates from PostgreSQL */}
      <section
        id="kategori"
        className="mx-auto w-full max-w-[80rem] scroll-mt-24 px-4 py-14 sm:px-6 lg:px-8 lg:py-16"
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-semibold tracking-[-0.025em]">
              Jelajahi kategori &amp; tarif standar
            </h2>
            <p className="mt-3 text-base leading-7 text-muted-foreground">
              Data kategori diambil langsung dari database backend lengkap dengan acuan
              upah harian yang transparan.
            </p>
          </div>

          <Link
            to="/explore"
            className="inline-flex min-h-11 w-fit items-center gap-2 rounded-[10px] px-2.5 text-sm font-semibold text-primary transition-colors duration-150 hover:bg-secondary"
          >
            Lihat semua pekerjaan
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-8">
          <div className="flex items-center gap-3">
            <BriefcaseBusiness className="size-5 text-primary" aria-hidden="true" />
            <h3 className="font-semibold">Kategori pekerjaan aktif</h3>
          </div>

          {error ? (
            <div className="mt-5">
              <ErrorAlert error={error} onRetry={loadCategories} />
            </div>
          ) : loading ? (
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
              {Array.from({ length: 5 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-24 animate-pulse rounded-xl border border-[#d4ded6] bg-white p-4"
                >
                  <div className="h-4 w-3/4 rounded bg-muted" />
                  <div className="mt-3 h-3.5 w-1/2 rounded bg-muted" />
                </div>
              ))}
            </div>
          ) : categories.length > 0 ? (
            <ul className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
              {categories.map((category) => {
                const CategoryIcon = getCategoryIcon(category.slug);
                return (
                  <li key={category.id} className="min-w-0">
                    <Link
                      to={`/explore?categoryId=${category.id}`}
                      className="flex h-full min-h-24 items-start gap-3.5 rounded-xl border border-[#d4ded6] bg-white p-4 text-left transition-[border-color,background-color] duration-150 hover:border-primary hover:bg-[#fbfdfb] active:bg-secondary/35 sm:p-5"
                    >
                      <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-[#def4c6]/70 text-[#1b512d]">
                        <CategoryIcon className="size-5 text-primary" aria-hidden="true" />
                      </span>
                      <span className="min-w-0">
                        <span className="block break-words text-sm font-semibold leading-5 text-foreground sm:text-base sm:leading-6">
                          {category.name}
                        </span>
                        <span className="mt-1 block text-xs font-semibold text-primary tabular">
                          {formatRupiah(category.dailyRate)}/hari
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-5 rounded-xl border border-dashed border-border bg-white p-6 text-sm text-muted-foreground">
              Belum ada kategori aktif. Tambahkan kategori melalui halaman Master Data.
            </p>
          )}

          {/* Active area tonal pill strip */}
          <div className="mt-5 flex flex-col gap-5 rounded-xl bg-[#e5f1e8] p-5 sm:p-6 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-3">
              <MapPin className="size-5 text-primary" aria-hidden="true" />
              <h3 className="font-semibold">Wilayah layanan aktif</h3>
            </div>
            <ul className="flex flex-wrap gap-2.5 md:ml-auto">
              {ACTIVE_AREAS.map((area) => (
                <li key={area}>
                  <Link
                    to={`/explore?search=${encodeURIComponent(area.split(",")[0])}`}
                    className="inline-flex min-h-11 items-center rounded-[10px] border border-transparent bg-white/85 px-4 text-sm font-semibold text-foreground transition-[border-color,background-color,color] duration-150 hover:border-primary hover:bg-white hover:text-primary"
                  >
                    {area}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Joined 2-sided audience gateway */}
      <section id="peran" className="scroll-mt-24 bg-[#e8f0e9]">
        <div className="mx-auto w-full max-w-[80rem] px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-semibold tracking-[-0.025em]">
              Masuk sesuai kebutuhanmu
            </h2>
            <p className="mt-3 text-base leading-7 text-muted-foreground">
              Satu ruang kerja operasional untuk mengelola pemesanan, penugasan multi-mitra,
              check-in asuransi, dan pencairan upah.
            </p>
          </div>

          <div className="mt-8 grid overflow-hidden rounded-xl bg-white lg:grid-cols-2">
            <article className="flex flex-col items-start p-6 sm:p-8 lg:p-10">
              <div className="flex items-center gap-3.5">
                <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-[#def4c6] text-[#1b512d]">
                  <UserRound className="size-5" aria-hidden="true" />
                </span>
                <h3 className="text-2xl font-semibold tracking-[-0.02em]">
                  Untuk mitra pekerja
                </h3>
              </div>
              <p className="mt-3.5 max-w-lg text-base leading-7 text-muted-foreground">
                Jelajahi lowongan terbuka sesuai keahlian, ambil pekerjaan dalam satu klik,
                check-in dengan polis asuransi mikro aktif, dan terima upah langsung ke dompet.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  to="/explore"
                  className="inline-flex h-12 items-center gap-2 rounded-[10px] bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors duration-150 hover:bg-primary-hover"
                >
                  Cari pekerjaan terbuka
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/register?role=WORKER"
                  className="inline-flex h-12 items-center rounded-[10px] px-4 text-sm font-semibold text-primary transition-colors duration-150 hover:bg-secondary"
                >
                  Daftar jadi mitra
                </Link>
              </div>
            </article>

            <article className="flex flex-col items-start bg-[#1b512d] p-6 text-white sm:p-8 lg:p-10">
              <div className="flex items-center gap-3.5">
                <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-[#73e2a7] text-[#1b512d]">
                  <Building2 className="size-5" aria-hidden="true" />
                </span>
                <h3 className="text-2xl font-semibold tracking-[-0.02em]">
                  Untuk pencari jasa &amp; UMKM
                </h3>
              </div>
              <p className="mt-3.5 max-w-lg text-base leading-7 text-white/75">
                Pesan 1 hingga 10 pekerja selama 1–7 hari dengan rincian tugas terkunci,
                kalkulasi escrow otomatis, dan pemantauan status real-time.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  to="/orders/new"
                  className="inline-flex h-12 items-center gap-2 rounded-[10px] bg-[#def4c6] px-5 text-sm font-semibold text-[#1b512d] transition-colors duration-150 hover:bg-[#cfe9b4]"
                >
                  Buat pesanan sekarang
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/register?role=CUSTOMER"
                  className="inline-flex h-12 items-center rounded-[10px] px-4 text-sm font-semibold text-white/90 transition-colors duration-150 hover:bg-white/10"
                >
                  Daftar pencari jasa
                </Link>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* Asymmetric 3-part mechanism section */}
      <section id="cara-kerja" className="scroll-mt-24 bg-[#f6f8f6]">
        <div className="mx-auto w-full max-w-[80rem] px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-semibold tracking-[-0.025em]">
              Dari pesanan hingga upah cair
            </h2>
            <p className="mt-3 text-base leading-7 text-muted-foreground">
              Seluruh perpindahan status berjalan dalam transaksi PostgreSQL atomik dan
              tercatat pada audit log.
            </p>
          </div>

          <div className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,0.94fr)_minmax(0,0.94fr)]">
            {MECHANISMS.map((item, index) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.title}
                  className={
                    index === 0
                      ? "flex flex-col justify-between rounded-xl bg-white p-6 shadow-[0_22px_55px_-46px_rgb(27_81_45/0.7)] sm:p-8"
                      : index === 1
                        ? "flex flex-col justify-between rounded-xl bg-[#dcecdf] p-6 sm:p-7"
                        : "flex flex-col justify-between rounded-xl bg-[#def4c6] p-6 sm:p-7"
                  }
                >
                  <div>
                    <div className="flex items-center gap-3.5">
                      <span
                        className={`grid size-10 shrink-0 place-items-center rounded-lg text-[#1b512d] ${
                          index === 2 ? "bg-white/80" : "bg-[#def4c6]"
                        }`}
                      >
                        <Icon className="size-5" aria-hidden="true" />
                      </span>
                      <h3
                        className={
                          index === 0
                            ? "text-xl font-semibold tracking-[-0.02em] text-foreground sm:text-2xl"
                            : "text-lg font-semibold tracking-[-0.02em] text-foreground"
                        }
                      >
                        {item.title}
                      </h3>
                    </div>
                    <p className="mt-3.5 max-w-lg text-base leading-7 text-muted-foreground">
                      {item.description}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              to="/explore"
              className="inline-flex h-12 items-center gap-2 rounded-[10px] bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors duration-150 hover:bg-primary-hover"
            >
              Jelajahi pekerjaan terbuka
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              to="/login"
              className="inline-flex h-12 items-center gap-2 rounded-[10px] border border-border bg-white px-5 text-sm font-semibold text-foreground transition-colors duration-150 hover:border-primary hover:text-primary"
            >
              Masuk / Coba akun demo
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
