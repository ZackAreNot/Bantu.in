import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import {
  CUSTOMER_TYPES,
  USER_ROLE_LABELS,
  type AuthUserDto,
  type CategoryDto,
  type CustomerType,
} from "@bantuin/shared";
import { authApi, categoriesApi, customersApi, workersApi } from "../../lib/api";
import { ErrorAlert } from "../../components/ui/ErrorAlert";
import { WorkerSkillsField } from "./WorkerSkillsField";

interface ProfileSettingsTabProps {
  user: AuthUserDto;
  onUpdated: () => Promise<void>;
}

const inputClass =
  "h-11 w-full rounded-[10px] border border-input bg-white px-3 text-sm text-foreground outline-none focus-visible:border-ring";

export function ProfileSettingsTab({ user, onUpdated }: ProfileSettingsTabProps) {
  const [name, setName] = useState(user.name);
  const [area, setArea] = useState(user.customer?.area ?? user.worker?.area ?? "");
  const [phone, setPhone] = useState(user.customer?.phone ?? user.worker?.phone ?? "");
  const [customerType, setCustomerType] = useState<CustomerType>(
    user.customer?.type ?? "INDIVIDUAL",
  );
  const [isAvailable, setIsAvailable] = useState<boolean>(user.worker?.isAvailable ?? true);
  const [selectedSkillIds, setSelectedSkillIds] = useState<string[]>(
    user.worker?.categories.map((c) => c.id) ?? [],
  );
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    setName(user.name);
    setArea(user.customer?.area ?? user.worker?.area ?? "");
    setPhone(user.customer?.phone ?? user.worker?.phone ?? "");
    setCustomerType(user.customer?.type ?? "INDIVIDUAL");
    setIsAvailable(user.worker?.isAvailable ?? true);
    setSelectedSkillIds(user.worker?.categories.map((c) => c.id) ?? []);
  }, [user]);

  useEffect(() => {
    if (user.role !== "WORKER") return;
    categoriesApi
      .list(true)
      .then(setCategories)
      .catch(() => {
        /* Abaikan bila kategori gagal dimuat */
      });
  }, [user.role]);

  function toggleSkill(catId: string) {
    setSelectedSkillIds((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId],
    );
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccessMsg(null);
    try {
      if (user.role === "CUSTOMER" && user.customer) {
        await customersApi.update(user.customer.id, {
          name,
          type: customerType,
          area,
          phone,
        });
      } else if (user.role === "WORKER" && user.worker) {
        await workersApi.update(user.worker.id, {
          name,
          area,
          phone,
          isAvailable,
          categoryIds: selectedSkillIds,
        });
      } else {
        await authApi.updateMe({ name });
      }
      await onUpdated();
      setSuccessMsg("Perubahan profil berhasil disimpan.");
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
          <h2 className="text-base font-semibold text-foreground">Pengaturan profil akun</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Perbarui identitas dan informasi kontak yang tampil di bantu.in.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="profile-name" className="block text-xs font-semibold text-foreground">
              Nama lengkap
            </label>
            <input
              id="profile-name"
              type="text"
              required
              minLength={2}
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="profile-email" className="block text-xs font-semibold text-foreground">
              Email akun
            </label>
            <input
              id="profile-email"
              type="email"
              value={user.email}
              disabled
              className="h-11 w-full rounded-[10px] border border-border bg-[#f6f8f6] px-3 text-sm text-muted-foreground"
            />
          </div>

          {user.role === "ADMIN" ? (
            <div className="space-y-1.5 sm:col-span-2">
              <p className="text-xs font-semibold text-foreground">Peran akses</p>
              <p className="rounded-[10px] border border-border bg-[#f6f8f6] px-3 py-2.5 text-sm text-muted-foreground">
                {USER_ROLE_LABELS[user.role]} — kelola data master melalui halaman{" "}
                <Link to="/master" className="font-semibold text-primary hover:underline">
                  Master data
                </Link>
                .
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-1.5">
                <label htmlFor="profile-area" className="block text-xs font-semibold text-foreground">
                  Area lokasi
                </label>
                <input
                  id="profile-area"
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="profile-phone" className="block text-xs font-semibold text-foreground">
                  Nomor HP
                </label>
                <input
                  id="profile-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="081234567890"
                  className={`${inputClass} tabular`}
                />
              </div>
            </>
          )}

          {user.role === "CUSTOMER" && user.customer ? (
            <>
              <div className="space-y-1.5">
                <label htmlFor="profile-type" className="block text-xs font-semibold text-foreground">
                  Tipe pemesan
                </label>
                <select
                  id="profile-type"
                  value={customerType}
                  onChange={(e) => setCustomerType(e.target.value as CustomerType)}
                  className={inputClass}
                >
                  {CUSTOMER_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t === "UMKM" ? "UMKM / Usaha" : "Individu / Rumah Tangga"}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-foreground">Status verifikasi &amp; dompet</p>
                <div className="flex h-11 items-center justify-between rounded-[10px] border border-border bg-[#f6f8f6] px-3 text-xs">
                  <span className="font-semibold text-foreground">
                    {user.customer.isKycVerified ? "KYC Terverifikasi" : "Belum Terverifikasi"}
                  </span>
                  <Link to="/wallet" className="font-semibold text-primary hover:underline">
                    Top-up saldo →
                  </Link>
                </div>
              </div>
            </>
          ) : null}
        </div>

        {user.role === "WORKER" && user.worker ? (
          <WorkerSkillsField
            categories={categories}
            selectedSkillIds={selectedSkillIds}
            isAvailable={isAvailable}
            onAvailableChange={setIsAvailable}
            onToggleSkill={toggleSkill}
          />
        ) : null}

        <div className="flex justify-end border-t border-border pt-4">
          <button
            type="submit"
            disabled={submitting || (user.role === "WORKER" && selectedSkillIds.length === 0)}
            className="inline-flex h-11 items-center rounded-[10px] bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
          >
            {submitting ? "Menyimpan…" : "Simpan Perubahan Profil"}
          </button>
        </div>
      </form>
    </div>
  );
}
