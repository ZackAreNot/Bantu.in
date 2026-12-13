import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  BriefcaseBusiness,
  Filter,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  type CategoryDto,
  type OrderListItemDto,
  type OrderStatus,
  type PaginationMeta,
} from "@bantuin/shared";
import { categoriesApi, ordersApi } from "../lib/api";
import { useAuth } from "../lib/auth-context";
import { PublicLayout } from "../components/layout/PublicLayout";
import { JobCard } from "../components/jobs/JobCard";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { Pagination } from "../components/ui/Pagination";

type SortPreset =
  | "createdAt:desc"
  | "workDate:asc"
  | "escrowAmount:desc"
  | "escrowAmount:asc";

const SORT_OPTIONS: { value: SortPreset; label: string }[] = [
  { value: "createdAt:desc", label: "Terbaru dipasang" },
  { value: "workDate:asc", label: "Jadwal kerja terdekat" },
  { value: "escrowAmount:desc", label: "Nilai escrow tertinggi" },
  { value: "escrowAmount:asc", label: "Nilai escrow terendah" },
];

export function ExplorePage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const search = searchParams.get("search") ?? "";
  const categoryId = searchParams.get("categoryId") ?? "";
  // Default ke "MENUNGGU_MITRA" (lowongan terbuka) kecuali user memilih "ALL" atau status spesifik
  const rawStatus = searchParams.get("status");
  const statusFilter: OrderStatus | "ALL" =
    rawStatus === "ALL"
      ? "ALL"
      : rawStatus && ORDER_STATUSES.includes(rawStatus as OrderStatus)
        ? (rawStatus as OrderStatus)
        : "MENUNGGU_MITRA";

  const sortByParam = searchParams.get("sortBy") ?? "createdAt";
  const sortBy = (
    ["createdAt", "workDate", "escrowAmount"].includes(sortByParam) ? sortByParam : "createdAt"
  ) as "createdAt" | "workDate" | "escrowAmount";
  const sortOrder = (searchParams.get("sortOrder") === "asc" ? "asc" : "desc") as "asc" | "desc";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  const [searchInput, setSearchInput] = useState(search);
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [orders, setOrders] = useState<OrderListItemDto[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const updateParams = useCallback(
    (patch: Record<string, string | null>) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [k, v] of Object.entries(patch)) {
            if (v) next.set(k, v);
            else next.delete(k);
          }
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  useEffect(() => {
    if (searchInput.trim() === search) return;
    const timer = window.setTimeout(() => {
      updateParams({ search: searchInput.trim() || null, page: null });
    }, 320);
    return () => window.clearTimeout(timer);
  }, [searchInput, search, updateParams]);

  useEffect(() => {
    categoriesApi
      .list(true)
      .then(setCategories)
      .catch(() => {
        /* Kategori bersifat opsional saat filter */
      });
  }, []);

  const loadJobs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await ordersApi.list({
        search: search || undefined,
        status: statusFilter === "ALL" ? undefined : statusFilter,
        categoryId: categoryId || undefined,
        sortBy,
        sortOrder,
        page,
        limit: 6,
      });
      setOrders(res.data);
      setMeta(res.meta);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, categoryId, sortBy, sortOrder, page]);

  useEffect(() => {
    void loadJobs();
  }, [loadJobs]);

  const currentSort = `${sortBy}:${sortOrder}` as SortPreset;
  const activeCategoryName = categories.find((c) => c.id === categoryId)?.name;
  const hasCustomFilter = Boolean(search || categoryId || statusFilter !== "MENUNGGU_MITRA");

  function resetFilters() {
    setSearchInput("");
    setSearchParams({}, { replace: true });
  }

  return (
    <PublicLayout>
      {/* Portal header band */}
      <section className="border-b border-border/80 bg-[#edf3ee]">
        <div className="mx-auto flex max-w-[80rem] flex-col gap-5 px-4 py-8 sm:px-6 lg:flex-row lg:items-end lg:justify-between lg:px-8 lg:py-10">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-1.5 rounded-lg bg-[#def4c6] px-2.5 py-1 text-xs font-semibold text-[#1b512d]">
              <BriefcaseBusiness className="size-3.5" aria-hidden="true" />
              Portal Pekerjaan Jangka Pendek (1–7 Hari)
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-[-0.025em] text-foreground sm:text-4xl">
              Cari pekerjaan lokal yang upahnya sudah terkunci di escrow
            </h1>
            <p className="mt-2.5 text-base leading-7 text-muted-foreground">
              Bandingkan kategori, lokasi, durasi, dan upah bersih per mitra sebelum mengambil
              pekerjaan. Polis asuransi kecelakaan kerja mikro aktif otomatis saat check-in.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {user?.role === "CUSTOMER" || user?.role === "ADMIN" ? (
              <Link
                to="/orders/new"
                className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
              >
                <Plus className="size-4" aria-hidden="true" />
                Pasang pesanan baru
              </Link>
            ) : user?.role === "WORKER" ? (
              <Link
                to="/orders"
                className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
              >
                Lihat tugas saya
              </Link>
            ) : (
              <>
                <Link
                  to="/register?role=WORKER"
                  className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
                >
                  Daftar jadi mitra
                </Link>
                <Link
                  to="/orders/new"
                  className="inline-flex h-11 items-center gap-2 rounded-[10px] border border-border bg-white px-4 text-sm font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
                >
                  Pasang kebutuhan jasa
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Main 2-column Job Portal (Rintara /jobs pattern) */}
      <section className="mx-auto max-w-[80rem] px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileFilterOpen((v) => !v)}
              className="inline-flex h-11 items-center gap-2 rounded-[10px] border border-border bg-white px-3.5 text-sm font-semibold text-foreground hover:bg-muted lg:hidden"
            >
              <SlidersHorizontal className="size-4 text-primary" aria-hidden="true" />
              {mobileFilterOpen ? "Tutup filter" : "Filter pekerjaan"}
            </button>
            <p className="text-sm text-muted-foreground tabular">
              {loading
                ? "Memuat daftar pekerjaan..."
                : `Menampilkan ${orders.length} dari ${meta?.total ?? 0} pekerjaan`}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="explore-sort" className="text-xs font-semibold text-muted-foreground">
              Urutkan:
            </label>
            <select
              id="explore-sort"
              value={currentSort}
              onChange={(e) => {
                const [nextBy, nextOrder] = e.target.value.split(":");
                updateParams({
                  sortBy: nextBy === "createdAt" ? null : nextBy,
                  sortOrder: nextOrder === "desc" ? null : nextOrder,
                  page: null,
                });
              }}
              className="h-10 rounded-[10px] border border-input bg-white px-3 text-sm font-medium text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[19rem_minmax(0,1fr)] lg:items-start">
          {/* Left Sticky Filter Rail */}
          <aside
            aria-label="Filter pencarian pekerjaan"
            className={`rounded-xl border border-border bg-white p-5 lg:sticky lg:top-24 ${
              mobileFilterOpen ? "block" : "hidden lg:block"
            }`}
          >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Filter className="size-4 text-primary" aria-hidden="true" />
                <span>Filter lowongan</span>
              </div>
              {hasCustomFilter ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                >
                  <RotateCcw className="size-3.5" aria-hidden="true" />
                  Reset
                </button>
              ) : null}
            </div>

            <div className="mt-4 space-y-5">
              {/* Search */}
              <div className="space-y-1.5">
                <label
                  htmlFor="explore-search"
                  className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                >
                  Kata kunci atau area
                </label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <input
                    id="explore-search"
                    type="search"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Bazar, ART, Sukolilo..."
                    className="h-11 w-full rounded-[10px] border border-input bg-white pl-9 pr-8 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
                  />
                  {searchInput ? (
                    <button
                      type="button"
                      aria-label="Hapus kata kunci"
                      onClick={() => {
                        setSearchInput("");
                        updateParams({ search: null, page: null });
                      }}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      <X className="size-3.5" />
                    </button>
                  ) : null}
                </div>
              </div>

              {/* Status quick tabs */}
              <div className="space-y-2">
                <span className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Ketersediaan lowongan
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => updateParams({ status: null, page: null })}
                    className={`h-10 rounded-[10px] border text-xs font-semibold transition-colors ${
                      statusFilter === "MENUNGGU_MITRA"
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-white text-foreground hover:border-primary"
                    }`}
                  >
                    Lowongan terbuka
                  </button>
                  <button
                    type="button"
                    onClick={() => updateParams({ status: "ALL", page: null })}
                    className={`h-10 rounded-[10px] border text-xs font-semibold transition-colors ${
                      statusFilter === "ALL"
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-white text-foreground hover:border-primary"
                    }`}
                  >
                    Semua status
                  </button>
                </div>
                <select
                  aria-label="Filter status spesifik"
                  value={statusFilter}
                  onChange={(e) =>
                    updateParams({
                      status: e.target.value === "MENUNGGU_MITRA" ? null : e.target.value,
                      page: null,
                    })
                  }
                  className="h-10 w-full rounded-[10px] border border-input bg-white px-3 text-xs font-medium text-foreground outline-none focus-visible:border-ring"
                >
                  <option value="MENUNGGU_MITRA">Hanya: Menunggu Mitra (Terbuka)</option>
                  <option value="ALL">Tampilkan Semua Status</option>
                  {ORDER_STATUSES.filter((s) => s !== "MENUNGGU_MITRA").map((st) => (
                    <option key={st} value={st}>
                      Status: {ORDER_STATUS_LABELS[st]}
                    </option>
                  ))}
                </select>
              </div>

              {/* Category list */}
              <div className="space-y-2">
                <span className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Kategori pekerjaan
                </span>
                <div className="grid gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateParams({ categoryId: null, page: null })}
                    className={`flex min-h-10 items-center justify-between rounded-[10px] px-3 text-left text-sm font-medium transition-colors ${
                      !categoryId
                        ? "bg-secondary font-semibold text-[#1b512d]"
                        : "text-foreground/85 hover:bg-muted"
                    }`}
                  >
                    <span>Semua kategori</span>
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => updateParams({ categoryId: cat.id, page: null })}
                      className={`flex min-h-10 items-center justify-between rounded-[10px] px-3 text-left text-sm transition-colors ${
                        categoryId === cat.id
                          ? "bg-secondary font-semibold text-[#1b512d]"
                          : "font-medium text-foreground/85 hover:bg-muted"
                      }`}
                    >
                      <span className="truncate">{cat.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Worker skill hint */}
              {user?.role === "WORKER" && user.worker ? (
                <div className="rounded-xl bg-[#edf5ee] p-3.5 text-xs">
                  <p className="font-semibold text-[#1b512d]">Keahlian akun Anda:</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {user.worker.categories.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => updateParams({ categoryId: cat.id, page: null })}
                        className="rounded-md bg-white px-2 py-1 font-semibold text-primary shadow-xs hover:bg-secondary"
                      >
                        {cat.name}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </aside>

          {/* Right Feed */}
          <div className="min-w-0 space-y-4">
            {/* Active filter chips */}
            {hasCustomFilter ? (
              <div className="flex flex-wrap items-center gap-2">
                {search ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput("");
                      updateParams({ search: null, page: null });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-white px-3 py-1 text-xs font-semibold text-primary hover:bg-secondary"
                  >
                    Kata kunci: &ldquo;{search}&rdquo;
                    <X className="size-3" />
                  </button>
                ) : null}
                {activeCategoryName ? (
                  <button
                    type="button"
                    onClick={() => updateParams({ categoryId: null, page: null })}
                    className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-white px-3 py-1 text-xs font-semibold text-primary hover:bg-secondary"
                  >
                    Kategori: {activeCategoryName}
                    <X className="size-3" />
                  </button>
                ) : null}
                {statusFilter !== "MENUNGGU_MITRA" ? (
                  <button
                    type="button"
                    onClick={() => updateParams({ status: null, page: null })}
                    className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-white px-3 py-1 text-xs font-semibold text-primary hover:bg-secondary"
                  >
                    Status: {statusFilter === "ALL" ? "Semua status" : ORDER_STATUS_LABELS[statusFilter]}
                    <X className="size-3" />
                  </button>
                ) : null}
              </div>
            ) : null}

            {loading ? (
              <div className="space-y-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-44 animate-pulse rounded-xl border border-border bg-white p-6"
                  >
                    <div className="flex gap-2">
                      <div className="h-5 w-28 rounded bg-muted" />
                      <div className="h-5 w-24 rounded bg-muted" />
                    </div>
                    <div className="mt-4 h-6 w-2/3 rounded bg-muted" />
                    <div className="mt-2 h-4 w-full rounded bg-muted" />
                    <div className="mt-6 h-4 w-1/2 rounded bg-muted" />
                  </div>
                ))}
              </div>
            ) : error ? (
              <ErrorAlert error={error} onRetry={loadJobs} />
            ) : orders.length === 0 ? (
              <EmptyState
                title="Belum ada pekerjaan yang cocok dengan filter"
                description={
                  statusFilter === "MENUNGGU_MITRA"
                    ? "Coba tampilkan semua status atau ganti kategori & kata kunci pencarian Anda."
                    : "Ubah kata kunci pencarian atau reset filter untuk melihat daftar pekerjaan lain."
                }
                action={
                  <div className="flex flex-wrap justify-center gap-2">
                    {statusFilter === "MENUNGGU_MITRA" ? (
                      <button
                        type="button"
                        onClick={() => updateParams({ status: "ALL", page: null })}
                        className="inline-flex h-11 items-center rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
                      >
                        Lihat semua status
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="inline-flex h-11 items-center gap-2 rounded-[10px] border border-border bg-white px-4 text-sm font-semibold text-foreground hover:border-primary hover:text-primary"
                    >
                      <RotateCcw className="size-4" />
                      Reset filter
                    </button>
                  </div>
                }
              />
            ) : (
              <>
                <div className="space-y-4">
                  {orders.map((order) => (
                    <JobCard key={order.id} order={order} />
                  ))}
                </div>
                {meta ? (
                  <Pagination
                    page={meta.page}
                    totalPages={meta.totalPages}
                    total={meta.total}
                    onPageChange={(nextPage) =>
                      updateParams({ page: nextPage <= 1 ? null : String(nextPage) })
                    }
                  />
                ) : null}
              </>
            )}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
