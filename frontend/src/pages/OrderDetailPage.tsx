import { useParams } from "react-router-dom";
import { PageHeader } from "../components/ui/PageHeader";

/**
 * Pemilik Halaman: Anggota 4 (Frontend — Eksekusi Pesanan & Master Data)
 *
 * API & Helper siap pakai di `src/lib/api.ts`:
 * - `ordersApi.getById(id)` (mengembalikan detail, assignments, activityLogs, allowedActions)
 * - `workersApi.list({ categoryId, availableOnly: true })` (dropdown penugasan mitra)
 * - `ordersApi.assign`, `checkIn`, `complete`, `cancel`, `reportSos`, `resolveDispute`, `updateInfo`
 * - `calculateCancelCompensation(...)` dari `@bantuin/shared` (preview kompensasi 20%)
 * - `useDemoRole()` untuk mengirim `actorRole` ke `ActivityLog`
 */
export function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();

  return (
    <div>
      <PageHeader
        title="Detail Pesanan"
        description={`ID Pesanan: ${id ?? "-"}`}
      />

      <div className="rounded-xl border border-dashed border-amber-300 bg-white p-6 text-sm text-slate-600">
        <p className="font-semibold text-slate-900">Area Kerja Anggota 4 — Detail Pesanan & Aksi Transaksi</p>
        <p className="mt-1">
          Ambil detail lewat <code className="rounded bg-slate-100 px-1.5 py-0.5">ordersApi.getById(id)</code>,
          tampilkan daftar mitra & polis asuransi, panel aksi berdasarkan{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5">allowedActions</code>, serta timeline{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5">activityLogs</code>.
        </p>
      </div>
    </div>
  );
}
