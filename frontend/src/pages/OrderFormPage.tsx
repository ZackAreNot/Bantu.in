import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  Minus,
  Plus,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import {
  MAX_ORDER_DAILY_RATE,
  MIN_ORDER_DAILY_RATE,
  calculateOrderPricing,
  getJakartaDate,
  type CategoryDto,
  type CustomerDto,
} from "@bantuin/shared";
import { categoriesApi, customersApi, ordersApi } from "../lib/api";
import { useAuth } from "../lib/auth-context";
import { formatRupiah } from "../lib/format";
import { PageHeader } from "../components/ui/PageHeader";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { EmptyState } from "../components/ui/EmptyState";
import { CardSkeleton } from "../components/ui/LoadingSkeleton";

const DURATION_OPTIONS = [1, 2, 3, 4, 5, 6, 7] as const;
const DAILY_RATE_PRESETS = [50000, 100000, 150000, 200000] as const;

const SCOPE_TEMPLATES = [
  "Jam kerja pukul 08.00–16.00 WIB dengan istirahat siang.",
  "Merapikan dan membersihkan area kerja setelah tugas selesai.",
  "Disediakan makan siang dan air minum di lokasi.",
  "Perlengkapan kerja standar disiapkan oleh pemesan.",
] as const;

export function OrderFormPage() {
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();
  const isCustomer = user?.role === "CUSTOMER";
  const isWorker = user?.role === "WORKER";

  const [customers, setCustomers] = useState<CustomerDto[]>([]);
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [loadingRef, setLoadingRef] = useState(true);
  const [loadError, setLoadError] = useState<unknown>(null);

  const [customerId, setCustomerId] = useState(user?.customerId ?? "");
  const [categoryId, setCategoryId] = useState("");
  const [title, setTitle] = useState("");
  const [locationArea, setLocationArea] = useState(user?.customer?.area ?? "");
  const [workDate, setWorkDate] = useState(() => getJakartaDate(new Date(Date.now() + 86_400_000)));
  const [dailyRateInput, setDailyRateInput] = useState("150000");
  const [durationDays, setDurationDays] = useState(1);
  const [workersNeeded, setWorkersNeeded] = useState(1);
  const [taskScope, setTaskScope] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<unknown>(null);

  const loadReferenceData = () => {
    setLoadingRef(true);
    setLoadError(null);
    Promise.all([
      isCustomer ? Promise.resolve(user?.customer ? [user.customer] : []) : customersApi.list(),
      categoriesApi.list(true),
    ])
      .then(([custRows, catRows]) => {
        setCustomers(custRows);
        setCategories(catRows);
        if (isCustomer && user?.customerId) {
          setCustomerId(user.customerId);
          if (user.customer?.area) {
            setLocationArea((prev) => prev || user.customer!.area);
          }
        } else {
          setCustomerId((prev) => prev || custRows[0]?.id || "");
        }
        setCategoryId((prev) => prev || catRows[0]?.id || "");
      })
      .catch((err) => setLoadError(err))
      .finally(() => setLoadingRef(false));
  };

  useEffect(() => {
    if (!isWorker) {
      loadReferenceData();
    } else {
      setLoadingRef(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCustomer, isWorker, user?.customerId]);

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === customerId) ?? null,
    [customers, customerId],
  );
  const selectedCategory = useMemo(
    () => categories.find((c) => c.id === categoryId) ?? null,
    [categories, categoryId],
  );

  const parsedDailyRate = useMemo(() => {
    const num = Number(dailyRateInput);
    if (!Number.isFinite(num) || num <= 0) return 0;
    return Math.round(num);
  }, [dailyRateInput]);

  const pricing = useMemo(() => {
    if (!selectedCategory || parsedDailyRate <= 0) return null;
    return calculateOrderPricing({
      dailyRate: parsedDailyRate,
      insuranceFeePerDay: selectedCategory.insuranceFeePerDay,
      durationDays,
      workersNeeded,
    });
  }, [selectedCategory, parsedDailyRate, durationDays, workersNeeded]);

  const remainingBalance =
    selectedCustomer && pricing
      ? selectedCustomer.walletBalance - pricing.escrowAmount
      : null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setSubmitError(null);
    try {
      const created = await ordersApi.create({
        customerId,
        categoryId,
        title: title.trim(),
        taskScope: taskScope.trim(),
        locationArea: locationArea.trim(),
        workDate,
        dailyRate: parsedDailyRate,
        durationDays,
        workersNeeded,
        actorRole: user?.role ?? "CUSTOMER",
      });
      await refreshUser();
      navigate(`/orders/${created.id}`);
    } catch (err) {
      setSubmitError(err);
    } finally {
      setSubmitting(false);
    }
  }

  if (isWorker) {
    return (
      <div className="space-y-6">
        <PageHeader title="Buat pesanan" />
        <EmptyState
          title="Anda masuk sebagai mitra"
          description="Lihat daftar pekerjaan untuk mencari tugas sesuai keahlian Anda."
          action={
            <Link
              to="/explore"
              className="inline-flex h-11 items-center rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
            >
              Cari pekerjaan terbuka
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Buat pesanan"
        action={
          <Link
            to="/orders"
            className="inline-flex h-11 items-center gap-2 rounded-[10px] border border-border bg-card px-4 text-sm font-semibold text-foreground hover:border-primary hover:text-primary"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Kembali ke daftar
          </Link>
        }
      />

      {loadingRef ? (
        <CardSkeleton count={2} />
      ) : loadError ? (
        <ErrorAlert error={loadError} onRetry={loadReferenceData} />
      ) : (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Kolom Kiri (2/3): Formulir Pesanan */}
          <div className="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6 lg:col-span-2">
            <ErrorAlert error={submitError} />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="order-customer"
                  className="block text-sm font-semibold text-foreground"
                >
                  Pencari jasa (Pemesan)
                </label>
                {isCustomer && selectedCustomer ? (
                  <div className="flex h-11 items-center justify-between rounded-[10px] border border-border bg-[#f2f6f2] px-3.5 text-sm">
                    <span className="truncate font-semibold text-foreground">
                      {selectedCustomer.name}
                    </span>
                    <span className="shrink-0 text-xs font-semibold text-[#1b512d] tabular">
                      {formatRupiah(selectedCustomer.walletBalance)}
                    </span>
                  </div>
                ) : (
                  <select
                    id="order-customer"
                    required
                    value={customerId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setCustomerId(nextId);
                      const cust = customers.find((c) => c.id === nextId);
                      if (cust && !locationArea) setLocationArea(cust.area);
                    }}
                    className="h-11 w-full rounded-[10px] border border-input bg-white px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
                  >
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} — {formatRupiah(c.walletBalance)}
                        {c.isKycVerified ? "" : " (Belum KYC)"}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="order-category"
                  className="block text-sm font-semibold text-foreground"
                >
                  Kategori pekerjaan
                </label>
                <select
                  id="order-category"
                  required
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="h-11 w-full rounded-[10px] border border-input bg-white px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <label
                  htmlFor="order-title"
                  className="block text-sm font-semibold text-foreground"
                >
                  Judul pesanan
                </label>
                <input
                  id="order-title"
                  required
                  minLength={5}
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Bantuan Staf Booth Bazar Akhir Pekan"
                  className="h-11 w-full rounded-[10px] border border-input bg-white px-3.5 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="order-location"
                  className="block text-sm font-semibold text-foreground"
                >
                  Area lokasi kerja
                </label>
                <input
                  id="order-location"
                  required
                  minLength={3}
                  maxLength={120}
                  value={locationArea}
                  onChange={(e) => setLocationArea(e.target.value)}
                  placeholder="Contoh: Sukolilo, Surabaya"
                  className="h-11 w-full rounded-[10px] border border-input bg-white px-3.5 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="order-date"
                  className="block text-sm font-semibold text-foreground"
                >
                  Tanggal mulai kerja
                </label>
                <input
                  id="order-date"
                  type="date"
                  min={getJakartaDate()}
                  required
                  value={workDate}
                  onChange={(e) => setWorkDate(e.target.value)}
                  className="h-11 w-full rounded-[10px] border border-input bg-white px-3.5 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
                />
              </div>
            </div>

            {/* Upah Harian Bebas (Ditentukan Pemesan) */}
            <div className="space-y-2 rounded-xl border border-border bg-[#f6f9f6] p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <label
                  htmlFor="order-daily-rate"
                  className="block text-sm font-semibold text-foreground"
                >
                  Upah harian per mitra (Rp)
                </label>
                <span className="text-xs text-muted-foreground tabular">
                  Minimal {formatRupiah(MIN_ORDER_DAILY_RATE)}/hari
                </span>
              </div>
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm font-semibold text-muted-foreground">
                  Rp
                </span>
                <input
                  id="order-daily-rate"
                  type="number"
                  required
                  min={MIN_ORDER_DAILY_RATE}
                  max={MAX_ORDER_DAILY_RATE}
                  step={5000}
                  value={dailyRateInput}
                  onChange={(e) => setDailyRateInput(e.target.value)}
                  placeholder="150000"
                  className="h-11 w-full rounded-[10px] border border-input bg-white pr-3.5 pl-10 text-sm font-semibold text-foreground tabular outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
                />
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {DAILY_RATE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setDailyRateInput(String(preset))}
                    className={`h-9 rounded-lg border px-2.5 text-xs font-semibold tabular transition-colors ${
                      parsedDailyRate === preset
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-white text-foreground hover:border-primary hover:text-primary"
                    }`}
                  >
                    {formatRupiah(preset)}/hr
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                Tentukan sendiri upah bersih harian yang diterima setiap mitra (premi asuransi mikro
                ditanggung terpisah di luar upah ini).
              </p>
            </div>

            {/* Durasi 1-7 Hari & Jumlah Pekerja */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <span className="block text-sm font-semibold text-foreground">
                  Durasi kerja (1–7 hari)
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {DURATION_OPTIONS.map((days) => (
                    <button
                      key={days}
                      type="button"
                      onClick={() => setDurationDays(days)}
                      className={`h-11 min-w-11 rounded-[10px] border px-3 text-sm font-semibold tabular transition-colors ${
                        durationDays === days
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-white text-foreground hover:border-primary"
                      }`}
                    >
                      {days} hr
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="order-workers"
                  className="block text-sm font-semibold text-foreground"
                >
                  Jumlah mitra dibutuhkan (1–10)
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Kurangi jumlah mitra"
                    onClick={() => setWorkersNeeded((n) => Math.max(1, n - 1))}
                    className="inline-flex size-11 items-center justify-center rounded-[10px] border border-border bg-white text-foreground hover:border-primary"
                  >
                    <Minus className="size-4" />
                  </button>
                  <input
                    id="order-workers"
                    type="number"
                    min={1}
                    max={10}
                    required
                    value={workersNeeded}
                    onChange={(e) =>
                      setWorkersNeeded(Math.min(10, Math.max(1, Number(e.target.value) || 1)))
                    }
                    className="h-11 w-20 rounded-[10px] border border-input bg-white text-center text-sm font-semibold text-foreground tabular outline-none focus-visible:border-ring"
                  />
                  <button
                    type="button"
                    aria-label="Tambah jumlah mitra"
                    onClick={() => setWorkersNeeded((n) => Math.min(10, n + 1))}
                    className="inline-flex size-11 items-center justify-center rounded-[10px] border border-border bg-white text-foreground hover:border-primary"
                  >
                    <Plus className="size-4" />
                  </button>
                  <span className="text-sm text-muted-foreground">mitra</span>
                </div>
              </div>
            </div>

            {/* Rincian Lingkup Tugas */}
            <div className="space-y-2">
              <label
                htmlFor="order-scope"
                className="block text-sm font-semibold text-foreground"
              >
                Rincian lingkup tugas (dikunci dalam pesanan)
              </label>
              <textarea
                id="order-scope"
                required
                minLength={10}
                maxLength={1000}
                rows={4}
                value={taskScope}
                onChange={(e) => setTaskScope(e.target.value)}
                placeholder="Jelaskan tugas utama, jam kerja, dan batasan pekerjaan minimal 10 karakter..."
                className="w-full rounded-[10px] border border-input bg-white p-3.5 text-sm leading-6 text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
              />
              <div className="flex flex-wrap gap-1.5">
                {SCOPE_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl}
                    type="button"
                    onClick={() =>
                      setTaskScope((prev) => (prev.trim() ? `${prev.trim()} ${tpl}` : tpl))
                    }
                    className="rounded-lg border border-border bg-[#f2f6f2] px-2.5 py-1 text-xs font-medium text-muted-foreground hover:border-primary hover:text-primary"
                  >
                    + {tpl.slice(0, 38)}...
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-4">
              <Link
                to="/orders"
                className="inline-flex h-11 items-center rounded-[10px] border border-border bg-card px-4 text-sm font-semibold text-foreground hover:bg-muted"
              >
                Batal
              </Link>
              <button
                type="submit"
                disabled={submitting || !customerId || !categoryId}
                className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors duration-150 hover:bg-primary-hover disabled:opacity-50"
              >
                <Wallet className="size-4" aria-hidden="true" />
                {submitting ? "Menahan Dana Escrow..." : "Buat Pesanan & Tahan Escrow"}
              </button>
            </div>
          </div>

          {/* Kolom Kanan (1/3): Ringkasan Biaya & Escrow Live */}
          <aside className="space-y-4">
            <div className="sticky top-22 space-y-4 rounded-xl border border-border bg-card p-5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-5 text-primary" aria-hidden="true" />
                <h2 className="text-lg font-semibold text-foreground">
                  Ringkasan biaya &amp; escrow
                </h2>
              </div>

              {selectedCategory && pricing ? (
                <div className="space-y-2.5 rounded-xl bg-[#f2f6f2] p-4 text-sm tabular">
                  <div className="flex justify-between text-muted-foreground">
                    <span>Upah harian ditawarkan</span>
                    <span className="font-semibold text-foreground">
                      {formatRupiah(parsedDailyRate)}
                    </span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>
                      Subtotal upah ({durationDays} hr × {workersNeeded} org)
                    </span>
                    <span className="font-semibold text-foreground">
                      {formatRupiah(pricing.wageSubtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>
                      Premi asuransi ({formatRupiah(selectedCategory.insuranceFeePerDay)}/hr)
                    </span>
                    <span className="font-semibold text-foreground">
                      {formatRupiah(pricing.insuranceTotal)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-border pt-2.5 text-base font-semibold text-[#1b512d]">
                    <span>Total dana escrow</span>
                    <span>{formatRupiah(pricing.escrowAmount)}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Estimasi upah bersih per mitra: {formatRupiah(pricing.payoutPerWorker)}
                  </p>
                </div>
              ) : null}

              {selectedCustomer ? (
                <div className="space-y-2 rounded-xl border border-border p-4 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">
                      {selectedCustomer.name}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                        selectedCustomer.isKycVerified
                          ? "bg-success-soft text-[#17462d]"
                          : "bg-opportunity-soft text-opportunity-foreground"
                      }`}
                    >
                      {selectedCustomer.isKycVerified ? "Terverifikasi" : "Belum terverifikasi"}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs text-muted-foreground tabular">
                    <span>Saldo dompet saat ini</span>
                    <span className="font-semibold text-foreground">
                      {formatRupiah(selectedCustomer.walletBalance)}
                    </span>
                  </div>
                  {remainingBalance !== null ? (
                    <div className="flex justify-between text-xs tabular">
                      <span className="text-muted-foreground">Proyeksi sisa saldo</span>
                      <span
                        className={`font-semibold ${
                          remainingBalance >= 0 ? "text-primary" : "text-destructive"
                        }`}
                      >
                        {formatRupiah(remainingBalance)}
                      </span>
                    </div>
                  ) : null}

                  {!selectedCustomer.isKycVerified ? (
                    <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-opportunity-soft p-2.5 text-xs text-opportunity-foreground">
                      <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                      <span>
                        Identitas pemesan perlu diverifikasi sebelum membuat pesanan.
                      </span>
                    </p>
                  ) : remainingBalance !== null && remainingBalance < 0 ? (
                    <div className="mt-2 space-y-1.5 rounded-lg border border-destructive/25 bg-[color-mix(in_srgb,var(--destructive)_7%,var(--card))] p-2.5 text-xs text-destructive">
                      <p className="font-semibold">
                        Saldo tidak mencukupi untuk total escrow.
                      </p>
                      <p>
                        <Link
                          to={isCustomer ? "/wallet" : "/master"}
                          className="font-semibold underline"
                        >
                          {isCustomer ? "Tambah saldo di Dompet" : "Tambah saldo di Master Data"}
                        </Link>
                        .
                      </p>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          </aside>
        </form>
      )}
    </div>
  );
}
