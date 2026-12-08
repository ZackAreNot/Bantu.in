export function CardSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="h-28 animate-pulse rounded-xl border border-border bg-card p-5"
        >
          <div className="h-3.5 w-24 rounded bg-muted" />
          <div className="mt-4 h-7 w-32 rounded bg-muted" />
          <div className="mt-3 h-3 w-20 rounded bg-[#f2f6f2]" />
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="border-b border-border bg-[#f2f6f2] px-5 py-3.5">
        <div className="h-4 w-48 animate-pulse rounded bg-muted" />
      </div>
      <div className="divide-y divide-border/70">
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4 px-5 py-4">
            <div className="space-y-2">
              <div className="h-4 w-56 animate-pulse rounded bg-muted" />
              <div className="h-3 w-36 animate-pulse rounded bg-[#f2f6f2]" />
            </div>
            <div className="h-6 w-24 animate-pulse rounded-lg bg-muted" />
          </div>
        ))}
      </div>
    </div>
  );
}
