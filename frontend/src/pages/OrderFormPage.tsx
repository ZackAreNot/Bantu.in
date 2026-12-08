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
        title="Buat pesanan baru"
        description="Pilih kategori pekerjaan, durasi 1–7 hari, dan jumlah pekerja. Dana escrow ditahan otomatis."
      />

      <div className="rounded-xl border border-primary/25 bg-[#e8f0e9] p-6 text-base text-muted-foreground">
        <span className="inline-flex rounded-lg bg-secondary px-2.5 py-1 text-xs font-semibold text-secondary-foreground">
          Area kerja Anggota 3
        </span>
        <p className="mt-3 font-semibold text-foreground">Formulir Pesanan &amp; Live Ringkasan Escrow</p>
        <p className="mt-1 leading-7">
          Bangun formulir pemesanan dengan live ringkasan biaya escrow dan kirim ke{" "}
          <code className="rounded bg-white px-1.5 py-0.5 text-sm text-foreground">
            ordersApi.create()
          </code>.
        </p>
      </div>
    </div>
  );
}
