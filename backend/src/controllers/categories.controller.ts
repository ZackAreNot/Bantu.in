import type { Request, Response } from "express";
import { z } from "zod";
import type { CategoryDto } from "@bantuin/shared";
import { prisma } from "../lib/prisma.js";
import { conflict, notFound } from "../lib/app-error.js";
import { sendSuccess } from "../lib/response.js";
import { parseWithSchema } from "../middlewares/validate.js";

const uuidParamSchema = z.object({
  id: z.string().uuid("ID kategori tidak valid."),
});

const categoryBodySchema = z.object({
  name: z.string().trim().min(2, "Nama kategori minimal 2 karakter.").max(80),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, "Slug hanya boleh huruf kecil, angka, dan tanda hubung.")
    .optional(),
  description: z.string().trim().min(5, "Deskripsi minimal 5 karakter.").max(300),
  dailyRate: z.coerce
    .number()
    .int("Tarif harian harus bilangan bulat Rupiah.")
    .min(10000, "Tarif harian minimal Rp 10.000."),
  insuranceFeePerDay: z.coerce
    .number()
    .int("Premi asuransi harus bilangan bulat Rupiah.")
    .min(0, "Premi asuransi tidak boleh negatif."),
  isActive: z.boolean().optional().default(true),
});

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function mapCategory(row: {
  id: string;
  slug: string;
  name: string;
  description: string;
  dailyRate: number;
  insuranceFeePerDay: number;
  isActive: boolean;
  _count?: { workers: number; orders: number };
}): CategoryDto {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    dailyRate: row.dailyRate,
    insuranceFeePerDay: row.insuranceFeePerDay,
    isActive: row.isActive,
    ...(row._count
      ? { workerCount: row._count.workers, orderCount: row._count.orders }
      : {}),
  };
}

export async function listCategories(req: Request, res: Response) {
  const activeOnly = req.query.activeOnly === "true";

  const rows = await prisma.category.findMany({
    where: activeOnly ? { isActive: true } : undefined,
    orderBy: { name: "asc" },
    include: {
      _count: {
        select: { workers: true, orders: true },
      },
    },
  });

  return sendSuccess(res, rows.map(mapCategory));
}

export async function createCategory(req: Request, res: Response) {
  const body = parseWithSchema(categoryBodySchema, req.body);
  const slug = body.slug || toSlug(body.name);

  const created = await prisma.category.create({
    data: {
      name: body.name,
      slug,
      description: body.description,
      dailyRate: body.dailyRate,
      insuranceFeePerDay: body.insuranceFeePerDay,
      isActive: body.isActive,
    },
    include: {
      _count: { select: { workers: true, orders: true } },
    },
  });

  return sendSuccess(res, mapCategory(created), 201);
}

export async function updateCategory(req: Request, res: Response) {
  const { id } = parseWithSchema(uuidParamSchema, req.params);
  const body = parseWithSchema(categoryBodySchema.partial(), req.body);

  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) {
    throw notFound("Kategori tidak ditemukan.");
  }

  const updated = await prisma.category.update({
    where: { id },
    data: {
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.slug !== undefined ? { slug: body.slug } : {}),
      ...(body.description !== undefined ? { description: body.description } : {}),
      ...(body.dailyRate !== undefined ? { dailyRate: body.dailyRate } : {}),
      ...(body.insuranceFeePerDay !== undefined
        ? { insuranceFeePerDay: body.insuranceFeePerDay }
        : {}),
      ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
    },
    include: {
      _count: { select: { workers: true, orders: true } },
    },
  });

  return sendSuccess(res, mapCategory(updated));
}

export async function deleteCategory(req: Request, res: Response) {
  const { id } = parseWithSchema(uuidParamSchema, req.params);

  const existing = await prisma.category.findUnique({
    where: { id },
    include: { _count: { select: { orders: true } } },
  });
  if (!existing) {
    throw notFound("Kategori tidak ditemukan.");
  }
  if (existing._count.orders > 0) {
    const status = existing.isActive ? "Kategori ini bisa dinonaktifkan." : "Kategori ini sudah nonaktif.";
    throw conflict(
      "RESOURCE_IN_USE",
      `Kategori "${existing.name}" tidak dapat dihapus karena tercatat pada ${existing._count.orders} pesanan. ${status}`,
    );
  }

  await prisma.category.delete({ where: { id } });
  return sendSuccess(res, { id, deleted: true });
}
