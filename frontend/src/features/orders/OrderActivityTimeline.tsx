import { Clock } from "lucide-react";
import { USER_ROLE_LABELS, type ActivityLogDto } from "@bantuin/shared";
import { formatDateTime, formatOrderActivity } from "../../lib/format";
import { StatusBadge } from "../../components/ui/StatusBadge";

export function OrderActivityTimeline({ logs }: { logs: ActivityLogDto[] }) {
  return (
    <section className="rounded-xl border border-border bg-card p-5">
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <Clock className="size-4 text-primary" aria-hidden="true" />
        Riwayat pesanan
      </h2>

      {logs.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">Belum ada aktivitas.</p>
      ) : (
        <ol className="mt-5 space-y-5 border-l border-primary/30 pl-4">
          {logs.map((log) => (
            <li key={log.id} className="relative">
              <span className="absolute -left-[21px] top-1.5 size-2.5 rounded-full bg-primary ring-4 ring-card" aria-hidden="true" />
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <p className="font-semibold">{formatOrderActivity(log.action)}</p>
                <time dateTime={log.createdAt} className="text-sm text-muted-foreground tabular">
                  {formatDateTime(log.createdAt)}
                </time>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                <span>{log.actorRole === "SYSTEM" ? "Sistem" : USER_ROLE_LABELS[log.actorRole]}</span>
                {log.toStatus && log.toStatus !== log.fromStatus ? <StatusBadge status={log.toStatus} /> : null}
              </div>
              <p className="mt-2 text-sm leading-6">{log.note}</p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
