import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays, MapPin } from "lucide-react";
import type {
  AuthUserDto,
  DashboardSummaryDto,
  OrderListItemDto,
} from "@bantuin/shared";
import { formatDate, formatDateTime, formatOrderActivity, formatRupiah } from "../../lib/format";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorAlert } from "../../components/ui/ErrorAlert";
import { TableSkeleton } from "../../components/ui/LoadingSkeleton";
import { StatusBadge } from "../../components/ui/StatusBadge";

interface ProfileHistoryTabProps {
  user: AuthUserDto;
  orders: OrderListItemDto[];
  dashboard: DashboardSummaryDto | null;
  loading: boolean;
  error: unknown;
  onRetry: () => void;
}

type HistoryFilter = "ALL" | "ACTIVE" | "COMPLETED" | "CANCELLED";

const FILTER_OPTIONS: { key: HistoryFilter; label: string }[] = [
  { key: "ALL", label: "Semua" },
  { key: "ACTIVE", label: "Aktif" },
  { key: "COMPLETED", label: "Selesai" },
  { key: "CANCELLED", label: "Dibatalkan" },
];

export function ProfileHistoryTab({
  user,
  orders,
  dashboard,
  loading,
  error,
  onRetry,
}: ProfileHistoryTabProps) {
  const [filter, setFilter] = useState<HistoryFilter>("ALL");

  if (loading) {
    return <TableSkeleton rows={5} />;
  }

  if (error) {
    return (
      <div className="space-y-4">
        <ErrorAlert error={error} />
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex h-11 items-center rounded-[10px] border border-border bg-white px-4 text-sm font-semibold text-foreground hover:bg-muted"
        >
          Coba lagi
        </button>
      </div>
    );
  }

  if (user.role === "ADMIN") {
    const logs = dashboard?.recentLogs ?? [];
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-foreground">Log aktivitas transaksi</h2>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/orders?status=SENGKETA"
              className="inline-flex h-10 items-center rounded-[10px] border border-border bg-white px-3 text-xs font-semibold text-foreground hover:bg-muted"
            >
              Mediasi SOS
            </Link>
            <Link
              to="/orders"
              className="inline-flex h-10 items-center rounded-[10px] bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
            >
              Semua pesanan →
            </Link>
          </div>
        </div>

        {logs.length === 0 ? (
          <EmptyState
            title="Belum ada log transaksi"
            description="Catatan transaksi pesanan akan tampil otomatis di sini."
          />
        ) : (
          <div className="divide-y divide-border rounded-xl border border-border bg-white">
            {logs.map((log) => (
              <Link
                key={log.id}
                to={`/orders/${log.orderId}`}
                className="flex flex-col gap-1.5 p-4 transition-colors hover:bg-[#f6f8f6]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-sidebar-accent px-2 py-0.5 text-xs font-semibold text-sidebar-accent-foreground">
                      {formatOrderActivity(log.action)}
                    </span>
                    <span className="font-mono text-xs font-semibold text-primary">
                      {log.orderCode}
                    </span>
                    <span className="text-xs text-muted-foreground">({log.actorRole})</span>
                  </div>
                  <span className="text-xs text-muted-foreground tabular">
                    {formatDateTime(log.createdAt)}
                  </span>
                </div>
                <p className="text-sm font-semibold text-foreground">{log.orderTitle}</p>
                <p className="text-xs text-muted-foreground">{log.note}</p>
              </Link>
            ))}
          </div>
        )}
      </div>
    );
  }

  const filtered = orders.filter((order) => {
    if (filter === "ACTIVE") {
      return (
        order.status === "MENUNGGU_MITRA" ||
        order.status === "TERKONFIRMASI" ||
        order.status === "BERLANGSUNG" ||
        order.status === "SENGKETA"
      );
    }
    if (filter === "COMPLETED") return order.status === "SELESAI";
    if (filter === "CANCELLED") return order.status === "DIBATALKAN";
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter status riwayat">
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setFilter(opt.key)}
              className={`h-10 rounded-[10px] border px-3 text-xs font-semibold transition-colors ${
                filter === opt.key
                  ? "border-primary bg-sidebar-accent text-sidebar-accent-foreground"
                  : "border-border bg-white text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <Link to="/orders" className="text-xs font-semibold text-primary hover:underline">
          Kelola di halaman daftar →
        </Link>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="Tidak ada data untuk filter ini"
          description="Coba pilih filter status lain atau lihat daftar lengkap pesanan."
          action={
            <button
              type="button"
              onClick={() => setFilter("ALL")}
              className="inline-flex h-11 items-center rounded-[10px] border border-border bg-white px-4 text-sm font-semibold text-foreground hover:bg-muted"
            >
              Tampilkan semua
            </button>
          }
        />
      ) : (
        <div className="divide-y divide-border rounded-xl border border-border bg-white">
          {filtered.map((order) => (
            <div
              key={order.id}
              className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-primary">
                    {order.orderCode}
                  </span>
                  <StatusBadge status={order.status} />
                </div>
                <p className="truncate text-sm font-semibold text-foreground">{order.title}</p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  <span>{order.category.name}</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-3.5" aria-hidden="true" />
                    {order.locationArea}
                  </span>
                  <span className="inline-flex items-center gap-1 tabular">
                    <CalendarDays className="size-3.5" aria-hidden="true" />
                    {formatDate(order.workDate)} ({order.durationDays} hr)
                  </span>
                </div>
              </div>

              <div className="flex shrink-0 items-center justify-between gap-4 sm:justify-end">
                <span className="text-sm font-bold text-foreground tabular">
                  {formatRupiah(order.escrowAmount)}
                </span>
                <Link
                  to={`/orders/${order.id}`}
                  className="inline-flex h-10 items-center gap-1 rounded-[10px] border border-border bg-[#f6f8f6] px-3 text-xs font-semibold text-foreground hover:bg-muted"
                >
                  Detail
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
