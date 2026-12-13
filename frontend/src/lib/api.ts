import type {
  ActorRole,
  ApiErrorResponse,
  ApiSuccessResponse,
  AuthResponseDto,
  AuthUserDto,
  CategoryDto,
  CustomerDto,
  CustomerType,
  DashboardSummaryDto,
  DisputeDecision,
  ErrorCode,
  OrderDetailDto,
  OrderListItemDto,
  OrderStatus,
  PaginatedResponse,
  WorkerDto,
} from "@bantuin/shared";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.DEV ? "http://localhost:3001/api" : "/api")
).replace(/\/+$/, "");

const AUTH_TOKEN_KEY = "bantuin_auth_token";

export function getAuthToken(): string | null {
  try {
    return window.localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string) {
  try {
    window.localStorage.setItem(AUTH_TOKEN_KEY, token);
  } catch {
    // Abaikan jika storage diblokir
  }
}

export function clearAuthToken() {
  try {
    window.localStorage.removeItem(AUTH_TOKEN_KEY);
  } catch {
    // Abaikan jika storage diblokir
  }
}

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: ErrorCode;
  public readonly fieldErrors: Record<string, string[]>;

  constructor(
    status: number,
    code: ErrorCode,
    message: string,
    fieldErrors: Record<string, string[]> = {},
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

function buildQuery(params: Record<string, string | number | boolean | undefined | null>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      search.set(key, String(value));
    }
  }
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getAuthToken();
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiClientError(
      0,
      "INTERNAL_ERROR",
      "Tidak dapat terhubung ke server API Express. Pastikan backend berjalan di port 3001.",
    );
  }

  const rawText = await response.text();
  let parsed: unknown = null;
  if (rawText) {
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    const errBody = parsed as ApiErrorResponse | null;
    throw new ApiClientError(
      response.status,
      errBody?.error?.code ?? "INTERNAL_ERROR",
      errBody?.error?.message ?? `Permintaan gagal dengan status ${response.status}.`,
      errBody?.error?.fieldErrors ?? {},
    );
  }

  return parsed as T;
}

export const healthApi = {
  async check() {
    const res = await requestJson<ApiSuccessResponse<{ status: string; database: string }>>(
      "/health",
    );
    return res.data;
  },
};

export const authApi = {
  async login(payload: { email: string; password: string }) {
    const res = await requestJson<ApiSuccessResponse<AuthResponseDto>>("/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return res.data;
  },
  async register(payload: {
    role: "CUSTOMER" | "WORKER";
    name: string;
    email: string;
    password: string;
    area: string;
    phone: string;
    customerType?: CustomerType;
    categoryIds?: string[];
  }) {
    const res = await requestJson<ApiSuccessResponse<AuthResponseDto>>("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return res.data;
  },
  async me() {
    const res = await requestJson<ApiSuccessResponse<AuthUserDto>>("/auth/me");
    return res.data;
  },
};

export const categoriesApi = {
  async list(activeOnly = false) {
    const qs = buildQuery({ activeOnly: activeOnly ? "true" : undefined });
    const res = await requestJson<ApiSuccessResponse<CategoryDto[]>>(`/categories${qs}`);
    return res.data;
  },
  async create(payload: {
    name: string;
    slug?: string;
    description: string;
    dailyRate: number;
    insuranceFeePerDay: number;
    isActive?: boolean;
  }) {
    const res = await requestJson<ApiSuccessResponse<CategoryDto>>("/categories", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return res.data;
  },
  async update(
    id: string,
    payload: Partial<{
      name: string;
      slug: string;
      description: string;
      dailyRate: number;
      insuranceFeePerDay: number;
      isActive: boolean;
    }>,
  ) {
    const res = await requestJson<ApiSuccessResponse<CategoryDto>>(`/categories/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
    return res.data;
  },
  async remove(id: string) {
    const res = await requestJson<ApiSuccessResponse<{ id: string; deleted: boolean }>>(
      `/categories/${id}`,
      { method: "DELETE" },
    );
    return res.data;
  },
};

export const customersApi = {
  async list() {
    const res = await requestJson<ApiSuccessResponse<CustomerDto[]>>("/customers");
    return res.data;
  },
  async create(payload: {
    name: string;
    type: CustomerType;
    area: string;
    phone: string;
    isKycVerified?: boolean;
    walletBalance?: number;
  }) {
    const res = await requestJson<ApiSuccessResponse<CustomerDto>>("/customers", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return res.data;
  },
  async update(
    id: string,
    payload: Partial<{
      name: string;
      type: CustomerType;
      area: string;
      phone: string;
      isKycVerified: boolean;
      walletBalance: number;
    }>,
  ) {
    const res = await requestJson<ApiSuccessResponse<CustomerDto>>(`/customers/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
    return res.data;
  },
  async topUp(id: string, amount: number) {
    const res = await requestJson<ApiSuccessResponse<CustomerDto>>(`/customers/${id}/top-up`, {
      method: "POST",
      body: JSON.stringify({ amount }),
    });
    return res.data;
  },
  async remove(id: string) {
    const res = await requestJson<ApiSuccessResponse<{ id: string; deleted: boolean }>>(
      `/customers/${id}`,
      { method: "DELETE" },
    );
    return res.data;
  },
};

export const workersApi = {
  async list(params?: { categoryId?: string; availableOnly?: boolean }) {
    const qs = buildQuery({
      categoryId: params?.categoryId,
      availableOnly: params?.availableOnly ? "true" : undefined,
    });
    const res = await requestJson<ApiSuccessResponse<WorkerDto[]>>(`/workers${qs}`);
    return res.data;
  },
  async create(payload: {
    name: string;
    area: string;
    phone: string;
    isKycVerified?: boolean;
    isAvailable?: boolean;
    categoryIds: string[];
  }) {
    const res = await requestJson<ApiSuccessResponse<WorkerDto>>("/workers", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return res.data;
  },
  async update(
    id: string,
    payload: Partial<{
      name: string;
      area: string;
      phone: string;
      isKycVerified: boolean;
      isAvailable: boolean;
      categoryIds: string[];
    }>,
  ) {
    const res = await requestJson<ApiSuccessResponse<WorkerDto>>(`/workers/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
    return res.data;
  },
  async remove(id: string) {
    const res = await requestJson<ApiSuccessResponse<{ id: string; deleted: boolean }>>(
      `/workers/${id}`,
      { method: "DELETE" },
    );
    return res.data;
  },
};

export interface ListOrdersParams {
  search?: string;
  status?: OrderStatus | "";
  categoryId?: string;
  customerId?: string;
  workerId?: string;
  sortBy?: "createdAt" | "workDate" | "escrowAmount";
  sortOrder?: "asc" | "desc";
  page?: number;
  limit?: number;
}

export const ordersApi = {
  async list(params: ListOrdersParams = {}) {
    const qs = buildQuery({
      search: params.search,
      status: params.status || undefined,
      categoryId: params.categoryId || undefined,
      customerId: params.customerId || undefined,
      workerId: params.workerId || undefined,
      sortBy: params.sortBy,
      sortOrder: params.sortOrder,
      page: params.page,
      limit: params.limit,
    });
    return requestJson<PaginatedResponse<OrderListItemDto>>(`/orders${qs}`);
  },
  async getById(id: string) {
    const res = await requestJson<ApiSuccessResponse<OrderDetailDto>>(`/orders/${id}`);
    return res.data;
  },
  async create(payload: {
    customerId: string;
    categoryId: string;
    title: string;
    taskScope: string;
    locationArea: string;
    workDate: string;
    durationDays: number;
    workersNeeded: number;
    actorRole?: ActorRole;
  }) {
    const res = await requestJson<ApiSuccessResponse<OrderDetailDto>>("/orders", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return res.data;
  },
  async updateInfo(
    id: string,
    payload: {
      title: string;
      taskScope: string;
      locationArea: string;
      workDate: string;
      actorRole?: ActorRole;
    },
  ) {
    const res = await requestJson<ApiSuccessResponse<OrderDetailDto>>(`/orders/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
    return res.data;
  },
  async assign(id: string, payload: { workerId: string; actorRole?: ActorRole }) {
    const res = await requestJson<ApiSuccessResponse<OrderDetailDto>>(`/orders/${id}/assign`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return res.data;
  },
  async checkIn(id: string, payload: { actorRole?: ActorRole; note?: string } = {}) {
    const res = await requestJson<ApiSuccessResponse<OrderDetailDto>>(`/orders/${id}/check-in`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return res.data;
  },
  async complete(id: string, payload: { actorRole?: ActorRole; note?: string } = {}) {
    const res = await requestJson<ApiSuccessResponse<OrderDetailDto>>(`/orders/${id}/complete`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return res.data;
  },
  async cancel(id: string, payload: { reason: string; actorRole?: ActorRole }) {
    const res = await requestJson<ApiSuccessResponse<OrderDetailDto>>(`/orders/${id}/cancel`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return res.data;
  },
  async reportSos(id: string, payload: { reason: string; actorRole?: ActorRole }) {
    const res = await requestJson<ApiSuccessResponse<OrderDetailDto>>(`/orders/${id}/report-sos`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return res.data;
  },
  async resolveDispute(
    id: string,
    payload: { decision: DisputeDecision; note: string; actorRole?: ActorRole },
  ) {
    const res = await requestJson<ApiSuccessResponse<OrderDetailDto>>(
      `/orders/${id}/resolve-dispute`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
    );
    return res.data;
  },
};

export const dashboardApi = {
  async getSummary(params?: { categoryId?: string; status?: OrderStatus | "" }) {
    const qs = buildQuery({
      categoryId: params?.categoryId || undefined,
      status: params?.status || undefined,
    });
    const res = await requestJson<ApiSuccessResponse<DashboardSummaryDto>>(
      `/dashboard/summary${qs}`,
    );
    return res.data;
  },
};
