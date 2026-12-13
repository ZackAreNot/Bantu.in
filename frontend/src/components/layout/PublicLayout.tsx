import { useEffect, useState, type ReactNode } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { LogOut, Menu, UserRound, X } from "lucide-react";
import { USER_ROLE_LABELS } from "@bantuin/shared";
import { getWorkspaceEntryPath, useAuth } from "../../lib/auth-context";
import { BantuinLogo } from "../brand/BantuinLogo";

const DIRECT_NAV_LINKS = [
  { to: "/explore", label: "Cari pekerjaan", isAnchor: false },
  { to: "/#kategori", label: "Kategori kerja", isAnchor: true },
  { to: "/#cara-kerja", label: "Cara kerja", isAnchor: true },
] as const;

const FOOTER_GROUPS = [
  {
    title: "Jelajahi",
    links: [
      { to: "/explore", label: "Cari pekerjaan", isAnchor: false },
      { to: "/#kategori", label: "Kategori & tarif harian", isAnchor: true },
      { to: "/#cara-kerja", label: "Alur escrow & asuransi", isAnchor: true },
    ],
  },
  {
    title: "Untuk pengguna",
    links: [
      { to: "/register?role=WORKER", label: "Daftar jadi mitra pekerja", isAnchor: false },
      { to: "/register?role=CUSTOMER", label: "Daftar pencari jasa / UMKM", isAnchor: false },
      { to: "/orders/new", label: "Buat pesanan 1–7 hari", isAnchor: false },
    ],
  },
  {
    title: "Akun & ruang kerja",
    links: [
      { to: "/login", label: "Masuk akun", isAnchor: false },
      { to: "/orders", label: "Ruang kerja pesanan", isAnchor: false },
      { to: "/dashboard", label: "Dashboard admin", isAnchor: false },
    ],
  },
] as const;

export function PublicLayout({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let rafId = 0;

    const updateProgress = () => {
      rafId = 0;
      const next = Math.min(1, Math.max(0, window.scrollY / 220));
      setProgress((prev) => (Math.abs(prev - next) < 0.01 ? prev : next));
    };

    const handleScroll = () => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(updateProgress);
      }
    };

    updateProgress();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const isCondensed = progress > 0.25;
  const workspaceHref = user ? getWorkspaceEntryPath(user.role) : "/login";

  function handleLogout() {
    logout();
    setMobileOpen(false);
    navigate("/");
  }

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      {/* Condensing frosted public header mirroring Rintara */}
      <header
        className={`sticky top-0 z-40 w-full transition-[padding] duration-150 ${
          isCondensed ? "px-3 pt-2.5 sm:px-6" : "px-0 pt-0"
        }`}
      >
        <div
          className={`mx-auto flex items-center justify-between gap-4 transition-[max-width,height,padding,border-radius,background-color,box-shadow,border-color] duration-200 ${
            isCondensed
              ? "h-15 max-w-[74rem] rounded-xl border border-border bg-white/94 px-4 shadow-[0_18px_42px_-30px_rgb(16_37_27/0.45)] backdrop-blur-md sm:px-5"
              : "h-18 max-w-[80rem] border-b border-transparent bg-background/85 px-4 backdrop-blur-sm sm:px-6 lg:px-8"
          }`}
        >
          <div className="flex items-center gap-6">
            <BantuinLogo />

            <nav aria-label="Navigasi utama" className="hidden items-center gap-1 lg:flex">
              {DIRECT_NAV_LINKS.map((item) =>
                item.isAnchor ? (
                  <a
                    key={item.to}
                    href={item.to}
                    className="inline-flex min-h-11 items-center rounded-[10px] px-3 text-sm font-semibold text-foreground/80 transition-colors duration-150 hover:bg-secondary/70 hover:text-[#1B512D]"
                  >
                    {item.label}
                  </a>
                ) : (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `inline-flex min-h-11 items-center rounded-[10px] px-3 text-sm font-semibold transition-colors duration-150 ${
                        isActive
                          ? "bg-secondary text-[#1B512D]"
                          : "text-foreground/80 hover:bg-secondary/70 hover:text-[#1B512D]"
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ),
              )}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {user ? (
              <>
                <div className="hidden items-center gap-2 rounded-lg border border-border bg-white px-3 py-1.5 text-xs md:flex">
                  <UserRound className="size-3.5 text-primary" aria-hidden="true" />
                  <span className="max-w-[10rem] truncate font-semibold text-foreground">
                    {user.name}
                  </span>
                  <span className="rounded bg-secondary px-1.5 py-0.5 text-[11px] font-semibold text-[#1B512D]">
                    {USER_ROLE_LABELS[user.role]}
                  </span>
                </div>
                <Link
                  to={workspaceHref}
                  className="hidden h-11 items-center justify-center rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors duration-150 hover:bg-primary-hover sm:inline-flex"
                >
                  {user.role === "ADMIN"
                    ? "Dashboard admin"
                    : user.role === "WORKER"
                      ? "Tugas saya"
                      : "Pesanan saya"}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Keluar akun"
                  aria-label="Keluar akun"
                  className="hidden size-11 items-center justify-center rounded-[10px] border border-border bg-white text-muted-foreground transition-colors duration-150 hover:border-destructive/40 hover:text-destructive sm:inline-flex"
                >
                  <LogOut className="size-4" aria-hidden="true" />
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="hidden h-11 items-center justify-center rounded-[10px] px-4 text-sm font-semibold text-foreground transition-colors duration-150 hover:bg-secondary/70 hover:text-[#1B512D] sm:inline-flex"
                >
                  Masuk
                </Link>
                <Link
                  to="/register"
                  className="hidden h-11 items-center justify-center rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors duration-150 hover:bg-primary-hover sm:inline-flex"
                >
                  Daftar
                </Link>
              </>
            )}

            <button
              type="button"
              aria-label={mobileOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((open) => !open)}
              className="inline-flex size-11 items-center justify-center rounded-[10px] border border-border bg-white text-foreground transition-colors duration-150 hover:bg-muted lg:hidden"
            >
              {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>

        {/* Mobile navigation sheet */}
        {mobileOpen ? (
          <div className="mx-auto mt-2 max-w-[80rem] px-3 sm:px-6 lg:hidden">
            <nav
              aria-label="Navigasi mobile"
              className="grid gap-1 rounded-xl border border-border bg-white p-3 shadow-[0_20px_48px_-32px_rgb(16_37_27/0.45)]"
            >
              {DIRECT_NAV_LINKS.map((item) =>
                item.isAnchor ? (
                  <a
                    key={item.to}
                    href={item.to}
                    onClick={() => setMobileOpen(false)}
                    className="flex min-h-11 items-center rounded-[10px] px-3.5 text-sm font-semibold text-foreground hover:bg-secondary/70 hover:text-[#1B512D]"
                  >
                    {item.label}
                  </a>
                ) : (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className="flex min-h-11 items-center rounded-[10px] px-3.5 text-sm font-semibold text-foreground hover:bg-secondary/70 hover:text-[#1B512D]"
                  >
                    {item.label}
                  </Link>
                ),
              )}

              <div className="mt-2 grid gap-2 border-t border-border pt-3">
                {user ? (
                  <>
                    <div className="rounded-lg bg-[#f2f6f2] px-3 py-2 text-xs">
                      <p className="font-semibold text-foreground">{user.name}</p>
                      <p className="text-muted-foreground">{USER_ROLE_LABELS[user.role]}</p>
                    </div>
                    <Link
                      to={workspaceHref}
                      onClick={() => setMobileOpen(false)}
                      className="flex h-11 items-center justify-center rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
                    >
                      Buka ruang kerja
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex h-11 items-center justify-center gap-2 rounded-[10px] border border-border bg-white px-4 text-sm font-semibold text-destructive hover:bg-muted"
                    >
                      <LogOut className="size-4" aria-hidden="true" />
                      Keluar akun
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setMobileOpen(false)}
                      className="flex h-11 items-center justify-center rounded-[10px] border border-border bg-white px-4 text-sm font-semibold text-foreground hover:bg-muted"
                    >
                      Masuk
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setMobileOpen(false)}
                      className="flex h-11 items-center justify-center rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
                    >
                      Daftar sekarang
                    </Link>
                  </>
                )}
              </div>
            </nav>
          </div>
        ) : null}
      </header>

      <main className="flex-1">{children}</main>

      {/* Deep Pine public footer mirroring Rintara */}
      <footer className="bg-[#143d24] text-white">
        <div className="mx-auto grid max-w-[80rem] gap-10 px-4 py-11 sm:px-6 md:grid-cols-[minmax(18rem,1.3fr)_2fr] lg:px-8 lg:py-14">
          <div className="max-w-md">
            <BantuinLogo tone="inverse" />
            <p className="mt-3 text-base leading-7 text-white/70">
              Platform job-matching jangka pendek (1–7 hari) dengan standar tarif harian,
              simulasi escrow, dan perlindungan kecelakaan kerja mikro.
            </p>
          </div>

          <div className="grid gap-8 sm:grid-cols-3">
            {FOOTER_GROUPS.map((group) => (
              <nav key={group.title} aria-label={group.title}>
                <h2 className="text-sm font-semibold text-white">{group.title}</h2>
                <ul className="mt-3 grid gap-1">
                  {group.links.map((item) => (
                    <li key={`${group.title}-${item.label}`}>
                      {item.isAnchor ? (
                        <a
                          href={item.to}
                          className="inline-flex min-h-10 items-center text-sm text-white/75 transition-colors hover:text-[#def4c6]"
                        >
                          {item.label}
                        </a>
                      ) : (
                        <Link
                          to={item.to}
                          className="inline-flex min-h-10 items-center text-sm text-white/75 transition-colors hover:text-[#def4c6]"
                        >
                          {item.label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="mx-auto flex max-w-[80rem] flex-col gap-2 px-4 py-5 text-xs text-white/60 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <p>© 2026 bantu.in — Final Project Pemrograman Web (ET234305), Departemen TI ITS.</p>
            <p>React + Express + Prisma + Neon PostgreSQL</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
