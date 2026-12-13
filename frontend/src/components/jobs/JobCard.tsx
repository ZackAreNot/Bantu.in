import { Link } from "react-router-dom";
import { CalendarDays, Clock3, MapPin, ShieldCheck, Users } from "lucide-react";
import type { OrderListItemDto } from "@bantuin/shared";
import { formatDate, formatRupiah } from "../../lib/format";
import { StatusBadge } from "../ui/StatusBadge";

interface JobCardProps {
  order: OrderListItemDto;
}

export function JobCard({ order }: JobCardProps) {
  const remainingSlots = Math.max(0, order.workersNeeded - order.assignedWorkersCount);
  const netWorkerWage = order.dailyRateSnapshot * order.durationDays;

  return (
    <article className="group relative rounded-xl border border-[#d6e0d8] bg-white p-5 shadow-[0_16px_42px_-38px_rgb(27_81_45/0.75)] transition-[transform,border-color,box-shadow] duration-150 hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-[0_22px_50px_-38px_rgb(27_81_45/0.85)] sm:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center rounded-lg bg-[#e8f2eb] px-2.5 py-1 text-xs font-semibold text-[#1b512d]">
          {order.category.name}
        </span>
        <StatusBadge status={order.status} />
        {order.status === "MENUNGGU_MITRA" && remainingSlots > 0 ? (
          <span className="inline-flex items-center rounded-lg bg-[#def4c6] px-2.5 py-1 text-xs font-semibold text-[#1b512d]">
            Butuh {remainingSlots} mitra lagi
          </span>
        ) : null}
        <span className="inline-flex items-center gap-1 rounded-lg border border-border/80 bg-[#f6f8f6] px-2 py-0.5 text-xs font-medium text-muted-foreground">
          <ShieldCheck className="size-3.5 text-primary" aria-hidden="true" />
          Escrow &amp; Asuransi Mikro
        </span>
      </div>

      <div className="mt-3.5 grid gap-4 md:grid-cols-[minmax(0,1fr)_13.5rem] md:items-start">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold leading-snug tracking-[-0.015em] text-foreground transition-colors group-hover:text-primary sm:text-xl">
            <Link
              to={`/explore/${order.id}`}
              className="outline-none after:absolute after:inset-0 focus-visible:underline"
            >
              {order.title}
            </Link>
          </h2>
          <p className="mt-1 text-sm font-medium text-muted-foreground">
            {order.customer.name} ·{" "}
            <span className="text-xs font-semibold uppercase tracking-wide text-foreground/70">
              {order.customer.type === "UMKM" ? "UMKM" : "Individu"}
            </span>
          </p>
          <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">
            {order.taskScope}
          </p>
        </div>

        <div className="flex flex-col border-t border-border/70 pt-3 md:items-end md:border-t-0 md:pt-0 md:text-right">
          <p className="text-xs font-medium text-muted-foreground">Upah bersih per mitra</p>
          <p className="mt-0.5 text-xl font-bold tracking-[-0.02em] text-[#1b512d] tabular">
            {formatRupiah(netWorkerWage)}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground tabular">
            {formatRupiah(order.dailyRateSnapshot)}/hari × {order.durationDays} hari
          </p>
        </div>
      </div>

      <dl className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border/70 pt-3.5 text-xs font-medium text-muted-foreground">
        <div className="inline-flex items-center gap-1.5">
          <MapPin className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
          <dt className="sr-only">Lokasi</dt>
          <dd className="text-foreground/85">{order.locationArea}</dd>
        </div>
        <div className="inline-flex items-center gap-1.5">
          <CalendarDays className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
          <dt className="sr-only">Jadwal mulai</dt>
          <dd className="tabular">{formatDate(order.workDate)}</dd>
        </div>
        <div className="inline-flex items-center gap-1.5">
          <Clock3 className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
          <dt className="sr-only">Durasi</dt>
          <dd className="tabular">{order.durationDays} hari kerja</dd>
        </div>
        <div className="inline-flex items-center gap-1.5">
          <Users className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
          <dt className="sr-only">Kuota mitra</dt>
          <dd className="tabular">
            {order.assignedWorkersCount}/{order.workersNeeded} mitra terisi
          </dd>
        </div>
        <div className="ml-auto hidden font-mono text-[11px] text-muted-foreground/80 sm:block">
          {order.orderCode}
        </div>
      </dl>
    </article>
  );
}
