import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { MOBILE_PHONE_ERROR, normalizeMobilePhone, type CategoryDto, type WorkerDto } from "@bantuin/shared";
import { categoriesApi, workersApi } from "../../lib/api";
import { formatRupiah } from "../../lib/format";
import { ErrorAlert } from "../../components/ui/ErrorAlert";
import { EmptyState } from "../../components/ui/EmptyState";
import { TableSkeleton } from "../../components/ui/LoadingSkeleton";

export function WorkersTab() {
  const [workers, setWorkers] = useState<WorkerDto[]>([]);
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [submitting, setSubmitting] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [area, setArea] = useState("");
  const [phone, setPhone] = useState("");
  const [isKycVerified, setIsKycVerified] = useState(true);
  const [isAvailable, setIsAvailable] = useState(true);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [wList, cList] = await Promise.all([
        workersApi.list(),
        categoriesApi.list(false),
      ]);
      setWorkers(wList);
      setCategories(cList);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function toggleCategory(catId: string) {
    setSelectedCategoryIds((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId],
    );
  }

  function resetForm() {
    setEditingId(null);
    setName("");
    setArea("");
    setPhone("");
    setIsKycVerified(true);
    setIsAvailable(true);
    setSelectedCategoryIds([]);
  }

  function startEdit(w: WorkerDto) {
    setEditingId(w.id);
    setName(w.name);
    setArea(w.area);
    setPhone(w.phone);
    setIsKycVerified(w.isKycVerified);
    setIsAvailable(w.isAvailable);
    setSelectedCategoryIds(w.categories.map((c) => c.id));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const previousPhone = workers.find((item) => item.id === editingId)?.phone;
    const phoneChanged = phone !== previousPhone;
    if (phoneChanged && normalizeMobilePhone(phone) === null) {
      setError(new Error(MOBILE_PHONE_ERROR));
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      if (editingId) {
        await workersApi.update(editingId, {
          name,
          area,
          phone: phoneChanged ? phone : undefined,
          isKycVerified,
          isAvailable,
          categoryIds: selectedCategoryIds,
        });
      } else {
        await workersApi.create({
          name,
          area,
          phone,
          isKycVerified,
          isAvailable,
          categoryIds: selectedCategoryIds,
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
      await workersApi.remove(id);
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
            {editingId ? "Edit Mitra & Keahlian" : "Tambah Mitra Pekerja Baru"}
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
            placeholder="Nama Lengkap Mitra"
            className="h-11 rounded-[10px] border border-input bg-white px-3 text-sm"
          />
          <input
            required
            value={area}
            onChange={(e) => setArea(e.target.value)}
            placeholder="Domisili Area (misal: Sukolilo, Surabaya)"
            className="h-11 rounded-[10px] border border-input bg-white px-3 text-sm"
          />
          <input
            type="tel"
            name="phone"
            autoComplete="tel"
            aria-label="Nomor HP atau WhatsApp"
            maxLength={25}
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="No. HP / WhatsApp"
            className="h-11 rounded-[10px] border border-input bg-white px-3 text-sm"
          />
        </div>

        {/* Multi-select Keahlian (Relasi Many-to-Many WorkerCategory) */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-foreground">
            Pilih minimal satu keahlian
          </p>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => {
              const checked = selectedCategoryIds.includes(cat.id);
              return (
                <label
                  key={cat.id}
                  className={`inline-flex h-11 items-center gap-2 rounded-[10px] border px-3.5 text-xs font-semibold transition-colors ${
                    checked
                      ? "border-primary bg-secondary text-[#1b512d]"
                      : "border-border bg-white text-muted-foreground hover:border-primary/50"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleCategory(cat.id)}
                    className="size-4 accent-primary"
                  />
                  <span>{cat.name}</span>
                </label>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex h-11 items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                checked={isKycVerified}
                onChange={(e) => setIsKycVerified(e.target.checked)}
                className="size-4 accent-primary"
              />
              KYC Terverifikasi
            </label>
            <label className="inline-flex h-11 items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(e) => setIsAvailable(e.target.checked)}
                className="size-4 accent-primary"
              />
              Tersedia Ditugaskan
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting || selectedCategoryIds.length === 0}
            className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-primary px-5 text-sm font-semibold text-white hover:bg-[#176646] disabled:opacity-50"
          >
            <Plus className="size-4" />
            {submitting ? "Menyimpan..." : editingId ? "Perbarui Mitra" : "Tambah Mitra"}
          </button>
        </div>
      </form>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : workers.length === 0 ? (
        <EmptyState
          title="Belum ada data mitra"
          description="Tambahkan mitra pekerja beserta kategori keahliannya di atas."
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-[#f2f6f2] text-xs font-semibold text-muted-foreground">
              <tr>
                <th className="px-4 py-3.5">Mitra</th>
                <th className="px-4 py-3.5">Keahlian</th>
                <th className="px-4 py-3.5">Status &amp; Dompet</th>
                <th className="px-4 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {workers.map((w) => (
                <tr key={w.id}>
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-foreground">{w.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {w.area} · {w.phone} · {w.completedJobsCount} selesai
                    </p>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex flex-wrap gap-1.5">
                      {w.categories.map((cat) => (
                        <span
                          key={cat.id}
                          className="rounded-md border border-primary/25 bg-secondary px-2 py-0.5 text-xs font-semibold text-[#1b512d]"
                        >
                          {cat.name}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 space-y-1">
                    <div className="flex flex-wrap gap-1.5">
                      <span
                        className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                          w.isAvailable
                            ? "bg-success-soft text-[#17462d]"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {w.isAvailable ? "Tersedia" : "Bertugas"}
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                          w.isKycVerified
                            ? "bg-secondary text-[#1b512d]"
                            : "bg-opportunity-soft text-opportunity-foreground"
                        }`}
                      >
                        {w.isKycVerified ? "KYC OK" : "Non-KYC"}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-foreground tabular">
                      Dompet: {formatRupiah(w.walletBalance)}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(w)}
                        className="inline-flex h-11 items-center gap-1 rounded-[10px] border border-border px-3 text-xs font-semibold hover:border-primary hover:text-primary"
                      >
                        <Pencil className="size-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleDelete(w.id)}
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
