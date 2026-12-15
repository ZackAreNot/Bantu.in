import { Link } from "react-router-dom";
import type { DashboardSummaryDto } from "@bantuin/shared";
import { formatDateTime, formatOrderActivity, formatRupiah } from "../../lib/format";
import { StatusBadge } from "../../components/ui/StatusBadge";

export function ProfileAdminOverview({ dashboard }: { dashboard: DashboardSummaryDto }) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-border bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Total pesanan platform</p>
          <p className="mt-2 text-2xl font-bold text-foreground tabular">{dashboard.totals.totalOrders}</p>
          <p className="mt-1 text-xs text-muted-foreground">Seluruh pesanan terdaftar</p>
        </div>
        <div className="rounded-xl border border-border bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Escrow aktif</p>
          <p className="mt-2 text-2xl font-bold text-primary tabular">
            {formatRupiah(dashboard.totals.activeEscrowAmount)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">Dana tertahan di pesanan berjalan</p>
        </div>
        <div className="rounded-xl border border-border bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Upah dicairkan</p>
          <p className="mt-2 text-2xl font-bold text-foreground tabular">
            {formatRupiah(dashboard.totals.disbursedWagesAmount)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">Total upah ke dompet mitra</p>
        </div>
        <div className="rounded-xl border border-border bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Mitra &amp; polis mikro aktif
          </p>
          <p className="mt-2 text-2xl font-bold text-foreground tabular">
            {dashboard.totals.availableWorkersCount}/{dashboard.totals.totalWorkersCount} mitra
          </p>
          <p className="mt-1 text-xs text-muted-foreground tabular">
            {dashboard.totals.activeInsurancePolicies} polis asuransi aktif
          </p>
        </div>
      </div>

      <section className="space-y-3 rounded-xl border border-border bg-white p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-foreground">Rekap status platform</h2>
          <Link to="/dashboard" className="text-xs font-semibold text-primary hover:underline">
            Lihat dashboard →
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {dashboard.byStatus.map((item) => (
            <div key={item.status} className="rounded-xl border border-border bg-[#f6f8f6] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <StatusBadge status={item.status} />
                <span className="text-base font-bold text-foreground tabular">{item.count}</span>
              </div>
              <p className="mt-2 text-xs text-muted-foreground tabular">
                Escrow: {formatRupiah(item.escrowAmount)}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3 rounded-xl border border-border bg-white p-5">
        <h2 className="text-base font-semibold text-foreground">Aktivitas terbaru platform</h2>
        {dashboard.recentLogs.length === 0 ? (
          <p className="text-sm text-muted-foreground">Belum ada aktivitas tercatat.</p>
        ) : (
          <div className="divide-y divide-border">
            {dashboard.recentLogs.slice(0, 6).map((log) => (
              <Link
                key={log.id}
                to={`/orders/${log.orderId}`}
                className="-mx-2 flex flex-wrap items-center justify-between gap-2 rounded-lg px-2 py-3 text-sm hover:bg-[#f6f8f6]"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-foreground">
                    {formatOrderActivity(log.action)} · {log.orderCode}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">{log.orderTitle}</p>
                </div>
                <span className="text-xs text-muted-foreground tabular">{formatDateTime(log.createdAt)}</span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
