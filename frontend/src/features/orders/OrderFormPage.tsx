// frontend/src/features/orders/OrderFormPage.tsx
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, Minus, Plus, Search, ShieldCheck } from "lucide-react";
import { useDemoRole } from "../../lib/role-context";
import {
  listCategories,
  listCustomers,
  createOrder,
  calculateOrderPricing,
  isAbort,
  isPreviewMode,
  setPreviewMode,
  extractErrorInfo,
  formatRupiah,
  formatDate,
  categoryCode,
  categoryPhoto,
  type Category,
  type Customer,
  type Id,
  type Order,
} from "./ordersApi";
import { Barcode, DocumentSheet, EmptyState, ErrorBox, PageShell } from "./orderUi";

interface FormState {
  categoryId: Id | null;
  startDate: string;
  durationDays: number;
  workerCount: number;
  customerId: Id | null;
  title: string;
  address: string;
  notes: string;
}
type Errors = Partial<Record<keyof FormState, string>>;

const STEPS = [
  { code: "01 // KATEGORI", title: "Pilih Layanan" },
  { code: "02 // JADWAL", title: "Durasi & Mitra" },
  { code: "03 // LOKASI", title: "Pemesan & Tugas" },
  { code: "04 // KONTRAK", title: "Review Escrow" },
];
const DURATIONS = [1, 2, 3, 4, 5, 6, 7];
const MAX_WORKERS = 10;
const NOTE_IDEAS = [
  "Membersihkan area kerja dan merapikan peralatan selesai tugas",
  "Jam kerja pukul 08.00–16.00 WIB dengan istirahat siang",
  "Disediakan makan siang dan air minum di lokasi",
  "Bawa perlengkapan kerja standar masing-masing",
  "Ada tempat parkir motor di depan lokasi",
];
const DRAFT_KEY = "bantuin:draft-pesanan";

const toLocalISO = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const addDays = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return toLocalISO(d);
};

const EMPTY: FormState = {
  categoryId: null,
  startDate: addDays(1),
  durationDays: 1,
  workerCount: 1,
  customerId: null,
  title: "",
  address: "",
  notes: "",
};

function readDraft(): FormState {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    if (raw) {
      const d = { ...EMPTY, ...JSON.parse(raw) } as FormState;
      if (d.startDate < toLocalISO(new Date())) d.startDate = EMPTY.startDate;
      return d;
    }
  } catch {
    /* abaikan */
  }
  return EMPTY;
}

export default function OrderFormPage() {
  const { role } = useDemoRole();
  const [preview, setPreview] = useState(isPreviewMode);
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormState>(readDraft);
  const [errors, setErrors] = useState<Errors>({});
  const [categories, setCategories] = useState<Category[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loadError, setLoadError] = useState<ReturnType<typeof extractErrorInfo> | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<ReturnType<typeof extractErrorInfo> | null>(null);
  const [created, setCreated] = useState<Order | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  const togglePreview = () => {
    const next = !preview;
    setPreviewMode(next);
    setPreview(next);
  };

  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);
    setLoadError(null);
    Promise.all([listCategories(ctrl.signal, true), listCustomers(ctrl.signal)])
      .then(([cats, custs]) => {
        setCategories(cats);
        setCustomers(custs);
      })
      .catch((e) => {
        if (!isAbort(e)) setLoadError(extractErrorInfo(e));
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });
    return () => ctrl.abort();
  }, [reloadKey, preview]);

  useEffect(() => {
    if (created) return;
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(form));
    } catch {
      /* abaikan */
    }
  }, [form, created]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
    setSubmitError(null);
  };

  const category = categories.find((c) => c.id === form.categoryId) ?? null;
  const customer = customers.find((c) => c.id === form.customerId) ?? null;

  const pricing = useMemo(() => {
    if (!category) {
      return { wageSubtotal: 0, insuranceTotal: 0, escrowAmount: 0, payoutPerWorker: 0 };
    }
    return calculateOrderPricing({
      dailyRate: category.dailyRate,
      insuranceFeePerDay: category.insuranceFeePerDay,
      durationDays: form.durationDays,
      workersNeeded: form.workerCount,
    });
  }, [category, form.durationDays, form.workerCount]);

  function validate(s: number): Errors {
    const e: Errors = {};
    if (s === 0 && !form.categoryId) {
      e.categoryId = "Pilih salah satu kategori layanan terlebih dahulu.";
    }
    if (s === 1) {
      if (!form.startDate) e.startDate = "Tanggal mulai kerja wajib diisi.";
      else if (form.startDate < toLocalISO(new Date()))
        e.startDate = "Tanggal mulai tidak boleh sebelum hari ini.";
      if (form.durationDays < 1 || form.durationDays > 7)
        e.durationDays = "Durasi layanan hanya 1 sampai 7 hari.";
      if (form.workerCount < 1 || form.workerCount > MAX_WORKERS)
        e.workerCount = `Jumlah mitra antara 1 sampai ${MAX_WORKERS} orang.`;
    }
    if (s === 2) {
      if (!form.customerId) e.customerId = "Pilih pencari jasa / pemesan.";
      if (form.title.trim().length < 5)
        e.title = "Judul pesanan minimal 5 karakter.";
      else if (form.title.trim().length > 120) e.title = "Judul pesanan maksimal 120 karakter.";
      if (form.address.trim().length < 3)
        e.address = "Area lokasi minimal 3 karakter.";
      else if (form.address.trim().length > 120) e.address = "Area lokasi maksimal 120 karakter.";
      if (form.notes.trim().length < 10)
        e.notes = "Rincian lingkup tugas minimal 10 karakter agar kesepakatan kerja terkunci.";
      else if (form.notes.trim().length > 1000)
        e.notes = "Rincian lingkup tugas maksimal 1000 karakter.";
    }
    return e;
  }

  const scrollToCard = () => cardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  const goNext = () => {
    const e = validate(step);
    setErrors(e);
    if (Object.keys(e).length) {
      requestAnimationFrame(() =>
        cardRef.current?.querySelector<HTMLElement>("[aria-invalid='true'], .bt-fielderror")?.focus?.(),
      );
      return;
    }
    if (step === 1 && !form.title.trim() && category) {
      set("title", `Bantuan ${category.name} (${form.durationDays} hari)`);
    }
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
    scrollToCard();
  };
  const goBack = () => {
    setStep((s) => Math.max(0, s - 1));
    setErrors({});
    scrollToCard();
  };
  const jumpTo = (i: number) => {
    if (i < step) {
      setStep(i);
      setErrors({});
    }
  };

  async function submit() {
    for (let s = 0; s < 3; s++) {
      const e = validate(s);
      if (Object.keys(e).length) {
        setErrors(e);
        setStep(s);
        return;
      }
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      const order = await createOrder({
        customerId: form.customerId as Id,
        categoryId: form.categoryId as Id,
        title: form.title,
        taskScope: form.notes,
        locationArea: form.address,
        startDate: form.startDate,
        durationDays: form.durationDays,
        workerCount: form.workerCount,
        actorRole: role,
      });
      setCreated(order);
      try {
        sessionStorage.removeItem(DRAFT_KEY);
      } catch {
        /* abaikan */
      }
    } catch (e) {
      setSubmitError(extractErrorInfo(e));
    } finally {
      setSubmitting(false);
    }
  }

  const startOver = () => {
    setForm({ ...EMPTY, startDate: addDays(1) });
    setCreated(null);
    setStep(0);
    setErrors({});
    setSubmitError(null);
  };

  if (created) {
    return (
      <PageShell
        docCode="FILE_03 // DISPATCH CONFIRMED"
        tag="ESCROW LOCKED"
        eyebrow="TRANSAKSI ATOMIK SELESAI"
        heroImage="/visuals/bantuin-local-work.jpg"
        heroAlt="Mitra bantu.in bersiap menjalankan tugas"
        title="DISPATCH"
        highlight="CONFIRMED"
        subtitle="Dana escrow berhasil ditahan dalam 1 transaksi PostgreSQL. Lanjutkan ke detail pesanan untuk menugaskan mitra."
        previewMode={preview}
        onTogglePreview={togglePreview}
      >
        <div className="bt-success">
          <span className="bt-success__stamp">OFFICIAL DISPATCH // ESCROW LOCKED</span>
          <p className="bt-success__code">{created.code}</p>
          <p style={{ maxWidth: "34em", fontSize: "0.94em" }}>
            Escrow sebesar <strong>{formatRupiah(created.totalPrice)}</strong> telah ditahan untuk{" "}
            <strong>{created.title}</strong> ({created.durationDays} hari · {created.workerCount}{" "}
            mitra).
          </p>
          <Barcode value={created.code} />
          <div className="bt-success__actions">
            <Link to={`/orders/${created.id}`} className="bt-btn bt-btn--primary bt-btn--big">
              Buka Detail &amp; Tugaskan Mitra
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <button type="button" className="bt-btn bt-btn--dark-outline bt-btn--big" onClick={startOver}>
              Buat Pesanan Baru
            </button>
            <Link to="/dashboard" className="bt-btn bt-btn--dark-outline bt-btn--big">
              Kembali ke Dashboard
            </Link>
          </div>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell
      docCode="FILE_03 // NEW DISPATCH"
      tag="DISPATCH ORDER"
      eyebrow="1–7 HARI · TARIF STANDAR · ASURANSI MIKRO"
      heroImage="/visuals/bantuin-local-work.jpg"
      heroAlt="Mitra tenaga kerja lokal menyiapkan perlengkapan kerja"
      title="NEW"
      highlight="DISPATCH"
      metaLine="VALIDASI KYC · KALKULASI ESCROW OTOMATIS · TRANSAKSI PRISMA ATOMIK"
      subtitle="Lengkapi 4 berkas pengisian untuk mengunci lingkup tugas, menghitung premi asuransi mikro, dan menahan saldo escrow pemesan."
      previewMode={preview}
      onTogglePreview={togglePreview}
      actions={
        <Link to="/orders" className="bt-btn bt-btn--big">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Kembali ke Dossiers
        </Link>
      }
    >
      <ol className="bt-steps" aria-label="Tahapan formulir pesanan">
        {STEPS.map((s, i) => (
          <li key={s.code} className={i === step ? "is-current" : i < step ? "is-done" : ""}>
            <button
              type="button"
              onClick={() => jumpTo(i)}
              disabled={i >= step}
              aria-current={i === step ? "step" : undefined}
            >
              <span className="bt-steps__num">
                {i < step ? "DONE" : s.code}
              </span>
              <span className="bt-steps__label">{s.title}</span>
            </button>
          </li>
        ))}
      </ol>

      <div ref={cardRef}>
        {loadError ? (
          <ErrorBox
            code={loadError.code}
            message={loadError.message}
            fieldErrors={loadError.fieldErrors}
            onRetry={() => setReloadKey((k) => k + 1)}
            onPreview={!preview ? togglePreview : undefined}
          />
        ) : loading ? (
          <div className="bt-skeleton bt-skeleton--tall" aria-busy="true" />
        ) : (
          <DocumentSheet
            code={STEPS[step].code}
            title={STEPS[step].title}
            surface="obsidian"
          >
            {step === 0 && (
              <StepCategory
                categories={categories}
                value={form.categoryId}
                error={errors.categoryId}
                onPick={(id) => set("categoryId", id)}
              />
            )}
            {step === 1 && <StepSchedule form={form} errors={errors} set={set} />}
            {step === 2 && (
              <StepPlace form={form} errors={errors} set={set} customers={customers} />
            )}
            {step === 3 && (
              <StepReview
                form={form}
                category={category}
                customer={customer}
                pricing={pricing}
                onEdit={(i) => setStep(i)}
              />
            )}

            {submitError && (
              <ErrorBox
                code={submitError.code}
                message={submitError.message}
                fieldErrors={submitError.fieldErrors}
              />
            )}

            <div className="bt-formnav">
              {step > 0 ? (
                <button
                  type="button"
                  className="bt-btn bt-btn--big"
                  onClick={goBack}
                  disabled={submitting}
                >
                  <ArrowLeft className="size-4" aria-hidden="true" />
                  Sebelumnya
                </button>
              ) : (
                <span />
              )}
              {step < STEPS.length - 1 ? (
                <button type="button" className="bt-btn bt-btn--primary bt-btn--big" onClick={goNext}>
                  Lanjut ke Tahap Berikutnya
                  <ArrowRight className="size-4" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  className="bt-btn bt-btn--primary bt-btn--big"
                  onClick={submit}
                  disabled={submitting}
                >
                  {submitting ? "Memproses Transaksi Escrow..." : "Kirim & Tahan Escrow"}
                  <Check className="size-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </DocumentSheet>
        )}
      </div>

      {!loading && !loadError && step < 3 && category && (
        <aside className="bt-mini-receipt" aria-live="polite">
          <span>ESTIMASI ESCROW ({categoryCode(category.name)} · {form.durationDays} HARI · {form.workerCount} MITRA)</span>
          <strong>{formatRupiah(pricing.escrowAmount)}</strong>
        </aside>
      )}
    </PageShell>
  );
}

/* ---------------- Tahap 1: Photographic Category Showcase ---------------- */
function StepCategory({
  categories,
  value,
  error,
  onPick,
}: {
  categories: Category[];
  value: Id | null;
  error?: string;
  onPick: (id: Id) => void;
}) {
  if (!categories.length) {
    return (
      <EmptyState
        title="Belum ada kategori aktif"
        text="Tambahkan kategori layanan melalui halaman Master Registry."
      />
    );
  }
  return (
    <fieldset className="bt-fieldset">
      <legend className="bt-q">Pilih Kategori Pekerjaan</legend>
      <p className="bt-help">
        Tarif harian dan premi asuransi mikro terkunci otomatis sesuai standar kategori.
      </p>
      <div className="bt-cat-cards" role="radiogroup" aria-invalid={Boolean(error)}>
        {categories.map((c) => {
          const active = c.id === value;
          return (
            <button
              key={c.id}
              type="button"
              role="radio"
              aria-checked={active}
              className={`bt-cat-card${active ? " is-active" : ""}`}
              onClick={() => onPick(c.id)}
            >
              <div className="bt-cat-card__img">
                <img src={categoryPhoto(c.name)} alt={c.name} />
                {active && <span className="bt-cat-card__check">SELECTED</span>}
              </div>
              <div className="bt-cat-card__body">
                <span className="bt-cat-card__code">{categoryCode(c.name)}</span>
                <span className="bt-cat-card__name">{c.name}</span>
                {c.description && <span className="bt-cat-card__desc">{c.description}</span>}
                <span className="bt-cat-card__rate">
                  {formatRupiah(c.dailyRate)}/hari · +{formatRupiah(c.insuranceFeePerDay)} asuransi
                </span>
              </div>
            </button>
          );
        })}
      </div>
      {error && (
        <p className="bt-fielderror" role="alert" tabIndex={-1}>
          {error}
        </p>
      )}
    </fieldset>
  );
}

/* ---------------- Tahap 2 ---------------- */
type Setter = <K extends keyof FormState>(key: K, value: FormState[K]) => void;

function StepSchedule({ form, errors, set }: { form: FormState; errors: Errors; set: Setter }) {
  const quick = [
    { label: "Hari Ini", v: addDays(0) },
    { label: "Besok", v: addDays(1) },
    { label: "Lusa", v: addDays(2) },
  ];
  return (
    <div className="bt-stack">
      <fieldset className="bt-fieldset">
        <legend className="bt-q">Tanggal Mulai Pelaksanaan</legend>
        <div className="bt-chips">
          {quick.map((q) => (
            <button
              key={q.label}
              type="button"
              className="bt-chip"
              aria-pressed={form.startDate === q.v}
              onClick={() => set("startDate", q.v)}
            >
              {q.label}
            </button>
          ))}
        </div>
        <label className="bt-field" style={{ maxWidth: "18em" }}>
          <span>Atau Pilih Tanggal Spesifik</span>
          <input
            type="date"
            value={form.startDate}
            min={addDays(0)}
            onChange={(e) => set("startDate", e.target.value)}
            aria-invalid={Boolean(errors.startDate)}
          />
        </label>
        {form.startDate && !errors.startDate && (
          <p className="bt-help">Jadwal dipilih: {formatDate(form.startDate)}</p>
        )}
        {errors.startDate && (
          <p className="bt-fielderror" role="alert">
            {errors.startDate}
          </p>
        )}
      </fieldset>

      <fieldset className="bt-fieldset">
        <legend className="bt-q">Durasi Kerja (1–7 Hari)</legend>
        <div className="bt-daypicker" role="radiogroup">
          {DURATIONS.map((d) => (
            <button
              key={d}
              type="button"
              role="radio"
              aria-checked={form.durationDays === d}
              className={form.durationDays === d ? "is-active" : ""}
              onClick={() => set("durationDays", d)}
            >
              <strong>{d}</strong>
              <small>HARI</small>
            </button>
          ))}
        </div>
        {errors.durationDays && (
          <p className="bt-fielderror" role="alert">
            {errors.durationDays}
          </p>
        )}
      </fieldset>

      <fieldset className="bt-fieldset">
        <legend className="bt-q">Kuota Mitra Pekerja (1–10 Orang)</legend>
        <div className="bt-counter">
          <button
            type="button"
            aria-label="Kurangi satu mitra"
            disabled={form.workerCount <= 1}
            onClick={() => set("workerCount", form.workerCount - 1)}
          >
            <Minus className="size-4" aria-hidden="true" />
          </button>
          <output aria-live="polite">
            <strong>{form.workerCount}</strong>
            <span>ORANG MITRA</span>
          </output>
          <button
            type="button"
            aria-label="Tambah satu mitra"
            disabled={form.workerCount >= MAX_WORKERS}
            onClick={() => set("workerCount", form.workerCount + 1)}
          >
            <Plus className="size-4" aria-hidden="true" />
          </button>
        </div>
        {errors.workerCount && (
          <p className="bt-fielderror" role="alert">
            {errors.workerCount}
          </p>
        )}
      </fieldset>
    </div>
  );
}

/* ---------------- Tahap 3 ---------------- */
function StepPlace({
  form,
  errors,
  set,
  customers,
}: {
  form: FormState;
  errors: Errors;
  set: Setter;
  customers: Customer[];
}) {
  const [q, setQ] = useState("");
  const matches = useMemo(() => {
    const s = q.trim().toLowerCase();
    return customers
      .filter(
        (c) =>
          !s ||
          c.name.toLowerCase().includes(s) ||
          c.phone.includes(s) ||
          c.area.toLowerCase().includes(s),
      )
      .slice(0, 6);
  }, [q, customers]);
  const selected = customers.find((c) => c.id === form.customerId);

  const pickCustomer = (c: Customer) => {
    set("customerId", c.id);
    if (!form.address.trim() && c.area) {
      set("address", c.area);
    }
  };

  const addIdea = (idea: string) => {
    if (form.notes.includes(idea)) return;
    set("notes", form.notes.trim() ? `${form.notes.trim()}\n- ${idea}` : `- ${idea}`);
  };

  return (
    <div className="bt-stack">
      <fieldset className="bt-fieldset">
        <legend className="bt-q">Pencari Jasa (Pemesan)</legend>
        {selected ? (
          <div className="bt-picked">
            <span className="bt-avatar" aria-hidden="true">
              {selected.name.charAt(0).toUpperCase()}
            </span>
            <div>
              <strong>
                {selected.name}
                <span className={`bt-kyc ${selected.isKycVerified ? "bt-kyc--ok" : "bt-kyc--no"}`}>
                  {selected.isKycVerified ? "KYC VERIFIED" : "KYC PENDING"}
                </span>
              </strong>
              <small>
                {selected.type} · {selected.area} · SALDO {formatRupiah(selected.balance)}
              </small>
            </div>
            <button
              type="button"
              className="bt-btn bt-btn--small"
              onClick={() => set("customerId", null)}
            >
              Ganti
            </button>
          </div>
        ) : customers.length === 0 ? (
          <p className="bt-help">Belum ada data pemesan. Tambahkan di Master Registry.</p>
        ) : (
          <>
            <label className="bt-search">
              <Search className="size-4 text-[#9b988a]" aria-hidden="true" />
              <span className="bt-sr">Cari nama pemesan</span>
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Ketik nama, area, atau nomor HP pemesan..."
              />
            </label>
            <div className="bt-people" role="radiogroup" aria-invalid={Boolean(errors.customerId)}>
              {matches.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  role="radio"
                  aria-checked={false}
                  className="bt-person"
                  onClick={() => pickCustomer(c)}
                >
                  <span className="bt-avatar" aria-hidden="true">
                    {c.name.charAt(0).toUpperCase()}
                  </span>
                  <span>
                    <strong>
                      {c.name}
                      <span className={`bt-kyc ${c.isKycVerified ? "bt-kyc--ok" : "bt-kyc--no"}`}>
                        {c.isKycVerified ? "KYC" : "NON-KYC"}
                      </span>
                    </strong>
                    <small>
                      {c.area} · {formatRupiah(c.balance)}
                    </small>
                  </span>
                </button>
              ))}
              {matches.length === 0 && <p className="bt-help">Pemesan "{q}" tidak ditemukan.</p>}
            </div>
          </>
        )}
        {errors.customerId && (
          <p className="bt-fielderror" role="alert" tabIndex={-1}>
            {errors.customerId}
          </p>
        )}
      </fieldset>

      <label className="bt-field bt-field--lg">
        <span className="bt-q">Judul Singkat Pesanan</span>
        <input
          type="text"
          maxLength={120}
          value={form.title}
          onChange={(e) => set("title", e.target.value)}
          placeholder="Contoh: Bantuan Staf Booth Bazar Akhir Pekan"
          aria-invalid={Boolean(errors.title)}
        />
        {errors.title && (
          <span className="bt-fielderror" role="alert">
            {errors.title}
          </span>
        )}
      </label>

      <label className="bt-field bt-field--lg">
        <span className="bt-q">Area &amp; Lokasi Kerja</span>
        <input
          type="text"
          maxLength={120}
          value={form.address}
          onChange={(e) => set("address", e.target.value)}
          placeholder="Contoh: Sukolilo, Surabaya — Jl. Keputih Gg. 2 No. 15"
          aria-invalid={Boolean(errors.address)}
        />
        {errors.address && (
          <span className="bt-fielderror" role="alert">
            {errors.address}
          </span>
        )}
      </label>

      <div className="bt-field bt-field--lg">
        <label htmlFor="bt-notes" className="bt-q">
          Rincian Lingkup Tugas <small>(wajib min. 10 karakter)</small>
        </label>
        <div className="bt-chips">
          {NOTE_IDEAS.map((idea) => (
            <button
              key={idea}
              type="button"
              className="bt-chip"
              aria-pressed={form.notes.includes(idea)}
              onClick={() => addIdea(idea)}
            >
              + {idea}
            </button>
          ))}
        </div>
        <textarea
          id="bt-notes"
          rows={4}
          maxLength={1000}
          value={form.notes}
          onChange={(e) => set("notes", e.target.value)}
          placeholder="Contoh: Menjaga kasir, merapikan stok minuman, dan bongkar muat ringan (08.00–16.00)."
          aria-invalid={Boolean(errors.notes)}
        />
        <span className="bt-help bt-help--right">{form.notes.length} / 1000</span>
        {errors.notes && (
          <span className="bt-fielderror" role="alert">
            {errors.notes}
          </span>
        )}
      </div>
    </div>
  );
}

/* ---------------- Tahap 4: Tactile Ivory Escrow Contract Sheet ---------------- */
function StepReview({
  form,
  category,
  customer,
  pricing,
  onEdit,
}: {
  form: FormState;
  category: Category | null;
  customer: Customer | null;
  pricing: ReturnType<typeof calculateOrderPricing>;
  onEdit: (step: number) => void;
}) {
  const lowBalance =
    customer != null && pricing.escrowAmount > 0 && customer.balance < pricing.escrowAmount;
  const unverifiedKyc = customer != null && !customer.isKycVerified;

  const rows: { label: string; value: string; step: number }[] = [
    { label: "Kategori", value: category?.name ?? "-", step: 0 },
    { label: "Judul", value: form.title, step: 2 },
    { label: "Mulai Kerja", value: formatDate(form.startDate), step: 1 },
    { label: "Durasi", value: `${form.durationDays} hari`, step: 1 },
    { label: "Kuota Mitra", value: `${form.workerCount} orang`, step: 1 },
    { label: "Pemesan", value: customer?.name ?? "-", step: 2 },
    { label: "Lokasi", value: form.address, step: 2 },
  ];

  return (
    <div className="bt-review">
      <div className="bt-contract">
        <div className="bt-contract__spine" aria-hidden="true">
          <span>ESCROW CONTRACT</span>
          <span>04-A</span>
        </div>
        <div className="bt-contract__main">
          <div className="bt-contract__head">
            <div>
              <div className="bt-mono" style={{ fontSize: "0.7em", opacity: 0.72 }}>
                DOCUMENT // RINGKASAN KONTRAK KERJA
              </div>
              <h3>bantu.in Escrow Sheet</h3>
            </div>
            <Barcode value="ESCROW-DRAFT-04" />
          </div>

          <dl className="bt-contract__dl">
            {rows.map((r) => (
              <div key={r.label}>
                <dt>{r.label}</dt>
                <dd>
                  {r.value}{" "}
                  <button type="button" className="bt-link bt-link--dark" onClick={() => onEdit(r.step)}>
                    Ubah
                  </button>
                </dd>
              </div>
            ))}
            {form.notes && (
              <div>
                <dt>Lingkup Tugas</dt>
                <dd style={{ whiteSpace: "pre-line", fontWeight: 500 }}>{form.notes}</dd>
              </div>
            )}
          </dl>

          <div className="bt-mono" style={{ fontSize: "0.74em", opacity: 0.85, display: "grid", gap: "0.2em" }}>
            <div>
              Upah Standar: {formatRupiah(category?.dailyRate ?? 0)} × {form.durationDays} hr ×{" "}
              {form.workerCount} org = {formatRupiah(pricing.wageSubtotal)}
            </div>
            <div>
              Asuransi Mikro: {formatRupiah(category?.insuranceFeePerDay ?? 0)} ×{" "}
              {form.durationDays} hr × {form.workerCount} org = {formatRupiah(pricing.insuranceTotal)}
            </div>
          </div>

          <div className="bt-contract__total">
            <span className="bt-mono" style={{ fontSize: "0.78em", fontWeight: 700 }}>
              TOTAL ESCROW DITAHAN
            </span>
            <strong>{formatRupiah(pricing.escrowAmount)}</strong>
          </div>
        </div>
      </div>

      <div className="bt-escrow-panel">
        <div style={{ display: "flex", alignItems: "center", gap: "0.5em" }}>
          <ShieldCheck className="size-4 text-[#e11d48]" aria-hidden="true" />
          <h3>Protokol Keamanan Transaksi</h3>
        </div>
        <ol>
          <li>
            <span>01</span>
            <div>
              <strong>Escrow Ditahan Atomik</strong>
              <small>Saldo pemesan dikurangi &amp; ditahan sistem di dalam prisma.$transaction.</small>
            </div>
          </li>
          <li>
            <span>02</span>
            <div>
              <strong>Polis Asuransi Mikro Otomatis</strong>
              <small>Saat mitra check-in, polis kecelakaan kerja harian aktif otomatis.</small>
            </div>
          </li>
          <li>
            <span>03</span>
            <div>
              <strong>Pencairan Upah Terproteksi</strong>
              <small>
                Upah per mitra ({formatRupiah(pricing.payoutPerWorker)}) cair ke dompet saat
                check-out selesai.
              </small>
            </div>
          </li>
        </ol>

        {unverifiedKyc && customer && (
          <div className="bt-fielderror" style={{ width: "100%" }}>
            KYC_REQUIRED: {customer.name} belum terverifikasi KYC. Backend akan menolak transaksi
            sampai diverifikasi di Master Registry.
          </div>
        )}

        {lowBalance && customer && (
          <div className="bt-fielderror" style={{ width: "100%" }}>
            INSUFFICIENT_BALANCE: Saldo {customer.name} ({formatRupiah(customer.balance)}) kurang
            dari total escrow ({formatRupiah(pricing.escrowAmount)}).
          </div>
        )}
      </div>
    </div>
  );
}
