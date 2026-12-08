import { useEffect, useState, type ReactNode } from "react";
import { Link, NavLink } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { BantuinLogo } from "../brand/BantuinLogo";

const PUBLIC_ANCHORS = [
  { href: "/#kategori", label: "Kategori kerja" },
  { href: "/#peran", label: "Untuk mitra & UMKM" },
  { href: "/#cara-kerja", label: "Cara kerja" },
] as const;

const WORKSPACE_LINKS = [
  { to: "/orders", label: "Daftar pesanan" },
  { to: "/dashboard", label: "Dashboard" },
] as const;

const FOOTER_GROUPS = [
  {
    title: "Jelajahi",
    links: [
      { to: "/orders", label: "Daftar pesanan" },
      { to: "/orders/new", label: "Buat pesanan baru" },
      { to: "/#kategori", label: "Kategori & tarif harian", externalAnchor: true },
    ],
  },
  {
    title: "Pelajari",
    links: [
      { to: "/#peran", label: "Untuk mitra pekerja", externalAnchor: true },
      { to: "/#peran", label: "Untuk pencari jasa", externalAnchor: true },
      { to: "/#cara-kerja", label: "Alur escrow & asuransi", externalAnchor: true },
    ],
  },
  {
    title: "Ruang kerja",
    links: [
      { to: "/dashboard", label: "Dashboard monitoring" },
      { to: "/master", label: "Master data & saldo demo" },
    ],
  },
] as const;

export function PublicLayout({ children }: { children: ReactNode }) {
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
              ? "h-15 max-w-[74rem] rounded-xl border border-border bg-white/92 px-4 shadow-[0_18px_42px_-30px_rgb(16_37_27/0.45)] backdrop-blur-md sm:px-5"
              : "h-18 max-w-[80rem] border-b border-transparent bg-background/85 px-4 backdrop-blur-sm sm:px-6 lg:px-8"
          }`}
        >
          <div className="flex items-center gap-6">
            <BantuinLogo />

            <nav aria-label="Navigasi utama" className="hidden items-center gap-1 lg:flex">
              {PUBLIC_ANCHORS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="inline-flex min-h-11 items-center rounded-[10px] px-3 text-sm font-semibold text-foreground/85 transition-colors duration-150 hover:bg-secondary/70 hover:text-[#1B512D]"
                >
                  {item.label}
                </a>
              ))}
              {WORKSPACE_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `inline-flex min-h-11 items-center rounded-[10px] px-3 text-sm font-semibold transition-colors duration-150 ${
                      isActive
                        ? "bg-secondary text-[#1B512D]"
                        : "text-foreground/85 hover:bg-secondary/70 hover:text-[#1B512D]"
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              to="/orders/new"
              className="hidden h-11 items-center justify-center rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors duration-150 hover:bg-primary-hover sm:inline-flex"
            >
              Buat pesanan
            </Link>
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

        {/* Mobile sheet list */}
        {mobileOpen ? (
          <div className="mx-auto mt-2 max-w-[80rem] px-3 sm:px-6 lg:hidden">
            <nav
              aria-label="Navigasi mobile"
              className="grid gap-1 rounded-xl border border-border bg-white p-3 shadow-[0_20px_48px_-32px_rgb(16_37_27/0.45)]"
            >
              {PUBLIC_ANCHORS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-11 items-center rounded-[10px] px-3.5 text-sm font-semibold text-foreground hover:bg-secondary/70 hover:text-[#1B512D]"
                >
                  {item.label}
                </a>
              ))}
              {WORKSPACE_LINKS.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-11 items-center rounded-[10px] px-3.5 text-sm font-semibold text-foreground hover:bg-secondary/70 hover:text-[#1B512D]"
                >
                  {item.label}
                </Link>
              ))}
              <Link
                to="/master"
                onClick={() => setMobileOpen(false)}
                className="flex min-h-11 items-center rounded-[10px] px-3.5 text-sm font-semibold text-foreground hover:bg-secondary/70 hover:text-[#1B512D]"
              >
                Master data
              </Link>
              <Link
                to="/orders/new"
                onClick={() => setMobileOpen(false)}
                className="mt-2 flex h-11 items-center justify-center rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
              >
                Buat pesanan
              </Link>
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
                      {"externalAnchor" in item && item.externalAnchor ? (
                        <a
                          href={item.to}
                          className="inline-flex min-h-11 items-center text-sm font-medium text-white/70 transition-colors duration-150 hover:text-[#def4c6]"
                        >
                          {item.label}
                        </a>
                      ) : (
                        <Link
                          to={item.to}
                          className="inline-flex min-h-11 items-center text-sm font-medium text-white/70 transition-colors duration-150 hover:text-[#def4c6]"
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

        <div className="mx-auto max-w-[80rem] px-4 pb-8 sm:px-6 lg:px-8">
          <p className="text-sm leading-6 text-white/65">
            © 2026 bantu.in · Final Project Pemrograman Web (ET234305) — Departemen Teknologi
            Informasi ITS. Saldo escrow, KYC, dan polis asuransi mikro disimulasikan secara
            terkontrol pada PostgreSQL.
          </p>
        </div>
      </footer>
    </div>
  );
}
