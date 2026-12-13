import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BriefcaseBusiness,
  Building2,
  Home,
  MapPin,
  PackageOpen,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
  Wallet,
  Wrench,
} from "lucide-react";
import type { CategoryDto } from "@bantuin/shared";
import { categoriesApi } from "../lib/api";
import { useAuth } from "../lib/auth-context";
import { formatRupiah } from "../lib/format";
import { PublicLayout } from "../components/layout/PublicLayout";
import { ErrorAlert } from "../components/ui/ErrorAlert";

const steps = [
  {
    icon: Wallet,
    title: "Pesan dan tahan dana",
    text: "Tentukan jenis pekerjaan, jumlah mitra, dan jadwal. Dana ditahan di escrow saat pesanan dibuat.",
  },
  {
    icon: ShieldCheck,
    title: "Mitra mulai bekerja",
    text: "Setelah kuota terpenuhi, mitra melakukan check-in untuk mengaktifkan perlindungan kerja mikro.",
  },
  {
    icon: BriefcaseBusiness,
    title: "Selesai dan upah cair",
    text: "Pemesan mengonfirmasi pekerjaan selesai. Upah masuk ke dompet masing-masing mitra.",
  },
] as const;

const areas = ["Sukolilo", "Mulyorejo", "Keputih", "Gubeng", "Rungkut"];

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
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  function loadCategories() {
    setLoading(true);
    setError(null);
    void categoriesApi
      .list(true)
      .then(setCategories)
      .catch(setError)
      .finally(() => setLoading(false));
  }

  useEffect(loadCategories, []);

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (categoryId) params.set("categoryId", categoryId);
    navigate(params.size ? `/explore?${params}` : "/explore");
  }

  return (
    <PublicLayout>
      <section className="mx-auto max-w-[80rem] px-4 pt-3 sm:px-6 lg:px-8">
        <div className="grid overflow-hidden rounded-[24px] bg-[#176646] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)]">
          <div className="flex flex-col justify-center px-5 py-8 text-white sm:px-9 sm:py-12">
            <h1 className="max-w-[13ch] text-balance text-[clamp(2.5rem,5vw,4rem)] font-semibold leading-[1.02] tracking-[-0.045em]">
              Kerja harian, dekat rumah.
            </h1>
            <p className="mt-4 max-w-[34ch] text-base leading-7 text-white/90">
              Cari pekerjaan lokal atau pesan tenaga terampil untuk 1–7 hari.
            </p>

            <form
              onSubmit={handleSearch}
              role="search"
              className="mt-7 grid gap-2 rounded-xl bg-white p-3 text-foreground sm:grid-cols-[minmax(0,1fr)_minmax(0,0.84fr)]"
            >
              <label className="relative block">
                <span className="sr-only">Pekerjaan atau area</span>
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <input
                  type="search"
                  maxLength={120}
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Pekerjaan atau area"
                  className="h-12 w-full rounded-[10px] border border-input bg-white pr-2 pl-9 text-base placeholder:text-muted-foreground"
                />
              </label>
              <label className="block">
                <span className="sr-only">Kategori pekerjaan</span>
                <select
                  value={categoryId}
                  onChange={(event) => setCategoryId(event.target.value)}
                  className="h-12 w-full rounded-[10px] border border-input bg-white px-3 text-base"
                >
                  <option value="">Semua kategori</option>
                  {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                </select>
              </label>
              <button type="submit" className="h-12 rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover sm:col-span-2">
                Cari pekerjaan
              </button>
            </form>

            {user?.role !== "WORKER" ? (
              <Link to="/orders/new" className="mt-3 inline-flex min-h-11 w-fit items-center gap-2 rounded-lg px-1 font-semibold text-[#def4c6] hover:underline">
                Buat pesanan
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            ) : null}
          </div>

          <div className="relative min-h-52 sm:min-h-72 lg:min-h-[32rem]">
            <img
              src="/visuals/bantuin-local-work.jpg"
              alt="Dua pekerja menyiapkan paket di toko"
              fetchPriority="high"
              className="absolute inset-0 size-full object-cover object-center"
            />
          </div>
        </div>
      </section>

      <section id="kategori" className="mx-auto max-w-[80rem] scroll-mt-24 px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <h2 className="text-3xl font-semibold tracking-[-0.03em]">Kategori dan tarif harian</h2>
        {error ? (
          <div className="mt-5"><ErrorAlert error={error} onRetry={loadCategories} /></div>
        ) : loading ? (
          <p className="mt-5 rounded-xl border border-border bg-white p-5 text-sm text-muted-foreground" role="status">Memuat kategori…</p>
        ) : categories.length ? (
          <ul className="mt-5 flex flex-wrap gap-px overflow-hidden rounded-xl border border-border bg-border">
            {categories.map((category) => {
              const Icon = getCategoryIcon(category.slug);
              return (
                <li key={category.id} className="min-w-0 grow basis-full bg-white sm:basis-[calc(50%_-_0.5px)] lg:basis-[calc((100%_-_2px)/3)]">
                  <Link to={`/explore?categoryId=${category.id}`} className="group flex h-full min-h-21 items-center gap-3 p-4 hover:bg-[#edf5ee] sm:p-5">
                    <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-sidebar-accent text-primary">
                      <Icon className="size-[19px]" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{category.name}</span>
                      <span className="block text-sm text-muted-foreground tabular">{formatRupiah(category.dailyRate)} per hari</span>
                    </span>
                    <ArrowRight className="size-4 shrink-0 text-primary transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-5 rounded-xl border border-border bg-white p-5 text-sm text-muted-foreground">Belum ada kategori pekerjaan.</p>
        )}
        <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="flex items-center gap-2 text-sm font-semibold">
            <MapPin className="size-4 text-primary" aria-hidden="true" />
            Cari di Surabaya
          </span>
          {areas.map((area) => (
            <Link key={area} to={`/explore?search=${encodeURIComponent(area)}`} className="inline-flex min-h-11 items-center rounded-[10px] border border-border bg-white px-3 text-sm text-muted-foreground hover:border-primary hover:text-primary">
              {area}
            </Link>
          ))}
        </div>
      </section>

      <section id="cara-kerja" className="scroll-mt-24 border-y border-border bg-white">
        <div className="mx-auto grid max-w-[80rem] gap-6 px-4 py-10 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16 lg:px-8 lg:py-14">
          <div>
            <h2 className="max-w-[18ch] text-3xl font-semibold tracking-[-0.03em]">Dari pesanan hingga upah cair</h2>
            <p className="mt-3 max-w-md text-base leading-7 text-muted-foreground">
              Mitra mendapat kompensasi 20% dari tarif harian jika pesanan yang sudah terkonfirmasi dibatalkan. Laporan SOS menahan dana sampai mediasi selesai.
            </p>
          </div>
          <ol className="divide-y divide-border border-y border-border">
            {steps.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4 py-4">
                <Icon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
                <div>
                  <h3 className="font-semibold">{title}</h3>
                  <p className="mt-1 text-base leading-6 text-muted-foreground">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {!user ? (
        <section aria-label="Daftar bantu.in" className="mx-auto grid max-w-[80rem] gap-3 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:px-8">
          <Link to="/register?role=WORKER" className="flex min-h-20 items-center gap-3 rounded-xl bg-[#e5f1e8] px-5 font-semibold text-[#1b512d] hover:bg-sidebar-accent">
            <BriefcaseBusiness className="size-5" aria-hidden="true" />
            Daftar jadi mitra
            <ArrowRight className="ml-auto size-4" aria-hidden="true" />
          </Link>
          <Link to="/register?role=CUSTOMER" className="flex min-h-20 items-center gap-3 rounded-xl border border-border bg-white px-5 font-semibold text-[#1b512d] hover:border-primary">
            <Building2 className="size-5" aria-hidden="true" />
            Daftar pencari jasa
            <ArrowRight className="ml-auto size-4" aria-hidden="true" />
          </Link>
        </section>
      ) : null}
    </PublicLayout>
  );
}
