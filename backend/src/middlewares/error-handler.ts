import type { NextFunction, Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { MOBILE_PHONE_ERROR, type ApiErrorResponse, type ErrorCode } from "@bantuin/shared";
import { AppError } from "../lib/app-error.js";
import { formatZodFieldErrors } from "./validate.js";

function sendError(
  res: Response,
  statusCode: number,
  code: ErrorCode,
  message: string,
  fieldErrors?: Record<string, string[]>,
) {
  const payload: ApiErrorResponse = {
    error: {
      code,
      message,
      ...(fieldErrors && Object.keys(fieldErrors).length > 0 ? { fieldErrors } : {}),
    },
    meta: {
      timestamp: new Date().toISOString(),
    },
  };
  return res.status(statusCode).json(payload);
}

export function notFoundHandler(_req: Request, res: Response) {
  return sendError(res, 404, "NOT_FOUND", "Endpoint API tidak ditemukan.");
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  if (err instanceof AppError) {
    return sendError(res, err.statusCode, err.code, err.message, err.fieldErrors);
  }

  if (err instanceof ZodError) {
    return sendError(
      res,
      400,
      "VALIDATION_FAILED",
      "Input tidak valid. Periksa kembali data yang dikirim.",
      formatZodFieldErrors(err),
    );
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      const target = Array.isArray(err.meta?.target) ? err.meta.target.join(",") : String(err.meta?.target ?? "");
      if (target.includes("phone") || err.message.includes("profile_phone_unique")) {
        const message = "Nomor HP atau WhatsApp ini sudah terdaftar.";
        return sendError(res, 409, "PHONE_ALREADY_EXISTS", message, { phone: [message] });
      }
      if (target.includes("email")) {
        return sendError(res, 409, "EMAIL_ALREADY_EXISTS", "Email ini sudah terdaftar.");
      }
      if (target.includes("orderId") && target.includes("workerId")) {
        return sendError(
          res,
          409,
          "DUPLICATE_ASSIGNMENT",
          "Mitra ini sudah ditugaskan pada pesanan yang sama.",
        );
      }
      return sendError(
        res,
        409,
        "RESOURCE_IN_USE",
        "Data dengan nilai unik yang sama sudah terdaftar.",
      );
    }

    if (err.code === "P2003") {
      return sendError(
        res,
        409,
        "RESOURCE_IN_USE",
        "Data tidak dapat dihapus karena masih digunakan oleh pesanan terkait.",
      );
    }

    if (err.code === "P2025") {
      return sendError(res, 404, "NOT_FOUND", "Data yang diminta tidak ditemukan.");
    }
  }

  if (
    (err instanceof Prisma.PrismaClientKnownRequestError ||
      err instanceof Prisma.PrismaClientUnknownRequestError) &&
    err.message.includes("profile_phone_format")
  ) {
    return sendError(res, 400, "VALIDATION_FAILED", MOBILE_PHONE_ERROR, {
      phone: [MOBILE_PHONE_ERROR],
    });
  }

  if (
    err instanceof Prisma.PrismaClientUnknownRequestError &&
    (err.message.includes('code: "23001"') ||
      err.message.includes("violates RESTRICT setting of foreign key constraint"))
  ) {
    return sendError(
      res,
      409,
      "RESOURCE_IN_USE",
      "Data tidak dapat dihapus karena masih digunakan oleh pesanan terkait.",
    );
  }

  if (err instanceof SyntaxError && "body" in err) {
    return sendError(res, 400, "VALIDATION_FAILED", "Format JSON request tidak valid.");
  }

  console.error("[bantu.in API error]", err);
  return sendError(
    res,
    500,
    "INTERNAL_ERROR",
    "Terjadi kesalahan internal pada server. Silakan coba lagi.",
  );
}
