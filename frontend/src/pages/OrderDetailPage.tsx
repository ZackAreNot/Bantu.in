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
        title="Detail pesanan"
        description={`ID Pesanan: ${id ?? "-"}`}
      />

      <div className="rounded-xl border border-opportunity/60 bg-opportunity-soft p-6 text-base text-muted-foreground">
        <span className="inline-flex rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-opportunity-foreground">
          Area kerja Anggota 4
        </span>
        <p className="mt-3 font-semibold text-foreground">Detail Pesanan, Aksi Transaksi &amp; Timeline Log</p>
        <p className="mt-1 leading-7">
          Ambil detail lewat{" "}
          <code className="rounded bg-white px-1.5 py-0.5 text-sm text-foreground">
            ordersApi.getById(id)
          </code>
          , tampilkan daftar mitra &amp; polis asuransi, panel aksi berdasarkan{" "}
          <code className="rounded bg-white px-1.5 py-0.5 text-sm text-foreground">
            allowedActions
          </code>
          , serta timeline{" "}
          <code className="rounded bg-white px-1.5 py-0.5 text-sm text-foreground">
            activityLogs
          </code>.
        </p>
      </div>
    </div>
  );
}
