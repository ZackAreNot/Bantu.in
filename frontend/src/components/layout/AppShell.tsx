import { useEffect, useState } from "react";
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  BriefcaseBusiness,
  ClipboardList,
  Database,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  Search,
  ShieldCheck,
  UserRound,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { USER_ROLE_LABELS, type UserRole } from "@bantuin/shared";
import { healthApi } from "../../lib/api";
import { useAuth } from "../../lib/auth-context";
import { formatRupiah } from "../../lib/format";
import { BantuinLogo } from "../brand/BantuinLogo";

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end: boolean;
}

const NAV_BY_ROLE: Record<UserRole, NavItem[]> = {
  CUSTOMER: [
    { to: "/orders", label: "Pesanan saya", icon: ClipboardList, end: true },
    { to: "/orders/new", label: "Buat pesanan", icon: PlusCircle, end: true },
    { to: "/wallet", label: "Dompet & saldo", icon: Wallet, end: true },
    { to: "/explore", label: "Portal pekerjaan", icon: Search, end: false },
  ],
  WORKER: [
    { to: "/orders", label: "Tugas saya", icon: BriefcaseBusiness, end: true },
    { to: "/explore", label: "Cari pekerjaan", icon: Search, end: false },
    { to: "/profile", label: "Profil & dompet", icon: UserRound, end: true },
  ],
  ADMIN: [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, end: true },
    { to: "/orders", label: "Semua pesanan", icon: ClipboardList, end: true },
    { to: "/orders?status=SENGKETA", label: "Mediasi SOS", icon: AlertTriangle, end: false },
    { to: "/orders/new", label: "Buat pesanan", icon: PlusCircle, end: true },
    { to: "/master", label: "Master data", icon: Database, end: false },
    { to: "/explore", label: "Portal publik", icon: Search, end: false },
  ],
};

export function AppShell() {
  const { user, loading, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [apiOnline, setApiOnline] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    healthApi
      .check()
      .then(() => {
        if (active) setApiOnline(true);
      })
      .catch(() => {
        if (active) setApiOnline(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="w-full max-w-sm rounded-xl border border-border bg-white p-6 text-center">
          <BantuinLogo className="mx-auto justify-center" />
          <p className="mt-3 text-sm text-muted-foreground">Memuat sesi akun Anda...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    const nextPath = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?next=${encodeURIComponent(nextPath)}`} replace />;
  }

  const navItems = NAV_BY_ROLE[user.role];
  const walletBalance =
    user.role === "CUSTOMER"
      ? user.customer?.walletBalance ?? null
      : user.role === "WORKER"
        ? user.worker?.walletBalance ?? null
        : null;

  function handleLogout() {
    logout();
    navigate("/");
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-40 bg-[#10251b]/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      ) : null}

      {/* Calm operational sidebar matching Rintara dashboard tokens */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-sidebar-border bg-sidebar transition-transform duration-150 lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-sidebar-border px-4">
          <BantuinLogo />
          <button
            type="button"
            aria-label="Tutup menu"
            onClick={() => setMobileOpen(false)}
            className="inline-flex size-10 items-center justify-center rounded-[10px] text-sidebar-foreground hover:bg-muted lg:hidden"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Account identity summary */}
        <div className="border-b border-sidebar-border px-4 py-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-primary">
            {USER_ROLE_LABELS[user.role]}
          </p>
          <p className="mt-0.5 truncate text-sm font-semibold text-foreground">{user.name}</p>
          <p className="truncate text-xs text-muted-foreground">{user.email}</p>
          {walletBalance !== null ? (
            <div className="mt-2.5 flex items-center justify-between rounded-lg bg-[#eef5ef] px-2.5 py-1.5 text-xs">
              <span className="text-muted-foreground">
                {user.role === "CUSTOMER" ? "Saldo escrow" : "Dompet upah"}
              </span>
              <span className="font-semibold text-[#1b512d] tabular">
                {formatRupiah(walletBalance)}
              </span>
            </div>
          ) : null}
        </div>

        <nav aria-label="Menu ruang kerja" className="flex-1 space-y-1 p-3">
          {navItems.map(({ to, label, icon: Icon, end }) => {
            const isQueryItem = to.includes("?");
            if (isQueryItem) {
              const active = `${location.pathname}${location.search}` === to;
              return (
                <Link
                  key={to}
                  to={to}
                  onClick={() => setMobileOpen(false)}
                  className={`flex h-11 items-center gap-3 rounded-[10px] px-3 text-sm font-semibold transition-colors duration-150 ${
                    active
                      ? "bg-sidebar-accent text-sidebar-accent-foreground"
                      : "text-sidebar-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <Icon className="size-4 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </Link>
              );
            }

            return (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex h-11 items-center gap-3 rounded-[10px] px-3 text-sm font-semibold transition-colors duration-150 ${
                    isActive
                      ? "bg-sidebar-accent text-sidebar-accent-foreground"
                      : "text-sidebar-foreground hover:bg-muted hover:text-foreground"
                  }`
                }
              >
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="space-y-2.5 border-t border-sidebar-border p-3.5">
          <div className="rounded-xl bg-[#f2f6f2] p-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1b512d]">
              <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
              <span>Escrow &amp; polis mikro</span>
            </div>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Setiap mutasi status berjalan atomik dan tercatat pada log aktivitas.
            </p>
          </div>
          <Link
            to="/"
            className="inline-flex min-h-10 w-full items-center gap-2 rounded-[10px] px-3 text-xs font-semibold text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Kembali ke beranda publik
          </Link>
        </div>
      </aside>

      {/* Main operational area */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-white/95 px-4 backdrop-blur-sm sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Buka menu"
              onClick={() => setMobileOpen(true)}
              className="inline-flex size-11 items-center justify-center rounded-[10px] border border-border bg-white text-foreground hover:bg-muted lg:hidden"
            >
              <Menu className="size-5" />
            </button>
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                apiOnline === true
                  ? "border-primary/25 bg-success-soft text-[#17462d]"
                  : apiOnline === false
                    ? "border-destructive/30 bg-[color-mix(in_srgb,var(--destructive)_9%,var(--card))] text-destructive"
                    : "border-border bg-muted text-muted-foreground"
              }`}
            >
              <span
                className={`size-2 rounded-full ${
                  apiOnline === true
                    ? "bg-primary"
                    : apiOnline === false
                      ? "bg-destructive"
                      : "bg-muted-foreground/60"
                }`}
              />
              {apiOnline === true
                ? "API & Neon terhubung"
                : apiOnline === false
                  ? "API offline"
                  : "Memeriksa API..."}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {walletBalance !== null ? (
              <Link
                to={user.role === "CUSTOMER" ? "/wallet" : "/profile"}
                className="hidden items-center gap-1.5 rounded-lg border border-border bg-[#f6f8f6] px-3 py-1.5 text-xs font-semibold text-[#1b512d] transition-colors hover:border-primary sm:inline-flex"
              >
                <Wallet className="size-3.5 text-primary" aria-hidden="true" />
                <span className="tabular">{formatRupiah(walletBalance)}</span>
              </Link>
            ) : null}

            <div className="hidden items-center gap-2 rounded-lg border border-border bg-white px-3 py-1.5 text-xs md:flex">
              <span className="max-w-[10rem] truncate font-semibold text-foreground">
                {user.name}
              </span>
              <span className="rounded bg-secondary px-1.5 py-0.5 text-[11px] font-semibold text-[#1b512d]">
                {USER_ROLE_LABELS[user.role]}
              </span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-border bg-white px-3 text-xs font-semibold text-foreground transition-colors hover:border-destructive/50 hover:text-destructive"
            >
              <LogOut className="size-3.5" aria-hidden="true" />
              <span>Keluar</span>
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
