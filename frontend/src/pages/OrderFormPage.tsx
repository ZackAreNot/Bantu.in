import { PageHeader } from "../components/ui/PageHeader";

/**
 * Pemilik Halaman: Anggota 3 (Frontend — Monitoring & Alur Pemesanan)
 *
 * API & Helper siap pakai:
 * - `customersApi.list()` & `categoriesApi.list(true)` (dropdown wajib dari backend)
 * - `calculateOrderPricing(...)` dari `@bantuin/shared` (live preview escrow & asuransi)
 * - `ordersApi.create(payload)` + `useDemoRole()` untuk `actorRole`
 * - Tampilkan `ErrorAlert` saat saldo kurang (`INSUFFICIENT_BALANCE`), belum KYC, atau error validasi.
 */
export function OrderFormPage() {
  return (
    <div>
      <PageHeader
        title="Buat Pesanan Baru"
        description="Pilih kategori pekerjaan, durasi 1–7 hari, dan jumlah pekerja. Dana escrow ditahan otomatis."
      />

      <div className="rounded-xl border border-dashed border-teal-300 bg-white p-6 text-sm text-slate-600">
        <p className="font-semibold text-slate-900">Area Kerja Anggota 3 — Formulir Pesanan</p>
        <p className="mt-1">
          Bangun formulir pemesanan dengan live ringkasan biaya escrow dan kirim ke{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5">ordersApi.create()</code>.
        </p>
      </div>
    </div>
  );
}
