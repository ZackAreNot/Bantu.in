import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, Plus, RotateCcw, Search, X } from "lucide-react";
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
import { formatDate, formatRupiah } from "../lib/format";
import { PageHeader } from "../components/ui/PageHeader";
import { StatusBadge } from "../components/ui/StatusBadge";
import { TableSkeleton } from "../components/ui/LoadingSkeleton";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { Pagination } from "../components/ui/Pagination";

const PAGE_LIMITS = [5, 10, 20] as const;

type SortPreset =
  | "createdAt:desc"
  | "createdAt:asc"
  | "workDate:asc"
  | "workDate:desc"
  | "escrowAmount:desc"
  | "escrowAmount:asc";

const SORT_PRESETS: { value: SortPreset; label: string }[] = [
  { value: "createdAt:desc", label: "Terbaru dibuat" },
  { value: "createdAt:asc", label: "Terlama dibuat" },
  { value: "workDate:asc", label: "Jadwal kerja terdekat" },
  { value: "workDate:desc", label: "Jadwal kerja terjauh" },
  { value: "escrowAmount:desc", label: "Escrow tertinggi" },
  { value: "escrowAmount:asc", label: "Escrow terendah" },
];

export function OrdersPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const search = searchParams.get("search") ?? "";
  const rawStatus = searchParams.get("status") ?? "";
  const status: OrderStatus | "" = ORDER_STATUSES.includes(rawStatus as OrderStatus)
    ? (rawStatus as OrderStatus)
    : "";
  const categoryId = searchParams.get("categoryId") ?? "";
  const sortByParam = searchParams.get("sortBy") ?? "createdAt";
  const sortBy = (
    ["createdAt", "workDate", "escrowAmount"].includes(sortByParam)
      ? sortByParam
      : "createdAt"
  ) as "createdAt" | "workDate" | "escrowAmount";
  const sortOrder = (searchParams.get("sortOrder") === "asc" ? "asc" : "desc") as
    | "asc"
    | "desc";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const rawLimit = Number(searchParams.get("limit"));
  const limit = PAGE_LIMITS.includes(rawLimit as (typeof PAGE_LIMITS)[number]) ? rawLimit : 5;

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

  // Sync search input with URL changes & debounce typing
  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  useEffect(() => {
    if (searchInput.trim() === search) return;
    const t = window.setTimeout(() => {
      updateParams({ search: searchInput.trim() || null, page: null });
    }, 350);
    return () => window.clearTimeout(t);
  }, [searchInput, search, updateParams]);

  useEffect(() => {
    categoriesApi
      .list(false)
      .then(setCategories)
      .catch(() => {
        /* Dropdown kategori bersifat opsional saat gagal */
      });
  }, []);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await ordersApi.list({
        search: search || undefined,
        status,
        categoryId: categoryId || undefined,
        customerId: user?.role === "CUSTOMER" ? (user.customerId ?? undefined) : undefined,
        workerId: user?.role === "WORKER" ? (user.workerId ?? undefined) : undefined,
        sortBy,
        sortOrder,
        page,
        limit,
      });
      setOrders(res.data);
      setMeta(res.meta);
      if (page > res.meta.totalPages) {
        updateParams({ page: res.meta.totalPages > 1 ? String(res.meta.totalPages) : null });
      }
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [
    search,
    status,
    categoryId,
    user?.role,
    user?.customerId,
    user?.workerId,
    sortBy,
    sortOrder,
    page,
    limit,
    updateParams,
  ]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const hasFilters = Boolean(search || status || categoryId);
  const currentSortPreset = `${sortBy}:${sortOrder}` as SortPreset;
  const pageTitle =
    user?.role === "CUSTOMER"
      ? "Pesanan saya"
      : user?.role === "WORKER"
        ? "Tugas saya"
        : "Semua pesanan";
  const pageDesc =
    user?.role === "CUSTOMER"
      ? "Pantau seluruh pesanan yang Anda buat, status mitra, escrow, hingga penyelesaian."
      : user?.role === "WORKER"
        ? "Daftar pekerjaan yang Anda ambil, status polis asuransi mikro, check-in, dan pencairan upah."
        : "Cari, filter, urutkan, dan pantau seluruh pesanan kerja jangka pendek (1–7 hari) lintas pengguna.";

  return (
    <div className="space-y-6">
      <PageHeader
        title={pageTitle}
        description={pageDesc}
        action={
          user?.role === "WORKER" ? (
            <Link
              to="/explore"
              className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors duration-150 hover:bg-primary-hover"
            >
              <Search className="size-4" aria-hidden="true" />
              Cari pekerjaan baru
            </Link>
          ) : (
            <Link
              to="/orders/new"
              className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors duration-150 hover:bg-primary-hover"
            >
              <Plus className="size-4" aria-hidden="true" />
              Buat pesanan
            </Link>
          )
        }
      />

      {/* Filter, Search, Sort & Limit Bar */}
      <div className="space-y-3 rounded-xl border border-border bg-card p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Cari pesanan"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari kode, judul, area, pemesan..."
              className="h-11 w-full rounded-[10px] border border-input bg-white pl-10 pr-9 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
            />
            {searchInput ? (
              <button
                type="button"
                aria-label="Hapus pencarian"
                onClick={() => {
                  setSearchInput("");
                  updateParams({ search: null, page: null });
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            ) : null}
          </div>

          <select
            aria-label="Filter status pesanan"
            value={status}
            onChange={(e) => updateParams({ status: e.target.value || null, page: null })}
            className="h-11 rounded-[10px] border border-input bg-white px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
          >
            <option value="">Semua status</option>
            {ORDER_STATUSES.map((st) => (
              <option key={st} value={st}>
                {ORDER_STATUS_LABELS[st]}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter kategori pesanan"
            value={categoryId}
            onChange={(e) => updateParams({ categoryId: e.target.value || null, page: null })}
            className="h-11 rounded-[10px] border border-input bg-white px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
          >
            <option value="">Semua kategori</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Urutkan pesanan"
            value={currentSortPreset}
            onChange={(e) => {
              const [nextSortBy, nextSortOrder] = e.target.value.split(":");
              updateParams({
                sortBy: nextSortBy === "createdAt" ? null : nextSortBy,
                sortOrder: nextSortOrder === "desc" ? null : nextSortOrder,
                page: null,
              });
            }}
            className="h-11 rounded-[10px] border border-input bg-white px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
          >
            {SORT_PRESETS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                Urutkan: {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <label htmlFor="orders-limit" className="font-medium">
              Tampilkan per halaman:
            </label>
            <select
              id="orders-limit"
              value={limit}
              onChange={(e) =>
                updateParams({
                  limit: e.target.value === "5" ? null : e.target.value,
                  page: null,
                })
              }
              className="h-9 rounded-lg border border-input bg-white px-2.5 text-xs font-semibold text-foreground"
            >
              {PAGE_LIMITS.map((n) => (
                <option key={n} value={n}>
                  {n} baris
                </option>
              ))}
            </select>
          </div>

          {hasFilters ? (
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                setSearchParams({}, { replace: true });
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground hover:border-primary hover:text-primary"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              Reset semua filter
            </button>
          ) : null}
        </div>
      </div>

      <ErrorAlert error={error} onRetry={loadOrders} />

      {loading ? (
        <TableSkeleton rows={limit} />
      ) : orders.length === 0 ? (
        <EmptyState
          title={
            hasFilters
              ? "Tidak ada pesanan cocok dengan filter"
              : user?.role === "WORKER"
                ? "Belum ada tugas yang Anda ambil"
                : "Belum ada pesanan"
          }
          description={
            hasFilters
              ? "Coba ubah kata kunci pencarian atau reset filter status/kategori."
              : user?.role === "WORKER"
                ? "Jelajahi portal pekerjaan terbuka untuk memilih tugas sesuai keahlian Anda."
                : "Buat pesanan baru untuk memulai alur escrow dan penugasan mitra."
          }
          action={
            hasFilters ? (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  setSearchParams({}, { replace: true });
                }}
                className="inline-flex h-11 items-center rounded-[10px] border border-border bg-card px-4 text-sm font-semibold text-foreground hover:border-primary hover:text-primary"
              >
                Reset filter
              </button>
            ) : user?.role === "WORKER" ? (
              <Link
                to="/explore"
                className="inline-flex h-11 items-center rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
              >
                Cari pekerjaan terbuka
              </Link>
            ) : (
              <Link
                to="/orders/new"
                className="inline-flex h-11 items-center rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
              >
                Buat pesanan baru
              </Link>
            )
          }
        />
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-[#f2f6f2] text-xs font-semibold text-muted-foreground">
                <tr>
                  <th className="px-4 py-3.5">Pesanan &amp; Pemesan</th>
                  <th className="px-4 py-3.5">Kategori</th>
                  <th className="px-4 py-3.5">Jadwal &amp; Kuota</th>
                  <th className="px-4 py-3.5">Escrow</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {orders.map((order) => (
                  <tr
                    key={order.id}
                    className="transition-colors duration-150 hover:bg-[#fbfdfb]"
                  >
                    <td className="px-4 py-3.5">
                      <Link
                        to={`/orders/${order.id}`}
                        className="font-semibold text-foreground hover:text-primary"
                      >
                        <span className="mr-2 rounded bg-[#eef2ee] px-1.5 py-0.5 text-xs font-semibold text-[#1b512d] tabular">
                          {order.orderCode}
                        </span>
                        {order.title}
                      </Link>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {order.customer.name} · {order.locationArea}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-semibold text-foreground">
                      {order.category.name}
                    </td>
                    <td className="px-4 py-3.5 text-xs tabular">
                      <p className="font-semibold text-foreground">
                        {formatDate(order.workDate)} ({order.durationDays} hr)
                      </p>
                      <p className="mt-0.5 text-muted-foreground">
                        Mitra: {order.assignedWorkersCount}/{order.workersNeeded} orang
                      </p>
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-[#1b512d] tabular">
                      {formatRupiah(order.escrowAmount)}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Link
                        to={`/orders/${order.id}`}
                        className="inline-flex h-10 items-center gap-1 rounded-[10px] border border-border bg-card px-3 text-xs font-semibold text-foreground transition-colors duration-150 hover:border-primary hover:text-primary"
                      >
                        Detail
                        <ArrowRight className="size-3.5" aria-hidden="true" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {meta ? (
            <Pagination
              page={meta.page}
              totalPages={meta.totalPages}
              total={meta.total}
              onPageChange={(nextPage) =>
                updateParams({ page: nextPage > 1 ? String(nextPage) : null })
              }
            />
          ) : null}
        </>
      )}
    </div>
  );
}
