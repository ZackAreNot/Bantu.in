import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import type { AuthUserDto, CustomerType, UserRole } from "@bantuin/shared";
import { env } from "./env.js";

const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 hari

export function canUseAccount(userId: string): boolean {
  // Akun fixture memiliki ID deterministik agar login percobaan tetap tersedia di lokal.
  return !env.production || !userId.startsWith("44444444-4444-4444-8444-444444444");
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const derived = scryptSync(password, salt, 64);
  const storedKey = Buffer.from(keyHex, "hex");
  if (derived.length !== storedKey.length) return false;
  return timingSafeEqual(derived, storedKey);
}

interface AuthTokenPayload {
  sub: string;
  role: UserRole;
  iat: number;
  exp: number;
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function base64UrlDecode(input: string): string {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  return Buffer.from(padded, "base64").toString("utf8");
}

function signSegment(data: string): string {
  return base64UrlEncode(createHmac("sha256", env.authSecret).update(data).digest());
}

export function signAuthToken(userId: string, role: UserRole): string {
  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = base64UrlEncode(
    JSON.stringify({
      sub: userId,
      role,
      iat: now,
      exp: now + TOKEN_TTL_SECONDS,
    } satisfies AuthTokenPayload),
  );
  const signature = signSegment(`${header}.${payload}`);
  return `${header}.${payload}.${signature}`;
}

export function verifyAuthToken(token: string): AuthTokenPayload | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [header, payload, signature] = parts;
  if (!header || !payload || !signature) return null;

  const expectedSignature = signSegment(`${header}.${payload}`);
  const sigBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expectedSignature);
  if (sigBuf.length !== expectedBuf.length || !timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(base64UrlDecode(payload)) as Partial<AuthTokenPayload>;
    if (
      typeof parsed.sub !== "string" ||
      typeof parsed.exp !== "number" ||
      (parsed.role !== "CUSTOMER" && parsed.role !== "WORKER" && parsed.role !== "ADMIN")
    ) {
      return null;
    }
    if (parsed.exp <= Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed as AuthTokenPayload;
  } catch {
    return null;
  }
}

export const AUTH_USER_INCLUDE = {
  customer: true,
  worker: {
    include: {
      categories: {
        include: {
          category: {
            select: { id: true, slug: true, name: true },
          },
        },
      },
    },
  },
} as const;

type PrismaUserWithRelations = {
  id: string;
  email: string;
  name: string;
  role: string;
  customerId: string | null;
  workerId: string | null;
  customer: {
    id: string;
    name: string;
    type: string;
    area: string;
    phone: string;
    isKycVerified: boolean;
    walletBalance: number;
  } | null;
  worker: {
    id: string;
    name: string;
    area: string;
    phone: string;
    isKycVerified: boolean;
    isAvailable: boolean;
    completedJobsCount: number;
    walletBalance: number;
    categories: {
      category: {
        id: string;
        slug: string;
        name: string;
      };
    }[];
  } | null;
};

export function serializeAuthUser(user: PrismaUserWithRelations): AuthUserDto {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role as UserRole,
    customerId: user.customerId,
    workerId: user.workerId,
    customer: user.customer
      ? {
          id: user.customer.id,
          name: user.customer.name,
          type: user.customer.type as CustomerType,
          area: user.customer.area,
          phone: user.customer.phone,
          isKycVerified: user.customer.isKycVerified,
          walletBalance: user.customer.walletBalance,
        }
      : null,
    worker: user.worker
      ? {
          id: user.worker.id,
          name: user.worker.name,
          area: user.worker.area,
          phone: user.worker.phone,
          isKycVerified: user.worker.isKycVerified,
          isAvailable: user.worker.isAvailable,
          completedJobsCount: user.worker.completedJobsCount,
          walletBalance: user.worker.walletBalance,
          categories: user.worker.categories.map((wc) => wc.category),
        }
      : null,
  };
}
