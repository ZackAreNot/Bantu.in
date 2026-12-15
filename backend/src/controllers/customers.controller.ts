import type { Request, Response } from "express";
import { z } from "zod";
import { CUSTOMER_TYPES, type CustomerDto } from "@bantuin/shared";
import { profilePhoneSchema } from "../lib/profile-phone.js";
import { prisma } from "../lib/prisma.js";
import { conflict, forbidden, notFound } from "../lib/app-error.js";
import { sendSuccess } from "../lib/response.js";
import { parseWithSchema } from "../middlewares/validate.js";

const uuidParamSchema = z.object({
  id: z.string().uuid("ID pemesan tidak valid."),
});

const customerCreateSchema = z.object({
  name: z.string().trim().min(2, "Nama pemesan minimal 2 karakter.").max(100),
  type: z.enum(CUSTOMER_TYPES),
  area: z.string().trim().min(2, "Area minimal 2 karakter.").max(100),
  phone: profilePhoneSchema,
  isKycVerified: z.boolean().optional().default(true),
  walletBalance: z.coerce
    .number()
    .int("Saldo dompet harus bilangan bulat Rupiah.")
    .min(0, "Saldo awal tidak boleh negatif.")
    .optional()
    .default(500000),
});

const customerUpdateSchema = customerCreateSchema.partial();

const topUpSchema = z.object({
  amount: z.coerce
    .number()
    .int("Nominal top-up harus bilangan bulat Rupiah.")
    .min(10000, "Minimal top-up Rp 10.000.")
    .max(50000000, "Maksimal top-up Rp 50.000.000 per transaksi."),
});

function mapCustomer(row: {
  id: string;
  name: string;
  type: "INDIVIDUAL" | "UMKM";
  area: string;
  phone: string;
  isKycVerified: boolean;
  walletBalance: number;
}): CustomerDto {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    area: row.area,
    phone: row.phone,
    isKycVerified: row.isKycVerified,
    walletBalance: row.walletBalance,
  };
}

export async function listCustomers(_req: Request, res: Response) {
  const rows = await prisma.customer.findMany({
    orderBy: { name: "asc" },
  });
  return sendSuccess(res, rows.map(mapCustomer));
}

export async function createCustomer(req: Request, res: Response) {
  const body = parseWithSchema(customerCreateSchema, req.body);

  const created = await prisma.customer.create({
    data: body,
  });

  return sendSuccess(res, mapCustomer(created), 201);
}

export async function updateCustomer(req: Request, res: Response) {
  const { id } = parseWithSchema(uuidParamSchema, req.params);
  const body = parseWithSchema(customerUpdateSchema, req.body);

  if (req.authUser && req.authUser.role !== "ADMIN") {
    if (req.authUser.role !== "CUSTOMER" || req.authUser.customerId !== id) {
      throw forbidden("Anda hanya dapat mengubah profil pencari jasa milik sendiri.");
    }
    delete body.isKycVerified;
    delete body.walletBalance;
  }

  const updated = await prisma.$transaction(async (tx) => {
    const existing = await tx.customer.findUnique({ where: { id } });
    if (!existing) {
      throw notFound("Data pencari jasa tidak ditemukan.");
    }

    const row = await tx.customer.update({
      where: { id },
      data: body,
    });

    if (body.name !== undefined) {
      await tx.user.updateMany({
        where: { customerId: id },
        data: { name: body.name },
      });
    }

    return row;
  });

  return sendSuccess(res, mapCustomer(updated));
}

export async function topUpCustomerWallet(req: Request, res: Response) {
  const { id } = parseWithSchema(uuidParamSchema, req.params);
  const { amount } = parseWithSchema(topUpSchema, req.body);

  if (req.authUser && req.authUser.role !== "ADMIN") {
    if (req.authUser.role !== "CUSTOMER" || req.authUser.customerId !== id) {
      throw forbidden("Anda hanya dapat mengisi saldo dompet milik sendiri.");
    }
  }

  const existing = await prisma.customer.findUnique({ where: { id } });
  if (!existing) {
    throw notFound("Data pencari jasa tidak ditemukan.");
  }

  const updated = await prisma.customer.update({
    where: { id },
    data: {
      walletBalance: { increment: amount },
    },
  });

  return sendSuccess(res, mapCustomer(updated));
}

export async function deleteCustomer(req: Request, res: Response) {
  const { id } = parseWithSchema(uuidParamSchema, req.params);
  if (req.authUser && req.authUser.role !== "ADMIN") {
    throw forbidden("Hanya admin yang dapat menghapus data pemesan.");
  }

  const existing = await prisma.customer.findUnique({
    where: { id },
    include: { _count: { select: { orders: true } } },
  });
  if (!existing) {
    throw notFound("Data pencari jasa tidak ditemukan.");
  }
  if (existing._count.orders > 0) {
    throw conflict(
      "RESOURCE_IN_USE",
      `Pemesan "${existing.name}" masih memiliki ${existing._count.orders} riwayat pesanan sehingga tidak dapat dihapus.`,
    );
  }

  await prisma.customer.delete({ where: { id } });
  return sendSuccess(res, { id, deleted: true });
}
