/**
 * Single Source of Truth untuk kontrak domain, status, DTO, error code,
 * dan perhitungan biaya antara backend Express dan frontend React bantu.in.
 *
 * ATURAN: File ini harus tetap TypeScript murni tanpa dependency eksternal.
 */

export const ORDER_STATUSES = [
  "MENUNGGU_MITRA",
  "TERKONFIRMASI",
  "BERLANGSUNG",
  "SELESAI",
  "SENGKETA",
  "DIBATALKAN",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  MENUNGGU_MITRA: "Menunggu Mitra",
  TERKONFIRMASI: "Terkonfirmasi",
  BERLANGSUNG: "Berlangsung",
  SELESAI: "Selesai",
  SENGKETA: "Sengketa (SOS)",
  DIBATALKAN: "Dibatalkan",
};

/**
 * Peta transisi status legal (State Machine).
 * Digunakan oleh backend/src/domain/lifecycle.ts dan panel aksi UI frontend.
 */
export const ORDER_TRANSITIONS: Readonly<Record<OrderStatus, readonly OrderStatus[]>> = {
  MENUNGGU_MITRA: ["TERKONFIRMASI", "DIBATALKAN"],
  TERKONFIRMASI: ["BERLANGSUNG", "DIBATALKAN"],
  BERLANGSUNG: ["SELESAI", "SENGKETA"],
  SENGKETA: ["SELESAI", "DIBATALKAN"],
  SELESAI: [],
  DIBATALKAN: [],
};

export const ASSIGNMENT_STATUSES = [
  "ASSIGNED",
  "CHECKED_IN",
  "CHECKED_OUT",
  "CANCELLED",
] as const;

export type AssignmentStatus = (typeof ASSIGNMENT_STATUSES)[number];

export const CUSTOMER_TYPES = ["INDIVIDUAL", "UMKM"] as const;
export type CustomerType = (typeof CUSTOMER_TYPES)[number];

export const USER_ROLES = ["CUSTOMER", "WORKER", "ADMIN"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  CUSTOMER: "Pencari Jasa",
  WORKER: "Mitra Pekerja",
  ADMIN: "Admin / Mediator",
};

export const ACTOR_ROLES = ["CUSTOMER", "WORKER", "ADMIN", "SYSTEM"] as const;
export type ActorRole = (typeof ACTOR_ROLES)[number];

export const DISPUTE_DECISIONS = ["RELEASE_TO_WORKERS", "REFUND_CUSTOMER"] as const;
export type DisputeDecision = (typeof DISPUTE_DECISIONS)[number];

export const ORDER_ACTIONS = [
  "ASSIGN",
  "CHECK_IN",
  "COMPLETE",
  "CANCEL",
  "REPORT_SOS",
  "RESOLVE_DISPUTE",
] as const;

export type OrderAction = (typeof ORDER_ACTIONS)[number];

export const ALLOWED_ACTIONS_BY_STATUS: Readonly<Record<OrderStatus, readonly OrderAction[]>> = {
  MENUNGGU_MITRA: ["ASSIGN", "CANCEL"],
  TERKONFIRMASI: ["CHECK_IN", "CANCEL"],
  BERLANGSUNG: ["COMPLETE", "REPORT_SOS"],
  SENGKETA: ["RESOLVE_DISPUTE"],
  SELESAI: [],
  DIBATALKAN: [],
};

export const ERROR_CODES = [
  "VALIDATION_FAILED",
  "UNAUTHORIZED",
  "FORBIDDEN",
  "INVALID_CREDENTIALS",
  "EMAIL_ALREADY_EXISTS",
  "PHONE_ALREADY_EXISTS",
  "KYC_REQUIRED",
  "INSUFFICIENT_BALANCE",
  "SKILL_MISMATCH",
  "NOT_FOUND",
  "INVALID_STATE_TRANSITION",
  "WORKER_UNAVAILABLE",
  "QUOTA_FULL",
  "DUPLICATE_ASSIGNMENT",
  "RESOURCE_IN_USE",
  "INTERNAL_ERROR",
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

export interface ApiMeta {
  timestamp: string;
}

export interface PaginationMeta extends ApiMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiSuccessResponse<T> {
  data: T;
  meta: ApiMeta;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface ApiErrorResponse {
  error: {
    code: ErrorCode;
    message: string;
    fieldErrors?: Record<string, string[]>;
  };
  meta: ApiMeta;
}

export const MIN_ORDER_DAILY_RATE = 20000;
export const MAX_ORDER_DAILY_RATE = 5000000;

export interface CategoryDto {
  id: string;
  slug: string;
  name: string;
  description: string;
  insuranceFeePerDay: number;
  isActive: boolean;
  workerCount?: number;
  orderCount?: number;
}

export interface CustomerDto {
  id: string;
  name: string;
  type: CustomerType;
  area: string;
  phone: string;
  isKycVerified: boolean;
  walletBalance: number;
}

export interface WorkerDto {
  id: string;
  name: string;
  area: string;
  phone: string;
  isKycVerified: boolean;
  isAvailable: boolean;
  completedJobsCount: number;
  walletBalance: number;
  categories: Pick<CategoryDto, "id" | "slug" | "name">[];
}

export interface AuthUserDto {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  customerId: string | null;
  workerId: string | null;
  customer: CustomerDto | null;
  worker: WorkerDto | null;
}

export interface AuthResponseDto {
  token: string;
  user: AuthUserDto;
}

export interface OrderAssignmentDto {
  id: string;
  orderId: string;
  workerId: string;
  status: AssignmentStatus;
  insurancePolicyCode: string | null;
  insuranceActive: boolean;
  checkedInAt: string | null;
  checkedOutAt: string | null;
  payoutAmount: number;
  worker: Pick<WorkerDto, "id" | "name" | "area" | "phone" | "isKycVerified" | "completedJobsCount">;
}

export interface ActivityLogDto {
  id: string;
  orderId: string;
  action: string;
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus | null;
  actorRole: ActorRole;
  note: string;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface OrderListItemDto {
  id: string;
  orderCode: string;
  title: string;
  taskScope: string;
  locationArea: string;
  workDate: string;
  durationDays: number;
  workersNeeded: number;
  assignedWorkersCount: number;
  dailyRateSnapshot: number;
  escrowAmount: number;
  status: OrderStatus;
  createdAt: string;
  customer: Pick<CustomerDto, "id" | "name" | "type" | "area">;
  category: Pick<CategoryDto, "id" | "name">;
}

export interface OrderDetailDto extends OrderListItemDto {
  insuranceFeeSnapshot: number;
  wageSubtotal: number;
  insuranceTotal: number;
  cancelCompensation: number;
  disputeReason: string | null;
  updatedAt: string;
  assignments: OrderAssignmentDto[];
  activityLogs: ActivityLogDto[];
  allowedActions: readonly OrderAction[];
}

export interface DashboardSummaryDto {
  totals: {
    totalOrders: number;
    activeEscrowAmount: number;
    disbursedWagesAmount: number;
    activeInsurancePolicies: number;
    availableWorkersCount: number;
    totalWorkersCount: number;
  };
  byStatus: {
    status: OrderStatus;
    count: number;
    escrowAmount: number;
  }[];
  byCategory: {
    categoryId: string;
    categoryName: string;
    count: number;
    escrowAmount: number;
  }[];
  recentLogs: (ActivityLogDto & { orderCode: string; orderTitle: string })[];
}

/**
 * Rumus integer Rupiah yang digunakan seragam oleh backend transaksi & live preview frontend.
 */
export function calculateOrderPricing(params: {
  dailyRate: number;
  insuranceFeePerDay: number;
  durationDays: number;
  workersNeeded: number;
}) {
  const wageSubtotal = params.dailyRate * params.durationDays * params.workersNeeded;
  const insuranceTotal = params.insuranceFeePerDay * params.durationDays * params.workersNeeded;
  const escrowAmount = wageSubtotal + insuranceTotal;
  const payoutPerWorker = params.dailyRate * params.durationDays;

  return {
    wageSubtotal,
    insuranceTotal,
    escrowAmount,
    payoutPerWorker,
  };
}

/**
 * Kompensasi pembatalan sepihak di status TERKONFIRMASI:
 * 20% dari 1 hari upah harian pesanan per mitra yang sudah ditugaskan.
 */
export function calculateCancelCompensation(params: {
  status: OrderStatus;
  dailyRateSnapshot: number;
  escrowAmount: number;
  assignedWorkersCount: number;
}) {
  if (params.status !== "TERKONFIRMASI" || params.assignedWorkersCount <= 0) {
    return {
      compensationPerWorker: 0,
      totalCompensation: 0,
      refundToCustomer: params.escrowAmount,
    };
  }

  const compensationPerWorker = Math.floor((params.dailyRateSnapshot * 20) / 100);
  const totalCompensation = compensationPerWorker * params.assignedWorkersCount;
  const refundToCustomer = params.escrowAmount - totalCompensation;

  return {
    compensationPerWorker,
    totalCompensation,
    refundToCustomer,
  };
}


export const MOBILE_PHONE_ERROR = "Masukkan nomor HP Indonesia yang valid, misalnya 081234567890.";
export const PAST_WORK_DATE_ERROR = "Tanggal mulai kerja harus hari ini atau setelahnya.";

export function normalizeMobilePhone(value: string): string | null {
  const compact = value.replace(/[\s().-]/g, "");
  const match = /^(?:\+?62|0)(8[0-9]{8,11})$/.exec(compact);
  return match ? "0" + match[1] : null;
}

const jakartaCalendar = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function getJakartaDate(date = new Date()): string {
  const parts = jakartaCalendar.formatToParts(date);
  return ["year", "month", "day"].map((type) => parts.find((part) => part.type === type)?.value).join("-");
}
