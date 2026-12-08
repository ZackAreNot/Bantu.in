import type { Request, Response } from "express";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import {
  ACTOR_ROLES,
  DISPUTE_DECISIONS,
  ORDER_STATUSES,
  type OrderListItemDto,
  type OrderStatus,
} from "@bantuin/shared";
import { prisma } from "../lib/prisma.js";
import { sendPaginated, sendSuccess } from "../lib/response.js";
import { parseWithSchema } from "../middlewares/validate.js";
import {
  assignWorker,
  cancelOrder,
  checkInOrder,
  completeOrder,
  createOrder,
  getOrderDetail,
  reportSos,
  resolveDispute,
  updateOrderInfo,
} from "../domain/order-service.js";

const uuidParamSchema = z.object({
  id: z.string().uuid("ID pesanan tidak valid."),
});

const listOrdersQuerySchema = z.object({
  search: z.string().trim().optional().default(""),
  status: z.enum(ORDER_STATUSES).optional(),
  categoryId: z.string().uuid("Filter kategori tidak valid.").optional(),
  sortBy: z.enum(["createdAt", "workDate", "escrowAmount"]).optional().default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(5),
});

const createOrderSchema = z.object({
  customerId: z.string().uuid("Pilih pencari jasa yang valid."),
  categoryId: z.string().uuid("Pilih kategori pekerjaan yang valid."),
  title: z.string().trim().min(5, "Judul pesanan minimal 5 karakter.").max(120),
  taskScope: z.string().trim().min(10, "Rincian lingkup tugas minimal 10 karakter.").max(1000),
  locationArea: z.string().trim().min(3, "Area lokasi minimal 3 karakter.").max(120),
  workDate: z.coerce.date({ invalid_type_error: "Tanggal kerja tidak valid." }),
  durationDays: z.coerce
    .number()
    .int("Durasi harus bilangan bulat hari.")
    .min(1, "Durasi minimal 1 hari.")
    .max(7, "Durasi maksimal 7 hari."),
  workersNeeded: z.coerce
    .number()
    .int("Jumlah pekerja harus bilangan bulat.")
    .min(1, "Minimal 1 pekerja.")
    .max(10, "Maksimal 10 pekerja per pesanan."),
  actorRole: z.enum(ACTOR_ROLES).optional().default("CUSTOMER"),
});

const updateOrderInfoSchema = z.object({
  title: z.string().trim().min(5, "Judul pesanan minimal 5 karakter.").max(120),
  taskScope: z.string().trim().min(10, "Rincian lingkup tugas minimal 10 karakter.").max(1000),
  locationArea: z.string().trim().min(3, "Area lokasi minimal 3 karakter.").max(120),
  workDate: z.coerce.date({ invalid_type_error: "Tanggal kerja tidak valid." }),
  actorRole: z.enum(ACTOR_ROLES).optional().default("CUSTOMER"),
});

const assignWorkerSchema = z.object({
  workerId: z.string().uuid("Pilih mitra pekerja yang valid."),
  actorRole: z.enum(ACTOR_ROLES).optional().default("ADMIN"),
});

const checkInSchema = z.object({
  actorRole: z.enum(ACTOR_ROLES).optional().default("WORKER"),
  note: z.string().trim().max(300).optional(),
});

const completeSchema = z.object({
  actorRole: z.enum(ACTOR_ROLES).optional().default("CUSTOMER"),
  note: z.string().trim().max(300).optional(),
});

const cancelSchema = z.object({
  actorRole: z.enum(ACTOR_ROLES).optional().default("CUSTOMER"),
  reason: z.string().trim().min(5, "Alasan pembatalan minimal 5 karakter.").max(400),
});

const reportSosSchema = z.object({
  actorRole: z.enum(ACTOR_ROLES).optional().default("WORKER"),
  reason: z.string().trim().min(5, "Uraian laporan SOS minimal 5 karakter.").max(500),
});

const resolveDisputeSchema = z.object({
  decision: z.enum(DISPUTE_DECISIONS),
  note: z.string().trim().min(5, "Catatan keputusan mediasi minimal 5 karakter.").max(500),
  actorRole: z.enum(ACTOR_ROLES).optional().default("ADMIN"),
});

export async function listOrders(req: Request, res: Response) {
  const query = parseWithSchema(listOrdersQuerySchema, {
    search: req.query.search ?? "",
    status: req.query.status || undefined,
    categoryId: req.query.categoryId || undefined,
    sortBy: req.query.sortBy || undefined,
    sortOrder: req.query.sortOrder || undefined,
    page: req.query.page || undefined,
    limit: req.query.limit || undefined,
  });

  const where: Prisma.OrderWhereInput = {
    ...(query.status ? { status: query.status } : {}),
    ...(query.categoryId ? { categoryId: query.categoryId } : {}),
    ...(query.search
      ? {
          OR: [
            { orderCode: { contains: query.search, mode: "insensitive" } },
            { title: { contains: query.search, mode: "insensitive" } },
            { locationArea: { contains: query.search, mode: "insensitive" } },
            { customer: { name: { contains: query.search, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const skip = (query.page - 1) * query.limit;

  const [total, rows] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      orderBy: { [query.sortBy]: query.sortOrder },
      skip,
      take: query.limit,
      include: {
        customer: { select: { id: true, name: true, type: true, area: true } },
        category: { select: { id: true, name: true, dailyRate: true } },
        assignments: {
          where: { status: { not: "CANCELLED" } },
          select: { id: true },
        },
      },
    }),
  ]);

  const items: OrderListItemDto[] = rows.map((row) => ({
    id: row.id,
    orderCode: row.orderCode,
    title: row.title,
    locationArea: row.locationArea,
    workDate: row.workDate.toISOString(),
    durationDays: row.durationDays,
    workersNeeded: row.workersNeeded,
    assignedWorkersCount: row.assignments.length,
    escrowAmount: row.escrowAmount,
    status: row.status as OrderStatus,
    createdAt: row.createdAt.toISOString(),
    customer: row.customer,
    category: row.category,
  }));

  return sendPaginated(res, items, {
    page: query.page,
    limit: query.limit,
    total,
  });
}

export async function getOrderById(req: Request, res: Response) {
  const { id } = parseWithSchema(uuidParamSchema, req.params);
  const detail = await getOrderDetail(id);
  return sendSuccess(res, detail);
}

export async function createOrderHandler(req: Request, res: Response) {
  const body = parseWithSchema(createOrderSchema, req.body);
  const detail = await createOrder(body);
  return sendSuccess(res, detail, 201);
}

export async function updateOrderInfoHandler(req: Request, res: Response) {
  const { id } = parseWithSchema(uuidParamSchema, req.params);
  const body = parseWithSchema(updateOrderInfoSchema, req.body);
  const detail = await updateOrderInfo(id, body);
  return sendSuccess(res, detail);
}

export async function assignWorkerHandler(req: Request, res: Response) {
  const { id } = parseWithSchema(uuidParamSchema, req.params);
  const body = parseWithSchema(assignWorkerSchema, req.body);
  const detail = await assignWorker(id, body);
  return sendSuccess(res, detail);
}

export async function checkInOrderHandler(req: Request, res: Response) {
  const { id } = parseWithSchema(uuidParamSchema, req.params);
  const body = parseWithSchema(checkInSchema, req.body ?? {});
  const detail = await checkInOrder(id, body);
  return sendSuccess(res, detail);
}

export async function completeOrderHandler(req: Request, res: Response) {
  const { id } = parseWithSchema(uuidParamSchema, req.params);
  const body = parseWithSchema(completeSchema, req.body ?? {});
  const detail = await completeOrder(id, body);
  return sendSuccess(res, detail);
}

export async function cancelOrderHandler(req: Request, res: Response) {
  const { id } = parseWithSchema(uuidParamSchema, req.params);
  const body = parseWithSchema(cancelSchema, req.body);
  const detail = await cancelOrder(id, body);
  return sendSuccess(res, detail);
}

export async function reportSosHandler(req: Request, res: Response) {
  const { id } = parseWithSchema(uuidParamSchema, req.params);
  const body = parseWithSchema(reportSosSchema, req.body);
  const detail = await reportSos(id, body);
  return sendSuccess(res, detail);
}

export async function resolveDisputeHandler(req: Request, res: Response) {
  const { id } = parseWithSchema(uuidParamSchema, req.params);
  const body = parseWithSchema(resolveDisputeSchema, req.body);
  const detail = await resolveDispute(id, body);
  return sendSuccess(res, detail);
}
