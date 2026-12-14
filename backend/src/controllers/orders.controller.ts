import type { Request, Response } from "express";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import {
  DISPUTE_DECISIONS,
  MAX_ORDER_DAILY_RATE,
  MIN_ORDER_DAILY_RATE,
  ORDER_STATUSES,
  type OrderListItemDto,
  type OrderStatus,
} from "@bantuin/shared";
import { prisma } from "../lib/prisma.js";
import { forbidden, unauthorized } from "../lib/app-error.js";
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
  customerId: z.string().uuid("Filter pemesan tidak valid.").optional(),
  workerId: z.string().uuid("Filter mitra tidak valid.").optional(),
  sortBy: z.enum(["createdAt", "workDate", "escrowAmount"]).optional().default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(5),
});

const workDateSchema = z.string()
  .date("Masukkan tanggal kerja yang valid.")
  .transform((date) => new Date(date));

const createOrderSchema = z.object({
  customerId: z.string().uuid("Pilih pencari jasa yang valid."),
  categoryId: z.string().uuid("Pilih kategori pekerjaan yang valid."),
  title: z.string().trim().min(5, "Judul pesanan minimal 5 karakter.").max(120),
  taskScope: z.string().trim().min(10, "Rincian lingkup tugas minimal 10 karakter.").max(1000),
  locationArea: z.string().trim().min(3, "Area lokasi minimal 3 karakter.").max(120),
  workDate: workDateSchema,
  dailyRate: z.coerce
    .number()
    .int("Upah harian harus bilangan bulat Rupiah.")
    .min(MIN_ORDER_DAILY_RATE, "Upah harian minimal Rp 20.000 per hari.")
    .max(MAX_ORDER_DAILY_RATE, "Upah harian maksimal Rp 5.000.000 per hari."),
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
});

const updateOrderInfoSchema = z.object({
  title: z.string().trim().min(5, "Judul pesanan minimal 5 karakter.").max(120),
  taskScope: z.string().trim().min(10, "Rincian lingkup tugas minimal 10 karakter.").max(1000),
  locationArea: z.string().trim().min(3, "Area lokasi minimal 3 karakter.").max(120),
  workDate: workDateSchema,
});

const assignWorkerSchema = z.object({
  workerId: z.string().uuid("Pilih mitra pekerja yang valid."),
});

const checkInSchema = z.object({
  note: z.string().trim().max(300).optional(),
});

const completeSchema = z.object({
  note: z.string().trim().max(300).optional(),
});

const cancelSchema = z.object({
  reason: z.string().trim().min(5, "Alasan pembatalan minimal 5 karakter.").max(400),
});

const reportSosSchema = z.object({
  reason: z.string().trim().min(5, "Uraian laporan SOS minimal 5 karakter.").max(500),
});

const resolveDisputeSchema = z.object({
  decision: z.enum(DISPUTE_DECISIONS),
  note: z.string().trim().min(5, "Catatan keputusan mediasi minimal 5 karakter.").max(500),
});

export async function listOrders(req: Request, res: Response) {
  const query = parseWithSchema(listOrdersQuerySchema, {
    search: req.query.search ?? "",
    status: req.query.status || undefined,
    categoryId: req.query.categoryId || undefined,
    customerId: req.query.customerId || undefined,
    workerId: req.query.workerId || undefined,
    sortBy: req.query.sortBy || undefined,
    sortOrder: req.query.sortOrder || undefined,
    page: req.query.page || undefined,
    limit: req.query.limit || undefined,
  });

  const where: Prisma.OrderWhereInput = {
    ...(query.status ? { status: query.status } : {}),
    ...(query.categoryId ? { categoryId: query.categoryId } : {}),
    ...(query.customerId ? { customerId: query.customerId } : {}),
    ...(query.workerId
      ? {
          assignments: {
            some: {
              workerId: query.workerId,
              status: { not: "CANCELLED" },
            },
          },
        }
      : {}),
    ...(query.search
      ? {
          OR: [
            { orderCode: { contains: query.search, mode: "insensitive" } },
            { title: { contains: query.search, mode: "insensitive" } },
            { taskScope: { contains: query.search, mode: "insensitive" } },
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
        category: { select: { id: true, name: true } },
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
    taskScope: row.taskScope,
    locationArea: row.locationArea,
    workDate: row.workDate.toISOString(),
    durationDays: row.durationDays,
    workersNeeded: row.workersNeeded,
    assignedWorkersCount: row.assignments.length,
    dailyRateSnapshot: row.dailyRateSnapshot,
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

async function assertOrderOwnershipForCustomer(orderId: string, customerId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { customerId: true },
  });
  if (order && order.customerId !== customerId) {
    throw forbidden("Anda hanya dapat mengelola pesanan yang Anda buat sendiri.");
  }
}

async function assertOrderAssignedToWorker(orderId: string, workerId: string) {
  const assignment = await prisma.orderAssignment.findFirst({
    where: { orderId, workerId, status: { not: "CANCELLED" } },
    select: { id: true },
  });
  if (!assignment) {
    throw forbidden("Aksi ini hanya dapat dilakukan oleh mitra yang ditugaskan pada pesanan ini.");
  }
}

export async function getOrderById(req: Request, res: Response) {
  const { id } = parseWithSchema(uuidParamSchema, req.params);
  const detail = await getOrderDetail(id);
  const user = req.authUser;
  const canViewPrivateDetails =
    user?.role === "ADMIN" ||
    (user?.role === "CUSTOMER" && user.customerId === detail.customer.id) ||
    (user?.role === "WORKER" && detail.assignments.some((assignment) => assignment.workerId === user.workerId));

  if (canViewPrivateDetails) {
    return sendSuccess(res, detail);
  }

  return sendSuccess(res, {
    ...detail,
    assignments: [],
    activityLogs: [],
    disputeReason: null,
    allowedActions: [],
  });
}

function getOrderActor(req: Request) {
  const user = req.authUser;
  if (!user) throw unauthorized();

  if (user.role === "ADMIN") return { role: user.role };
  if (user.role === "CUSTOMER" && user.customerId) {
    return { role: user.role, customerId: user.customerId };
  }
  if (user.role === "WORKER" && user.workerId) {
    return { role: user.role, workerId: user.workerId };
  }
  throw forbidden("Profil akun belum tersedia.");
}

export async function createOrderHandler(req: Request, res: Response) {
  const actor = getOrderActor(req);
  const body = parseWithSchema(
    createOrderSchema,
    actor.role === "CUSTOMER" ? { ...req.body, customerId: actor.customerId } : req.body,
  );
  const { order, created } = await createOrder({ ...body, actorRole: actor.role });
  return sendSuccess(res, order, created ? 201 : 200);
}

export async function updateOrderInfoHandler(req: Request, res: Response) {
  const { id } = parseWithSchema(uuidParamSchema, req.params);
  const actor = getOrderActor(req);
  if (actor.role === "CUSTOMER") {
    await assertOrderOwnershipForCustomer(id, actor.customerId);
  }

  const body = parseWithSchema(updateOrderInfoSchema, req.body);
  const detail = await updateOrderInfo(id, { ...body, actorRole: actor.role });
  return sendSuccess(res, detail);
}

export async function assignWorkerHandler(req: Request, res: Response) {
  const { id } = parseWithSchema(uuidParamSchema, req.params);
  const actor = getOrderActor(req);
  const body = parseWithSchema(
    assignWorkerSchema,
    actor.role === "WORKER" ? { workerId: actor.workerId } : req.body,
  );
  const detail = await assignWorker(id, { ...body, actorRole: actor.role });
  return sendSuccess(res, detail);
}

export async function checkInOrderHandler(req: Request, res: Response) {
  const { id } = parseWithSchema(uuidParamSchema, req.params);
  const actor = getOrderActor(req);
  if (actor.role === "WORKER") {
    await assertOrderAssignedToWorker(id, actor.workerId);
  }

  const body = parseWithSchema(checkInSchema, req.body ?? {});
  const detail = await checkInOrder(id, { ...body, actorRole: actor.role });
  return sendSuccess(res, detail);
}

export async function completeOrderHandler(req: Request, res: Response) {
  const { id } = parseWithSchema(uuidParamSchema, req.params);
  const actor = getOrderActor(req);
  if (actor.role === "CUSTOMER") {
    await assertOrderOwnershipForCustomer(id, actor.customerId);
  }

  const body = parseWithSchema(completeSchema, req.body ?? {});
  const detail = await completeOrder(id, { ...body, actorRole: actor.role });
  return sendSuccess(res, detail);
}

export async function cancelOrderHandler(req: Request, res: Response) {
  const { id } = parseWithSchema(uuidParamSchema, req.params);
  const actor = getOrderActor(req);
  if (actor.role === "CUSTOMER") {
    await assertOrderOwnershipForCustomer(id, actor.customerId);
  }

  const body = parseWithSchema(cancelSchema, req.body);
  const detail = await cancelOrder(id, { ...body, actorRole: actor.role });
  return sendSuccess(res, detail);
}

export async function reportSosHandler(req: Request, res: Response) {
  const { id } = parseWithSchema(uuidParamSchema, req.params);
  const actor = getOrderActor(req);
  if (actor.role === "CUSTOMER") {
    await assertOrderOwnershipForCustomer(id, actor.customerId);
  } else if (actor.role === "WORKER") {
    await assertOrderAssignedToWorker(id, actor.workerId);
  }

  const body = parseWithSchema(reportSosSchema, req.body);
  const detail = await reportSos(id, { ...body, actorRole: actor.role });
  return sendSuccess(res, detail);
}

export async function resolveDisputeHandler(req: Request, res: Response) {
  const { id } = parseWithSchema(uuidParamSchema, req.params);
  const actor = getOrderActor(req);
  const body = parseWithSchema(resolveDisputeSchema, req.body);

  const detail = await resolveDispute(id, { ...body, actorRole: actor.role });
  return sendSuccess(res, detail);
}
