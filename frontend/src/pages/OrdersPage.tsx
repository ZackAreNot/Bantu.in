import { Link } from "react-router-dom";
import { PageHeader } from "../components/ui/PageHeader";

/**
 * Pemilik Halaman: Anggota 3 (Frontend — Monitoring & Alur Pemesanan)
 *
 * API siap pakai di `src/lib/api.ts`:
 * - `ordersApi.list({ search, status, categoryId, sortBy, sortOrder, page, limit })`
 * - `categoriesApi.list()` (dropdown filter kategori)
 *
 * Komponen UI siap pakai:
 * - `StatusBadge`, `TableSkeleton`, `EmptyState`, `ErrorAlert`, `Pagination`
 * - `formatRupiah`, `formatDate` di `src/lib/format.ts`
 */
export function OrdersPage() {
  return (
    <div>
      <PageHeader
        title="Daftar Pesanan"
        description="Cari, filter, urutkan, dan pantau seluruh pesanan kerja jangka pendek (1–7 hari)."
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
        <p className="font-semibold text-slate-900">Area Kerja Anggota 3 — Daftar Pesanan</p>
        <p className="mt-1">
          Implementasikan search, filter status/kategori, sort, dan pagination menggunakan{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5">ordersApi.list()</code> dan{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5">useSearchParams()</code>.
        </p>
      </div>
    </div>
  );
}
