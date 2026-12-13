import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, Pause, Play, Plus, RefreshCw, RotateCcw } from "lucide-react";
import {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  type CategoryDto,
  type DashboardSummaryDto,
  type OrderStatus,
} from "@bantuin/shared";
import { categoriesApi, dashboardApi } from "../lib/api";
import { getRoleHomePath, useAuth } from "../lib/auth-context";
import { formatDateTime } from "../lib/format";
import { PageHeader } from "../components/ui/PageHeader";
import { CardSkeleton, TableSkeleton } from "../components/ui/LoadingSkeleton";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import {
  DashboardBreakdownGrid,
  DashboardKpiGrid,
  DashboardRecentLogs,
} from "../features/dashboard/DashboardCards";

const AUTO_REFRESH_SECONDS = 15;

export function DashboardPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";
  const [summary, setSummary] = useState<DashboardSummaryDto | null>(null);
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [categoryId, setCategoryId] = useState("");
  const [status, setStatus] = useState<OrderStatus | "">("");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [paused, setPaused] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(AUTO_REFRESH_SECONDS);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  useEffect(() => {
    categoriesApi
      .list(false)
      .then(setCategories)
      .catch(() => {
        /* Dropdown filter kategori bersifat opsional bila gagal */
      });
  }, []);

  const loadSummary = useCallback(
    async (isInitial = false) => {
      if (!isAdmin) return;
      if (isInitial) setLoading(true);
      setRefreshing(true);
      setError(null);
      try {
        const data = await dashboardApi.getSummary({ categoryId, status });
        setSummary(data);
        setLastUpdated(new Date());
      } catch (err) {
        setError(err);
      } finally {
        setLoading(false);
        setRefreshing(false);
        setSecondsLeft(AUTO_REFRESH_SECONDS);
      }
    },
    [isAdmin, categoryId, status],
  );

  useEffect(() => {
    if (isAdmin) {
      void loadSummary(true);
    } else {
      setLoading(false);
    }
  }, [isAdmin, loadSummary]);

  // Auto-refresh setiap 15 detik saat tab aktif, dibersihkan saat unmount
  useEffect(() => {
    if (!isAdmin || paused) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isAdmin, paused]);

  useEffect(() => {
    if (isAdmin && !paused && secondsLeft === 0 && !refreshing) {
      void loadSummary(false);
    }
  }, [isAdmin, paused, secondsLeft, refreshing, loadSummary]);

  if (user && !isAdmin) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Dashboard monitoring"
          description="Ringkasan operasional lintas pengguna khusus untuk Admin / Mediator."
        />
        <EmptyState
          title="Akses terbatas untuk Admin"
          description="Masuk menggunakan akun Admin Operasional (admin@bantu.in) untuk melihat dashboard monitoring global."
          action={
            <Link
              to={getRoleHomePath(user.role)}
              className="inline-flex h-11 items-center rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
            >
              Kembali ke ruang kerja Anda
            </Link>
          }
        />
      </div>
    );
  }

  const sengketaCount =
    summary?.byStatus.find((item) => item.status === "SENGKETA")?.count ?? 0;
  const hasFilter = Boolean(categoryId || status);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard monitoring"
        description="Ringkasan global seluruh pesanan, dana escrow aktif, upah cair, dan mitra tersedia langsung dari PostgreSQL."
        action={
          <Link
            to="/orders/new"
            className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors duration-150 hover:bg-primary-hover"
          >
            <Plus className="size-4" aria-hidden="true" />
            Buat pesanan
          </Link>
        }
      />

      {/* Bar Filter Global & Kontrol Auto-Refresh */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter kategori dashboard"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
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
            aria-label="Filter status dashboard"
            value={status}
            onChange={(e) => setStatus(e.target.value as OrderStatus | "")}
            className="h-11 rounded-[10px] border border-input bg-white px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
          >
            <option value="">Semua status</option>
            {ORDER_STATUSES.map((st) => (
              <option key={st} value={st}>
                {ORDER_STATUS_LABELS[st]}
              </option>
            ))}
          </select>

          {hasFilter ? (
            <button
              type="button"
              onClick={() => {
                setCategoryId("");
                setStatus("");
              }}
              className="inline-flex h-11 items-center gap-1.5 rounded-[10px] border border-border bg-card px-3.5 text-xs font-semibold text-foreground hover:border-primary hover:text-primary"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              Reset filter
            </button>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className="tabular">
            {paused
              ? "Auto-refresh dijeda"
              : `Auto-refresh dalam ${secondsLeft} dtk`}
            {lastUpdated ? ` · Update ${formatDateTime(lastUpdated)}` : ""}
          </span>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-border bg-card px-3 text-xs font-semibold text-foreground hover:border-primary hover:text-primary"
          >
            {paused ? <Play className="size-3.5" /> : <Pause className="size-3.5" />}
            {paused ? "Lanjutkan" : "Jeda"}
          </button>
          <button
            type="button"
            disabled={refreshing}
            onClick={() => loadSummary(false)}
            className="inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-secondary px-3 text-xs font-semibold text-secondary-foreground hover:bg-[#cfe9b4] disabled:opacity-50"
          >
            <RefreshCw className={`size-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      <ErrorAlert error={error} onRetry={() => loadSummary(true)} />

      {sengketaCount > 0 ? (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-destructive/30 bg-[color-mix(in_srgb,var(--destructive)_7%,var(--card))] p-4 text-sm text-destructive sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="size-5 shrink-0" aria-hidden="true" />
            <p className="font-semibold">
              Terdapat {sengketaCount} pesanan dalam status SENGKETA (SOS) yang menahan dana
              escrow dan membutuhkan mediasi.
            </p>
          </div>
          <Link
            to="/orders?status=SENGKETA"
            className="inline-flex h-10 shrink-0 items-center justify-center rounded-[10px] bg-destructive px-3.5 text-xs font-semibold text-white hover:opacity-90"
          >
            Tinjau sengketa
          </Link>
        </div>
      ) : null}

      {loading && !summary ? (
        <div className="space-y-6">
          <CardSkeleton count={4} />
          <TableSkeleton rows={5} />
        </div>
      ) : !summary ? null : summary.totals.totalOrders === 0 && !hasFilter ? (
        <EmptyState
          title="Belum ada pesanan tercatat"
          description="Mulai buat pesanan pertama untuk melihat statistik escrow, penugasan mitra, dan aktivitas transaksi secara otomatis."
          action={
            <Link
              to="/orders/new"
              className="inline-flex h-11 items-center rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
            >
              Buat pesanan pertama
            </Link>
          }
        />
      ) : (
        <>
          <DashboardKpiGrid totals={summary.totals} />
          <DashboardBreakdownGrid
            byStatus={summary.byStatus}
            byCategory={summary.byCategory}
            totalOrders={summary.totals.totalOrders}
          />
          <DashboardRecentLogs logs={summary.recentLogs} />
        </>
      )}
    </div>
  );
}
