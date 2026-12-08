import { Link } from "react-router-dom";
import { PageHeader } from "../components/ui/PageHeader";

/**
 * Pemilik Halaman: Anggota 3 (Frontend — Monitoring & Alur Pemesanan)
 *
 * API siap pakai di `src/lib/api.ts`:
 * - `dashboardApi.getSummary({ categoryId, status })`
 * - `categoriesApi.list(true)` (untuk dropdown filter kategori)
 *
 * Ketentuan Brief:
 * - Kartu KPI + rekap per status & per kategori (agregasi seluruh data DB).
 * - Auto-refresh berkala (setInterval 15 detik di useEffect + cleanup).
 * - Tangani loading (`CardSkeleton`), empty (`EmptyState`), dan error (`ErrorAlert`).
 */
export function DashboardPage() {
  return (
    <div>
      <PageHeader
        title="Dashboard Monitoring"
        description="Ringkasan seluruh pesanan, dana escrow aktif, upah cair, dan ketersediaan mitra secara otomatis."
        action={
          <Link
            to="/orders/new"
            className="inline-flex h-10 items-center rounded-lg bg-[#0F766E] px-4 text-sm font-semibold text-white hover:bg-[#115E59]"
          >
            + Buat Pesanan
          </Link>
        }
      />

      <div className="rounded-xl border border-dashed border-teal-300 bg-white p-6 text-sm text-slate-600">
        <p className="font-semibold text-slate-900">Area Kerja Anggota 3 — Dashboard Monitoring</p>
        <p className="mt-1">
          Hubungkan halaman ini ke <code className="rounded bg-slate-100 px-1.5 py-0.5">dashboardApi.getSummary()</code>{" "}
          dengan auto-refresh 15 detik dan filter global Status & Kategori.
        </p>
      </div>
    </div>
  );
}
