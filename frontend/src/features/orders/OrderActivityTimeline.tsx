import { Clock } from "lucide-react";
import type { ActivityLogDto } from "@bantuin/shared";
import { formatDateTime } from "../../lib/format";
import { StatusBadge } from "../../components/ui/StatusBadge";

export function OrderActivityTimeline({ logs }: { logs: ActivityLogDto[] }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-center gap-2">
        <Clock className="size-4 text-primary" />
        <h2 className="text-lg font-semibold text-foreground">Timeline ActivityLog</h2>
      </div>
      <p className="mt-0.5 text-xs text-muted-foreground">
        Jejak audit atomik setiap mutasi transaksi database
      </p>

      {logs.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">Belum ada catatan aktivitas.</p>
      ) : (
        <ol className="mt-5 space-y-4 border-l-2 border-primary/25 pl-4">
          {logs.map((log) => (
            <li key={log.id} className="relative">
              <span className="absolute -left-[21px] top-1.5 size-2.5 rounded-full bg-primary ring-4 ring-card" />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-secondary px-2 py-0.5 text-xs font-semibold text-[#1b512d]">
                    {log.action}
                  </span>
                  <span className="rounded-md border border-border bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
                    {log.actorRole}
                  </span>
                </div>
                <time className="text-xs text-muted-foreground tabular">
                  {formatDateTime(log.createdAt)}
                </time>
              </div>

              {log.toStatus && (
                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
                  {log.fromStatus && (
                    <>
                      <StatusBadge status={log.fromStatus} />
                      <span className="text-muted-foreground">→</span>
                    </>
                  )}
                  <StatusBadge status={log.toStatus} />
                </div>
              )}

              <p className="mt-1.5 text-sm leading-6 text-foreground">{log.note}</p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
