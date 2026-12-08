import { useEffect, useState, type ReactNode } from "react";
import { NavLink } from "react-router-dom";
import {
  Briefcase,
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

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/orders", label: "Daftar Pesanan", icon: ClipboardList, end: true },
  { to: "/orders/new", label: "Buat Pesanan", icon: PlusCircle, end: true },
  { to: "/master", label: "Master Data", icon: Database, end: false },
];

export function AppShell({ children }: { children: ReactNode }) {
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
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Mobile overlay */}
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      ) : null}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0F766E] text-white">
              <Briefcase className="h-5 w-5" />
            </div>
            <div>
              <p className="text-base font-bold leading-none text-slate-900">bantu.in</p>
              <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                Job-Matching 1–7 Hari
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Tutup menu"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex h-11 items-center gap-3 rounded-lg px-3.5 text-sm font-semibold transition-colors ${
                  isActive
                    ? "bg-[#CCFBF1] text-[#134E4A]"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-slate-200 p-4">
          <div className="rounded-lg bg-slate-50 p-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <ShieldCheck className="h-4 w-4 text-[#0F766E]" />
              <span>Proteksi Aktif</span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Escrow otomatis, asuransi mikro saat check-in, & audit log transaksi.
            </p>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Buka menu"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                apiOnline === true
                  ? "bg-[#DCFCE7] text-[#166534]"
                  : apiOnline === false
                    ? "bg-[#FEE2E2] text-[#991B1B]"
                    : "bg-slate-100 text-slate-600"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  apiOnline === true
                    ? "bg-emerald-600"
                    : apiOnline === false
                      ? "bg-red-600"
                      : "bg-slate-400"
                }`}
              />
              {apiOnline === true
                ? "API & DB Terhubung"
                : apiOnline === false
                  ? "API Offline"
                  : "Memeriksa API..."}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="demo-role-select" className="hidden text-xs font-medium text-slate-600 sm:inline">
              Peran Demo:
            </label>
            <select
              id="demo-role-select"
              value={role}
              onChange={(e) => setRole(e.target.value as DemoRole)}
              className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-800 focus:border-[#0F766E] focus:outline-none"
            >
              {DEMO_ROLE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">{children}</main>
      </div>
    </div>
  );
}
