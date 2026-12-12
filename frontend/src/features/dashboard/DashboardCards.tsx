import { Link } from "react-router-dom";
import {
  ArrowRight,
  BriefcaseBusiness,
  ClipboardList,
  Clock,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import type { DashboardSummaryDto } from "@bantuin/shared";
import { formatDateTime, formatRupiah } from "../../lib/format";
import { StatusBadge } from "../../components/ui/StatusBadge";

export function DashboardKpiGrid({ totals }: { totals: DashboardSummaryDto["totals"] }) {
  const cards = [
    {
      label: "Total pesanan",
      value: totals.totalOrders.toLocaleString("id-ID"),
      subtext: "Agregasi seluruh data DB",
      icon: ClipboardList,
      tint: "bg-[#def4c6] text-[#1b512d]",
    },
    {
      label: "Dana escrow aktif",
      value: formatRupiah(totals.activeEscrowAmount),
      subtext: `${totals.activeInsurancePolicies} polis asuransi mikro aktif`,
      icon: ShieldCheck,
      tint: "bg-success-soft text-[#17462d]",
    },
    {
      label: "Total upah cair",
      value: formatRupiah(totals.disbursedWagesAmount),
      subtext: "Upah & kompensasi ke mitra",
      icon: Wallet,
      tint: "bg-opportunity-soft text-opportunity-foreground",
    },
    {
      label: "Mitra tersedia",
      value: `${totals.availableWorkersCount} / ${totals.totalWorkersCount}`,
      subtext: "Terverifikasi KYC & siap tugas",
      icon: Users,
      tint: "bg-[#e5f1e8] text-[#1b512d]",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="rounded-xl border border-border bg-card p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-muted-foreground">
                {card.label}
              </span>
              <span className={`grid size-9 place-items-center rounded-lg ${card.tint}`}>
                <Icon className="size-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-semibold tracking-[-0.02em] text-foreground tabular">
              {card.value}
            </p>
            <p className="mt-1 text-xs text-muted-foreground tabular">{card.subtext}</p>
          </div>
        );
      })}
    </div>
  );
}

export function DashboardBreakdownGrid({
  byStatus,
  byCategory,
  totalOrders,
}: {
  byStatus: DashboardSummaryDto["byStatus"];
  byCategory: DashboardSummaryDto["byCategory"];
  totalOrders: number;
}) {
  const denom = Math.max(1, totalOrders);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Rekap per Status */}
      <section className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold tracking-[-0.015em] text-foreground">
              Rekap berdasarkan status
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Klik baris untuk menyaring daftar pesanan
            </p>
          </div>
          <span className="rounded-lg bg-[#f2f6f2] px-2.5 py-1 text-xs font-semibold text-[#1b512d] tabular">
            Total {totalOrders}
          </span>
        </div>

        <ul className="mt-4 divide-y divide-border/70">
          {byStatus.map((row) => {
            const pct = Math.round((row.count / denom) * 100);
            return (
              <li key={row.status}>
                <Link
                  to={`/orders?status=${row.status}`}
                  className="block rounded-lg py-3 transition-colors duration-150 hover:bg-[#f6f8f6] sm:px-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <StatusBadge status={row.status} />
                    <div className="text-right text-xs tabular">
                      <span className="font-semibold text-foreground">
                        {row.count} pesanan
                      </span>
                      <span className="mx-1.5 text-muted-foreground">·</span>
                      <span className="text-muted-foreground">
                        {formatRupiah(row.escrowAmount)}
                      </span>
                    </div>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className={`h-full rounded-full ${
                        row.status === "SENGKETA"
                          ? "bg-destructive"
                          : row.status === "DIBATALKAN"
                            ? "bg-muted-foreground/50"
                            : "bg-primary"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Rekap per Kategori */}
      <section className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold tracking-[-0.015em] text-foreground">
              Rekap berdasarkan kategori
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Distribusi pesanan &amp; nilai escrow per layanan
            </p>
          </div>
          <BriefcaseBusiness className="size-5 text-primary" aria-hidden="true" />
        </div>

        {byCategory.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">Belum ada data kategori.</p>
        ) : (
          <ul className="mt-4 divide-y divide-border/70">
            {byCategory.map((row) => {
              const pct = Math.round((row.count / denom) * 100);
              return (
                <li key={row.categoryId}>
                  <Link
                    to={`/orders?categoryId=${row.categoryId}`}
                    className="block rounded-lg py-3 transition-colors duration-150 hover:bg-[#f6f8f6] sm:px-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span className="font-semibold text-foreground">
                        {row.categoryName}
                      </span>
                      <span className="text-xs tabular">
                        <strong className="text-foreground">{row.count} pesanan</strong>
                        <span className="mx-1.5 text-muted-foreground">·</span>
                        <span className="text-muted-foreground">
                          {formatRupiah(row.escrowAmount)}
                        </span>
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-[#1b512d]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

export function DashboardRecentLogs({
  logs,
}: {
  logs: DashboardSummaryDto["recentLogs"];
}) {
  return (
    <section className="rounded-xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Clock className="size-4 text-primary" aria-hidden="true" />
          <h2 className="text-lg font-semibold tracking-[-0.015em] text-foreground">
            Aktivitas transaksi terbaru
          </h2>
        </div>
        <Link
          to="/orders"
          className="inline-flex min-h-10 items-center gap-1.5 rounded-[10px] px-2.5 text-xs font-semibold text-primary hover:bg-secondary"
        >
          Lihat semua pesanan
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>

      {logs.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">
          Belum ada catatan aktivitas untuk filter yang dipilih.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-border/70">
          {logs.map((log) => (
            <li key={log.id} className="py-3.5">
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/orders/${log.orderId}`}
                    className="text-sm font-semibold text-primary hover:underline tabular"
                  >
                    {log.orderCode}
                  </Link>
                  <span className="text-sm font-medium text-foreground">
                    {log.orderTitle}
                  </span>
                  {log.toStatus ? <StatusBadge status={log.toStatus} /> : null}
                </div>
                <time className="shrink-0 text-xs text-muted-foreground tabular">
                  {formatDateTime(log.createdAt)}
                </time>
              </div>
              <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{log.note}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
