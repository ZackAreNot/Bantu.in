import { Check } from "lucide-react";
import type { CategoryDto } from "@bantuin/shared";

interface WorkerSkillsFieldProps {
  categories: CategoryDto[];
  selectedSkillIds: string[];
  isAvailable: boolean;
  onAvailableChange: (available: boolean) => void;
  onToggleSkill: (categoryId: string) => void;
}

export function WorkerSkillsField({
  categories,
  selectedSkillIds,
  isAvailable,
  onAvailableChange,
  onToggleSkill,
}: WorkerSkillsFieldProps) {
  return (
    <div className="space-y-4 border-t border-border pt-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-foreground">Ketersediaan &amp; keahlian</h3>
          <p className="text-xs text-muted-foreground">
            Pilih minimal 1 kategori keahlian untuk menerima penugasan.
          </p>
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-[#f6f8f6] px-3 py-2 text-xs font-semibold text-foreground">
          <input
            type="checkbox"
            checked={isAvailable}
            onChange={(e) => onAvailableChange(e.target.checked)}
            className="size-4 accent-primary"
          />
          <span>{isAvailable ? "Status: Tersedia" : "Status: Sedang Sibuk"}</span>
        </label>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2">
        {categories.map((cat) => {
          const active = selectedSkillIds.includes(cat.id);
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onToggleSkill(cat.id)}
              className={`flex items-center justify-between gap-2 rounded-xl border p-3.5 text-left text-sm transition-colors ${
                active
                  ? "border-primary bg-[#edf5ee] font-semibold text-[#1b512d]"
                  : "border-border bg-white text-foreground hover:border-primary/50"
              }`}
            >
              <span className="min-w-0">
                <span className="block truncate">{cat.name}</span>
                <span className="line-clamp-1 block text-xs font-normal text-muted-foreground">
                  {cat.description}
                </span>
              </span>
              <span
                className={`grid size-5 shrink-0 place-items-center rounded border ${
                  active ? "border-primary bg-primary text-white" : "border-input bg-white"
                }`}
              >
                {active ? <Check className="size-3.5" aria-hidden="true" /> : null}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
