import type { ErrorCode } from "@bantuin/shared";

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: ErrorCode;
  public readonly fieldErrors?: Record<string, string[]>;

  constructor(
    statusCode: number,
    code: ErrorCode,
    message: string,
    fieldErrors?: Record<string, string[]>,
  ) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

export function badRequest(
  code: ErrorCode,
  message: string,
  fieldErrors?: Record<string, string[]>,
) {
  return new AppError(400, code, message, fieldErrors);
}

export function notFound(message: string) {
  return new AppError(404, "NOT_FOUND", message);
}

export function conflict(code: ErrorCode, message: string) {
  return new AppError(409, code, message);
}

export function unauthorized(message = "Sesi login diperlukan untuk mengakses halaman atau aksi ini.") {
  return new AppError(401, "UNAUTHORIZED", message);
}

export function forbidden(message = "Akun Anda tidak memiliki izin untuk melakukan aksi ini.") {
  return new AppError(403, "FORBIDDEN", message);
}
