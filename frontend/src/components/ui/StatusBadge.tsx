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
  { bg: string; text: string; icon: ReactNode }
> = {
  MENUNGGU_MITRA: {
    bg: "bg-[#FEF3C7]",
    text: "text-[#92400E]",
    icon: <Clock className="h-3.5 w-3.5 shrink-0" />,
  },
  TERKONFIRMASI: {
    bg: "bg-[#DBEAFE]",
    text: "text-[#1E40AF]",
    icon: <UserCheck className="h-3.5 w-3.5 shrink-0" />,
  },
  BERLANGSUNG: {
    bg: "bg-[#CCFBF1]",
    text: "text-[#134E4A]",
    icon: <ShieldCheck className="h-3.5 w-3.5 shrink-0" />,
  },
  SELESAI: {
    bg: "bg-[#DCFCE7]",
    text: "text-[#166534]",
    icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />,
  },
  SENGKETA: {
    bg: "bg-[#FEE2E2]",
    text: "text-[#991B1B]",
    icon: <AlertTriangle className="h-3.5 w-3.5 shrink-0" />,
  },
  DIBATALKAN: {
    bg: "bg-[#F1F5F9]",
    text: "text-[#475569]",
    icon: <XCircle className="h-3.5 w-3.5 shrink-0" />,
  },
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  const style = STATUS_STYLE[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold ${style.bg} ${style.text}`}
    >
      {style.icon}
      <span>{ORDER_STATUS_LABELS[status]}</span>
    </span>
  );
}
