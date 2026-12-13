import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  BadgeCheck,
  BriefcaseBusiness,
  Check,
  CheckCircle2,
  MapPin,
  Phone,
  Plus,
  ShieldAlert,
  Wallet,
} from "lucide-react";
import type { CategoryDto } from "@bantuin/shared";
import { categoriesApi, customersApi, workersApi } from "../lib/api";
import { useAuth } from "../lib/auth-context";
import { formatRupiah } from "../lib/format";
import { PageHeader } from "../components/ui/PageHeader";
import { ErrorAlert } from "../components/ui/ErrorAlert";

const TOPUP_PRESETS = [250000, 500000, 1000000, 2000000] as const;

export function AccountPage() {
  const { user, refreshUser } = useAuth();

  const [customAmount, setCustomAmount] = useState("500000");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // State khusus profil Mitra
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [selectedSkillIds, setSelectedSkillIds] = useState<string[]>([]);
  const [isAvailable, setIsAvailable] = useState(true);

  useEffect(() => {
    if (user?.role !== "WORKER" || !user.worker) return;
    setSelectedSkillIds(user.worker.categories.map((c) => c.id));
    setIsAvailable(user.worker.isAvailable);
    categoriesApi
      .list(true)
      .then(setCategories)
      .catch(() => {
        /* Abaikan bila gagal memuat kategori */
      });
  }, [user]);

  if (!user) return null;

  if (user.role === "ADMIN") {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Akun Admin Operasional"
          description="Kelola seluruh kategori, pencari jasa, dan mitra pekerja melalui Master Data."
        />
        <div className="rounded-xl border border-border bg-white p-6">
          <p className="text-sm text-muted-foreground">
            Masuk sebagai <strong>{user.name}</strong> ({user.email}).
          </p>
          <Link
            to="/master"
            className="mt-4 inline-flex h-11 items-center rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
          >
            Buka Master Data
          </Link>
        </div>
      </div>
    );
  }

  // CUSTOMER: Dompet & Simulasi Top-Up Escrow
  if (user.role === "CUSTOMER" && user.customer) {
    const customer = user.customer;

    async function handleTopUp(amount: number) {
      setSubmitting(true);
      setError(null);
      setSuccessMsg(null);
      try {
        await customersApi.topUp(customer.id, amount);
        await refreshUser();
        setSuccessMsg(`Saldo berhasil ditambah ${formatRupiah(amount)}.`);
      } catch (err) {
        setError(err);
      } finally {
        setSubmitting(false);
      }
    }

    function handleCustomTopUp(e: FormEvent) {
      e.preventDefault();
      const amount = Number(customAmount);
      if (Number.isFinite(amount) && amount > 0) {
        void handleTopUp(amount);
      }
    }

    return (
      <div className="space-y-6">
        <PageHeader
          title="Dompet & saldo escrow"
          description="Saldo digunakan untuk menahan dana pesanan (escrow) dan premi asuransi mikro secara otomatis."
          action={
            <Link
              to="/orders/new"
              className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
            >
              <Plus className="size-4" aria-hidden="true" />
              Buat pesanan baru
            </Link>
          }
        />

        <ErrorAlert error={error} />
        {successMsg ? (
          <div className="flex items-center gap-2 rounded-xl border border-primary/30 bg-success-soft p-4 text-sm font-semibold text-[#17462d]">
            <CheckCircle2 className="size-4 shrink-0 text-primary" />
            <span>{successMsg}</span>
          </div>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Card Saldo Utama */}
          <section className="rounded-xl bg-[#176646] p-6 text-white lg:col-span-2">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-white/75">
                  Saldo tersedia untuk escrow
                </p>
                <p className="mt-2 text-4xl font-bold tracking-[-0.03em] tabular">
                  {formatRupiah(customer.walletBalance)}
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  customer.isKycVerified
                    ? "bg-[#def4c6] text-[#1b512d]"
                    : "bg-amber-200 text-amber-950"
                }`}
              >
                {customer.isKycVerified ? (
                  <>
                    <BadgeCheck className="size-4" />
                    KYC Terverifikasi
                  </>
                ) : (
                  <>
                    <ShieldAlert className="size-4" />
                    Belum KYC
                  </>
                )}
              </span>
            </div>

            <div className="mt-6 grid gap-3 border-t border-white/15 pt-5 text-sm sm:grid-cols-3">
              <div>
                <p className="text-xs text-white/70">Pemilik akun</p>
                <p className="font-semibold">{customer.name}</p>
              </div>
              <div>
                <p className="text-xs text-white/70">Tipe &amp; area</p>
                <p className="font-semibold">
                  {customer.type} · {customer.area}
                </p>
              </div>
              <div>
                <p className="text-xs text-white/70">Nomor kontak</p>
                <p className="font-semibold tabular">{customer.phone}</p>
              </div>
            </div>
          </section>

          {/* Simulasi Top-up Saldo */}
          <section className="space-y-4 rounded-xl border border-border bg-white p-6">
            <div className="flex items-center gap-2">
              <Wallet className="size-5 text-primary" aria-hidden="true" />
              <h2 className="text-base font-semibold text-foreground">Simulasi Top-up Saldo</h2>
            </div>
            <p className="text-xs leading-5 text-muted-foreground">
              Tambah saldo simulasi secara instan untuk menguji pembuatan pesanan dan penahanan
              escrow.
            </p>

            <div className="grid grid-cols-2 gap-2">
              {TOPUP_PRESETS.map((amount) => (
                <button
                  key={amount}
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleTopUp(amount)}
                  className="h-11 rounded-[10px] border border-border bg-[#f6f8f6] px-2 text-xs font-semibold text-foreground tabular transition-colors hover:border-primary hover:bg-secondary/60 hover:text-[#1b512d] disabled:opacity-50"
                >
                  +{formatRupiah(amount)}
                </button>
              ))}
            </div>

            <form onSubmit={handleCustomTopUp} className="space-y-2.5 border-t border-border pt-4">
              <label htmlFor="custom-topup" className="block text-xs font-semibold text-foreground">
                Nominal top-up khusus (Rupiah)
              </label>
              <input
                id="custom-topup"
                type="number"
                min={10000}
                max={50000000}
                step={10000}
                required
                value={customAmount}
                onChange={(e) => setCustomAmount(e.target.value)}
                className="h-11 w-full rounded-[10px] border border-input bg-white px-3 text-sm tabular outline-none focus-visible:border-ring"
              />
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-11 w-full items-center justify-center rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
              >
                {submitting ? "Memproses top-up..." : "Tambah Saldo Sekarang"}
              </button>
            </form>
          </section>
        </div>
      </div>
    );
  }

  // WORKER: Profil, Dompet Upah, Ketersediaan & Keahlian M:N
  if (user.role === "WORKER" && user.worker) {
    const worker = user.worker;

    function toggleSkill(catId: string) {
      setSelectedSkillIds((prev) =>
        prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId],
      );
    }

    async function handleSaveWorkerProfile(e: FormEvent) {
      e.preventDefault();
      setSubmitting(true);
      setError(null);
      setSuccessMsg(null);
      try {
        await workersApi.update(worker.id, {
          isAvailable,
          categoryIds: selectedSkillIds,
        });
        await refreshUser();
        setSuccessMsg("Status ketersediaan dan keahlian berhasil diperbarui.");
      } catch (err) {
        setError(err);
      } finally {
        setSubmitting(false);
      }
    }

    return (
      <div className="space-y-6">
        <PageHeader
          title="Profil & dompet mitra"
          description="Pantau total upah cair dari escrow, jumlah pekerjaan selesai, serta atur ketersediaan dan keahlian kategori."
          action={
            <Link
              to="/explore"
              className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
            >
              <BriefcaseBusiness className="size-4" aria-hidden="true" />
              Cari pekerjaan baru
            </Link>
          }
        />

        <ErrorAlert error={error} />
        {successMsg ? (
          <div className="flex items-center gap-2 rounded-xl border border-primary/30 bg-success-soft p-4 text-sm font-semibold text-[#17462d]">
            <CheckCircle2 className="size-4 shrink-0 text-primary" />
            <span>{successMsg}</span>
          </div>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Dompet & Reputasi */}
          <section className="space-y-4 rounded-xl bg-[#176646] p-6 text-white">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-white/75">
                Dompet upah cair
              </p>
              <span
                className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                  worker.isKycVerified
                    ? "bg-[#def4c6] text-[#1b512d]"
                    : "bg-amber-200 text-amber-950"
                }`}
              >
                {worker.isKycVerified ? "KYC OK" : "Belum KYC"}
              </span>
            </div>
            <p className="text-3xl font-bold tracking-[-0.025em] tabular">
              {formatRupiah(worker.walletBalance)}
            </p>
            <div className="rounded-lg bg-white/10 p-3.5 text-sm">
              <p className="text-xs text-white/75">Pekerjaan selesai terverifikasi</p>
              <p className="mt-0.5 text-xl font-bold tabular">{worker.completedJobsCount} tugas</p>
            </div>
            <div className="space-y-1.5 border-t border-white/15 pt-4 text-xs text-white/85">
              <p className="flex items-center gap-2">
                <MapPin className="size-3.5 text-[#def4c6]" />
                {worker.area}
              </p>
              <p className="flex items-center gap-2">
                <Phone className="size-3.5 text-[#def4c6]" />
                {worker.phone}
              </p>
            </div>
          </section>

          {/* Form Pengaturan Ketersediaan & Keahlian M:N */}
          <form
            onSubmit={handleSaveWorkerProfile}
            className="space-y-5 rounded-xl border border-border bg-white p-6 lg:col-span-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  Ketersediaan &amp; Keahlian Kategori (Many-to-Many)
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Anda hanya dapat mengambil pekerjaan yang sesuai dengan keahlian tercentang.
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-[#f6f8f6] px-3 py-2 text-xs font-semibold text-foreground">
                <input
                  type="checkbox"
                  checked={isAvailable}
                  onChange={(e) => setIsAvailable(e.target.checked)}
                  className="size-4 accent-primary"
                />
                <span>{isAvailable ? "Status: Tersedia" : "Status: Sedang Sibuk"}</span>
              </label>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {categories.map((cat) => {
                const active = selectedSkillIds.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggleSkill(cat.id)}
                    className={`flex items-center justify-between gap-2 rounded-xl border p-3.5 text-left text-sm transition-colors ${
                      active
                        ? "border-primary bg-[#edf5ee] font-semibold text-[#1b512d]"
                        : "border-border bg-white text-foreground hover:border-primary/50"
                    }`}
                  >
                    <span className="min-w-0">
                      <span className="block truncate">{cat.name}</span>
                      <span className="block text-xs font-normal text-muted-foreground tabular">
                        {formatRupiah(cat.dailyRate)}/hari
                      </span>
                    </span>
                    <span
                      className={`grid size-5 shrink-0 place-items-center rounded border ${
                        active ? "border-primary bg-primary text-white" : "border-input bg-white"
                      }`}
                    >
                      {active ? <Check className="size-3.5" /> : null}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex justify-end border-t border-border pt-4">
              <button
                type="submit"
                disabled={submitting || selectedSkillIds.length === 0}
                className="inline-flex h-11 items-center rounded-[10px] bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
              >
                {submitting ? "Menyimpan..." : "Simpan Perubahan Profil"}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return null;
}
