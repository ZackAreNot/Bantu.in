import { Inbox } from "lucide-react";
import type { ReactNode } from "react";

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-input bg-card px-6 py-12 text-center">
      <div className="grid size-12 place-items-center rounded-xl bg-secondary/70 text-[#1b512d]">
        <Inbox className="size-6 text-primary" aria-hidden="true" />
      </div>
      <h3 className="mt-4 text-lg font-semibold tracking-[-0.015em] text-foreground">
        {title}
      </h3>
      <p className="mt-1.5 max-w-md text-base leading-6 text-muted-foreground">
        {description}
      </p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
