import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  page: number;
  totalPages: number;
  total: number;
  onPageChange: (nextPage: number) => void;
}

export function Pagination({ page, totalPages, total, onPageChange }: PaginationProps) {
  return (
    <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 text-sm sm:flex-row">
      <p className="text-muted-foreground tabular">
        Halaman <span className="font-semibold text-foreground">{page}</span> dari{" "}
        <span className="font-semibold text-foreground">{totalPages}</span> · Total{" "}
        <span className="font-semibold text-foreground">{total}</span> data
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="inline-flex h-11 items-center gap-1 rounded-[10px] border border-border bg-card px-3.5 text-xs font-semibold text-foreground transition-colors duration-150 hover:border-primary hover:text-primary disabled:opacity-45"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
          Sebelumnya
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="inline-flex h-11 items-center gap-1 rounded-[10px] border border-border bg-card px-3.5 text-xs font-semibold text-foreground transition-colors duration-150 hover:border-primary hover:text-primary disabled:opacity-45"
        >
          Berikutnya
          <ChevronRight className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
