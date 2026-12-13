import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Building2, Check, UserPlus, UserRound } from "lucide-react";
import type { CategoryDto, CustomerType } from "@bantuin/shared";
import { categoriesApi } from "../lib/api";
import { getRoleHomePath, useAuth } from "../lib/auth-context";
import { formatRupiah } from "../lib/format";
import { BantuinLogo } from "../components/brand/BantuinLogo";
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
    <div className="flex min-h-screen flex-col bg-background text-foreground">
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

      <main className="mx-auto flex w-full max-w-2xl flex-1 items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
        <section className="w-full rounded-2xl border border-border bg-white p-6 shadow-[0_18px_48px_-40px_rgb(27_81_45/0.8)] sm:p-9">
          <div className="text-center">
            <h1 className="text-2xl font-bold tracking-[-0.025em] text-foreground sm:text-3xl">
              Buat akun bantu.in
            </h1>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Pilih peran Anda untuk mulai mencari bantuan jangka pendek atau mengambil pekerjaan
              harian lokal.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            <ErrorAlert error={error} />

            {/* Role selection cards mirroring Rintara registration step 1 */}
            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold text-foreground">Daftar sebagai</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setRole("CUSTOMER")}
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
                      Buat pesanan 1–7 hari dengan escrow &amp; saldo demo awal Rp 1.000.000.
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setRole("WORKER")}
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
                      Ambil pekerjaan sesuai keahlian, check-in berasuransi, dan terima upah.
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
                  required
                  minLength={8}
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
                            <span className="block text-xs font-normal text-muted-foreground tabular">
                              {formatRupiah(cat.dailyRate)}/hari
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
