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
  { code: "01", to: "/dashboard", label: "Archive Dashboard", icon: LayoutDashboard, end: true },
  { code: "02", to: "/orders", label: "Order Dossiers", icon: ClipboardList, end: true },
  { code: "03", to: "/orders/new", label: "New Dispatch", icon: PlusCircle, end: true },
  { code: "04", to: "/master", label: "Master Registry", icon: Database, end: false },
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
    <div
      className="min-h-screen bg-[#111210] text-[#eae4d3]"
      style={{
        backgroundImage:
          "linear-gradient(rgba(234, 228, 211, 0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(234, 228, 211, 0.035) 1px, transparent 1px)",
        backgroundSize: "36px 36px",
      }}
    >
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      ) : null}

      {/* Obsidian Archival Index Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-[#eae4d3]/12 bg-[#141512] transition-transform duration-150 lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-[#eae4d3]/12 px-4">
          <BantuinLogo />
          <button
            type="button"
            aria-label="Tutup menu"
            onClick={() => setMobileOpen(false)}
            className="inline-flex size-9 items-center justify-center rounded border border-[#eae4d3]/20 text-[#eae4d3] hover:bg-[#22231e] lg:hidden"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="px-4 pt-4 pb-1.5">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8c897c]">
            INDEX // WORKSPACE
          </span>
        </div>

        <nav aria-label="Menu ruang kerja" className="flex-1 space-y-1 px-3 py-1">
          {NAV_ITEMS.map(({ code, to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `group flex h-11 items-center gap-3 rounded-[6px] border px-3 text-[13px] font-medium tracking-wide transition-colors duration-150 ${
                  isActive
                    ? "border-[#eae4d3]/25 bg-[#e9e3d2] text-[#161714]"
                    : "border-transparent text-[#b8b3a4] hover:border-[#eae4d3]/12 hover:bg-[#1e201b] hover:text-[#eae4d3]"
                }`
              }
            >
              <span className="font-mono text-[11px] opacity-60">{code}</span>
              <Icon className="size-4 shrink-0 stroke-[1.75]" aria-hidden="true" />
              <span className="truncate">{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="space-y-3 border-t border-[#eae4d3]/12 p-3.5">
          <div className="rounded-[6px] border border-[#eae4d3]/15 bg-[#1b1c18] p-3">
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.14em] text-[#9b988a]">
              <span className="inline-flex items-center gap-1.5 text-[#eae4d3]">
                <ShieldCheck className="size-3.5 text-[#e11d48]" aria-hidden="true" />
                ESCROW PROTOCOL
              </span>
              <span>V.01</span>
            </div>
            <p className="mt-1.5 text-[11px] leading-5 text-[#9b988a]">
              Mutasi saldo, polis mikro, &amp; status berjalan atomik di PostgreSQL.
            </p>
          </div>

          <Link
            to="/"
            className="inline-flex min-h-10 w-full items-center gap-2 rounded-[6px] border border-transparent px-3 font-mono text-[11px] uppercase tracking-[0.08em] text-[#9b988a] transition-colors duration-150 hover:border-[#eae4d3]/15 hover:bg-[#1d1e1a] hover:text-[#eae4d3]"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Public Gateway
          </Link>
        </div>
      </aside>

      {/* Main Archival Stage */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-[#eae4d3]/12 bg-[#141512]/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Buka menu"
              onClick={() => setMobileOpen(true)}
              className="inline-flex size-10 items-center justify-center rounded border border-[#eae4d3]/20 bg-[#1c1d19] text-[#eae4d3] hover:bg-[#262721] lg:hidden"
            >
              <Menu className="size-4" />
            </button>
            <span className="inline-flex items-center gap-2 rounded-full border border-[#eae4d3]/16 bg-[#1b1c18] px-3 py-1 font-mono text-[11px] uppercase tracking-[0.1em] text-[#d5cfc0]">
              <span
                className={`size-1.5 rounded-full ${
                  apiOnline === true
                    ? "bg-[#4ade80]"
                    : apiOnline === false
                      ? "bg-[#e11d48]"
                      : "bg-[#d4b06a]"
                }`}
              />
              {apiOnline === true
                ? "SYS // NEON ONLINE"
                : apiOnline === false
                  ? "SYS // API OFFLINE"
                  : "SYS // CHECKING"}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <label
              htmlFor="demo-role-select"
              className="hidden font-mono text-[11px] uppercase tracking-[0.12em] text-[#9b988a] sm:inline"
            >
              ACTOR //
            </label>
            <select
              id="demo-role-select"
              value={role}
              onChange={(e) => setRole(e.target.value as DemoRole)}
              className="h-9 rounded-full border border-[#eae4d3]/20 bg-[#1c1d19] px-3.5 py-1 font-mono text-[11px] font-medium uppercase leading-none tracking-[0.06em] text-[#eae4d3] outline-none transition-colors duration-150 hover:border-[#eae4d3]/40 focus-visible:border-[#e11d48]"
            >
              {DEMO_ROLE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value} className="bg-[#161714] text-[#eae4d3]">
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </header>

        <main className="mx-auto max-w-[82rem] px-4 py-5 sm:px-6 lg:px-7">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
