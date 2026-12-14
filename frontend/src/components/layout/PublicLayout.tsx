import { useEffect, useState, type ReactNode } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { LogOut, Menu, X } from "lucide-react";
import { getWorkspaceEntryPath, useAuth } from "../../lib/auth-context";
import { BantuinLogo } from "../brand/BantuinLogo";
import { BotanicalBackdrop } from "../brand/BotanicalBackdrop";

const sectionLinks = [
  { href: "/#kategori", label: "Kategori" },
  { href: "/#cara-kerja", label: "Cara kerja" },
] as const;

const navLinkClass =
  "inline-flex min-h-11 items-center rounded-[10px] px-3 text-sm font-semibold text-foreground hover:bg-muted hover:text-primary";
const primaryLinkClass =
  "min-h-11 items-center justify-center rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover";

export function PublicLayout({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [condensed, setCondensed] = useState(false);

  useEffect(() => {
    function updateHeader() {
      setCondensed(window.scrollY > 56);
    }

    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });
    return () => window.removeEventListener("scroll", updateHeader);
  }, []);

  const workspaceHref = user ? getWorkspaceEntryPath(user.role) : "/login";
  const workspaceLabel =
    user?.role === "ADMIN" ? "Dashboard" : user?.role === "WORKER" ? "Tugas saya" : "Pesanan saya";

  function handleLogout() {
    logout();
    setMobileOpen(false);
    navigate("/");
  }

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip bg-background text-foreground">
      <BotanicalBackdrop variant="subtle" />

      <header className={`sticky top-0 z-40 px-3 transition-[padding] duration-150 sm:px-6 ${condensed ? "pt-2" : "pt-0"}`}>
        <div
          className={`mx-auto flex items-center justify-between gap-3 px-2.5 transition-[height,background-color,box-shadow] duration-200 sm:px-5 ${
            condensed
              ? "h-15 max-w-[74rem] rounded-xl border border-border bg-white/95 shadow-sm backdrop-blur-sm"
              : "h-18 max-w-[80rem] bg-background/75 backdrop-blur-sm"
          }`}
        >
          <div className="flex items-center gap-6">
            <BantuinLogo />
            <nav aria-label="Navigasi utama" className="hidden items-center gap-1 lg:flex">
              <NavLink
                to="/explore"
                className={({ isActive }) => navLinkClass + (isActive ? " bg-sidebar-accent text-primary" : "")}
              >
                Cari pekerjaan
              </NavLink>
              {sectionLinks.map(({ href, label }) => (
                <a key={href} href={href} className={navLinkClass}>{label}</a>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-1.5">
            {user ? (
              <>
                <Link to={workspaceHref} className={primaryLinkClass + " hidden sm:inline-flex"}>
                  {workspaceLabel}
                </Link>
                <button
                  type="button"
                  aria-label="Keluar akun"
                  title="Keluar akun"
                  onClick={handleLogout}
                  className="hidden size-11 place-items-center rounded-[10px] text-muted-foreground hover:bg-muted hover:text-destructive sm:grid"
                >
                  <LogOut className="size-[18px]" aria-hidden="true" />
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className={navLinkClass}>Masuk</Link>
                <Link to="/register" className={primaryLinkClass + " hidden sm:inline-flex"}>Daftar</Link>
              </>
            )}
            <button
              type="button"
              aria-label={mobileOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
              aria-expanded={mobileOpen}
              aria-controls="public-menu"
              onClick={() => setMobileOpen((open) => !open)}
              className="grid size-11 place-items-center rounded-[10px] border border-border bg-white hover:bg-muted lg:hidden"
            >
              {mobileOpen ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
            </button>
          </div>
        </div>

        <nav
          id="public-menu"
          aria-label="Navigasi ponsel"
          className={`mx-auto mt-2 max-w-[74rem] gap-1 rounded-xl border border-border bg-white p-2 shadow-sm lg:hidden ${mobileOpen ? "grid" : "hidden"}`}
        >
          <Link to="/explore" onClick={() => setMobileOpen(false)} className={navLinkClass}>Cari pekerjaan</Link>
          {sectionLinks.map(({ href, label }) => (
            <a key={href} href={href} onClick={() => setMobileOpen(false)} className={navLinkClass}>
              {label}
            </a>
          ))}
          {user ? (
            <>
              <Link to={workspaceHref} onClick={() => setMobileOpen(false)} className={navLinkClass}>
                {workspaceLabel}
              </Link>
              <button type="button" onClick={handleLogout} className={navLinkClass}>
                Keluar akun
              </button>
            </>
          ) : (
            <Link to="/register" onClick={() => setMobileOpen(false)} className={navLinkClass}>
              Daftar
            </Link>
          )}
        </nav>
      </header>

      <main className="relative z-10 flex-1">{children}</main>

      <footer className="relative z-10 border-t border-[#244d34] bg-[#143d24] text-white">
        <div className="mx-auto flex max-w-[80rem] flex-wrap items-center justify-between gap-x-8 gap-y-4 px-5 py-8 sm:px-8">
          <BantuinLogo tone="inverse" />
          <nav aria-label="Tautan kaki halaman" className="flex flex-wrap items-center gap-x-6">
            <Link to="/explore" className="inline-flex min-h-11 items-center rounded-lg text-sm font-semibold text-white/85 hover:text-white">Cari pekerjaan</Link>
            {user?.role !== "WORKER" ? (
              <Link to="/orders/new" className="inline-flex min-h-11 items-center rounded-lg text-sm font-semibold text-white/85 hover:text-white">Buat pesanan</Link>
            ) : null}
            <a href="/#cara-kerja" className="inline-flex min-h-11 items-center rounded-lg text-sm font-semibold text-white/85 hover:text-white">Cara kerja</a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
