import type { Request, Response } from "express";
import { z } from "zod";
import { CUSTOMER_TYPES, type AuthResponseDto } from "@bantuin/shared";
import {
  AUTH_USER_INCLUDE,
  canUseAccount,
  hashPassword,
  serializeAuthUser,
  signAuthToken,
  verifyPassword,
} from "../lib/auth.js";
import { AppError, badRequest, conflict, unauthorized } from "../lib/app-error.js";
import { profilePhoneSchema } from "../lib/profile-phone.js";
import { prisma } from "../lib/prisma.js";
import { sendSuccess } from "../lib/response.js";
import { parseWithSchema } from "../middlewares/validate.js";

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Masukkan alamat email yang valid."),
  password: z.string().min(1, "Kata sandi wajib diisi.").max(128),
});

const registerSchema = z
  .object({
    role: z.enum(["CUSTOMER", "WORKER"], {
      errorMap: () => ({ message: "Pilih peran Pencari Jasa atau Mitra Pekerja." }),
    }),
    name: z.string().trim().min(2, "Nama lengkap minimal 2 karakter.").max(100),
    email: z.string().trim().toLowerCase().email("Masukkan alamat email yang valid.").max(120),
    password: z.string().min(6, "Kata sandi minimal 6 karakter.").max(128),
    area: z.string().trim().min(2, "Area lokasi minimal 2 karakter.").max(100),
    phone: profilePhoneSchema,
    customerType: z.enum(CUSTOMER_TYPES).optional().default("INDIVIDUAL"),
    categoryIds: z.array(z.string().uuid("Kategori keahlian tidak valid.")).optional().default([]),
  })
  .superRefine((data, ctx) => {
    if (data.role === "WORKER" && data.categoryIds.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["categoryIds"],
        message: "Pilih minimal 1 kategori keahlian untuk mendaftar sebagai Mitra Pekerja.",
      });
    }
  });

const updateMeSchema = z.object({
  name: z.string().trim().min(2, "Nama lengkap minimal 2 karakter.").max(100),
});

export async function loginHandler(req: Request, res: Response) {
  const body = parseWithSchema(loginSchema, req.body);

  const user = await prisma.user.findUnique({
    where: { email: body.email },
    include: AUTH_USER_INCLUDE,
  });

  if (!user || !canUseAccount(user.id) || !verifyPassword(body.password, user.passwordHash)) {
    throw new AppError(
      401,
      "INVALID_CREDENTIALS",
      "Email atau kata sandi tidak sesuai. Periksa kembali akun Anda.",
    );
  }

  const serialized = serializeAuthUser(user);
  const token = signAuthToken(serialized.id, serialized.role);

  return sendSuccess<AuthResponseDto>(res, {
    token,
    user: serialized,
  });
}

export async function registerHandler(req: Request, res: Response) {
  const body = parseWithSchema(registerSchema, req.body);

  const existing = await prisma.user.findUnique({
    where: { email: body.email },
    select: { id: true },
  });
  if (existing) {
    throw conflict("EMAIL_ALREADY_EXISTS", "Email ini sudah terdaftar. Silakan masuk dengan akun Anda.");
  }

  const passwordHash = hashPassword(body.password);

  const created = await prisma.$transaction(async (tx) => {
    if (body.role === "CUSTOMER") {
      const customer = await tx.customer.create({
        data: {
          name: body.name,
          type: body.customerType,
          area: body.area,
          phone: body.phone,
          isKycVerified: true,
          walletBalance: 1000000, // Saldo demo awal Rp 1.000.000 agar langsung bisa uji pemesanan
        },
      });

      return tx.user.create({
        data: {
          email: body.email,
          passwordHash,
          name: body.name,
          role: "CUSTOMER",
          customerId: customer.id,
        },
        include: AUTH_USER_INCLUDE,
      });
    }

    const uniqueCategoryIds = [...new Set(body.categoryIds)];
    const validCategories = await tx.category.findMany({
      where: { id: { in: uniqueCategoryIds }, isActive: true },
      select: { id: true },
    });

    if (validCategories.length !== uniqueCategoryIds.length) {
      throw badRequest(
        "VALIDATION_FAILED",
        "Satu atau lebih kategori keahlian tidak ditemukan atau nonaktif.",
        { categoryIds: ["Pilih kategori keahlian aktif yang tersedia."] },
      );
    }

    const worker = await tx.worker.create({
      data: {
        name: body.name,
        area: body.area,
        phone: body.phone,
        isKycVerified: true,
        isAvailable: true,
        categories: {
          create: uniqueCategoryIds.map((categoryId) => ({ categoryId })),
        },
      },
    });

    return tx.user.create({
      data: {
        email: body.email,
        passwordHash,
        name: body.name,
        role: "WORKER",
        workerId: worker.id,
      },
      include: AUTH_USER_INCLUDE,
    });
  });

  const serialized = serializeAuthUser(created);
  const token = signAuthToken(serialized.id, serialized.role);

  return sendSuccess<AuthResponseDto>(
    res,
    {
      token,
      user: serialized,
    },
    201,
  );
}

export async function meHandler(req: Request, res: Response) {
  if (!req.authUser) {
    throw unauthorized();
  }
  return sendSuccess(res, req.authUser);
}

export async function updateMeHandler(req: Request, res: Response) {
  if (!req.authUser) {
    throw unauthorized();
  }
  const authUser = req.authUser;
  const body = parseWithSchema(updateMeSchema, req.body);

  const updated = await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: authUser.id },
      data: { name: body.name },
    });

    if (authUser.customerId) {
      await tx.customer.update({
        where: { id: authUser.customerId },
        data: { name: body.name },
      });
    }

    if (authUser.workerId) {
      await tx.worker.update({
        where: { id: authUser.workerId },
        data: { name: body.name },
      });
    }

    return tx.user.findUniqueOrThrow({
      where: { id: authUser.id },
      include: AUTH_USER_INCLUDE,
    });
  });

  return sendSuccess(res, serializeAuthUser(updated));
}
