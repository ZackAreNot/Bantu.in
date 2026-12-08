import type { Response } from "express";
import type { ApiSuccessResponse, PaginatedResponse } from "@bantuin/shared";

export function sendSuccess<T>(res: Response, data: T, statusCode = 200) {
  const payload: ApiSuccessResponse<T> = {
    data,
    meta: {
      timestamp: new Date().toISOString(),
    },
  };
  return res.status(statusCode).json(payload);
}

export function sendPaginated<T>(
  res: Response,
  data: T[],
  pagination: { page: number; limit: number; total: number },
) {
  const totalPages = Math.max(1, Math.ceil(pagination.total / pagination.limit));
  const payload: PaginatedResponse<T> = {
    data,
    meta: {
      page: pagination.page,
      limit: pagination.limit,
      total: pagination.total,
      totalPages,
      timestamp: new Date().toISOString(),
    },
  };
  return res.status(200).json(payload);
}
