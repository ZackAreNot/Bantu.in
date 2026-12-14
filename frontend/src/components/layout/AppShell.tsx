import { useState } from "react";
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
  UserRound,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { USER_ROLE_LABELS, type UserRole } from "@bantuin/shared";
import { useAuth } from "../../lib/auth-context";
import { formatRupiah } from "../../lib/format";
import { BantuinLogo } from "../brand/BantuinLogo";
import { BotanicalBackdrop } from "../brand/BotanicalBackdrop";

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

const NAV_BY_ROLE: Record<UserRole, NavItem[]> = {
  CUSTOMER: [
    { to: "/orders", label: "Pesanan saya", icon: ClipboardList, end: true },
    { to: "/orders/new", label: "Buat pesanan", icon: PlusCircle, end: true },
    { to: "/wallet", label: "Dompet", icon: Wallet },
    { to: "/explore", label: "Cari pekerjaan", icon: Search },
  ],
  WORKER: [
    { to: "/orders", label: "Tugas saya", icon: BriefcaseBusiness, end: true },
    { to: "/explore", label: "Cari pekerjaan", icon: Search },
    { to: "/profile", label: "Profil & dompet", icon: UserRound },
  ],
  ADMIN: [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/orders", label: "Semua pesanan", icon: ClipboardList, end: true },
    { to: "/orders?status=SENGKETA", label: "Mediasi SOS", icon: AlertTriangle },
    { to: "/orders/new", label: "Buat pesanan", icon: PlusCircle, end: true },
    { to: "/master", label: "Master data", icon: Database },
    { to: "/explore", label: "Cari pekerjaan", icon: Search },
  ],
};

function navClass(active: boolean) {
  const tone = active
    ? "bg-sidebar-accent text-sidebar-accent-foreground"
    : "text-sidebar-foreground hover:bg-muted hover:text-foreground";
  return "flex h-11 items-center gap-3 rounded-[10px] px-3 text-sm font-semibold transition-colors " + tone;
}

export function AppShell() {
  const { user, loading, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (loading) {
    return (
      <div className="grid min-h-dvh place-items-center bg-background" role="status">
        <span className="text-sm text-muted-foreground">Memuat akun…</span>
      </div>
    );
  }

  if (!user) {
    const nextPath = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?next=${encodeURIComponent(nextPath)}`} replace />;
  }

  const wallet = user.customer ?? user.worker;
  const isDisputeList =
    user.role === "ADMIN" && location.pathname === "/orders" &&
    new URLSearchParams(location.search).get("status") === "SENGKETA";

  function handleLogout() {
    logout();
    navigate("/");
  }

  return (
    <div className="relative min-h-dvh overflow-x-clip bg-background text-foreground">
      <BotanicalBackdrop variant="minimal" className="lg:left-60" />
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-40 bg-foreground/40 lg:hidden"
          aria-hidden="true"
          onClick={() => setMobileOpen(false)}
        />
      ) : null}

      <aside
        id="workspace-menu"
        className={`fixed inset-y-0 left-0 z-50 w-60 flex-col border-r border-sidebar-border bg-sidebar lg:flex ${mobileOpen ? "flex" : "hidden"}`}
        onKeyDown={(event) => {
          if (event.key === "Escape") setMobileOpen(false);
        }}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-sidebar-border px-5">
          <BantuinLogo />
          <button
            type="button"
            aria-label="Tutup menu"
            onClick={() => setMobileOpen(false)}
            className="grid size-11 place-items-center rounded-[10px] text-sidebar-foreground hover:bg-muted lg:hidden"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Menu ruang kerja" className="flex-1 space-y-1 overflow-y-auto p-3 pt-5">
          {NAV_BY_ROLE[user.role].map(({ to, label, icon: Icon, end }) => {
            const content = (
              <>
                <Icon className="size-[18px] shrink-0" aria-hidden="true" />
                {label}
              </>
            );

            return to.includes("?") ? (
              <Link
                key={to}
                to={to}
                aria-current={isDisputeList ? "page" : undefined}
                onClick={() => setMobileOpen(false)}
                className={navClass(isDisputeList)}
              >
                {content}
              </Link>
            ) : (
              <NavLink
                key={to}
                to={to}
                end={end}
                aria-current={to === "/orders" && isDisputeList ? false : "page"}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) => navClass(isActive && !(to === "/orders" && isDisputeList))}
              >
                {content}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-sidebar-border p-3">
          <Link to="/" className={navClass(false)}>
            <ArrowLeft className="size-[18px] shrink-0" aria-hidden="true" />
            Beranda
          </Link>
        </div>
      </aside>

      <div className="lg:pl-60">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-end gap-3 border-b border-border bg-white px-4 sm:px-6">
          <div className="mr-auto flex items-center gap-2 lg:hidden">
            <button
              type="button"
              aria-label="Buka menu"
              aria-expanded={mobileOpen}
              aria-controls="workspace-menu"
              onClick={() => setMobileOpen(true)}
              className="grid size-11 place-items-center rounded-[10px] hover:bg-muted"
            >
              <Menu className="size-5" aria-hidden="true" />
            </button>
            <BantuinLogo />
          </div>

          {wallet ? (
            <Link
              to={user.role === "CUSTOMER" ? "/wallet" : "/profile"}
              className="hidden h-11 items-center gap-2 rounded-[10px] bg-sidebar-accent px-3 text-sm font-semibold text-sidebar-accent-foreground tabular hover:bg-secondary sm:inline-flex"
              aria-label={`Saldo ${formatRupiah(wallet.walletBalance)}`}
            >
              <Wallet className="size-4" aria-hidden="true" />
              {formatRupiah(wallet.walletBalance)}
            </Link>
          ) : null}

          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary text-sm font-semibold text-secondary-foreground" aria-hidden="true">
              {user.name.trim().charAt(0).toUpperCase()}
            </span>
            <div className="hidden min-w-0 sm:block">
              <p className="max-w-40 truncate text-sm font-semibold">{user.name}</p>
              <p className="text-xs text-muted-foreground">{USER_ROLE_LABELS[user.role]}</p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Keluar akun"
            title="Keluar akun"
            onClick={handleLogout}
            className="grid size-11 shrink-0 place-items-center rounded-[10px] text-muted-foreground hover:bg-muted hover:text-destructive"
          >
            <LogOut className="size-[18px]" aria-hidden="true" />
          </button>
        </header>

        <main className="relative z-10 mx-auto max-w-6xl px-4 py-7 sm:px-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
