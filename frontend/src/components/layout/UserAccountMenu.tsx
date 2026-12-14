import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  BriefcaseBusiness,
  ChevronDown,
  ClipboardList,
  Database,
  LayoutDashboard,
  LogOut,
  PlusCircle,
  Search,
  Settings,
  ShieldAlert,
  SlidersHorizontal,
  UserRound,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { USER_ROLE_LABELS, type UserRole } from "@bantuin/shared";
import { ApiClientError, workersApi } from "../../lib/api";
import { useAuth } from "../../lib/auth-context";
import { formatRupiah } from "../../lib/format";

interface MenuLinkItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

const ROLE_MENU_LINKS: Record<UserRole, MenuLinkItem[]> = {
  CUSTOMER: [
    { to: "/orders", label: "Pesanan saya", icon: ClipboardList },
    { to: "/orders/new", label: "Buat pesanan", icon: PlusCircle },
    { to: "/wallet", label: "Dompet & Top-up", icon: Wallet },
    { to: "/explore", label: "Cari pekerjaan", icon: Search },
  ],
  WORKER: [
    { to: "/orders", label: "Tugas saya", icon: BriefcaseBusiness },
    { to: "/explore", label: "Cari pekerjaan", icon: Search },
    { to: "/profile?tab=settings", label: "Keahlian & Ketersediaan", icon: SlidersHorizontal },
  ],
  ADMIN: [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/orders?status=SENGKETA", label: "Mediasi SOS", icon: AlertTriangle },
    { to: "/master", label: "Master data", icon: Database },
    { to: "/orders", label: "Semua pesanan", icon: ClipboardList },
  ],
};

const menuItemClass =
  "flex min-h-11 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted";

export function UserAccountMenu({ compact = false }: { compact?: boolean }) {
  const { user, logout, refreshUser } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [togglingStatus, setTogglingStatus] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setOpen(false);
    setStatusError(null);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!open) return;

    function handleMouseDown(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  if (!user) return null;

  const initial = user.name.trim().charAt(0).toUpperCase() || "B";

  async function handleToggleAvailability() {
    if (!user?.worker || togglingStatus) return;
    setTogglingStatus(true);
    setStatusError(null);
    try {
      await workersApi.update(user.worker.id, { isAvailable: !user.worker.isAvailable });
      await refreshUser();
    } catch (err) {
      setStatusError(err instanceof ApiClientError ? err.message : "Gagal memperbarui status.");
    } finally {
      setTogglingStatus(false);
    }
  }

  function handleLogout() {
    setOpen(false);
    logout();
    navigate("/");
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Menu profil ${user.name}`}
        onClick={() => setOpen((prev) => !prev)}
        className="flex min-h-11 min-w-0 items-center gap-2.5 rounded-[10px] px-2 py-1 text-left transition-colors hover:bg-muted"
      >
        <span
          className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary text-sm font-semibold text-secondary-foreground"
          aria-hidden="true"
        >
          {initial}
        </span>
        {!compact ? (
          <div className="hidden min-w-0 sm:block">
            <p className="max-w-40 truncate text-sm font-semibold text-foreground">{user.name}</p>
            <p className="text-xs text-muted-foreground">{USER_ROLE_LABELS[user.role]}</p>
          </div>
        ) : null}
        <ChevronDown
          className={`size-4 shrink-0 text-muted-foreground transition-transform duration-150 ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <div
          role="menu"
          aria-label="Menu akun"
          className="absolute right-0 top-[calc(100%+8px)] z-50 w-72 rounded-xl border border-border bg-white py-2 shadow-lg"
        >
          <div className="flex items-start gap-3 px-4 py-2.5">
            <span
              className="grid size-10 shrink-0 place-items-center rounded-full bg-[#176646] text-sm font-bold text-white"
              aria-hidden="true"
            >
              {initial}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-foreground">{user.name}</p>
              <p className="truncate text-xs text-muted-foreground">{user.email}</p>
              <span className="mt-1.5 inline-flex items-center rounded-md bg-sidebar-accent px-2 py-0.5 text-[11px] font-semibold text-sidebar-accent-foreground">
                {USER_ROLE_LABELS[user.role]}
                {user.role === "CUSTOMER" && user.customer ? ` · ${user.customer.type}` : ""}
              </span>
            </div>
          </div>

          <div className="border-t border-border px-4 py-2.5">
            {user.role === "WORKER" && user.worker ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground">
                    <span
                      className={`size-2 rounded-full ${user.worker.isAvailable ? "bg-primary" : "bg-amber-500"}`}
                      aria-hidden="true"
                    />
                    {user.worker.isAvailable ? "Tersedia untuk tugas" : "Sedang sibuk"}
                  </span>
                  <button
                    type="button"
                    disabled={togglingStatus}
                    onClick={() => void handleToggleAvailability()}
                    className="rounded-lg border border-border bg-[#f6f8f6] px-2.5 py-1 text-xs font-semibold text-foreground transition-colors hover:border-primary hover:bg-secondary/60 disabled:opacity-50"
                  >
                    {togglingStatus ? "Menyimpan…" : user.worker.isAvailable ? "Set sibuk" : "Set tersedia"}
                  </button>
                </div>
                {statusError ? <p className="text-xs text-destructive">{statusError}</p> : null}
              </div>
            ) : user.role === "CUSTOMER" && user.customer ? (
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1 font-medium text-foreground">
                  {user.customer.isKycVerified ? (
                    <BadgeCheck className="size-3.5 text-primary" aria-hidden="true" />
                  ) : (
                    <ShieldAlert className="size-3.5 text-amber-600" aria-hidden="true" />
                  )}
                  {user.customer.isKycVerified ? "Identitas Terverifikasi" : "Belum Terverifikasi"}
                </span>
                <span className="font-semibold text-primary tabular">
                  {formatRupiah(user.customer.walletBalance)}
                </span>
              </div>
            ) : (
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground">
                <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
                Operasional &amp; Mediator Aktif
              </p>
            )}
          </div>

          <div className="border-t border-border px-2 py-1.5">
            <Link to="/profile" role="menuitem" onClick={() => setOpen(false)} className={menuItemClass}>
              <UserRound className="size-4 text-muted-foreground" aria-hidden="true" />
              Profil saya
            </Link>
            {ROLE_MENU_LINKS[user.role].map(({ to, label, icon: Icon }) => (
              <Link key={to} to={to} role="menuitem" onClick={() => setOpen(false)} className={menuItemClass}>
                <Icon className="size-4 text-muted-foreground" aria-hidden="true" />
                {label}
              </Link>
            ))}
          </div>

          <div className="border-t border-border px-2 pt-1.5">
            <Link to="/profile?tab=settings" role="menuitem" onClick={() => setOpen(false)} className={menuItemClass}>
              <Settings className="size-4 text-muted-foreground" aria-hidden="true" />
              Pengaturan profil
            </Link>
            <Link to="/" role="menuitem" onClick={() => setOpen(false)} className={menuItemClass}>
              <ArrowLeft className="size-4 text-muted-foreground" aria-hidden="true" />
              Beranda
            </Link>
            <button
              type="button"
              role="menuitem"
              onClick={handleLogout}
              className="flex min-h-11 w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-destructive transition-colors hover:bg-muted"
            >
              <LogOut className="size-4" aria-hidden="true" />
              Keluar akun
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
