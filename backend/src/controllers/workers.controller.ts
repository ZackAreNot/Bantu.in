import type { Request, Response } from "express";
import { z } from "zod";
import type { WorkerDto } from "@bantuin/shared";
import { profilePhoneSchema } from "../lib/profile-phone.js";
import { prisma } from "../lib/prisma.js";
import { badRequest, conflict, forbidden, notFound } from "../lib/app-error.js";
import { sendSuccess } from "../lib/response.js";
import { parseWithSchema } from "../middlewares/validate.js";

const uuidParamSchema = z.object({
  id: z.string().uuid("ID mitra tidak valid."),
});

const listWorkersQuerySchema = z.object({
  categoryId: z.string().uuid().optional(),
  availableOnly: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
});

const workerCreateSchema = z.object({
  name: z.string().trim().min(2, "Nama mitra minimal 2 karakter.").max(100),
  area: z.string().trim().min(2, "Area minimal 2 karakter.").max(100),
  phone: profilePhoneSchema,
  isKycVerified: z.boolean().optional().default(true),
  isAvailable: z.boolean().optional().default(true),
  categoryIds: z
    .array(z.string().uuid("ID kategori keahlian tidak valid."))
    .min(1, "Pilih minimal 1 kategori keahlian mitra."),
});

const workerUpdateSchema = workerCreateSchema.partial();

const WORKER_INCLUDE = {
  categories: {
    include: {
      category: {
        select: { id: true, slug: true, name: true },
      },
    },
  },
} as const;

function mapWorker(row: {
  id: string;
  name: string;
  area: string;
  phone: string;
  isKycVerified: boolean;
  isAvailable: boolean;
  completedJobsCount: number;
  walletBalance: number;
  categories: { category: { id: string; slug: string; name: string } }[];
}): WorkerDto {
  return {
    id: row.id,
    name: row.name,
    area: row.area,
    phone: row.phone,
    isKycVerified: row.isKycVerified,
    isAvailable: row.isAvailable,
    completedJobsCount: row.completedJobsCount,
    walletBalance: row.walletBalance,
    categories: row.categories.map((item) => item.category),
  };
}

export async function listWorkers(req: Request, res: Response) {
  const query = parseWithSchema(listWorkersQuerySchema, {
    categoryId: req.query.categoryId || undefined,
    availableOnly: req.query.availableOnly || undefined,
  });

  const rows = await prisma.worker.findMany({
    where: {
      ...(query.availableOnly ? { isAvailable: true, isKycVerified: true } : {}),
      ...(query.categoryId
        ? {
            categories: {
              some: { categoryId: query.categoryId },
            },
          }
        : {}),
    },
    include: WORKER_INCLUDE,
    orderBy: [{ isAvailable: "desc" }, { name: "asc" }],
  });

  return sendSuccess(res, rows.map(mapWorker));
}

export async function createWorker(req: Request, res: Response) {
  const body = parseWithSchema(workerCreateSchema, req.body);
  const uniqueCategoryIds = [...new Set(body.categoryIds)];

  const created = await prisma.$transaction(async (tx) => {
    const validCategories = await tx.category.findMany({
      where: { id: { in: uniqueCategoryIds } },
      select: { id: true },
    });

    if (validCategories.length !== uniqueCategoryIds.length) {
      throw badRequest(
        "VALIDATION_FAILED",
        "Satu atau lebih kategori keahlian tidak ditemukan.",
        { categoryIds: ["Pastikan semua kategori yang dipilih valid."] },
      );
    }

    return tx.worker.create({
      data: {
        name: body.name,
        area: body.area,
        phone: body.phone,
        isKycVerified: body.isKycVerified,
        isAvailable: body.isAvailable,
        categories: {
          create: uniqueCategoryIds.map((categoryId) => ({ categoryId })),
        },
      },
      include: WORKER_INCLUDE,
    });
  });

  return sendSuccess(res, mapWorker(created), 201);
}

export async function updateWorker(req: Request, res: Response) {
  const { id } = parseWithSchema(uuidParamSchema, req.params);
  const body = parseWithSchema(workerUpdateSchema, req.body);

  if (req.authUser && req.authUser.role !== "ADMIN") {
    if (req.authUser.role !== "WORKER" || req.authUser.workerId !== id) {
      throw forbidden("Anda hanya dapat mengubah profil mitra milik sendiri.");
    }
    delete body.isKycVerified;
  }

  const updated = await prisma.$transaction(async (tx) => {
    const existing = await tx.worker.findUnique({ where: { id } });
    if (!existing) {
      throw notFound("Data mitra pekerja tidak ditemukan.");
    }

    if (body.categoryIds !== undefined) {
      const uniqueCategoryIds = [...new Set(body.categoryIds)];
      const validCategories = await tx.category.findMany({
        where: { id: { in: uniqueCategoryIds } },
        select: { id: true },
      });

      if (validCategories.length !== uniqueCategoryIds.length) {
        throw badRequest(
          "VALIDATION_FAILED",
          "Satu atau lebih kategori keahlian tidak ditemukan.",
          { categoryIds: ["Pastikan semua kategori yang dipilih valid."] },
        );
      }

      await tx.workerCategory.deleteMany({ where: { workerId: id } });
      await tx.workerCategory.createMany({
        data: uniqueCategoryIds.map((categoryId) => ({
          workerId: id,
          categoryId,
        })),
      });
    }

    const row = await tx.worker.update({
      where: { id },
      data: {
        ...(body.name !== undefined ? { name: body.name } : {}),
        ...(body.area !== undefined ? { area: body.area } : {}),
        ...(body.phone !== undefined ? { phone: body.phone } : {}),
        ...(body.isKycVerified !== undefined ? { isKycVerified: body.isKycVerified } : {}),
        ...(body.isAvailable !== undefined ? { isAvailable: body.isAvailable } : {}),
      },
      include: WORKER_INCLUDE,
    });

    if (body.name !== undefined) {
      await tx.user.updateMany({
        where: { workerId: id },
        data: { name: body.name },
      });
    }

    return row;
  });

  return sendSuccess(res, mapWorker(updated));
}

export async function deleteWorker(req: Request, res: Response) {
  const { id } = parseWithSchema(uuidParamSchema, req.params);

  const existing = await prisma.worker.findUnique({
    where: { id },
    include: { _count: { select: { assignments: true } } },
  });
  if (!existing) {
    throw notFound("Data mitra pekerja tidak ditemukan.");
  }
  if (existing._count.assignments > 0) {
    const status = existing.isAvailable
      ? "Anda bisa mengubah ketersediaannya."
      : "Mitra ini sudah berstatus tidak tersedia.";
    throw conflict(
      "RESOURCE_IN_USE",
      `Mitra "${existing.name}" tidak dapat dihapus karena memiliki ${existing._count.assignments} riwayat penugasan. ${status}`,
    );
  }

  await prisma.worker.delete({ where: { id } });
  return sendSuccess(res, { id, deleted: true });
}
