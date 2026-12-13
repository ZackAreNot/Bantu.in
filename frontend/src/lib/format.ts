export function formatRupiah(amount: number): string {
  return `Rp ${Math.round(amount).toLocaleString("id-ID")}`;
}

export function formatDate(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatDateTime(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

const orderActivityLabels: Record<string, string> = {
  ORDER_CREATED: "Pesanan dibuat",
  ORDER_UPDATED: "Pesanan diperbarui",
  WORKER_ASSIGNED: "Mitra ditugaskan",
  ORDER_CONFIRMED: "Kuota mitra terpenuhi",
  WORK_CHECKED_IN: "Pekerjaan dimulai",
  ORDER_COMPLETED: "Pekerjaan selesai",
  ORDER_CANCELLED: "Pesanan dibatalkan",
  SOS_REPORTED: "Laporan SOS diterima",
  DISPUTE_RESOLVED: "Mediasi selesai",
};

export function formatOrderActivity(action: string): string {
  return orderActivityLabels[action] ?? "Status diperbarui";
}
