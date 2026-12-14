import { MOBILE_PHONE_ERROR, normalizeMobilePhone } from "@bantuin/shared";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Building2, Check, UserPlus, UserRound } from "lucide-react";
import type { CategoryDto, CustomerType } from "@bantuin/shared";
import { categoriesApi } from "../lib/api";
import { getRoleHomePath, useAuth } from "../lib/auth-context";
import { BantuinLogo } from "../components/brand/BantuinLogo";
import { BotanicalBackdrop } from "../components/brand/BotanicalBackdrop";
import { ErrorAlert } from "../components/ui/ErrorAlert";

export function RegisterPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { register } = useAuth();

  const initialRole = searchParams.get("role") === "WORKER" ? "WORKER" : "CUSTOMER";

  const [role, setRole] = useState<"CUSTOMER" | "WORKER">(initialRole);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [area, setArea] = useState("Sukolilo, Surabaya");
  const [phone, setPhone] = useState("");
  const [customerType, setCustomerType] = useState<CustomerType>("INDIVIDUAL");
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);

  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [loadingCats, setLoadingCats] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    categoriesApi
      .list(true)
      .then((rows) => {
        setCategories(rows);
        if (rows[0]) {
          setSelectedCategoryIds((prev) => (prev.length > 0 ? prev : [rows[0].id]));
        }
      })
      .catch(() => {
        /* Error ditangani saat submit */
      })
      .finally(() => setLoadingCats(false));
  }, []);

  function toggleCategory(categoryId: string) {
    setSelectedCategoryIds((prev) =>
      prev.includes(categoryId) ? prev.filter((id) => id !== categoryId) : [...prev, categoryId],
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (normalizeMobilePhone(phone) === null) {
      setError(new Error(MOBILE_PHONE_ERROR));
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const signedUser = await register({
        role,
        name: name.trim(),
        email: email.trim(),
        password,
        area: area.trim(),
        phone: phone.trim(),
        customerType: role === "CUSTOMER" ? customerType : undefined,
        categoryIds: role === "WORKER" ? selectedCategoryIds : undefined,
      });
      navigate(getRoleHomePath(signedUser.role), { replace: true });
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip bg-background text-foreground">
      <BotanicalBackdrop variant="full" />

      <header className="relative z-10 mx-auto flex h-20 w-full max-w-[80rem] shrink-0 items-center justify-between px-5 sm:px-8">
        <BantuinLogo />
        <Link
          to="/"
          className="inline-flex min-h-11 items-center gap-2 rounded-[10px] bg-white/75 px-3 text-sm font-semibold text-muted-foreground backdrop-blur-sm transition-colors hover:bg-white hover:text-primary"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Beranda
        </Link>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-2xl flex-1 items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
        <section className="w-full rounded-[24px] border border-border/90 bg-white/94 p-5 shadow-[0_24px_56px_-28px_rgba(20,61,36,0.22)] backdrop-blur-sm sm:p-9">
          <h1 className="text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">
            Buat akun bantu.in
          </h1>

          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            <ErrorAlert error={error} />

            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold text-foreground">Daftar sebagai</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setRole("CUSTOMER")}
                  aria-pressed={role === "CUSTOMER"}
                  className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-colors ${
                    role === "CUSTOMER"
                      ? "border-primary bg-[#edf5ee]"
                      : "border-border bg-white hover:border-primary/50"
                  }`}
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#def4c6] text-[#1b512d]">
                    <Building2 className="size-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-foreground">
                      Pencari Jasa / UMKM
                    </span>
                    <span className="mt-0.5 block text-xs leading-5 text-muted-foreground">
                      Pesan tenaga untuk 1–7 hari.
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setRole("WORKER")}
                  aria-pressed={role === "WORKER"}
                  className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-colors ${
                    role === "WORKER"
                      ? "border-primary bg-[#edf5ee]"
                      : "border-border bg-white hover:border-primary/50"
                  }`}
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#def4c6] text-[#1b512d]">
                    <UserRound className="size-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-foreground">
                      Mitra Pekerja
                    </span>
                    <span className="mt-0.5 block text-xs leading-5 text-muted-foreground">
                      Cari pekerjaan sesuai keahlian.
                    </span>
                  </span>
                </button>
              </div>
            </fieldset>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <label htmlFor="reg-name" className="block text-sm font-semibold text-foreground">
                  {role === "CUSTOMER" ? "Nama lengkap / Nama UMKM" : "Nama lengkap mitra"}
                </label>
                <input
                  id="reg-name"
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={role === "CUSTOMER" ? "Contoh: Kedai Kopi Mulyorejo" : "Contoh: Budi Santoso"}
                  className="h-11 w-full rounded-[10px] border border-input bg-white px-3.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-email" className="block text-sm font-semibold text-foreground">
                  Email
                </label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="h-11 w-full rounded-[10px] border border-input bg-white px-3.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-password" className="block text-sm font-semibold text-foreground">
                  Kata sandi (min. 6 karakter)
                </label>
                <input
                  id="reg-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="h-11 w-full rounded-[10px] border border-input bg-white px-3.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-area" className="block text-sm font-semibold text-foreground">
                  Area / Kecamatan
                </label>
                <input
                  id="reg-area"
                  required
                  minLength={2}
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="Sukolilo, Surabaya"
                  className="h-11 w-full rounded-[10px] border border-input bg-white px-3.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-phone" className="block text-sm font-semibold text-foreground">
                  Nomor telepon / WhatsApp
                </label>
                <input
                  id="reg-phone"
                  type="tel"
                  autoComplete="tel"
                  maxLength={25}
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="081234567890"
                  className="h-11 w-full rounded-[10px] border border-input bg-white px-3.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
                />
              </div>
            </div>

            {role === "CUSTOMER" ? (
              <div className="space-y-1.5">
                <label htmlFor="reg-ctype" className="block text-sm font-semibold text-foreground">
                  Tipe Pencari Jasa
                </label>
                <select
                  id="reg-ctype"
                  value={customerType}
                  onChange={(e) => setCustomerType(e.target.value as CustomerType)}
                  className="h-11 w-full rounded-[10px] border border-input bg-white px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
                >
                  <option value="INDIVIDUAL">Individu / Rumah Tangga</option>
                  <option value="UMKM">UMKM / Pemilik Usaha</option>
                </select>
              </div>
            ) : (
              <div className="space-y-2">
                <span className="block text-sm font-semibold text-foreground">
                  Pilih keahlian kategori kerja (minimal 1)
                </span>
                {loadingCats ? (
                  <p className="text-xs text-muted-foreground">Memuat kategori keahlian...</p>
                ) : (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {categories.map((cat) => {
                      const active = selectedCategoryIds.includes(cat.id);
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => toggleCategory(cat.id)}
                          className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors ${
                            active
                              ? "border-primary bg-[#edf5ee] font-semibold text-[#1b512d]"
                              : "border-border bg-white text-foreground hover:border-primary/50"
                          }`}
                        >
                          <span className="min-w-0">
                            <span className="block truncate">{cat.name}</span>
                            <span className="line-clamp-1 block text-xs font-normal text-muted-foreground">
                              {cat.description}
                            </span>
                          </span>
                          <span
                            className={`grid size-5 shrink-0 place-items-center rounded border ${
                              active
                                ? "border-primary bg-primary text-white"
                                : "border-input bg-white"
                            }`}
                          >
                            {active ? <Check className="size-3.5" /> : null}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || (role === "WORKER" && selectedCategoryIds.length === 0)}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-50"
            >
              <UserPlus className="size-4" aria-hidden="true" />
              {submitting ? "Mendaftarkan akun..." : "Daftar & Masuk Sekarang"}
            </button>
          </form>

          <p className="mt-6 border-t border-border pt-5 text-center text-sm text-muted-foreground">
            Sudah punya akun?{" "}
            <Link to="/login" className="font-semibold text-primary hover:underline">
              Masuk di sini
            </Link>
          </p>
        </section>
      </main>
    </div>
  );
}
