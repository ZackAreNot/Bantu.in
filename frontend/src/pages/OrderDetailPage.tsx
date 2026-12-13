import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Calendar, MapPin, Shield, User, Users } from "lucide-react";
import type { OrderDetailDto } from "@bantuin/shared";
import { ordersApi } from "../lib/api";
import { useAuth } from "../lib/auth-context";
import { formatDate, formatRupiah } from "../lib/format";
import { PageHeader } from "../components/ui/PageHeader";
import { StatusBadge } from "../components/ui/StatusBadge";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { EmptyState } from "../components/ui/EmptyState";
import { CardSkeleton, TableSkeleton } from "../components/ui/LoadingSkeleton";
import { OrderActionPanel } from "../features/orders/OrderActionPanel";
import { OrderActivityTimeline } from "../features/orders/OrderActivityTimeline";

export function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user, refreshUser } = useAuth();

  const [order, setOrder] = useState<OrderDetailDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const loadOrder = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await ordersApi.getById(id);
      setOrder(data);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={order ? `${order.orderCode} — ${order.title}` : "Detail pesanan"}
        description={
          order
            ? `${order.category.name} · Dibuat ${formatDate(order.createdAt)}`
            : `ID Pesanan: ${id ?? "-"}`
        }
        action={
          <Link
            to="/orders"
            className="inline-flex h-11 items-center gap-2 rounded-[10px] border border-border bg-card px-4 text-sm font-semibold text-foreground hover:border-primary hover:text-primary"
          >
            <ArrowLeft className="size-4" />
            Kembali ke Daftar
          </Link>
        }
      />

      {loading ? (
        <div className="space-y-4">
          <CardSkeleton count={3} />
          <TableSkeleton rows={4} />
        </div>
      ) : error ? (
        <ErrorAlert error={error} onRetry={loadOrder} />
      ) : !order ? (
        <EmptyState
          title="Pesanan tidak ditemukan"
          description="Data pesanan dengan ID tersebut tidak tersedia atau telah dihapus."
          action={
            <Link
              to="/orders"
              className="inline-flex h-11 items-center rounded-[10px] bg-primary px-4 text-sm font-semibold text-white"
            >
              Lihat Semua Pesanan
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Kolom Kiri (2/3): Info Pesanan, Escrow, Mitra & Timeline */}
          <div className="space-y-6 lg:col-span-2">
            <div className="rounded-xl border border-border bg-card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <StatusBadge status={order.status} />
                <span className="text-xs font-semibold text-muted-foreground tabular">
                  Kuota Mitra: {order.assignedWorkersCount} / {order.workersNeeded} orang
                </span>
              </div>

              <p className="text-base leading-7 text-foreground">{order.taskScope}</p>

              {order.disputeReason && (
                <div className="rounded-xl border border-destructive/30 bg-[color-mix(in_srgb,var(--destructive)_8%,var(--card))] p-3.5 text-sm text-destructive">
                  <span className="font-semibold">Alasan Sengketa (SOS):</span>{" "}
                  {order.disputeReason}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 border-t border-border pt-4 text-sm sm:grid-cols-2">
                <div className="flex items-start gap-2.5">
                  <User className="mt-0.5 size-4 text-primary" />
                  <div>
                    <p className="text-xs text-muted-foreground">Pemesan</p>
                    <p className="font-semibold text-foreground">
                      {order.customer.name} ({order.customer.type})
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 size-4 text-primary" />
                  <div>
                    <p className="text-xs text-muted-foreground">Lokasi Kerja</p>
                    <p className="font-semibold text-foreground">{order.locationArea}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Calendar className="mt-0.5 size-4 text-primary" />
                  <div>
                    <p className="text-xs text-muted-foreground">Jadwal &amp; Durasi</p>
                    <p className="font-semibold text-foreground tabular">
                      {formatDate(order.workDate)} · {order.durationDays} hari
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Users className="mt-0.5 size-4 text-primary" />
                  <div>
                    <p className="text-xs text-muted-foreground">Kebutuhan Pekerja</p>
                    <p className="font-semibold text-foreground tabular">
                      {order.workersNeeded} mitra
                    </p>
                  </div>
                </div>
              </div>

              {/* Rincian Escrow */}
              <div className="rounded-xl bg-[#f2f6f2] p-4 space-y-2 text-sm tabular">
                <div className="flex justify-between text-muted-foreground">
                  <span>
                    Subtotal Upah ({formatRupiah(order.dailyRateSnapshot)} × {order.durationDays} hr
                    × {order.workersNeeded} org)
                  </span>
                  <span className="font-medium text-foreground">
                    {formatRupiah(order.wageSubtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>
                    Premi Asuransi Mikro ({formatRupiah(order.insuranceFeeSnapshot)} ×{" "}
                    {order.durationDays} hr × {order.workersNeeded} org)
                  </span>
                  <span className="font-medium text-foreground">
                    {formatRupiah(order.insuranceTotal)}
                  </span>
                </div>
                {order.cancelCompensation > 0 && (
                  <div className="flex justify-between text-destructive">
                    <span>Kompensasi Pembatalan Mitra (20%)</span>
                    <span className="font-semibold">
                      {formatRupiah(order.cancelCompensation)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-t border-border pt-2 text-base font-semibold text-[#1b512d]">
                  <span>Total Dana Escrow</span>
                  <span>{formatRupiah(order.escrowAmount)}</span>
                </div>
              </div>
            </div>

            {/* Daftar Mitra Ditugaskan & Polis Asuransi */}
            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center gap-2">
                <Shield className="size-4 text-primary" />
                <h2 className="text-lg font-semibold text-foreground">
                  Penugasan Mitra &amp; Polis Asuransi Mikro
                </h2>
              </div>

              {order.assignments.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">
                  Belum ada mitra yang ditugaskan pada pesanan ini.
                </p>
              ) : (
                <div className="mt-4 divide-y divide-border">
                  {order.assignments.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="font-semibold text-foreground">{item.worker.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {item.worker.area} · {item.worker.phone} · Selesai:{" "}
                          {item.worker.completedJobsCount} kerja
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                          <span className="rounded-md bg-muted px-2 py-0.5 font-semibold text-foreground">
                            {item.status}
                          </span>
                          <span
                            className={`rounded-md px-2 py-0.5 font-semibold ${
                              item.insuranceActive
                                ? "bg-success-soft text-[#17462d]"
                                : "bg-muted text-muted-foreground"
                            }`}
                          >
                            {item.insurancePolicyCode
                              ? `Polis: ${item.insurancePolicyCode} (${item.insuranceActive ? "AKTIF" : "NONAKTIF"})`
                              : "Polis belum aktif"}
                          </span>
                        </div>
                      </div>
                      <div className="text-left sm:text-right tabular">
                        <p className="text-xs text-muted-foreground">
                          {item.payoutAmount > 0
                            ? order.status === "DIBATALKAN"
                              ? "Kompensasi Cair"
                              : "Upah Cair"
                            : order.status === "DIBATALKAN"
                              ? "Upah Cair"
                              : "Estimasi Upah (di Escrow)"}
                        </p>
                        <p className="text-sm font-semibold text-foreground">
                          {item.payoutAmount > 0
                            ? formatRupiah(item.payoutAmount)
                            : order.status === "DIBATALKAN"
                              ? formatRupiah(0)
                              : formatRupiah(order.dailyRateSnapshot * order.durationDays)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <OrderActivityTimeline logs={order.activityLogs} />
          </div>

          {/* Kolom Kanan (1/3): Panel Aksi Status */}
          <div>
            {user ? (
              <OrderActionPanel
                order={order}
                user={user}
                onUpdated={(updated) => {
                  setOrder(updated);
                  void refreshUser();
                }}
              />
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
