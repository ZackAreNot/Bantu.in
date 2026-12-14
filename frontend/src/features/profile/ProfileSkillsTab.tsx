import { useCallback, useEffect, useState, type FormEvent } from "react";
import { CheckCircle2 } from "lucide-react";
import type { AuthUserDto, CategoryDto } from "@bantuin/shared";
import { categoriesApi, workersApi } from "../../lib/api";
import { ErrorAlert } from "../../components/ui/ErrorAlert";
import { CardSkeleton } from "../../components/ui/LoadingSkeleton";
import { WorkerSkillsField } from "./WorkerSkillsField";

interface ProfileSkillsTabProps {
  user: AuthUserDto;
  onUpdated: () => Promise<void>;
}

export function ProfileSkillsTab({ user, onUpdated }: ProfileSkillsTabProps) {
  const worker = user.worker;
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [loadError, setLoadError] = useState<unknown>(null);

  const [isAvailable, setIsAvailable] = useState(worker?.isAvailable ?? true);
  const [selectedSkillIds, setSelectedSkillIds] = useState<string[]>(
    worker?.categories.map((c) => c.id) ?? [],
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!worker) return;
    setIsAvailable(worker.isAvailable);
    setSelectedSkillIds(worker.categories.map((c) => c.id));
  }, [worker]);

  const loadCategories = useCallback(async () => {
    setLoadingCategories(true);
    setLoadError(null);
    try {
      const list = await categoriesApi.list(true);
      setCategories(list);
    } catch (err) {
      setLoadError(err);
    } finally {
      setLoadingCategories(false);
    }
  }, []);

  useEffect(() => {
    if (user.role !== "WORKER" || !worker) return;
    void loadCategories();
  }, [user.role, worker, loadCategories]);

  if (user.role !== "WORKER" || !worker) {
    return null;
  }

  function toggleSkill(catId: string) {
    setSelectedSkillIds((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId],
    );
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!worker) return;
    setSubmitting(true);
    setError(null);
    setSuccessMsg(null);
    try {
      await workersApi.update(worker.id, {
        isAvailable,
        categoryIds: selectedSkillIds,
      });
      await onUpdated();
      setSuccessMsg("Ketersediaan dan keahlian berhasil diperbarui.");
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <ErrorAlert error={error} />
      {successMsg ? (
        <div className="flex items-center gap-2 rounded-xl border border-primary/30 bg-success-soft p-4 text-sm font-semibold text-[#17462d]">
          <CheckCircle2 className="size-4 shrink-0 text-primary" aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-5 rounded-xl border border-border bg-white p-6">
        <div className="border-b border-border pb-4">
          <h2 className="text-base font-semibold text-foreground">Keahlian &amp; ketersediaan mitra</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Atur status kesiapan kerja dan kategori keahlian untuk pencocokan tugas otomatis.
          </p>
        </div>

        {loadingCategories ? (
          <CardSkeleton count={2} />
        ) : loadError ? (
          <div className="space-y-3">
            <ErrorAlert error={loadError} />
            <button
              type="button"
              onClick={() => void loadCategories()}
              className="inline-flex h-11 items-center rounded-[10px] border border-border bg-white px-4 text-sm font-semibold text-foreground hover:bg-muted"
            >
              Muat ulang kategori
            </button>
          </div>
        ) : (
          <WorkerSkillsField
            categories={categories}
            selectedSkillIds={selectedSkillIds}
            isAvailable={isAvailable}
            onAvailableChange={setIsAvailable}
            onToggleSkill={toggleSkill}
          />
        )}

        <div className="flex justify-end border-t border-border pt-4">
          <button
            type="submit"
            disabled={submitting || loadingCategories || selectedSkillIds.length === 0}
            className="inline-flex h-11 items-center rounded-[10px] bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
          >
            {submitting ? "Menyimpan…" : "Simpan Keahlian & Ketersediaan"}
          </button>
        </div>
      </form>
    </div>
  );
}
