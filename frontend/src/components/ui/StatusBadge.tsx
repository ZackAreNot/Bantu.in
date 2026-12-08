import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ShieldCheck,
  UserCheck,
  XCircle,
} from "lucide-react";
import { ORDER_STATUS_LABELS, type OrderStatus } from "@bantuin/shared";
import type { ReactNode } from "react";

const STATUS_STYLE: Record<
  OrderStatus,
  { tone: string; icon: ReactNode }
> = {
  MENUNGGU_MITRA: {
    tone: "border-opportunity/60 bg-opportunity-soft text-opportunity-foreground",
    icon: <Clock className="size-3.5 shrink-0" aria-hidden="true" />,
  },
  TERKONFIRMASI: {
    tone: "border-primary/25 bg-secondary text-secondary-foreground",
    icon: <UserCheck className="size-3.5 shrink-0" aria-hidden="true" />,
  },
  BERLANGSUNG: {
    tone: "border-primary/35 bg-success-soft text-[#17462d]",
    icon: <ShieldCheck className="size-3.5 shrink-0" aria-hidden="true" />,
  },
  SELESAI: {
    tone: "border-primary/40 bg-[#e2f5e9] text-foreground",
    icon: <CheckCircle2 className="size-3.5 shrink-0 text-primary" aria-hidden="true" />,
  },
  SENGKETA: {
    tone: "border-destructive/30 bg-[color-mix(in_srgb,var(--destructive)_9%,var(--card))] text-destructive",
    icon: <AlertTriangle className="size-3.5 shrink-0" aria-hidden="true" />,
  },
  DIBATALKAN: {
    tone: "border-border bg-muted text-muted-foreground",
    icon: <XCircle className="size-3.5 shrink-0" aria-hidden="true" />,
  },
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  const style = STATUS_STYLE[status];
  return (
    <span
      className={`inline-flex min-h-6 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold leading-4 ${style.tone}`}
    >
      {style.icon}
      <span>{ORDER_STATUS_LABELS[status]}</span>
    </span>
  );
}
