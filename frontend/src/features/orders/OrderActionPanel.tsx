import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  Pencil,
  ShieldCheck,
  UserPlus,
  XCircle,
} from "lucide-react";
import {
  calculateCancelCompensation,
  getJakartaDate,
  type AuthUserDto,
  type DisputeDecision,
  type OrderDetailDto,
  type WorkerDto,
} from "@bantuin/shared";
import { ordersApi, workersApi } from "../../lib/api";
import { formatRupiah } from "../../lib/format";
import { ErrorAlert } from "../../components/ui/ErrorAlert";

interface OrderActionPanelProps {
  order: OrderDetailDto;
  user: AuthUserDto;
  onUpdated: (updated: OrderDetailDto) => void;
}

export function OrderActionPanel({ order, user, onUpdated }: OrderActionPanelProps) {
  const actorRole = user.role;
  const isAdmin = user.role === "ADMIN";
  const isOwnerCustomer = user.role === "CUSTOMER" && user.customerId === order.customer.id;
  const isAssignedWorker = Boolean(
    user.role === "WORKER" &&
      user.workerId &&
      order.assignments.some((a) => a.workerId === user.workerId && a.status !== "CANCELLED"),
  );

  const [availableWorkers, setAvailableWorkers] = useState<WorkerDto[]>([]);
  const [loadingWorkers, setLoadingWorkers] = useState(false);
  const [selectedWorkerId, setSelectedWorkerId] = useState("");
  const [note, setNote] = useState("");
  const [reason, setReason] = useState("");
  const [decision, setDecision] = useState<DisputeDecision>("RELEASE_TO_WORKERS");

  // State edit info terbatas (hanya MENUNGGU_MITRA oleh Pemesan pemilik / Admin)
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(order.title);
  const [taskScope, setTaskScope] = useState(order.taskScope);
  const [locationArea, setLocationArea] = useState(order.locationArea);
  const [workDate, setWorkDate] = useState(order.workDate.slice(0, 10));

  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<unknown>(null);

  const canEditInfo = order.status === "MENUNGGU_MITRA" && (isAdmin || isOwnerCustomer);
  const canAdminAssign = order.allowedActions.includes("ASSIGN") && isAdmin;
  const canWorkerSelfAssign =
    order.allowedActions.includes("ASSIGN") &&
    user.role === "WORKER" &&
    Boolean(user.workerId) &&
    !isAssignedWorker;
  const canCheckIn = order.allowedActions.includes("CHECK_IN") && (isAdmin || isAssignedWorker);
  const canComplete = order.allowedActions.includes("COMPLETE") && (isAdmin || isOwnerCustomer);
  const canCancel = order.allowedActions.includes("CANCEL") && (isAdmin || isOwnerCustomer);
  const canReportSos =
    order.allowedActions.includes("REPORT_SOS") &&
    (isAdmin || isOwnerCustomer || isAssignedWorker);
  const canResolveDispute = order.allowedActions.includes("RESOLVE_DISPUTE") && isAdmin;

  const hasAnyAction =
    canEditInfo ||
    canAdminAssign ||
    canWorkerSelfAssign ||
    canCheckIn ||
    canComplete ||
    canCancel ||
    canReportSos ||
    canResolveDispute;

  useEffect(() => {
    setTitle(order.title);
    setTaskScope(order.taskScope);
    setLocationArea(order.locationArea);
    setWorkDate(order.workDate.slice(0, 10));
  }, [order]);

  useEffect(() => {
    setNote("");
    setReason("");
    setActionError(null);
    setIsEditing(false);
    setDecision("RELEASE_TO_WORKERS");
  }, [order.id]);

  useEffect(() => {
    if (!canAdminAssign) return;
    let active = true;
    setLoadingWorkers(true);
    workersApi
      .list({ categoryId: order.category.id, availableOnly: true })
      .then((list) => {
        if (!active) return;
        const assignedIds = new Set(order.assignments.map((a) => a.workerId));
        const eligible = list.filter((w) => !assignedIds.has(w.id));
        setAvailableWorkers(eligible);
        setSelectedWorkerId(eligible[0]?.id ?? "");
      })
      .catch((err) => {
        if (active) setActionError(err);
      })
      .finally(() => {
        if (active) setLoadingWorkers(false);
      });
    return () => {
      active = false;
    };
  }, [canAdminAssign, order.category.id, order.assignments]);

  async function runMutation(fn: () => Promise<OrderDetailDto>, resetFields = true) {
    setSubmitting(true);
    setActionError(null);
    try {
      const updated = await fn();
      if (resetFields) {
        setNote("");
        setReason("");
        setIsEditing(false);
      }
      onUpdated(updated);
    } catch (err) {
      setActionError(err);
    } finally {
      setSubmitting(false);
    }
  }

  const today = getJakartaDate();
  const originalDate = order.workDate.slice(0, 10);
  const earliestDate = workDate === originalDate && originalDate < today ? originalDate : today;

  const cancelPreview = calculateCancelCompensation({
    status: order.status,
    dailyRateSnapshot: order.dailyRateSnapshot,
    escrowAmount: order.escrowAmount,
    assignedWorkersCount: order.assignedWorkersCount,
  });

  return (
    <div className="space-y-4 rounded-xl border border-border bg-card p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-foreground">Kelola pesanan</h2>
        {canEditInfo && (
          <button
            type="button"
            onClick={() => setIsEditing((v) => !v)}
            className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-border bg-card px-3 text-xs font-semibold text-foreground hover:border-primary hover:text-primary"
          >
            <Pencil className="size-3.5" />
            {isEditing ? "Tutup Edit" : "Edit Info"}
          </button>
        )}
      </div>

      <ErrorAlert error={actionError} />

      {/* Form Edit Terbatas saat MENUNGGU_MITRA */}
      {isEditing && canEditInfo && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runMutation(() =>
              ordersApi.updateInfo(order.id, {
                title,
                taskScope,
                locationArea,
                workDate,
                actorRole,
              }),
            );
          }}
          className="space-y-3 rounded-xl border border-border bg-[#f2f6f2] p-4"
        >
          <p className="text-xs font-semibold text-foreground">
            Edit Informasi Pesanan (Hanya sebelum terkonfirmasi)
          </p>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Judul pekerjaan"
            className="h-11 w-full rounded-[10px] border border-input bg-white px-3 text-sm"
          />
          <textarea
            required
            rows={2}
            value={taskScope}
            onChange={(e) => setTaskScope(e.target.value)}
            placeholder="Ruang lingkup tugas"
            className="w-full rounded-[10px] border border-input bg-white p-3 text-sm"
          />
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input
              required
              value={locationArea}
              onChange={(e) => setLocationArea(e.target.value)}
              placeholder="Area lokasi"
              className="h-11 rounded-[10px] border border-input bg-white px-3 text-sm"
            />
            <input
              required
              type="date"
              aria-label="Tanggal mulai kerja"
              min={earliestDate}
              value={workDate}
              onChange={(e) => setWorkDate(e.target.value)}
              className="h-11 rounded-[10px] border border-input bg-white px-3 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-11 w-full items-center justify-center rounded-[10px] bg-primary px-4 text-sm font-semibold text-white hover:bg-[#176646] disabled:opacity-50"
          >
            {submitting ? "Menyimpan..." : "Simpan Perubahan"}
          </button>
        </form>
      )}

      {/* 1A. WORKER SELF-ASSIGN */}
      {canWorkerSelfAssign && user.workerId && (
        <div className="space-y-2.5 rounded-xl border border-primary/30 bg-secondary/40 p-4">
          <p className="text-xs font-semibold text-[#1b512d]">
            Lowongan terbuka ({order.assignedWorkersCount}/{order.workersNeeded} mitra terisi)
          </p>
          <button
            type="button"
            disabled={submitting}
            onClick={() =>
              void runMutation(() =>
                ordersApi.assign(order.id, { workerId: user.workerId!, actorRole: "WORKER" }),
              )
            }
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[10px] bg-primary px-4 text-sm font-semibold text-white hover:bg-[#176646] disabled:opacity-50"
          >
            <UserPlus className="size-4" />
            {submitting ? "Memproses..." : "Ambil Pekerjaan Ini"}
          </button>
        </div>
      )}

      {/* 1B. ADMIN ASSIGN MITRA */}
      {canAdminAssign && (
        <div className="space-y-2.5 rounded-xl border border-border bg-opportunity-soft/60 p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-foreground">
            <span>
              Tugaskan Mitra ({order.assignedWorkersCount}/{order.workersNeeded} terisi)
            </span>
          </div>
          {loadingWorkers ? (
            <p className="text-xs text-muted-foreground">Memuat daftar mitra sesuai keahlian...</p>
          ) : availableWorkers.length === 0 ? (
            <p className="text-xs text-destructive">
              Tidak ada mitra tersedia dengan keahlian kategori ini. Tambah/aktifkan di Master Data.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              <select
                value={selectedWorkerId}
                onChange={(e) => setSelectedWorkerId(e.target.value)}
                className="h-11 rounded-[10px] border border-input bg-white px-3 text-sm"
              >
                {availableWorkers.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} — {w.area} ({w.isKycVerified ? "KYC Terverifikasi" : "Belum KYC"})
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={submitting || !selectedWorkerId}
                onClick={() =>
                  void runMutation(() =>
                    ordersApi.assign(order.id, { workerId: selectedWorkerId, actorRole }),
                  )
                }
                className="inline-flex h-11 items-center justify-center gap-2 rounded-[10px] bg-primary px-4 text-sm font-semibold text-white hover:bg-[#176646] disabled:opacity-50"
              >
                <UserPlus className="size-4" />
                {submitting ? "Menugaskan..." : "Tugaskan Mitra"}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Contextual waiting info for Customer during MENUNGGU_MITRA / TERKONFIRMASI */}
      {isOwnerCustomer && order.status === "MENUNGGU_MITRA" && (
        <div className="flex items-start gap-2.5 rounded-xl bg-[#f2f6f2] p-3.5 text-xs leading-5 text-muted-foreground">
          <Clock3 className="mt-0.5 size-4 shrink-0 text-primary" />
          <span>
            Pesanan Anda tayang di portal pencarian pekerjaan. Menunggu mitra sesuai keahlian
            mengambil pekerjaan ({order.assignedWorkersCount}/{order.workersNeeded} terisi).
          </span>
        </div>
      )}

      {isOwnerCustomer && order.status === "TERKONFIRMASI" && (
        <div className="flex items-start gap-2.5 rounded-xl bg-[#f2f6f2] p-3.5 text-xs leading-5 text-muted-foreground">
          <Clock3 className="mt-0.5 size-4 shrink-0 text-primary" />
          <span>
            Kuota mitra sudah terpenuhi. Menunggu mitra melakukan <strong>Check-in</strong> di
            lokasi untuk memulai kerja dan mengaktifkan polis asuransi mikro.
          </span>
        </div>
      )}

      {/* 2. CHECK-IN & AKTIFKAN ASURANSI */}
      {canCheckIn && (
        <div className="space-y-2.5 rounded-xl border border-primary/30 bg-secondary/40 p-4">
          <p className="text-xs font-semibold text-foreground">
            Mulai Pekerjaan &amp; Aktifkan Polis Asuransi Mikro
          </p>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Catatan check-in (opsional)"
            className="h-11 w-full rounded-[10px] border border-input bg-white px-3 text-sm"
          />
          <button
            type="button"
            disabled={submitting}
            onClick={() =>
              void runMutation(() =>
                ordersApi.checkIn(order.id, { actorRole, note: note || undefined }),
              )
            }
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[10px] bg-primary px-4 text-sm font-semibold text-white hover:bg-[#176646] disabled:opacity-50"
          >
            <ShieldCheck className="size-4" />
            {submitting ? "Memproses Check-in..." : "Check-in & Aktifkan Polis"}
          </button>
        </div>
      )}

      {/* Contextual waiting info for Worker during BERLANGSUNG */}
      {isAssignedWorker && order.status === "BERLANGSUNG" && (
        <div className="flex items-start gap-2.5 rounded-xl bg-success-soft p-3.5 text-xs leading-5 text-[#17462d]">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
          <span>
            Pekerjaan sedang berlangsung dengan polis asuransi mikro aktif. Upah akan otomatis
            masuk ke dompet Anda setelah pemesan mengonfirmasi selesai.
          </span>
        </div>
      )}

      {/* 3. COMPLETE & CAIRKAN UPAH */}
      {canComplete && (
        <div className="space-y-2.5 rounded-xl border border-primary/35 bg-success-soft p-4">
          <p className="text-xs font-semibold text-[#17462d]">
            Selesaikan Pesanan &amp; Cairkan Upah Escrow ke Mitra
          </p>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Catatan penyelesaian pekerjaan (opsional)"
            className="h-11 w-full rounded-[10px] border border-input bg-white px-3 text-sm"
          />
          <button
            type="button"
            disabled={submitting}
            onClick={() =>
              void runMutation(() =>
                ordersApi.complete(order.id, { actorRole, note: note || undefined }),
              )
            }
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[10px] bg-primary px-4 text-sm font-semibold text-white hover:bg-[#176646] disabled:opacity-50"
          >
            <CheckCircle2 className="size-4" />
            {submitting ? "Mencairkan Upah..." : "Check-out & Selesaikan Pesanan"}
          </button>
        </div>
      )}

      {/* 4. REPORT SOS (SENGKETA) */}
      {canReportSos && (
        <div className="space-y-2.5 rounded-xl border border-destructive/30 bg-[color-mix(in_srgb,var(--destructive)_6%,var(--card))] p-4">
          <p className="text-xs font-semibold text-destructive">
            Laporkan Kendala / SOS (Tahan Dana Escrow)
          </p>
          <input
            aria-label="Alasan laporan SOS"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Alasan laporan SOS wajib diisi (min. 5 karakter)..."
            className="h-11 w-full rounded-[10px] border border-destructive/40 bg-white px-3 text-sm outline-none focus-visible:border-destructive focus-visible:ring-3 focus-visible:ring-destructive/20"
          />
          <button
            type="button"
            disabled={submitting || !reason.trim()}
            onClick={() =>
              void runMutation(() =>
                ordersApi.reportSos(order.id, { reason: reason.trim(), actorRole }),
              )
            }
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[10px] bg-destructive px-4 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
          >
            <AlertTriangle className="size-4" />
            {submitting ? "Mengirim SOS..." : "Laporkan SOS (Sengketa)"}
          </button>
        </div>
      )}

      {canResolveDispute ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (note.trim().length < 5) {
              setActionError(new Error("Tulis catatan mediasi minimal 5 karakter."));
              return;
            }
            void runMutation(() => ordersApi.resolveDispute(order.id, { decision, note: note.trim() }));
          }}
          className="space-y-3 rounded-xl border border-destructive/25 bg-[color-mix(in_srgb,var(--destructive)_5%,var(--card))] p-4"
        >
          <h3 className="font-semibold text-foreground">Mediasi sengketa</h3>
          <label className="block space-y-1.5 text-sm font-semibold">
            Keputusan
            <select
              value={decision}
              onChange={(event) => setDecision(event.target.value as DisputeDecision)}
              className="h-11 w-full rounded-[10px] border border-input bg-white px-3 text-sm font-normal"
            >
              <option value="RELEASE_TO_WORKERS">Cairkan upah ke mitra</option>
              <option value="REFUND_CUSTOMER">Kembalikan dana ke pemesan</option>
            </select>
          </label>
          <div className="space-y-1.5">
            <label htmlFor="mediation-note" className="block text-sm font-semibold">
              Catatan mediasi
            </label>
            <textarea
              id="mediation-note"
              aria-describedby="mediation-note-hint"
              rows={3}
              required
              minLength={5}
              maxLength={500}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Contoh: Mediasi selesai, upah dicairkan sesuai hasil kerja mitra..."
              className="block w-full rounded-[10px] border border-input bg-white px-3 py-2 text-sm"
            />
            <p id="mediation-note-hint" className="text-xs text-muted-foreground">
              Wajib diisi, minimal 5 karakter.
            </p>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
          >
            <ShieldCheck className="size-4" aria-hidden="true" />
            {submitting ? "Menyimpan keputusan…" : "Simpan keputusan"}
          </button>
        </form>
      ) : order.status === "SENGKETA" ? (
        <p className="rounded-xl bg-muted p-4 text-sm text-muted-foreground">
          Sengketa menunggu keputusan Admin. Dana ditahan hingga mediasi selesai.
        </p>
      ) : null}

      {/* 6. CANCEL ORDER */}
      {canCancel && (
        <div className="space-y-2.5 rounded-xl border border-border bg-muted/60 p-4">
          <p className="text-xs font-semibold text-foreground">Batalkan Pesanan</p>
          <p className="text-xs text-muted-foreground tabular">
            {order.status === "TERKONFIRMASI"
              ? `Kompensasi 20% (${formatRupiah(cancelPreview.compensationPerWorker)}/mitra, total ${formatRupiah(cancelPreview.totalCompensation)}) diberikan ke mitra. Sisa refund ke pemesan: ${formatRupiah(cancelPreview.refundToCustomer)}.`
              : `Refund 100% sebesar ${formatRupiah(order.escrowAmount)} akan dikembalikan ke saldo pemesan.`}
          </p>
          <input
            aria-label="Alasan pembatalan"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Alasan pembatalan wajib diisi (min. 5 karakter)..."
            className="h-11 w-full rounded-[10px] border border-input bg-white px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
          />
          <button
            type="button"
            disabled={submitting || !reason.trim()}
            onClick={() =>
              void runMutation(() =>
                ordersApi.cancel(order.id, { reason: reason.trim(), actorRole }),
              )
            }
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[10px] border border-destructive/40 bg-white px-4 text-sm font-semibold text-destructive hover:bg-red-50 disabled:opacity-50"
          >
            <XCircle className="size-4" />
            {submitting ? "Membatalkan..." : "Batalkan Pesanan"}
          </button>
        </div>
      )}

      {order.status === "SELESAI" || order.status === "DIBATALKAN" ? (
        <div className="rounded-xl border border-border bg-muted/50 p-4 text-xs text-muted-foreground">
          Pesanan berada pada status akhir (<strong>{order.status}</strong>). Tidak ada aksi
          lanjutan yang tersedia.
        </div>
      ) : !hasAnyAction && order.status !== "SENGKETA" ? (
        <div className="rounded-xl border border-border bg-muted/50 p-4 text-xs text-muted-foreground">
          Tidak ada aksi yang diperlukan dari peran akun Anda pada tahap status ini.
        </div>
      ) : null}
    </div>
  );
}
