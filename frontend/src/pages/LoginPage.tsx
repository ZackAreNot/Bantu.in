import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Building2,
  LogIn,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";
import { getRoleHomePath, useAuth } from "../lib/auth-context";
import { BantuinLogo } from "../components/brand/BantuinLogo";
import { ErrorAlert } from "../components/ui/ErrorAlert";

interface DemoAccountCard {
  email: string;
  password: string;
  label: string;
  roleLabel: string;
  hint: string;
  group: "CUSTOMER" | "WORKER" | "ADMIN";
}

const DEMO_ACCOUNTS: DemoAccountCard[] = [
  {
    email: "rina@bantu.in",
    password: "demo123",
    label: "Keluarga Ibu Rina",
    roleLabel: "Pencari Jasa",
    hint: "Saldo Rp 2,5 jt · KYC aktif",
    group: "CUSTOMER",
  },
  {
    email: "warung@bantu.in",
    password: "demo123",
    label: "Warung Makan Bu Tini",
    roleLabel: "Pencari Jasa (UMKM)",
    hint: "Saldo Rp 4 jt · pemilik pesanan bazar",
    group: "CUSTOMER",
  },
  {
    email: "dedi@bantu.in",
    password: "demo123",
    label: "Bapak Dedi (Uji Saldo Minim)",
    roleLabel: "Pencari Jasa",
    hint: "Saldo Rp 80 rb · uji rollback escrow",
    group: "CUSTOMER",
  },
  {
    email: "siti@bantu.in",
    password: "demo123",
    label: "Siti Aminah",
    roleLabel: "Mitra Pekerja",
    hint: "Tersedia · ART & Kebersihan",
    group: "WORKER",
  },
  {
    email: "joko@bantu.in",
    password: "demo123",
    label: "Joko Prasetyo",
    roleLabel: "Mitra Pekerja",
    hint: "Tersedia · Angkut & UMKM",
    group: "WORKER",
  },
  {
    email: "agus@bantu.in",
    password: "demo123",
    label: "Agus Santoso",
    roleLabel: "Mitra Pekerja",
    hint: "Sedang bertugas · siap uji Check-in",
    group: "WORKER",
  },
  {
    email: "admin@bantu.in",
    password: "admin123",
    label: "Admin Operasional bantu.in",
    roleLabel: "Admin / Mediator",
    hint: "Dashboard, Mediasi SOS & Master Data",
    group: "ADMIN",
  },
];

export function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [activeQuickEmail, setActiveQuickEmail] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);

  const rawNext = searchParams.get("next");
  const safeNext = rawNext && rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : null;

  async function executeLogin(targetEmail: string, targetPassword: string) {
    setSubmitting(true);
    setError(null);
    try {
      const signedUser = await login(targetEmail, targetPassword);
      navigate(safeNext ?? getRoleHomePath(signedUser.role), { replace: true });
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
      setActiveQuickEmail(null);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void executeLogin(email.trim(), password);
  }

  function handleQuickLogin(acc: DemoAccountCard) {
    setEmail(acc.email);
    setPassword(acc.password);
    setActiveQuickEmail(acc.email);
    void executeLogin(acc.email, acc.password);
  }

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      {/* Clean Auth Header mirroring Rintara AuthHeader */}
      <header className="flex h-18 shrink-0 items-center justify-between border-b border-border bg-white px-4 sm:px-6 lg:px-8">
        <BantuinLogo />
        <Link
          to="/"
          className="inline-flex min-h-11 items-center gap-2 rounded-[10px] px-3 text-sm font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span className="hidden sm:inline">Kembali ke beranda</span>
        </Link>
      </header>

      <main className="mx-auto grid w-full max-w-5xl flex-1 items-start gap-8 px-4 py-8 sm:px-6 sm:py-12 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:px-8">
        {/* Left: Login Form */}
        <section className="rounded-2xl border border-border bg-white p-6 shadow-[0_18px_48px_-40px_rgb(27_81_45/0.8)] sm:p-8">
          <div>
            <h1 className="text-2xl font-bold tracking-[-0.025em] text-foreground sm:text-3xl">
              Masuk ke bantu.in
            </h1>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Gunakan akun Pencari Jasa, Mitra Pekerja, atau Admin untuk melanjutkan.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <ErrorAlert error={error} />

            <div className="space-y-1.5">
              <label htmlFor="login-email" className="block text-sm font-semibold text-foreground">
                Email
              </label>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@bantu.in"
                className="h-11 w-full rounded-[10px] border border-input bg-white px-3.5 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="login-password"
                className="block text-sm font-semibold text-foreground"
              >
                Kata sandi
              </label>
              <input
                id="login-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi"
                className="h-11 w-full rounded-[10px] border border-input bg-white px-3.5 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-50"
            >
              <LogIn className="size-4" aria-hidden="true" />
              {submitting && !activeQuickEmail ? "Memproses masuk..." : "Masuk"}
            </button>
          </form>

          <p className="mt-6 border-t border-border pt-5 text-center text-sm text-muted-foreground">
            Belum punya akun?{" "}
            <Link to="/register" className="font-semibold text-primary hover:underline">
              Daftar sekarang
            </Link>
          </p>
        </section>

        {/* Right: 1-Click Demo Accounts Panel */}
        <section className="rounded-2xl border border-border bg-[#edf4ee] p-6 sm:p-7">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#1b512d]">
            <Sparkles className="size-4 text-primary" aria-hidden="true" />
            <span>Akun Demo Siap Pakai (1 Klik Masuk)</span>
          </div>
          <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
            Pilih salah satu peran di bawah untuk langsung mencoba alur dua sisi (Pencari Jasa,
            Mitra Pekerja, dan Admin / Mediator) beserta data transaksi di Neon PostgreSQL.
          </p>

          <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
            {DEMO_ACCOUNTS.map((acc) => {
              const Icon =
                acc.group === "CUSTOMER"
                  ? Building2
                  : acc.group === "WORKER"
                    ? UserRound
                    : ShieldCheck;
              const isLoadingThis = submitting && activeQuickEmail === acc.email;

              return (
                <button
                  key={acc.email}
                  type="button"
                  disabled={submitting}
                  onClick={() => handleQuickLogin(acc)}
                  className={`flex flex-col items-start rounded-xl border bg-white p-3.5 text-left transition-all hover:border-primary hover:bg-[#fbfdfb] disabled:opacity-60 ${
                    acc.group === "ADMIN" ? "border-primary/35 sm:col-span-2" : "border-border"
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                      <Icon className="size-3.5" aria-hidden="true" />
                      {acc.roleLabel}
                    </span>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {isLoadingThis ? "Masuk..." : acc.email}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-foreground">{acc.label}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{acc.hint}</p>
                </button>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
