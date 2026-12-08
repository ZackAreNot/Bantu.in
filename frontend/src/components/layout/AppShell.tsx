import { useEffect, useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import {
  ArrowLeft,
  ClipboardList,
  Database,
  LayoutDashboard,
  Menu,
  PlusCircle,
  ShieldCheck,
  X,
} from "lucide-react";
import { healthApi } from "../../lib/api";
import { DEMO_ROLE_OPTIONS, useDemoRole, type DemoRole } from "../../lib/role-context";
import { BantuinLogo } from "../brand/BantuinLogo";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/orders", label: "Daftar pesanan", icon: ClipboardList, end: true },
  { to: "/orders/new", label: "Buat pesanan", icon: PlusCircle, end: true },
  { to: "/master", label: "Master data", icon: Database, end: false },
];

export function AppShell() {
  const { role, setRole } = useDemoRole();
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

        <nav aria-label="Menu ruang kerja" className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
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
          ))}
        </nav>

        <div className="space-y-3 border-t border-sidebar-border p-3.5">
          <div className="rounded-xl bg-[#f2f6f2] p-3.5">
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
            className="inline-flex min-h-11 w-full items-center gap-2 rounded-[10px] px-3 text-xs font-semibold text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground"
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

          <div className="flex items-center gap-2">
            <label
              htmlFor="demo-role-select"
              className="hidden text-xs font-semibold text-muted-foreground sm:inline"
            >
              Peran demo:
            </label>
            <select
              id="demo-role-select"
              value={role}
              onChange={(e) => setRole(e.target.value as DemoRole)}
              className="h-10 rounded-[10px] border border-input bg-white px-3 text-xs font-semibold text-foreground outline-none transition-[border-color,box-shadow] duration-150 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
            >
              {DEMO_ROLE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
