import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Trash2, Wallet } from "lucide-react";
import { MOBILE_PHONE_ERROR, normalizeMobilePhone, type CustomerDto, type CustomerType } from "@bantuin/shared";
import { customersApi } from "../../lib/api";
import { formatRupiah } from "../../lib/format";
import { ErrorAlert } from "../../components/ui/ErrorAlert";
import { EmptyState } from "../../components/ui/EmptyState";
import { TableSkeleton } from "../../components/ui/LoadingSkeleton";

export function CustomersTab() {
  const [items, setItems] = useState<CustomerDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [submitting, setSubmitting] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [type, setType] = useState<CustomerType>("INDIVIDUAL");
  const [area, setArea] = useState("");
  const [phone, setPhone] = useState("");
  const [isKycVerified, setIsKycVerified] = useState(true);
  const [walletBalance, setWalletBalance] = useState(500000);

  // State Top-up inline
  const [topUpTargetId, setTopUpTargetId] = useState<string | null>(null);
  const [topUpAmount, setTopUpAmount] = useState(250000);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await customersApi.list());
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
    setType("INDIVIDUAL");
    setArea("");
    setPhone("");
    setIsKycVerified(true);
    setWalletBalance(500000);
  }

  function startEdit(c: CustomerDto) {
    setEditingId(c.id);
    setName(c.name);
    setType(c.type);
    setArea(c.area);
    setPhone(c.phone);
    setIsKycVerified(c.isKycVerified);
    setWalletBalance(c.walletBalance);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const previousPhone = items.find((item) => item.id === editingId)?.phone;
    const phoneChanged = phone !== previousPhone;
    if (phoneChanged && normalizeMobilePhone(phone) === null) {
      setError(new Error(MOBILE_PHONE_ERROR));
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      if (editingId) {
        await customersApi.update(editingId, {
          name,
          type,
          area,
          phone: phoneChanged ? phone : undefined,
          isKycVerified,
        });
      } else {
        await customersApi.create({
          name,
          type,
          area,
          phone,
          isKycVerified,
          walletBalance: Number(walletBalance),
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

  async function handleTopUp(id: string) {
    setSubmitting(true);
    setError(null);
    try {
      await customersApi.topUp(id, Number(topUpAmount));
      setTopUpTargetId(null);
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
      await customersApi.remove(id);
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
            {editingId ? "Edit Data Pemesan" : "Tambah Pemesan Baru"}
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

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nama Pemesan / UMKM"
            className="h-11 rounded-[10px] border border-input bg-white px-3 text-sm"
          />
          <select
            value={type}
            onChange={(e) => setType(e.target.value as CustomerType)}
            className="h-11 rounded-[10px] border border-input bg-white px-3 text-sm"
          >
            <option value="INDIVIDUAL">INDIVIDUAL</option>
            <option value="UMKM">UMKM</option>
          </select>
          <input
            required
            value={area}
            onChange={(e) => setArea(e.target.value)}
            placeholder="Area (misal: Gubeng, Surabaya)"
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

        <div className="flex flex-wrap items-center justify-between gap-3">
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
            {!editingId && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Saldo Awal:</span>
                <input
                  type="number"
                  min={0}
                  step={50000}
                  value={walletBalance}
                  onChange={(e) => setWalletBalance(Number(e.target.value))}
                  className="h-11 w-40 rounded-[10px] border border-input bg-white px-3 text-sm tabular"
                />
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-primary px-5 text-sm font-semibold text-white hover:bg-[#176646] disabled:opacity-50"
          >
            <Plus className="size-4" />
            {submitting ? "Menyimpan..." : editingId ? "Perbarui" : "Tambah Pemesan"}
          </button>
        </div>
      </form>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : items.length === 0 ? (
        <EmptyState
          title="Belum ada data pemesan"
          description="Daftarkan pencari jasa individu atau UMKM melalui formulir di atas."
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-[#f2f6f2] text-xs font-semibold text-muted-foreground">
              <tr>
                <th className="px-4 py-3.5">Pemesan</th>
                <th className="px-4 py-3.5">KYC</th>
                <th className="px-4 py-3.5">Saldo Escrow</th>
                <th className="px-4 py-3.5 text-right">Aksi &amp; Top-up</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {items.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-foreground">
                      {c.name}{" "}
                      <span className="ml-1 rounded bg-muted px-1.5 py-0.5 text-[11px] font-semibold">
                        {c.type}
                      </span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {c.area} · {c.phone}
                    </p>
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                        c.isKycVerified
                          ? "bg-success-soft text-[#17462d]"
                          : "bg-opportunity-soft text-opportunity-foreground"
                      }`}
                    >
                      {c.isKycVerified ? "Terverifikasi" : "Belum KYC"}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-[#1b512d] tabular">
                    {formatRupiah(c.walletBalance)}
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="inline-flex flex-wrap items-center justify-end gap-2">
                      {topUpTargetId === c.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <input
                            type="number"
                            min={10000}
                            step={50000}
                            value={topUpAmount}
                            onChange={(e) => setTopUpAmount(Number(e.target.value))}
                            className="h-11 w-32 rounded-[10px] border border-input bg-white px-2.5 text-xs tabular"
                          />
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => handleTopUp(c.id)}
                            className="inline-flex h-11 items-center rounded-[10px] bg-primary px-3 text-xs font-semibold text-white"
                          >
                            Isi
                          </button>
                          <button
                            type="button"
                            onClick={() => setTopUpTargetId(null)}
                            className="inline-flex h-11 items-center rounded-[10px] border border-border px-2.5 text-xs"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setTopUpTargetId(c.id);
                            setTopUpAmount(250000);
                          }}
                          className="inline-flex h-11 items-center gap-1 rounded-[10px] bg-secondary px-3 text-xs font-semibold text-[#1b512d] hover:bg-[#cfe9b4]"
                        >
                          <Wallet className="size-3.5" />
                          Top-up
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => startEdit(c)}
                        className="inline-flex h-11 items-center gap-1 rounded-[10px] border border-border px-3 text-xs font-semibold hover:border-primary hover:text-primary"
                      >
                        <Pencil className="size-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleDelete(c.id)}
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
