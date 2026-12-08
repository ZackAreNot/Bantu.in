import { Link } from "react-router-dom";
import { PageHeader } from "../components/ui/PageHeader";

/**
 * Pemilik Halaman: Anggota 3 (Frontend — Monitoring & Alur Pemesanan)
 *
 * API siap pakai di `src/lib/api.ts`:
 * - `dashboardApi.getSummary({ categoryId, status })`
 * - `categoriesApi.list(true)` (dropdown filter kategori)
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
        title="Dashboard monitoring"
        description="Ringkasan seluruh pesanan, dana escrow aktif, upah cair, dan ketersediaan mitra secara otomatis."
        action={
          <Link
            to="/orders/new"
            className="inline-flex h-11 items-center rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors duration-150 hover:bg-primary-hover"
          >
            + Buat pesanan
          </Link>
        }
      />

      <div className="rounded-xl border border-primary/25 bg-[#e8f0e9] p-6 text-base text-muted-foreground">
        <span className="inline-flex rounded-lg bg-secondary px-2.5 py-1 text-xs font-semibold text-secondary-foreground">
          Area kerja Anggota 3
        </span>
        <p className="mt-3 font-semibold text-foreground">Dashboard Monitoring (Auto-Refresh)</p>
        <p className="mt-1 leading-7">
          Hubungkan halaman ini ke{" "}
          <code className="rounded bg-white px-1.5 py-0.5 text-sm text-foreground">
            dashboardApi.getSummary()
          </code>{" "}
          dengan auto-refresh 15 detik dan filter global Status &amp; Kategori. Ikuti token warna
          di <code className="rounded bg-white px-1.5 py-0.5 text-sm text-foreground">DESIGN.md</code>.
        </p>
      </div>
    </div>
  );
}
