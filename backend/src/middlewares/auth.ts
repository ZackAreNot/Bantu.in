import type { NextFunction, Request, Response } from "express";
import type { AuthUserDto, UserRole } from "@bantuin/shared";
import { AUTH_USER_INCLUDE, canUseAccount, serializeAuthUser, verifyAuthToken } from "../lib/auth.js";
import { forbidden, unauthorized } from "../lib/app-error.js";
import { prisma } from "../lib/prisma.js";

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthUserDto;
    }
  }
}

export async function attachAuthUser(req: Request, _res: Response, next: NextFunction) {
  const header = req.header("authorization");
  if (!header || !header.startsWith("Bearer ")) {
    next();
    return;
  }

  const token = header.slice(7).trim();
  if (!token) {
    next();
    return;
  }

  const payload = verifyAuthToken(token);
  if (!payload || !canUseAccount(payload.sub)) {
    next();
    return;
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      include: AUTH_USER_INCLUDE,
    });
    if (user) {
      req.authUser = serializeAuthUser(user);
    }
    next();
  } catch (err) {
    // Teruskan gangguan koneksi DB (misal Neon cold-start) ke errorHandler (500),
    // agar tidak salah dianggap 401 UNAUTHORIZED dan me-logout user.
    next(err);
  }
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  if (!req.authUser) {
    next(unauthorized("Sesi login tidak valid atau telah berakhir. Silakan masuk kembali."));
    return;
  }
  next();
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.authUser) {
      next(unauthorized());
      return;
    }
    if (!roles.includes(req.authUser.role)) {
      next(forbidden());
      return;
    }
    next();
  };
}
