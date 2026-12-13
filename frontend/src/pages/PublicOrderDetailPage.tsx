import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock3,
  MapPin,
  ShieldCheck,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import type { OrderDetailDto } from "@bantuin/shared";
import { ordersApi } from "../lib/api";
import { useAuth } from "../lib/auth-context";
import { formatDate, formatRupiah } from "../lib/format";
import { PublicLayout } from "../components/layout/PublicLayout";
import { StatusBadge } from "../components/ui/StatusBadge";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { EmptyState } from "../components/ui/EmptyState";

export function PublicOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user, refreshUser } = useAuth();

  const [order, setOrder] = useState<OrderDetailDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const [claiming, setClaiming] = useState(false);
  const [claimError, setClaimError] = useState<unknown>(null);
  const [claimSuccess, setClaimSuccess] = useState(false);

  const loadOrder = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const detail = await ordersApi.getById(id);
      setOrder(detail);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadOrder();
  }, [loadOrder]);

  async function handleClaimJob() {
    if (!order || !user?.workerId) return;
    setClaiming(true);
    setClaimError(null);
    try {
      const updated = await ordersApi.assign(order.id, {
        workerId: user.workerId,
        actorRole: "WORKER",
      });
      setOrder(updated);
      setClaimSuccess(true);
      await refreshUser();
    } catch (err) {
      setClaimError(err);
    } finally {
      setClaiming(false);
    }
  }

  const netWorkerWage = order ? order.dailyRateSnapshot * order.durationDays : 0;
  const remainingSlots = order ? Math.max(0, order.workersNeeded - order.assignedWorkersCount) : 0;
  const isWorkerAlreadyAssigned = Boolean(
    order &&
      user?.workerId &&
      order.assignments.some((a) => a.workerId === user.workerId && a.status !== "CANCELLED"),
  );
  const isOwnerCustomer = Boolean(
    order && user?.role === "CUSTOMER" && user.customerId === order.customer.id,
  );
  const workerHasMatchingSkill = Boolean(
    order &&
      user?.worker?.categories.some((cat) => cat.id === order.category.id),
  );

  return (
    <PublicLayout>
      <div className="mx-auto max-w-[80rem] px-4 py-8 sm:px-6 lg:px-8">
        <Link
          to="/explore"
          className="inline-flex min-h-11 items-center gap-2 rounded-[10px] px-2 text-sm font-semibold text-muted-foreground transition-colors hover:bg-secondary/60 hover:text-[#1b512d]"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Kembali ke Cari pekerjaan
        </Link>

        {loading ? (
          <div className="mt-5 grid gap-6 lg:grid-cols-3">
            <div className="h-80 animate-pulse rounded-xl border border-border bg-white p-6 lg:col-span-2" />
            <div className="h-64 animate-pulse rounded-xl border border-border bg-white p-6" />
          </div>
        ) : error ? (
          <div className="mt-5">
            <ErrorAlert error={error} onRetry={loadOrder} />
          </div>
        ) : !order ? (
          <div className="mt-5">
            <EmptyState
              title="Pekerjaan tidak ditemukan"
              description="Lowongan yang Anda buka tidak tersedia atau tautannya sudah tidak berlaku."
              action={
                <Link
                  to="/explore"
                  className="inline-flex h-11 items-center rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground"
                >
                  Cari pekerjaan lain
                </Link>
              }
            />
          </div>
        ) : (
          <div className="mt-5 grid gap-6 lg:grid-cols-3 lg:items-start">
            {/* Left 2/3: Job Details */}
            <div className="space-y-6 lg:col-span-2">
              <article className="rounded-xl border border-border bg-white p-6 sm:p-7">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-[#e8f2eb] px-2.5 py-1 text-xs font-semibold text-[#1b512d]">
                    {order.category.name}
                  </span>
                  <StatusBadge status={order.status} />
                  <span className="font-mono text-xs text-muted-foreground">{order.orderCode}</span>
                </div>

                <h1 className="mt-4 text-2xl font-semibold tracking-[-0.025em] text-foreground sm:text-3xl">
                  {order.title}
                </h1>

                <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                    <Building2 className="size-4 text-primary" aria-hidden="true" />
                    {order.customer.name}
                  </span>
                  <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-semibold">
                    {order.customer.type === "UMKM" ? "UMKM Terverifikasi" : "Individu Terverifikasi"}
                  </span>
                </div>

                <dl className="mt-6 grid grid-cols-1 gap-4 rounded-xl bg-[#f4f8f5] p-4 text-sm sm:grid-cols-2">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                    <div>
                      <dt className="text-xs text-muted-foreground">Lokasi kerja</dt>
                      <dd className="font-semibold text-foreground">{order.locationArea}</dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <CalendarDays className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                    <div>
                      <dt className="text-xs text-muted-foreground">Tanggal mulai</dt>
                      <dd className="font-semibold text-foreground tabular">
                        {formatDate(order.workDate)}
                      </dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Clock3 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                    <div>
                      <dt className="text-xs text-muted-foreground">Durasi kerja</dt>
                      <dd className="font-semibold text-foreground tabular">
                        {order.durationDays} hari (1–7 hari)
                      </dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Users className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                    <div>
                      <dt className="text-xs text-muted-foreground">Kuota mitra</dt>
                      <dd className="font-semibold text-foreground tabular">
                        {order.assignedWorkersCount} / {order.workersNeeded} terisi
                      </dd>
                    </div>
                  </div>
                </dl>

                <div className="mt-6 border-t border-border pt-6">
                  <h2 className="text-base font-semibold text-foreground">
                    Rincian lingkup tugas
                  </h2>
                  <p className="mt-2 whitespace-pre-line text-base leading-7 text-foreground/85">
                    {order.taskScope}
                  </p>
                </div>

                <div className="mt-6 grid gap-3 border-t border-border pt-6 sm:grid-cols-2">
                  <div className="rounded-xl bg-[#f2f6f2] p-4">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#1b512d]">
                      <Wallet className="size-4 text-primary" aria-hidden="true" />
                      <span>Dana aman di escrow</span>
                    </div>
                    <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
                      Total dana {formatRupiah(order.escrowAmount)} sudah ditahan dari saldo pemesan
                      dan otomatis cair ke dompet mitra saat pekerjaan selesai.
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#f2f6f2] p-4">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#1b512d]">
                      <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
                      <span>Polis asuransi kerja mikro</span>
                    </div>
                    <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
                      Premi {formatRupiah(order.insuranceFeeSnapshot)}/hari ditanggung pemesan.
                      Nomor polis terbit otomatis saat mitra check-in.
                    </p>
                  </div>
                </div>
              </article>

              {/* Assigned workers preview */}
              {order.assignments.length > 0 ? (
                <section className="rounded-xl border border-border bg-white p-6">
                  <h2 className="text-base font-semibold text-foreground">
                    Mitra yang sudah tergabung ({order.assignedWorkersCount}/{order.workersNeeded})
                  </h2>
                  <ul className="mt-4 divide-y divide-border">
                    {order.assignments.map((item) => (
                      <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                        <div>
                          <p className="font-semibold text-foreground">{item.worker.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {item.worker.area} · {item.worker.completedJobsCount} pekerjaan selesai
                          </p>
                        </div>
                        <span className="rounded-md bg-secondary px-2.5 py-1 text-xs font-semibold text-[#1b512d]">
                          {item.status}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
            </div>

            {/* Right 1/3: Sticky Role-Contextual Action Card */}
            <aside className="space-y-4 rounded-xl border border-border bg-white p-6 shadow-[0_18px_46px_-40px_rgb(27_81_45/0.8)] lg:sticky lg:top-24">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Upah bersih per mitra
                </p>
                <p className="mt-1 text-3xl font-bold tracking-[-0.025em] text-[#1b512d] tabular">
                  {formatRupiah(netWorkerWage)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground tabular">
                  Tarif standar {formatRupiah(order.dailyRateSnapshot)}/hari × {order.durationDays}{" "}
                  hari (tanpa potongan asuransi dari upah)
                </p>
              </div>

              <div className="border-t border-border pt-4">
                <ErrorAlert error={claimError} />

                {claimSuccess ? (
                  <div className="mb-4 rounded-xl border border-primary/30 bg-success-soft p-3.5 text-sm text-[#17462d]">
                    <p className="flex items-center gap-2 font-semibold">
                      <CheckCircle2 className="size-4 shrink-0 text-primary" />
                      Pekerjaan berhasil diambil!
                    </p>
                    <p className="mt-1 text-xs leading-5">
                      Anda tercatat pada penugasan pesanan ini. Lanjutkan check-in di ruang kerja
                      tugas saat tiba di lokasi.
                    </p>
                  </div>
                ) : null}

                {/* Case 1: Guest */}
                {!user ? (
                  <div className="space-y-3">
                    <p className="text-sm leading-6 text-muted-foreground">
                      Masuk sebagai <strong>Mitra Pekerja</strong> untuk mengambil pekerjaan ini,
                      atau sebagai <strong>Pencari Jasa</strong> untuk membuat pesanan serupa.
                    </p>
                    <Link
                      to={`/login?next=${encodeURIComponent(`/explore/${order.id}`)}`}
                      className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
                    >
                      Masuk untuk ambil pekerjaan
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                    <Link
                      to="/register?role=WORKER"
                      className="inline-flex h-11 w-full items-center justify-center rounded-[10px] border border-border bg-white px-4 text-sm font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
                    >
                      Daftar akun mitra baru
                    </Link>
                  </div>
                ) : user.role === "WORKER" ? (
                  /* Case 2: Signed-in WORKER */
                  isWorkerAlreadyAssigned ? (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 rounded-xl bg-success-soft p-3.5 text-xs font-semibold text-[#17462d]">
                        <BadgeCheck className="size-4 shrink-0 text-primary" />
                        <span>Anda sudah tergabung di pekerjaan ini.</span>
                      </div>
                      <Link
                        to={`/orders/${order.id}`}
                        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
                      >
                        Buka di Ruang Kerja Tugas
                        <ArrowRight className="size-4" aria-hidden="true" />
                      </Link>
                    </div>
                  ) : order.status === "MENUNGGU_MITRA" && remainingSlots > 0 ? (
                    <div className="space-y-3">
                      {!workerHasMatchingSkill ? (
                        <p className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs leading-5 text-amber-900">
                          Kategori <strong>{order.category.name}</strong> belum ada di daftar
                          keahlian profil Anda. Anda bisa menambahkannya di{" "}
                          <Link to="/profile" className="font-semibold underline">
                            Profil &amp; Keahlian
                          </Link>{" "}
                          atau tetap klik tombol untuk menguji validasi <code>SKILL_MISMATCH</code>.
                        </p>
                      ) : null}
                      <button
                        type="button"
                        disabled={claiming}
                        onClick={handleClaimJob}
                        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-50"
                      >
                        <UserPlus className="size-4" aria-hidden="true" />
                        {claiming ? "Memproses pengambilan..." : "Ambil Pekerjaan Ini"}
                      </button>
                      <p className="text-xs leading-5 text-muted-foreground">
                        Sistem memverifikasi KYC, status ketersediaan, dan kesesuaian keahlian Anda
                        secara atomik di backend.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <p className="rounded-xl bg-muted/60 p-3.5 text-sm text-muted-foreground">
                        Lowongan ini sudah tidak menerima mitra baru (status:{" "}
                        <strong>{order.status}</strong>).
                      </p>
                      <Link
                        to="/explore"
                        className="inline-flex h-11 w-full items-center justify-center rounded-[10px] border border-border bg-white px-4 text-sm font-semibold text-foreground hover:border-primary hover:text-primary"
                      >
                        Cari lowongan terbuka lain
                      </Link>
                    </div>
                  )
                ) : user.role === "CUSTOMER" ? (
                  /* Case 3: Signed-in CUSTOMER */
                  <div className="space-y-3">
                    {isOwnerCustomer ? (
                      <>
                        <p className="text-sm text-muted-foreground">
                          Ini adalah pesanan yang Anda buat. Kelola status, edit detail, atau
                          konfirmasi penyelesaian di ruang kerja.
                        </p>
                        <Link
                          to={`/orders/${order.id}`}
                          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
                        >
                          Kelola pesanan ini
                          <ArrowRight className="size-4" aria-hidden="true" />
                        </Link>
                      </>
                    ) : (
                      <>
                        <p className="text-sm text-muted-foreground">
                          Anda masuk sebagai <strong>Pencari Jasa</strong>. Ingin memesan tenaga
                          harian di kategori {order.category.name}?
                        </p>
                        <Link
                          to="/orders/new"
                          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
                        >
                          Buat pesanan serupa
                          <ArrowRight className="size-4" aria-hidden="true" />
                        </Link>
                      </>
                    )}
                  </div>
                ) : (
                  /* Case 4: Signed-in ADMIN */
                  <div className="space-y-3">
                    <p className="text-sm text-muted-foreground">
                      Anda masuk sebagai <strong>Admin / Mediator</strong>. Kelola penugasan mitra,
                      log transaksi, atau mediasi SOS dari ruang kerja operasional.
                    </p>
                    <Link
                      to={`/orders/${order.id}`}
                      className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
                    >
                      Buka di Ruang Kerja Admin
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </div>
                )}
              </div>
            </aside>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
