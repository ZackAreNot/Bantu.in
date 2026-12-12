import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import type { CategoryDto } from "@bantuin/shared";
import { categoriesApi } from "../../lib/api";
import { formatRupiah } from "../../lib/format";
import { ErrorAlert } from "../../components/ui/ErrorAlert";
import { EmptyState } from "../../components/ui/EmptyState";
import { TableSkeleton } from "../../components/ui/LoadingSkeleton";

export function CategoriesTab() {
  const [items, setItems] = useState<CategoryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [submitting, setSubmitting] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [dailyRate, setDailyRate] = useState(150000);
  const [insuranceFeePerDay, setInsuranceFeePerDay] = useState(5000);
  const [isActive, setIsActive] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await categoriesApi.list(false));
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function resetForm() {
    setEditingId(null);
    setName("");
    setDescription("");
    setDailyRate(150000);
    setInsuranceFeePerDay(5000);
    setIsActive(true);
  }

  function startEdit(cat: CategoryDto) {
    setEditingId(cat.id);
    setName(cat.name);
    setDescription(cat.description);
    setDailyRate(cat.dailyRate);
    setInsuranceFeePerDay(cat.insuranceFeePerDay);
    setIsActive(cat.isActive);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      if (editingId) {
        await categoriesApi.update(editingId, {
          name,
          description,
          dailyRate: Number(dailyRate),
          insuranceFeePerDay: Number(insuranceFeePerDay),
          isActive,
        });
      } else {
        await categoriesApi.create({
          name,
          description,
          dailyRate: Number(dailyRate),
          insuranceFeePerDay: Number(insuranceFeePerDay),
          isActive,
        });
      }
      resetForm();
      await loadData();
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    setSubmitting(true);
    setError(null);
    try {
      await categoriesApi.remove(id);
      await loadData();
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <ErrorAlert error={error} onRetry={loadData} />

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-border bg-card p-5 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">
            {editingId ? "Edit Kategori & Tarif" : "Tambah Kategori Baru"}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-semibold text-muted-foreground hover:text-foreground"
            >
              Batal Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nama Kategori (misal: Kurir Instan)"
            className="h-11 rounded-[10px] border border-input bg-[#F5EFE6] text-[#3E2723] placeholder:text-[#795548] px-3 text-sm"
          />
          <input
            required
            type="number"
            min={10000}
            step={5000}
            value={dailyRate}
            onChange={(e) => setDailyRate(Number(e.target.value))}
            placeholder="Tarif Harian (Rp)"
            className="h-11 rounded-[10px] border border-input bg-[#F5EFE6] text-[#3E2723] placeholder:text-[#795548] px-3 text-sm tabular"
          />
          <input
            required
            type="number"
            min={0}
            step={1000}
            value={insuranceFeePerDay}
            onChange={(e) => setInsuranceFeePerDay(Number(e.target.value))}
            placeholder="Premi Asuransi/Hari (Rp)"
            className="h-11 rounded-[10px] border border-input bg-[#F5EFE6] px-3 text-sm text-[#3E2723] placeholder:text-[#795548] tabular"

          />
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Deskripsi singkat ruang lingkup kategori..."
            className="h-11 flex-1 rounded-[10px] border border-input bg-[#F5EFE6] text-[#3E2723] placeholder:text-[#795548] px-3 text-sm"
          />
          <label className="inline-flex h-11 items-center gap-2 px-2 text-sm text-foreground">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="size-4 accent-primary"
            />
            Aktif
          </label>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-[10px] bg-primary px-5 text-sm font-semibold text-white hover:bg-[#176646] disabled:opacity-50"
          >
            <Plus className="size-4" />
            {submitting ? "Menyimpan..." : editingId ? "Perbarui" : "Tambah Kategori"}
          </button>
        </div>
      </form>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : items.length === 0 ? (
        <EmptyState
          title="Belum ada kategori"
          description="Tambahkan kategori pekerjaan dan tarif harian standar melalui formulir di atas."
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-[#f2f6f2] text-xs font-semibold text-muted-foreground">
              <tr>
                <th className="px-4 py-3.5">Kategori</th>
                <th className="px-4 py-3.5">Tarif Harian</th>
                <th className="px-4 py-3.5">Asuransi/Hari</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {items.map((cat) => (
                <tr key={cat.id}>
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-foreground">{cat.name}</p>
                    <p className="text-xs text-muted-foreground">{cat.description}</p>
                  </td>
                  <td className="px-4 py-3.5 font-semibold tabular">
                    {formatRupiah(cat.dailyRate)}
                  </td>
                  <td className="px-4 py-3.5 tabular">
                    {formatRupiah(cat.insuranceFeePerDay)}
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                        cat.isActive
                          ? "bg-success-soft text-[#17462d]"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {cat.isActive ? "Aktif" : "Nonaktif"}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(cat)}
                        className="inline-flex h-11 items-center gap-1 rounded-[10px] border border-border px-3 text-xs font-semibold hover:border-primary hover:text-primary"
                      >
                        <Pencil className="size-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleDelete(cat.id)}
                        className="inline-flex h-11 items-center gap-1 rounded-[10px] border border-destructive/30 px-3 text-xs font-semibold text-destructive hover:bg-red-50 disabled:opacity-50"
                      >
                        <Trash2 className="size-3.5" />
                        Hapus
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
