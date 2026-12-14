import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Eye, EyeOff } from "lucide-react";
import { getRoleHomePath, useAuth } from "../lib/auth-context";
import { BantuinLogo } from "../components/brand/BantuinLogo";
import { BotanicalBackdrop } from "../components/brand/BotanicalBackdrop";
import { ErrorAlert } from "../components/ui/ErrorAlert";

const inputClass =
  "mt-2 h-12 w-full rounded-[10px] border border-input bg-white px-4 text-base text-foreground focus-visible:border-ring";

export function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const next = searchParams.get("next");
  const nextPath = next?.startsWith("/") && !next.startsWith("//") && !next.includes("\\") ? next : null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const user = await login(email.trim(), password);
      navigate(nextPath ?? getRoleHomePath(user.role), { replace: true });
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative min-h-dvh overflow-x-clip bg-background text-foreground">
      <BotanicalBackdrop />

      <header className="relative z-10 mx-auto flex h-20 max-w-[80rem] items-center justify-between gap-4 px-5 sm:px-8">
        <BantuinLogo />
        <Link
          to="/"
          className="inline-flex min-h-11 items-center gap-2 rounded-[10px] bg-white/75 px-3 text-sm font-semibold text-muted-foreground backdrop-blur-sm transition-colors hover:bg-white hover:text-primary"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Beranda
        </Link>
      </header>

      <main className="relative z-10 mx-auto grid max-w-[80rem] gap-8 px-5 pb-12 sm:px-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-stretch">
        <section className="flex items-center justify-center rounded-[24px] border border-border/90 bg-white/94 px-5 py-10 shadow-[0_24px_56px_-28px_rgba(20,61,36,0.22)] backdrop-blur-sm sm:min-h-[30rem] sm:px-12 lg:min-h-[min(42rem,calc(100dvh_-_7.5rem))]">
          <div className="w-full max-w-[23rem]">
            <h1 className="text-[clamp(2rem,5vw,3rem)] font-semibold leading-[1.08] tracking-[-0.04em]">
              Masuk ke bantu.in
            </h1>

            <form onSubmit={handleSubmit} className="mt-8 grid gap-5">
              <ErrorAlert error={error} />
              <div>
                <label htmlFor="login-email" className="text-sm font-semibold">
                  Alamat email
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="nama@bantu.in"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="login-password" className="text-sm font-semibold">
                  Kata sandi
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Masukkan kata sandi"
                    className={inputClass + " pr-14"}
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                    aria-controls="login-password"
                    onClick={() => setShowPassword((visible) => !visible)}
                    className="absolute right-0.5 bottom-0.5 grid size-11 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-primary"
                  >
                    {showPassword ? <EyeOff className="size-5" aria-hidden="true" /> : <Eye className="size-5" aria-hidden="true" />}
                  </button>
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="mt-1 flex h-12 items-center justify-center gap-2 rounded-[10px] bg-primary px-5 font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
              >
                {submitting ? "Sedang masuk…" : "Masuk"}
                {!submitting ? <ArrowRight className="size-4" aria-hidden="true" /> : null}
              </button>
            </form>

            <p className="mt-5 flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
              Belum punya akun?
              <Link to="/register" className="inline-flex min-h-11 items-center rounded-lg font-semibold text-primary hover:underline">
                Daftar
              </Link>
            </p>
          </div>
        </section>

        <div className="relative hidden overflow-hidden rounded-[24px] bg-[#e5f1e8] ring-1 ring-black/5 shadow-[0_24px_56px_-28px_rgba(20,61,36,0.26)] lg:block">
          <img
            src="/visuals/bantuin-local-work.jpg"
            alt=""
            className="absolute inset-0 size-full object-cover object-[57%_center]"
          />
        </div>
      </main>
    </div>
  );
}
