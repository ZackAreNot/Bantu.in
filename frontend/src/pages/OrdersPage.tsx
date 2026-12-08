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
        title="Daftar pesanan"
        description="Cari, filter, urutkan, dan pantau seluruh pesanan kerja jangka pendek (1–7 hari)."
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
        <p className="mt-3 font-semibold text-foreground">Daftar Pesanan (Search, Filter, Sort, Pagination)</p>
        <p className="mt-1 leading-7">
          Implementasikan daftar pesanan menggunakan{" "}
          <code className="rounded bg-white px-1.5 py-0.5 text-sm text-foreground">
            ordersApi.list()
          </code>{" "}
          dan{" "}
          <code className="rounded bg-white px-1.5 py-0.5 text-sm text-foreground">
            useSearchParams()
          </code>{" "}
          agar pencarian dari beranda publik (<code className="rounded bg-white px-1.5 py-0.5 text-sm text-foreground">?search=&amp;categoryId=</code>)
          langsung tersambung otomatis.
        </p>
      </div>
    </div>
  );
}
