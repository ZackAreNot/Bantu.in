import { Link } from "react-router-dom";
import {
  BadgeCheck,
  BriefcaseBusiness,
  Building2,
  Mail,
  MapPin,
  Pencil,
  Phone,
  ShieldAlert,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { USER_ROLE_LABELS, type AuthUserDto } from "@bantuin/shared";
import { formatRupiah } from "../../lib/format";

interface ProfileSidebarProps {
  user: AuthUserDto;
  onEditProfile: () => void;
  onEditSkills?: () => void;
}

export function ProfileSidebar({ user, onEditProfile, onEditSkills }: ProfileSidebarProps) {
  const initial = user.name.trim().charAt(0).toUpperCase() || "B";
  const customer = user.customer;
  const worker = user.worker;
  const isVerified = customer?.isKycVerified ?? worker?.isKycVerified ?? true;

  return (
    <aside className="space-y-5">
      {/* Identity Card */}
      <section className="space-y-4 rounded-xl border border-border bg-white p-6">
        <div className="flex items-center gap-4 lg:flex-col lg:items-start">
          <div
            className="grid size-20 shrink-0 place-items-center rounded-full bg-[#176646] text-2xl font-bold text-white ring-4 ring-[#def4c6]"
            aria-hidden="true"
          >
            {initial}
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-[-0.02em] text-foreground break-words">
              {user.name}
            </h1>
            <p className="mt-0.5 text-sm text-muted-foreground break-all">{user.email}</p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              <span className="inline-flex items-center rounded-md bg-sidebar-accent px-2.5 py-0.5 text-xs font-semibold text-sidebar-accent-foreground">
                {USER_ROLE_LABELS[user.role]}
              </span>
              {user.role === "ADMIN" ? (
                <span className="inline-flex items-center gap-1 rounded-md bg-[#def4c6] px-2.5 py-0.5 text-xs font-semibold text-[#1b512d]">
                  <ShieldCheck className="size-3.5" aria-hidden="true" />
                  Akses Operasional &amp; Mediator
                </span>
              ) : (
                <span
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-xs font-semibold ${
                    isVerified ? "bg-[#def4c6] text-[#1b512d]" : "bg-amber-100 text-amber-900"
                  }`}
                >
                  {isVerified ? (
                    <BadgeCheck className="size-3.5" aria-hidden="true" />
                  ) : (
                    <ShieldAlert className="size-3.5" aria-hidden="true" />
                  )}
                  {isVerified ? "Identitas terverifikasi" : "Belum terverifikasi"}
                </span>
              )}
              {worker ? (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-0.5 text-xs font-semibold ${
                    worker.isAvailable
                      ? "bg-success-soft text-[#17462d]"
                      : "bg-amber-100 text-amber-900"
                  }`}
                >
                  <span
                    className={`size-1.5 rounded-full ${worker.isAvailable ? "bg-primary" : "bg-amber-600"}`}
                    aria-hidden="true"
                  />
                  {worker.isAvailable ? "Tersedia" : "Sedang Sibuk"}
                </span>
              ) : null}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onEditProfile}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[10px] border border-border bg-[#f6f8f6] px-4 text-sm font-semibold text-foreground transition-colors hover:border-primary/40 hover:bg-muted"
        >
          <Pencil className="size-4" aria-hidden="true" />
          Edit profil
        </button>

        {/* Contact & location info */}
        <ul className="space-y-2.5 border-t border-border pt-4 text-sm text-foreground">
          {customer ? (
            <>
              <li className="flex items-center gap-2.5">
                <Building2 className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span>Tipe akun: {customer.type === "UMKM" ? "Pelaku UMKM" : "Individu / Rumah Tangga"}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <MapPin className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span>{customer.area}</span>
              </li>
              <li className="flex items-center gap-2.5 tabular">
                <Phone className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span>{customer.phone}</span>
              </li>
            </>
          ) : null}
          {worker ? (
            <>
              <li className="flex items-center gap-2.5">
                <MapPin className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span>{worker.area}</span>
              </li>
              <li className="flex items-center gap-2.5 tabular">
                <Phone className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span>{worker.phone}</span>
              </li>
              <li className="flex items-center gap-2.5 tabular">
                <BriefcaseBusiness className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span>{worker.completedJobsCount} tugas selesai terverifikasi</span>
              </li>
            </>
          ) : null}
          <li className="flex items-center gap-2.5">
            <Mail className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span className="truncate">{user.email}</span>
          </li>
        </ul>
      </section>

      {/* Wallet Card for Customer / Worker */}
      {customer ? (
        <section className="rounded-xl bg-[#176646] p-5 text-white">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-white/75">
              Saldo tersedia
            </p>
            <Wallet className="size-4 text-[#def4c6]" aria-hidden="true" />
          </div>
          <p className="mt-1.5 text-2xl font-bold tracking-[-0.02em] tabular">
            {formatRupiah(customer.walletBalance)}
          </p>
          <Link
            to="/wallet"
            className="mt-4 inline-flex h-11 w-full items-center justify-center rounded-[10px] bg-white/15 px-3 text-sm font-semibold text-white transition-colors hover:bg-white/25"
          >
            Kelola dompet &amp; top-up
          </Link>
        </section>
      ) : null}

      {worker ? (
        <section className="rounded-xl bg-[#176646] p-5 text-white">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-white/75">
              Dompet upah cair
            </p>
            <Wallet className="size-4 text-[#def4c6]" aria-hidden="true" />
          </div>
          <p className="mt-1.5 text-2xl font-bold tracking-[-0.02em] tabular">
            {formatRupiah(worker.walletBalance)}
          </p>
          <p className="mt-1 text-xs text-white/80 tabular">
            Dari {worker.completedJobsCount} tugas selesai terverifikasi
          </p>
        </section>
      ) : null}

      {/* Highlights / Keahlian / Admin Shortcuts */}
      <section className="space-y-3 rounded-xl border border-border bg-white p-5">
        {worker ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-foreground">Keahlian terverifikasi</h2>
              <button
                type="button"
                onClick={onEditSkills ?? onEditProfile}
                className="text-xs font-semibold text-primary hover:underline"
              >
                Ubah keahlian
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {worker.categories.map((cat) => (
                <span
                  key={cat.id}
                  className="inline-flex items-center rounded-lg border border-primary/20 bg-sidebar-accent px-2.5 py-1 text-xs font-semibold text-sidebar-accent-foreground"
                >
                  {cat.name}
                </span>
              ))}
            </div>
          </>
        ) : customer ? (
          <>
            <h2 className="text-sm font-semibold text-foreground">Perlindungan bantu.in</h2>
            <ul className="space-y-2 text-xs text-muted-foreground">
              <li className="flex items-center gap-2 text-foreground">
                <ShieldCheck className="size-4 shrink-0 text-primary" aria-hidden="true" />
                Dana Escrow Terlindungi hingga check-out
              </li>
              <li className="flex items-center gap-2 text-foreground">
                <BadgeCheck className="size-4 shrink-0 text-primary" aria-hidden="true" />
                Asuransi Mikro aktif otomatis saat check-in
              </li>
              <li className="flex items-center gap-2 text-foreground">
                <Wallet className="size-4 shrink-0 text-primary" aria-hidden="true" />
                Aturan transparan Kompensasi Batal 20%
              </li>
            </ul>
          </>
        ) : (
          <>
            <h2 className="text-sm font-semibold text-foreground">Pintasan operasional</h2>
            <div className="grid gap-2">
              <Link
                to="/dashboard"
                className="flex min-h-11 items-center rounded-lg border border-border bg-[#f6f8f6] px-3 text-xs font-semibold text-foreground hover:bg-muted"
              >
                Dashboard Monitoring
              </Link>
              <Link
                to="/orders?status=SENGKETA"
                className="flex min-h-11 items-center rounded-lg border border-border bg-[#f6f8f6] px-3 text-xs font-semibold text-foreground hover:bg-muted"
              >
                Mediasi SOS
              </Link>
              <Link
                to="/master"
                className="flex min-h-11 items-center rounded-lg border border-border bg-[#f6f8f6] px-3 text-xs font-semibold text-foreground hover:bg-muted"
              >
                Master Data
              </Link>
            </div>
          </>
        )}
      </section>
    </aside>
  );
}
