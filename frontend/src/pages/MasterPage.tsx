import { PageHeader } from "../components/ui/PageHeader";

/**
 * Pemilik Halaman: Anggota 4 (Frontend — Eksekusi Pesanan & Master Data)
 *
 * API siap pakai di `src/lib/api.ts`:
 * - Tab 1 Kategori & Tarif: `categoriesApi.list/create/update/remove`
 * - Tab 2 Pencari Jasa: `customersApi.list/create/update/topUp/remove`
 * - Tab 3 Mitra & Keahlian (M:N): `workersApi.list/create/update/remove` (multi-select `categoryIds`)
 */
export function MasterPage() {
  return (
    <div>
      <PageHeader
        title="Master Data"
        description="Kelola kategori & standarisasi tarif harian, data pemesan (KYC & top-up saldo), serta mitra dan keahliannya."
      />

      <div className="rounded-xl border border-dashed border-amber-300 bg-white p-6 text-sm text-slate-600">
        <p className="font-semibold text-slate-900">Area Kerja Anggota 4 — Master Data (3 Tab CRUD)</p>
        <p className="mt-1">
          Implementasikan tab Kategori, Pemesan (dengan tombol Top-up Saldo Demo), dan Mitra Pekerja
          (multi-select kategori untuk relasi many-to-many <code className="rounded bg-slate-100 px-1.5 py-0.5">WorkerCategory</code>).
        </p>
      </div>
    </div>
  );
}
