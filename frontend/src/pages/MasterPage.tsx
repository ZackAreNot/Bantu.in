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
        title="Master data"
        description="Kelola kategori & standarisasi tarif harian, data pemesan (KYC & top-up saldo), serta mitra dan keahliannya."
      />

      <div className="rounded-xl border border-opportunity/60 bg-opportunity-soft p-6 text-base text-muted-foreground">
        <span className="inline-flex rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-opportunity-foreground">
          Area kerja Anggota 4
        </span>
        <p className="mt-3 font-semibold text-foreground">Master Data (3 Tab CRUD + Relasi M:N)</p>
        <p className="mt-1 leading-7">
          Implementasikan tab Kategori, Pemesan (dengan tombol Top-up Saldo Demo), dan Mitra
          Pekerja (multi-select kategori untuk relasi many-to-many{" "}
          <code className="rounded bg-white px-1.5 py-0.5 text-sm text-foreground">
            WorkerCategory
          </code>
          ).
        </p>
      </div>
    </div>
  );
}
