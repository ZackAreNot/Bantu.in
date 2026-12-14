import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays, MapPin, Users } from "lucide-react";
import type { AuthUserDto, DashboardSummaryDto, OrderListItemDto } from "@bantuin/shared";
import { formatDate, formatRupiah } from "../../lib/format";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorAlert } from "../../components/ui/ErrorAlert";
import { CardSkeleton, TableSkeleton } from "../../components/ui/LoadingSkeleton";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { ProfileAdminOverview } from "./ProfileAdminOverview";

interface ProfileOverviewTabProps {
  user: AuthUserDto;
  orders: OrderListItemDto[];
  totalOrders: number;
  dashboard: DashboardSummaryDto | null;
  loading: boolean;
  error: unknown;
  onRetry: () => void;
}

const ACTIVE_STATUSES = new Set(["MENUNGGU_MITRA", "TERKONFIRMASI", "BERLANGSUNG", "SENGKETA"]);

function KpiCard({
  label,
  value,
  hint,
  accent = false,
}: {
  label: string;
  value: string | number;
  hint: string;
  accent?: boolean;
}) {
  return (
    <div className="rounded-xl border border-border bg-white p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={`mt-2 text-2xl font-bold tabular ${accent ? "text-primary" : "text-foreground"}`}>
        {value}
      </p>
      <p className="mt-1 text-xs text-muted-foreground tabular">{hint}</p>
    </div>
  );
}

export function ProfileOverviewTab({
  user,
  orders,
  totalOrders,
  dashboard,
  loading,
  error,
  onRetry,
}: ProfileOverviewTabProps) {
  if (loading) {
    return (
      <div className="space-y-5">
        <CardSkeleton count={4} />
        <TableSkeleton rows={4} />
      </div>
    );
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

  if (user.role === "ADMIN" && dashboard) {
    return <ProfileAdminOverview dashboard={dashboard} />;
  }

  const activeOrders = orders.filter((order) => ACTIVE_STATUSES.has(order.status));
  const completedOrders = orders.filter((order) => order.status === "SELESAI");
  const activeEscrow = activeOrders.reduce((sum, order) => sum + order.escrowAmount, 0);
  const pinnedOrders = orders.slice(0, 6);

  return (
    <div className="space-y-6">
      {user.role === "CUSTOMER" && user.customer ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <KpiCard
            label="Saldo dompet"
            value={formatRupiah(user.customer.walletBalance)}
            hint="Siap digunakan untuk escrow pesanan"
            accent
          />
          <KpiCard label="Total pesanan" value={totalOrders} hint="Seluruh riwayat pesanan Anda" />
          <KpiCard
            label="Pesanan & escrow aktif"
            value={`${activeOrders.length} pesanan`}
            hint={`Escrow tertahan: ${formatRupiah(activeEscrow)}`}
          />
          <KpiCard label="Pesanan selesai" value={completedOrders.length} hint="Check-out & cair ke mitra" />
        </div>
      ) : user.role === "WORKER" && user.worker ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <KpiCard
            label="Dompet upah cair"
            value={formatRupiah(user.worker.walletBalance)}
            hint="Upah bersih dari tugas selesai"
            accent
          />
          <KpiCard
            label="Tugas selesai terverifikasi"
            value={`${user.worker.completedJobsCount} tugas`}
            hint="Tercatat di sistem bantu.in"
          />
          <KpiCard label="Tugas aktif" value={`${activeOrders.length} tugas`} hint="Menunggu / berjalan saat ini" />
          <KpiCard
            label="Keahlian aktif"
            value={`${user.worker.categories.length} kategori`}
            hint="Siap dicocokkan ke pesanan"
          />
        </div>
      ) : null}

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-foreground">
            {user.role === "WORKER" ? "Tugas terbaru" : "Pesanan terbaru"}
          </h2>
          <Link to="/orders" className="text-xs font-semibold text-primary hover:underline">
            Lihat semua →
          </Link>
        </div>

        {pinnedOrders.length === 0 ? (
          <EmptyState
            title={user.role === "WORKER" ? "Belum ada tugas terdaftar" : "Belum ada pesanan"}
            description={
              user.role === "WORKER"
                ? "Jelajahi lowongan harian yang sesuai keahlian Anda untuk mulai bertugas."
                : "Buat pesanan pertama Anda untuk mencari mitra terverifikasi."
            }
            action={
              <Link
                to={user.role === "WORKER" ? "/explore" : "/orders/new"}
                className="inline-flex h-11 items-center rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
              >
                {user.role === "WORKER" ? "Cari pekerjaan" : "Buat pesanan baru"}
              </Link>
            }
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {pinnedOrders.map((order) => (
              <Link
                key={order.id}
                to={`/orders/${order.id}`}
                className="group flex flex-col justify-between gap-3 rounded-xl border border-border bg-white p-4 transition-colors hover:border-primary/50"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-primary">{order.orderCode}</span>
                    <StatusBadge status={order.status} />
                  </div>
                  <h3 className="line-clamp-1 text-sm font-semibold text-foreground group-hover:text-primary">
                    {order.title}
                  </h3>
                  <p className="text-xs text-muted-foreground">{order.category.name}</p>
                </div>

                <div className="space-y-2 border-t border-border/70 pt-3 text-xs text-muted-foreground">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="size-3.5" aria-hidden="true" />
                      {order.locationArea}
                    </span>
                    <span className="inline-flex items-center gap-1 tabular">
                      <CalendarDays className="size-3.5" aria-hidden="true" />
                      {formatDate(order.workDate)} ({order.durationDays} hr)
                    </span>
                    <span className="inline-flex items-center gap-1 tabular">
                      <Users className="size-3.5" aria-hidden="true" />
                      {order.assignedWorkersCount}/{order.workersNeeded}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-foreground tabular">{formatRupiah(order.escrowAmount)}</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-primary">
                      Detail
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
