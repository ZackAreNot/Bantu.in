// frontend/src/features/orders/ordersApi.ts
// Satu-satunya file yang "ngobrol" dengan backend untuk halaman Orang 3.
// Selaras dengan kontrak @bantuin/shared dan Express API di port 3001.

import {
  calculateOrderPricing,
  ORDER_STATUSES,
  type ActorRole,
  type ActivityLogDto,
  type ApiErrorResponse,
  type ApiSuccessResponse,
  type CategoryDto,
  type CustomerDto,
  type CustomerType,
  type DashboardSummaryDto,
  type ErrorCode,
  type OrderDetailDto,
  type OrderListItemDto,
  type OrderStatus,
  type PaginatedResponse,
} from "@bantuin/shared";

const env = import.meta.env as Record<string, string | boolean | undefined>;

export const API_BASE: string = (
  (typeof env.VITE_API_BASE_URL === "string" && env.VITE_API_BASE_URL) ||
  (typeof env.VITE_API_URL === "string" && env.VITE_API_URL) ||
  (env.DEV ? "http://localhost:3001/api" : "/api")
).replace(/\/+$/, "");

export const ENDPOINTS = {
  orders: "/orders",
  categories: "/categories",
  customers: "/customers",
  dashboard: "/dashboard/summary",
} as const;

// ---------- Mode Preview Desain (opsional saat backend belum dinyalakan) ----------
const PREVIEW_STORAGE = "bantuin:preview-mode";

export function isPreviewMode(): boolean {
  try {
    return sessionStorage.getItem(PREVIEW_STORAGE) === "1";
  } catch {
    return false;
  }
}

export function setPreviewMode(enabled: boolean): void {
  try {
    if (enabled) sessionStorage.setItem(PREVIEW_STORAGE, "1");
    else sessionStorage.removeItem(PREVIEW_STORAGE);
  } catch {
    /* abaikan */
  }
}

const MOCK_CATEGORIES: Category[] = [
  {
    id: "cat-art",
    slug: "art-harian",
    name: "Asisten Rumah Tangga (ART)",
    dailyRate: 135000,
    insuranceFeePerDay: 5000,
    description: "Bersih rumah, cuci setrika, bantu masak harian 1–7 hari.",
    isActive: true,
  },
  {
    id: "cat-umkm",
    slug: "staf-umkm",
    name: "Staf Operasional UMKM",
    dailyRate: 150000,
    insuranceFeePerDay: 5000,
    description: "Jaga booth bazar, kasir warung, packing pesanan harian.",
    isActive: true,
  },
  {
    id: "cat-tukang",
    slug: "tukang-perbaikan",
    name: "Tukang Perbaikan Ringan",
    dailyRate: 185000,
    insuranceFeePerDay: 10000,
    description: "Perbaikan pipa, cat dinding, instalasi lampu & kelistrikan.",
    isActive: true,
  },
  {
    id: "cat-angkut",
    slug: "tenaga-angkut",
    name: "Tenaga Angkut Pindahan",
    dailyRate: 160000,
    insuranceFeePerDay: 10000,
    description: "Bongkar muat perabot kos, rumah, dan stok gudang UMKM.",
    isActive: true,
  },
  {
    id: "cat-cleaning",
    slug: "kebersihan-taman",
    name: "Petugas Kebersihan & Taman",
    dailyRate: 130000,
    insuranceFeePerDay: 5000,
    description: "Deep cleaning rumah, ruko, serta pemangkasan halaman.",
    isActive: true,
  },
];

const MOCK_CUSTOMERS: Customer[] = [
  {
    id: "cust-1",
    name: "Warung Kopi Kenangan Keputih",
    type: "UMKM",
    area: "Keputih, Sukolilo, Surabaya",
    phone: "0812-3401-9921",
    isKycVerified: true,
    balance: 2450000,
  },
  {
    id: "cust-2",
    name: "Ibu Ratna Wulandari",
    type: "INDIVIDUAL",
    area: "Mulyorejo, Surabaya",
    phone: "0813-5520-1148",
    isKycVerified: true,
    balance: 980000,
  },
  {
    id: "cust-3",
    name: "Dapur Catering Bu Sari",
    type: "UMKM",
    area: "Gubeng, Surabaya",
    phone: "0821-4109-7762",
    isKycVerified: true,
    balance: 180000,
  },
  {
    id: "cust-4",
    name: "Bapak Hendra Kusuma",
    type: "INDIVIDUAL",
    area: "Rungkut, Surabaya",
    phone: "0857-3099-2214",
    isKycVerified: false,
    balance: 650000,
  },
];

const MOCK_ORDERS: Order[] = [
  {
    id: "ord-preview-1",
    code: "BTN-2026-014",
    title: "Bantuan Staf Booth Bazar Akhir Pekan",
    customerName: "Warung Kopi Kenangan Keputih",
    customerType: "UMKM",
    categoryId: "cat-umkm",
    categoryName: "Staf Operasional UMKM",
    startDate: new Date(Date.now() + 86400000).toISOString(),
    durationDays: 2,
    workerCount: 2,
    assignedWorkersCount: 1,
    address: "Keputih, Sukolilo, Surabaya",
    notes: "Menjaga kasir & merapikan stok minuman bazar (08.00–16.00).",
    totalPrice: 620000,
    status: "MENUNGGU_MITRA",
    statusGroup: "pending",
    createdAt: new Date(Date.now() - 1800000).toISOString(),
    partnerNames: ["Budi Santoso"],
  },
  {
    id: "ord-preview-2",
    code: "BTN-2026-013",
    title: "ART Pengganti Selama 3 Hari",
    customerName: "Ibu Ratna Wulandari",
    customerType: "INDIVIDUAL",
    categoryId: "cat-art",
    categoryName: "Asisten Rumah Tangga (ART)",
    startDate: new Date().toISOString(),
    durationDays: 3,
    workerCount: 1,
    assignedWorkersCount: 1,
    address: "Mulyorejo, Surabaya",
    notes: "Bersih rumah 2 lantai, cuci setrika, & siapkan makan siang.",
    totalPrice: 420000,
    status: "BERLANGSUNG",
    statusGroup: "ongoing",
    createdAt: new Date(Date.now() - 7200000).toISOString(),
    partnerNames: ["Siti Aminah"],
  },
  {
    id: "ord-preview-3",
    code: "BTN-2026-012",
    title: "Angkut Pindahan Gudang Catering",
    customerName: "Dapur Catering Bu Sari",
    customerType: "UMKM",
    categoryId: "cat-angkut",
    categoryName: "Tenaga Angkut Pindahan",
    startDate: new Date(Date.now() + 172800000).toISOString(),
    durationDays: 1,
    workerCount: 3,
    assignedWorkersCount: 3,
    address: "Gubeng, Surabaya",
    notes: "Bongkar muat kompor, meja lipat, & peralatan dapur.",
    totalPrice: 510000,
    status: "TERKONFIRMASI",
    statusGroup: "matched",
    createdAt: new Date(Date.now() - 14400000).toISOString(),
    partnerNames: ["Agus Pratama", "Rudi Hartono", "Slamet"],
  },
  {
    id: "ord-preview-4",
    code: "BTN-2026-011",
    title: "Perbaikan Pipa Dapur & Lampu Teras",
    customerName: "Ibu Ratna Wulandari",
    customerType: "INDIVIDUAL",
    categoryId: "cat-tukang",
    categoryName: "Tukang Perbaikan Ringan",
    startDate: new Date(Date.now() - 86400000).toISOString(),
    durationDays: 1,
    workerCount: 1,
    assignedWorkersCount: 1,
    address: "Mulyorejo, Surabaya",
    notes: "Ganti kran bocor & pasang 3 lampu taman.",
    totalPrice: 195000,
    status: "SENGKETA",
    statusGroup: "dispute",
    createdAt: new Date(Date.now() - 43200000).toISOString(),
    partnerNames: ["Joko Susilo"],
  },
  {
    id: "ord-preview-5",
    code: "BTN-2026-010",
    title: "Deep Cleaning Ruko Sebelum Opening",
    customerName: "Warung Kopi Kenangan Keputih",
    customerType: "UMKM",
    categoryId: "cat-cleaning",
    categoryName: "Petugas Kebersihan & Taman",
    startDate: new Date(Date.now() - 172800000).toISOString(),
    durationDays: 2,
    workerCount: 2,
    assignedWorkersCount: 2,
    address: "Sukolilo, Surabaya",
    notes: "Pembersihan kaca depan, lantai granit, dan area outdoor.",
    totalPrice: 540000,
    status: "SELESAI",
    statusGroup: "done",
    createdAt: new Date(Date.now() - 129600000).toISOString(),
    partnerNames: ["Dewi Lestari", "Rina Kartika"],
  },
  {
    id: "ord-preview-6",
    code: "BTN-2026-009",
    title: "Bantu Packing Promo Harbolnas",
    customerName: "Dapur Catering Bu Sari",
    customerType: "UMKM",
    categoryId: "cat-umkm",
    categoryName: "Staf Operasional UMKM",
    startDate: new Date(Date.now() - 259200000).toISOString(),
    durationDays: 2,
    workerCount: 2,
    assignedWorkersCount: 2,
    address: "Gubeng, Surabaya",
    notes: "Packing 300 paket hampers & tempel resi pengiriman.",
    totalPrice: 620000,
    status: "SELESAI",
    statusGroup: "done",
    createdAt: new Date(Date.now() - 216000000).toISOString(),
    partnerNames: ["Budi Santoso", "Andi Wijaya"],
  },
  {
    id: "ord-preview-7",
    code: "BTN-2026-008",
    title: "Bongkar Muat Barang Kos ITS",
    customerName: "Ibu Ratna Wulandari",
    customerType: "INDIVIDUAL",
    categoryId: "cat-angkut",
    categoryName: "Tenaga Angkut Pindahan",
    startDate: new Date(Date.now() + 259200000).toISOString(),
    durationDays: 1,
    workerCount: 2,
    assignedWorkersCount: 0,
    address: "Keputih, Surabaya",
    notes: "Pindah lemari, kasur, dan 10 kardus buku ke lantai 2.",
    totalPrice: 340000,
    status: "DIBATALKAN",
    statusGroup: "cancelled",
    createdAt: new Date(Date.now() - 302400000).toISOString(),
    partnerNames: [],
  },
];

function mockListOrders(p: OrderListParams): Paged<Order> {
  const q = (p.search ?? "").trim().toLowerCase();
  const sort = SORT_OPTIONS.find((s) => s.key === p.sort) ?? SORT_OPTIONS[0];
  let rows = MOCK_ORDERS.filter(
    (o) =>
      (!q ||
        [o.title, o.code, o.customerName, o.address, o.categoryName].some((t) =>
          t.toLowerCase().includes(q),
        )) &&
      (!p.status || o.statusGroup === p.status) &&
      (!p.categoryId || o.categoryId === p.categoryId),
  );
  const val = (o: Order) =>
    sort.sortBy === "escrowAmount"
      ? o.totalPrice
      : new Date(sort.sortBy === "workDate" ? o.startDate : o.createdAt).getTime();
  rows = [...rows].sort((a, b) => (sort.sortOrder === "asc" ? val(a) - val(b) : val(b) - val(a)));
  const totalPages = Math.max(1, Math.ceil(rows.length / p.limit));
  const page = Math.min(p.page, totalPages);
  return {
    items: rows.slice((page - 1) * p.limit, page * p.limit),
    total: rows.length,
    page,
    limit: p.limit,
    totalPages,
  };
}

function mockGetDashboard(filters: DashboardFilterParams): DashboardData {
  const filtered = MOCK_ORDERS.filter(
    (o) =>
      (!filters.categoryId || o.categoryId === filters.categoryId) &&
      (!filters.status || o.statusGroup === filters.status),
  );
  const byStatus = emptyCounts();
  const byStatusEscrow = emptyCounts();
  let escrowHeld = 0;
  let disbursedWages = 0;
  for (const o of filtered) {
    byStatus[o.statusGroup]++;
    byStatusEscrow[o.statusGroup] += o.totalPrice;
    if (["pending", "matched", "ongoing", "dispute"].includes(o.statusGroup)) {
      escrowHeld += o.totalPrice;
    }
    if (o.statusGroup === "done") {
      disbursedWages += Math.round(o.totalPrice * 0.96);
    }
  }
  const byCategory: DashboardCategoryStat[] = MOCK_CATEGORIES.filter(
    (c) => !filters.categoryId || c.id === filters.categoryId,
  ).map((c) => {
    const items = filtered.filter((o) => o.categoryId === c.id);
    return {
      categoryId: c.id,
      categoryName: c.name,
      count: items.length,
      escrowAmount: items.reduce((s, o) => s + o.totalPrice, 0),
    };
  });
  return {
    total: filtered.length,
    byStatus,
    byStatusEscrow,
    byCategory,
    escrowHeld,
    disbursedWages,
    activeInsurancePolicies: byStatus.ongoing * 2,
    availableWorkersCount: 5,
    totalWorkersCount: 8,
    recent: filtered.slice(0, 6),
    recentLogs: [],
  };
}

export type Id = string;
export type StatusGroup = "pending" | "matched" | "ongoing" | "done" | "dispute" | "cancelled";

export interface Order {
  id: Id;
  code: string;
  title: string;
  customerName: string;
  customerType: CustomerType;
  categoryId: Id;
  categoryName: string;
  startDate: string;
  durationDays: number;
  workerCount: number;
  assignedWorkersCount: number;
  address: string;
  notes: string;
  totalPrice: number;
  status: OrderStatus;
  statusGroup: StatusGroup;
  createdAt: string;
  partnerNames: string[];
}

export interface Category {
  id: Id;
  slug: string;
  name: string;
  dailyRate: number;
  insuranceFeePerDay: number;
  description: string;
  isActive: boolean;
}

export interface Customer {
  id: Id;
  name: string;
  type: CustomerType;
  area: string;
  phone: string;
  isKycVerified: boolean;
  balance: number;
}

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// ---------- STATUS: selaras 100% dengan enum OrderStatus di shared/src/contracts.ts ----------
export const STATUS_META: Record<
  StatusGroup,
  { code: string; label: string; hint: string; apiValue: OrderStatus }
> = {
  pending: {
    code: "CODE_001",
    label: "Menunggu Mitra",
    hint: "Belum ada pekerja yang memenuhi kuota",
    apiValue: "MENUNGGU_MITRA",
  },
  matched: {
    code: "CODE_002",
    label: "Terkonfirmasi",
    hint: "Kuota mitra terpenuhi & siap check-in",
    apiValue: "TERKONFIRMASI",
  },
  ongoing: {
    code: "CODE_003",
    label: "Berlangsung",
    hint: "Mitra sudah check-in & asuransi mikro aktif",
    apiValue: "BERLANGSUNG",
  },
  done: {
    code: "CODE_004",
    label: "Selesai",
    hint: "Pekerjaan beres, upah cair ke dompet mitra",
    apiValue: "SELESAI",
  },
  dispute: {
    code: "CODE_005",
    label: "Sengketa (SOS)",
    hint: "Laporan SOS aktif, dana escrow ditahan untuk mediasi",
    apiValue: "SENGKETA",
  },
  cancelled: {
    code: "CODE_006",
    label: "Dibatalkan",
    hint: "Pesanan dibatalkan (refund/kompensasi diproses)",
    apiValue: "DIBATALKAN",
  },
};

export const STATUS_ORDER: StatusGroup[] = [
  "pending",
  "matched",
  "ongoing",
  "done",
  "dispute",
  "cancelled",
];

const STATUS_ALIASES: Record<StatusGroup, readonly string[]> = {
  pending: ["MENUNGGU_MITRA", "PENDING", "MENUNGGU", "WAITING", "OPEN"],
  matched: ["TERKONFIRMASI", "ACCEPTED", "ASSIGNED", "MATCHED", "CONFIRMED"],
  ongoing: ["BERLANGSUNG", "IN_PROGRESS", "ONGOING", "CHECKED_IN"],
  done: ["SELESAI", "COMPLETED", "DONE", "FINISHED"],
  dispute: ["SENGKETA", "DISPUTE", "SOS"],
  cancelled: ["DIBATALKAN", "CANCELLED", "CANCELED", "REJECTED"],
};

export function toStatusGroup(status: unknown): StatusGroup {
  const s = String(status ?? "").trim().toUpperCase();
  return STATUS_ORDER.find((g) => STATUS_ALIASES[g].includes(s)) ?? "pending";
}

export function parseStatusQuery(raw: string | null): StatusGroup | "" {
  if (!raw) return "";
  const trimmed = raw.trim();
  if ((STATUS_ORDER as readonly string[]).includes(trimmed)) {
    return trimmed as StatusGroup;
  }
  const upper = trimmed.toUpperCase();
  if ((ORDER_STATUSES as readonly string[]).includes(upper)) {
    return toStatusGroup(upper);
  }
  return "";
}

export const SORT_OPTIONS = [
  { key: "newest", label: "Terbaru dibuat", sortBy: "createdAt", sortOrder: "desc" },
  { key: "oldest", label: "Terlama dibuat", sortBy: "createdAt", sortOrder: "asc" },
  { key: "soonest", label: "Tanggal kerja terdekat", sortBy: "workDate", sortOrder: "asc" },
  { key: "priceHigh", label: "Escrow tertinggi", sortBy: "escrowAmount", sortOrder: "desc" },
  { key: "priceLow", label: "Escrow terendah", sortBy: "escrowAmount", sortOrder: "asc" },
] as const;

export type SortKey = (typeof SORT_OPTIONS)[number]["key"];

// ---------- Fetch wrapper dengan dukungan AbortSignal & error envelope backend ----------
export class ApiError extends Error {
  readonly status: number;
  readonly code: ErrorCode;
  readonly fieldErrors: Record<string, string[]>;

  constructor(
    message: string,
    status: number,
    code: ErrorCode = "INTERNAL_ERROR",
    fieldErrors: Record<string, string[]> = {},
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

function friendly(status: number, backendMsg?: string): string {
  if (backendMsg) return backendMsg;
  if (status >= 500) return "Server sedang bermasalah. Coba lagi sebentar lagi ya.";
  if (status === 404) return "Data yang dicari tidak ditemukan.";
  if (status === 400 || status === 422) return "Ada data yang belum benar. Silakan periksa lagi.";
  return "Terjadi kesalahan. Silakan coba lagi.";
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
    });
  } catch (e) {
    if (isAbort(e)) throw e;
    throw new ApiError(
      "Tidak bisa terhubung ke server API Express. Pastikan backend menyala di port 3001.",
      0,
      "INTERNAL_ERROR",
    );
  }

  const text = await res.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
  }

  if (!res.ok) {
    const errBody = parsed as Partial<ApiErrorResponse> | null;
    const code = errBody?.error?.code ?? "INTERNAL_ERROR";
    const backendMsg = errBody?.error?.message;
    const fieldErrors = errBody?.error?.fieldErrors ?? {};
    throw new ApiError(friendly(res.status, backendMsg), res.status, code, fieldErrors);
  }

  return parsed as T;
}

export const isAbort = (e: unknown): boolean => (e as { name?: string })?.name === "AbortError";
export const messageOf = (e: unknown): string =>
  e instanceof Error ? e.message : "Terjadi kesalahan yang tidak diketahui.";

export function extractErrorInfo(e: unknown): {
  message: string;
  code?: ErrorCode;
  fieldErrors: Record<string, string[]>;
} {
  if (e instanceof ApiError) {
    return { message: e.message, code: e.code, fieldErrors: e.fieldErrors };
  }
  return { message: messageOf(e), fieldErrors: {} };
}

// ---------- Normalizer berbasis DTO resmi ----------
function mapOrderListItem(raw: OrderListItemDto): Order {
  return {
    id: raw.id,
    code: raw.orderCode,
    title: raw.title,
    customerName: raw.customer.name,
    customerType: raw.customer.type,
    categoryId: raw.category.id,
    categoryName: raw.category.name,
    startDate: raw.workDate,
    durationDays: raw.durationDays,
    workerCount: raw.workersNeeded,
    assignedWorkersCount: raw.assignedWorkersCount,
    address: raw.locationArea,
    notes: "",
    totalPrice: raw.escrowAmount,
    status: raw.status,
    statusGroup: toStatusGroup(raw.status),
    createdAt: raw.createdAt,
    partnerNames: [],
  };
}

function mapOrderDetail(raw: OrderDetailDto): Order {
  return {
    ...mapOrderListItem(raw),
    notes: raw.taskScope,
    partnerNames: raw.assignments
      .filter((a) => a.status !== "CANCELLED")
      .map((a) => a.worker.name),
  };
}

function mapCategory(raw: CategoryDto): Category {
  return {
    id: raw.id,
    slug: raw.slug,
    name: raw.name,
    dailyRate: raw.dailyRate,
    insuranceFeePerDay: raw.insuranceFeePerDay,
    description: raw.description,
    isActive: raw.isActive,
  };
}

function mapCustomer(raw: CustomerDto): Customer {
  return {
    id: raw.id,
    name: raw.name,
    type: raw.type,
    area: raw.area,
    phone: raw.phone,
    isKycVerified: raw.isKycVerified,
    balance: raw.walletBalance,
  };
}

// ---------- API Functions ----------
export interface OrderListParams {
  search?: string;
  status?: StatusGroup | "";
  categoryId?: string;
  sort?: SortKey;
  page: number;
  limit: number;
}

export async function listOrders(p: OrderListParams, signal?: AbortSignal): Promise<Paged<Order>> {
  if (isPreviewMode()) return mockListOrders(p);
  const sort = SORT_OPTIONS.find((s) => s.key === p.sort) ?? SORT_OPTIONS[0];
  const qs = new URLSearchParams();
  if (p.search?.trim()) qs.set("search", p.search.trim());
  if (p.status) qs.set("status", STATUS_META[p.status].apiValue);
  if (p.categoryId) qs.set("categoryId", p.categoryId);
  qs.set("sortBy", sort.sortBy);
  qs.set("sortOrder", sort.sortOrder);
  qs.set("page", String(p.page));
  qs.set("limit", String(p.limit));

  const res = await request<PaginatedResponse<OrderListItemDto>>(`${ENDPOINTS.orders}?${qs}`, {
    signal,
  });

  return {
    items: res.data.map(mapOrderListItem),
    total: res.meta.total,
    page: res.meta.page,
    limit: res.meta.limit,
    totalPages: Math.max(1, res.meta.totalPages),
  };
}

export interface DashboardFilterParams {
  categoryId?: string;
  status?: StatusGroup | "";
}

export interface DashboardCategoryStat {
  categoryId: string;
  categoryName: string;
  count: number;
  escrowAmount: number;
}

export interface DashboardData {
  total: number;
  byStatus: Record<StatusGroup, number>;
  byStatusEscrow: Record<StatusGroup, number>;
  byCategory: DashboardCategoryStat[];
  escrowHeld: number;
  disbursedWages: number;
  activeInsurancePolicies: number;
  availableWorkersCount: number;
  totalWorkersCount: number;
  recent: Order[];
  recentLogs: (ActivityLogDto & { orderCode: string; orderTitle: string })[];
}

const emptyCounts = (): Record<StatusGroup, number> => ({
  pending: 0,
  matched: 0,
  ongoing: 0,
  done: 0,
  dispute: 0,
  cancelled: 0,
});

export async function getDashboard(
  filters: DashboardFilterParams = {},
  signal?: AbortSignal,
): Promise<DashboardData> {
  if (isPreviewMode()) return mockGetDashboard(filters);
  const qs = new URLSearchParams();
  if (filters.categoryId) qs.set("categoryId", filters.categoryId);
  if (filters.status) qs.set("status", STATUS_META[filters.status].apiValue);
  const querySuffix = qs.toString() ? `?${qs.toString()}` : "";

  const ordersQs = new URLSearchParams(qs);
  ordersQs.set("sortBy", "createdAt");
  ordersQs.set("sortOrder", "desc");
  ordersQs.set("page", "1");
  ordersQs.set("limit", "6");

  const [summaryRes, recentRes] = await Promise.all([
    request<ApiSuccessResponse<DashboardSummaryDto>>(`${ENDPOINTS.dashboard}${querySuffix}`, {
      signal,
    }),
    request<PaginatedResponse<OrderListItemDto>>(`${ENDPOINTS.orders}?${ordersQs.toString()}`, {
      signal,
    }),
  ]);

  const summary = summaryRes.data;
  const byStatus = emptyCounts();
  const byStatusEscrow = emptyCounts();

  for (const row of summary.byStatus) {
    const group = toStatusGroup(row.status);
    byStatus[group] += row.count;
    byStatusEscrow[group] += row.escrowAmount;
  }

  return {
    total: summary.totals.totalOrders,
    byStatus,
    byStatusEscrow,
    byCategory: summary.byCategory,
    escrowHeld: summary.totals.activeEscrowAmount,
    disbursedWages: summary.totals.disbursedWagesAmount,
    activeInsurancePolicies: summary.totals.activeInsurancePolicies,
    availableWorkersCount: summary.totals.availableWorkersCount,
    totalWorkersCount: summary.totals.totalWorkersCount,
    recent: recentRes.data.map(mapOrderListItem),
    recentLogs: summary.recentLogs,
  };
}

export async function listCategories(signal?: AbortSignal, activeOnly = false): Promise<Category[]> {
  if (isPreviewMode()) return activeOnly ? MOCK_CATEGORIES.filter((c) => c.isActive) : MOCK_CATEGORIES;
  const qs = activeOnly ? "?activeOnly=true" : "";
  const res = await request<ApiSuccessResponse<CategoryDto[]>>(`${ENDPOINTS.categories}${qs}`, {
    signal,
  });
  return res.data.map(mapCategory);
}

export async function listCustomers(signal?: AbortSignal): Promise<Customer[]> {
  if (isPreviewMode()) return MOCK_CUSTOMERS;
  const res = await request<ApiSuccessResponse<CustomerDto[]>>(ENDPOINTS.customers, { signal });
  return res.data.map(mapCustomer);
}

export interface NewOrderInput {
  customerId: Id;
  categoryId: Id;
  title: string;
  taskScope: string;
  locationArea: string;
  startDate: string; // "YYYY-MM-DD"
  durationDays: number;
  workerCount: number;
  actorRole?: ActorRole;
}

export async function createOrder(input: NewOrderInput): Promise<Order> {
  if (isPreviewMode()) {
    const cat = MOCK_CATEGORIES.find((c) => c.id === input.categoryId) ?? MOCK_CATEGORIES[0];
    const cust = MOCK_CUSTOMERS.find((c) => c.id === input.customerId) ?? MOCK_CUSTOMERS[0];
    if (!cust.isKycVerified) {
      throw new ApiError("Pemesan belum terverifikasi KYC (Simulasi Mode Preview).", 400, "KYC_REQUIRED");
    }
    const price = calculateOrderPricing({
      dailyRate: cat.dailyRate,
      insuranceFeePerDay: cat.insuranceFeePerDay,
      durationDays: input.durationDays,
      workersNeeded: input.workerCount,
    });
    if (cust.balance < price.escrowAmount) {
      throw new ApiError(
        `Saldo ${cust.name} (${formatRupiah(cust.balance)}) tidak cukup untuk menahan escrow ${formatRupiah(price.escrowAmount)}.`,
        400,
        "INSUFFICIENT_BALANCE",
      );
    }
    return {
      id: `ord-preview-${Date.now()}`,
      code: `BTN-2026-${Math.floor(100 + Math.random() * 900)}`,
      title: input.title.trim(),
      customerName: cust.name,
      customerType: cust.type,
      categoryId: cat.id,
      categoryName: cat.name,
      startDate: input.startDate,
      durationDays: input.durationDays,
      workerCount: input.workerCount,
      assignedWorkersCount: 0,
      address: input.locationArea.trim(),
      notes: input.taskScope.trim(),
      totalPrice: price.escrowAmount,
      status: "MENUNGGU_MITRA",
      statusGroup: "pending",
      createdAt: new Date().toISOString(),
      partnerNames: [],
    };
  }
  // Total biaya sengaja TIDAK dikirim: backend menghitung di dalam prisma.$transaction.
  const payload = {
    customerId: input.customerId,
    categoryId: input.categoryId,
    title: input.title.trim(),
    taskScope: input.taskScope.trim(),
    locationArea: input.locationArea.trim(),
    workDate: input.startDate,
    durationDays: input.durationDays,
    workersNeeded: input.workerCount,
    actorRole: input.actorRole ?? "CUSTOMER",
  };

  const res = await request<ApiSuccessResponse<OrderDetailDto>>(ENDPOINTS.orders, {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return mapOrderDetail(res.data);
}

export { calculateOrderPricing };

// ---------- Format tampilan ----------
const rupiahFmt = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});
export const formatRupiah = (n: number): string => rupiahFmt.format(Number.isFinite(n) ? n : 0);

export function formatDate(d?: string, withDay = true): string {
  if (!d) return "-";
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("id-ID", {
    weekday: withDay ? "long" : undefined,
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function timeAgo(d?: string): string {
  if (!d) return "";
  const s = Math.round((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return "baru saja";
  if (s < 3600) return `${Math.floor(s / 60)} menit lalu`;
  if (s < 86400) return `${Math.floor(s / 3600)} jam lalu`;
  return `${Math.floor(s / 86400)} hari lalu`;
}

export function categoryPhoto(name = ""): string {
  const n = name.toLowerCase();
  if (/warung|toko|umkm|operasional|pelayan|staf|bazar|laundry|kafe|kopi/.test(n)) {
    return "/visuals/doc-umkm.jpg";
  }
  if (/art|rumah|asisten|masak|bersih|cleaning|kebun|taman|angkut|pindah|kuli|panggul/.test(n)) {
    return "/visuals/doc-home.jpg";
  }
  return "/visuals/bantuin-local-work.jpg";
}

export function categoryCode(name = ""): string {
  const n = name.toLowerCase();
  if (/art|rumah|asisten|masak/.test(n)) return "CAT_01 // ART";
  if (/warung|toko|umkm|operasional|pelayan|staf|bazar|laundry/.test(n)) return "CAT_02 // UMKM";
  if (/tukang|bangun|perbaik|teknisi|ledeng|pipa|listrik|elektr/.test(n)) return "CAT_03 // TECH";
  if (/angkut|pindah|kuli|panggul/.test(n)) return "CAT_04 // LOGI";
  if (/bersih|cleaning|kebun|taman/.test(n)) return "CAT_05 // CLN";
  return "CAT_00 // GEN";
}

export function categoryEmoji(name = ""): string {
  const n = name.toLowerCase();
  if (/art|rumah|asisten|masak/.test(n)) return "ART";
  if (/warung|toko|umkm|operasional|pelayan|staf|bazar|laundry/.test(n)) return "UMKM";
  if (/tukang|bangun|perbaik|teknisi|ledeng|pipa|listrik|elektr/.test(n)) return "TECH";
  if (/angkut|pindah|kuli|panggul/.test(n)) return "LOGI";
  if (/bersih|cleaning|kebun|taman/.test(n)) return "CLN";
  return "GEN";
}
