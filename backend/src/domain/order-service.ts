import { randomInt } from "node:crypto";
import type { Prisma } from "@prisma/client";
import {
  calculateCancelCompensation,
  calculateOrderPricing,
  getJakartaDate,
  PAST_WORK_DATE_ERROR,
  type ActorRole,
  type DisputeDecision,
  type OrderDetailDto,
  type OrderStatus,
} from "@bantuin/shared";
import { prisma } from "../lib/prisma.js";
import { badRequest, conflict, notFound } from "../lib/app-error.js";
import { assertOrderTransition, getAllowedActions } from "./lifecycle.js";

const ORDER_DETAIL_INCLUDE = {
  customer: {
    select: { id: true, name: true, type: true, area: true },
  },
  category: {
    select: { id: true, name: true },
  },
  assignments: {
    orderBy: { createdAt: "asc" as const },
    include: {
      worker: {
        select: {
          id: true,
          name: true,
          area: true,
          phone: true,
          isKycVerified: true,
          completedJobsCount: true,
        },
      },
    },
  },
  activityLogs: {
    orderBy: { createdAt: "desc" as const },
  },
} satisfies Prisma.OrderInclude;

type OrderWithRelations = Prisma.OrderGetPayload<{
  include: typeof ORDER_DETAIL_INCLUDE;
}>;

function formatRupiahText(amount: number): string {
  return `Rp ${amount.toLocaleString("id-ID")}`;
}

export function mapOrderToDetailDto(order: OrderWithRelations): OrderDetailDto {
  const activeAssignmentsCount = order.assignments.filter(
    (item) => item.status !== "CANCELLED",
  ).length;

  return {
    id: order.id,
    orderCode: order.orderCode,
    title: order.title,
    taskScope: order.taskScope,
    locationArea: order.locationArea,
    workDate: order.workDate.toISOString(),
    durationDays: order.durationDays,
    workersNeeded: order.workersNeeded,
    assignedWorkersCount: activeAssignmentsCount,
    dailyRateSnapshot: order.dailyRateSnapshot,
    insuranceFeeSnapshot: order.insuranceFeeSnapshot,
    wageSubtotal: order.wageSubtotal,
    insuranceTotal: order.insuranceTotal,
    escrowAmount: order.escrowAmount,
    cancelCompensation: order.cancelCompensation,
    disputeReason: order.disputeReason,
    status: order.status as OrderStatus,
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
    customer: {
      id: order.customer.id,
      name: order.customer.name,
      type: order.customer.type,
      area: order.customer.area,
    },
    category: {
      id: order.category.id,
      name: order.category.name,
    },
    assignments: order.assignments.map((assignment) => ({
      id: assignment.id,
      orderId: assignment.orderId,
      workerId: assignment.workerId,
      status: assignment.status,
      insurancePolicyCode: assignment.insurancePolicyCode,
      insuranceActive: assignment.insuranceActive,
      checkedInAt: assignment.checkedInAt ? assignment.checkedInAt.toISOString() : null,
      checkedOutAt: assignment.checkedOutAt ? assignment.checkedOutAt.toISOString() : null,
      payoutAmount: assignment.payoutAmount,
      worker: assignment.worker,
    })),
    activityLogs: order.activityLogs.map((log) => ({
      id: log.id,
      orderId: log.orderId,
      action: log.action,
      fromStatus: log.fromStatus as OrderStatus | null,
      toStatus: log.toStatus as OrderStatus | null,
      actorRole: log.actorRole as ActorRole,
      note: log.note,
      metadata: (log.metadata as Record<string, unknown> | null) ?? null,
      createdAt: log.createdAt.toISOString(),
    })),
    allowedActions: getAllowedActions(order.status as OrderStatus),
  };
}

async function loadOrderDetailOrThrow(
  db: Prisma.TransactionClient | typeof prisma,
  orderId: string,
): Promise<OrderDetailDto> {
  const order = await db.order.findUnique({
    where: { id: orderId },
    include: ORDER_DETAIL_INCLUDE,
  });

  if (!order) {
    throw notFound("Pesanan tidak ditemukan.");
  }

  return mapOrderToDetailDto(order);
}

async function generateOrderCode(tx: Prisma.TransactionClient): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `BNT-${year}-`;
  const latest = await tx.order.findFirst({
    where: { orderCode: { startsWith: prefix } },
    orderBy: { orderCode: "desc" },
    select: { orderCode: true },
  });

  if (latest) {
    const tail = Number(latest.orderCode.slice(prefix.length));
    if (Number.isInteger(tail) && tail >= 0) {
      return `${prefix}${String(tail + 1).padStart(4, "0")}`;
    }
  }

  return `${prefix}${String(randomInt(1, 9999)).padStart(4, "0")}`;
}

export async function getOrderDetail(orderId: string): Promise<OrderDetailDto> {
  return loadOrderDetailOrThrow(prisma, orderId);
}

export interface CreateOrderInput {
  customerId: string;
  categoryId: string;
  title: string;
  taskScope: string;
  locationArea: string;
  workDate: Date;
  dailyRate: number;
  durationDays: number;
  workersNeeded: number;
  actorRole: ActorRole;
}

function assertBookableDate(workDate: Date) {
  if (workDate.toISOString().slice(0, 10) < getJakartaDate()) {
    throw badRequest("VALIDATION_FAILED", PAST_WORK_DATE_ERROR, {
      workDate: [PAST_WORK_DATE_ERROR],
    });
  }
}

async function lockOrder(tx: Prisma.TransactionClient, orderId: string) {
  await tx.$queryRaw`SELECT "id" FROM "orders" WHERE "id" = ${orderId} FOR UPDATE`;
}

async function lockCustomer(tx: Prisma.TransactionClient, customerId: string) {
  await tx.$queryRaw`SELECT "id" FROM "customers" WHERE "id" = ${customerId} FOR UPDATE`;
}

const DUPLICATE_CREATE_WINDOW_MS = 15_000;

export interface CreateOrderResult {
  order: OrderDetailDto;
  created: boolean;
}

export async function createOrder(input: CreateOrderInput): Promise<CreateOrderResult> {
  assertBookableDate(input.workDate);
  const result = await prisma.$transaction(async (tx) => {
    await lockCustomer(tx, input.customerId);

    const duplicate = await tx.order.findFirst({
      where: {
        customerId: input.customerId,
        categoryId: input.categoryId,
        title: input.title,
        taskScope: input.taskScope,
        locationArea: input.locationArea,
        workDate: input.workDate,
        dailyRateSnapshot: input.dailyRate,
        durationDays: input.durationDays,
        workersNeeded: input.workersNeeded,
        status: { not: "DIBATALKAN" },
        createdAt: { gte: new Date(Date.now() - DUPLICATE_CREATE_WINDOW_MS) },
      },
      orderBy: { createdAt: "desc" },
      select: { id: true },
    });

    if (duplicate) {
      return { orderId: duplicate.id, created: false };
    }

    const [category, customer] = await Promise.all([
      tx.category.findUnique({ where: { id: input.categoryId } }),
      tx.customer.findUnique({ where: { id: input.customerId } }),
    ]);

    if (!category || !category.isActive) {
      throw badRequest(
        "VALIDATION_FAILED",
        "Kategori pekerjaan tidak ditemukan atau sedang nonaktif.",
        { categoryId: ["Pilih kategori pekerjaan yang aktif."] },
      );
    }

    if (!customer) {
      throw notFound("Data pencari jasa tidak ditemukan.");
    }

    if (!customer.isKycVerified) {
      throw badRequest(
        "KYC_REQUIRED",
        `Akun pemesan "${customer.name}" belum terverifikasi KYC sehingga belum dapat membuat pesanan.`,
      );
    }

    const pricing = calculateOrderPricing({
      dailyRate: input.dailyRate,
      insuranceFeePerDay: category.insuranceFeePerDay,
      durationDays: input.durationDays,
      workersNeeded: input.workersNeeded,
    });

    // Potong saldo secara kondisional agar mencegah race condition / saldo minus
    const debitResult = await tx.customer.updateMany({
      where: {
        id: customer.id,
        isKycVerified: true,
        walletBalance: { gte: pricing.escrowAmount },
      },
      data: {
        walletBalance: { decrement: pricing.escrowAmount },
      },
    });

    if (debitResult.count === 0) {
      throw badRequest(
        "INSUFFICIENT_BALANCE",
        `Saldo pemesan (${formatRupiahText(customer.walletBalance)}) tidak mencukupi untuk menahan dana escrow sebesar ${formatRupiahText(pricing.escrowAmount)}.`,
      );
    }

    const orderCode = await generateOrderCode(tx);

    const created = await tx.order.create({
      data: {
        orderCode,
        customerId: customer.id,
        categoryId: category.id,
        title: input.title,
        taskScope: input.taskScope,
        locationArea: input.locationArea,
        workDate: input.workDate,
        durationDays: input.durationDays,
        workersNeeded: input.workersNeeded,
        dailyRateSnapshot: input.dailyRate,
        insuranceFeeSnapshot: category.insuranceFeePerDay,
        wageSubtotal: pricing.wageSubtotal,
        insuranceTotal: pricing.insuranceTotal,
        escrowAmount: pricing.escrowAmount,
        status: "MENUNGGU_MITRA",
      },
    });

    await tx.activityLog.create({
      data: {
        orderId: created.id,
        action: "ORDER_CREATED",
        fromStatus: null,
        toStatus: "MENUNGGU_MITRA",
        actorRole: input.actorRole,
        note: `Pesanan ${orderCode} dibuat oleh ${customer.name}. Dana escrow ${formatRupiahText(pricing.escrowAmount)} ditahan (upah ${formatRupiahText(pricing.wageSubtotal)} + premi asuransi ${formatRupiahText(pricing.insuranceTotal)}).`,
        metadata: {
          escrowAmount: pricing.escrowAmount,
          wageSubtotal: pricing.wageSubtotal,
          insuranceTotal: pricing.insuranceTotal,
          workersNeeded: input.workersNeeded,
          durationDays: input.durationDays,
        },
      },
    });

    return { orderId: created.id, created: true };
  });

  const order = await loadOrderDetailOrThrow(prisma, result.orderId);
  return { order, created: result.created };
}

export interface UpdateOrderInfoInput {
  title: string;
  taskScope: string;
  locationArea: string;
  workDate: Date;
  actorRole: ActorRole;
}

export async function updateOrderInfo(
  orderId: string,
  input: UpdateOrderInfoInput,
): Promise<OrderDetailDto> {
  await prisma.$transaction(async (tx) => {
    await lockOrder(tx, orderId);
    const order = await tx.order.findUnique({ where: { id: orderId } });
    if (!order) {
      throw notFound("Pesanan tidak ditemukan.");
    }

    if (order.status !== "MENUNGGU_MITRA") {
      throw conflict(
        "INVALID_STATE_TRANSITION",
        "Info pesanan hanya dapat diubah saat status masih MENUNGGU_MITRA.",
      );
    }

    const dateChanged = input.workDate.toISOString().slice(0, 10) !== order.workDate.toISOString().slice(0, 10);
    if (dateChanged) assertBookableDate(input.workDate);

    await tx.order.update({
      where: { id: orderId },
      data: {
        title: input.title,
        taskScope: input.taskScope,
        locationArea: input.locationArea,
        ...(dateChanged ? { workDate: input.workDate } : {}),
      },
    });

    await tx.activityLog.create({
      data: {
        orderId,
        action: "ORDER_UPDATED",
        fromStatus: "MENUNGGU_MITRA",
        toStatus: "MENUNGGU_MITRA",
        actorRole: input.actorRole,
        note: "Detail informasi pesanan (judul, lingkup tugas, area, atau tanggal kerja) diperbarui.",
      },
    });
  });

  return loadOrderDetailOrThrow(prisma, orderId);
}

export async function assignWorker(
  orderId: string,
  input: { workerId: string; actorRole: ActorRole },
): Promise<OrderDetailDto> {
  await prisma.$transaction(async (tx) => {
    await lockOrder(tx, orderId);
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: {
        assignments: true,
        category: { select: { id: true, name: true } },
      },
    });

    if (!order) {
      throw notFound("Pesanan tidak ditemukan.");
    }

    if (order.status !== "MENUNGGU_MITRA") {
      throw conflict(
        "INVALID_STATE_TRANSITION",
        `Penugasan mitra hanya diizinkan pada status MENUNGGU_MITRA (status saat ini: ${order.status}).`,
      );
    }

    const activeAssignments = order.assignments.filter((a) => a.status !== "CANCELLED");
    if (activeAssignments.length >= order.workersNeeded) {
      throw conflict(
        "QUOTA_FULL",
        `Kuota pekerja untuk pesanan ini sudah terpenuhi (${order.workersNeeded}/${order.workersNeeded}).`,
      );
    }

    if (order.assignments.some((a) => a.workerId === input.workerId)) {
      throw conflict(
        "DUPLICATE_ASSIGNMENT",
        "Mitra ini sudah pernah ditugaskan pada pesanan yang sama.",
      );
    }

    const worker = await tx.worker.findUnique({
      where: { id: input.workerId },
      include: { categories: true },
    });

    if (!worker) {
      throw notFound("Data mitra pekerja tidak ditemukan.");
    }

    if (!worker.isKycVerified) {
      throw badRequest(
        "KYC_REQUIRED",
        `Mitra "${worker.name}" belum terverifikasi KYC sehingga tidak dapat ditugaskan.`,
      );
    }

    const hasSkill = worker.categories.some((wc) => wc.categoryId === order.categoryId);
    if (!hasSkill) {
      throw badRequest(
        "SKILL_MISMATCH",
        `Mitra "${worker.name}" tidak memiliki keahlian untuk kategori "${order.category.name}".`,
      );
    }

    const lockWorker = await tx.worker.updateMany({
      where: { id: worker.id, isAvailable: true },
      data: { isAvailable: false },
    });

    if (lockWorker.count === 0) {
      throw conflict(
        "WORKER_UNAVAILABLE",
        `Mitra "${worker.name}" sedang bertugas atau tidak tersedia.`,
      );
    }

    await tx.orderAssignment.create({
      data: {
        orderId: order.id,
        workerId: worker.id,
        status: "ASSIGNED",
      },
    });

    const newAssignedCount = activeAssignments.length + 1;
    const quotaFulfilled = newAssignedCount >= order.workersNeeded;

    if (quotaFulfilled) {
      assertOrderTransition(order.status as OrderStatus, "TERKONFIRMASI");
      const updated = await tx.order.updateMany({
        where: { id: order.id, status: "MENUNGGU_MITRA" },
        data: { status: "TERKONFIRMASI" },
      });

      if (updated.count === 0) {
        throw conflict(
          "INVALID_STATE_TRANSITION",
          "Status pesanan telah berubah sebelum penugasan selesai diproses.",
        );
      }

      await tx.activityLog.create({
        data: {
          orderId: order.id,
          action: "ORDER_CONFIRMED",
          fromStatus: "MENUNGGU_MITRA",
          toStatus: "TERKONFIRMASI",
          actorRole: input.actorRole,
          note: `Mitra ${worker.name} ditugaskan (${newAssignedCount}/${order.workersNeeded}). Kuota penuh — pesanan otomatis TERKONFIRMASI.`,
          metadata: {
            workerId: worker.id,
            workerName: worker.name,
            assignedCount: newAssignedCount,
            workersNeeded: order.workersNeeded,
          },
        },
      });
    } else {
      await tx.activityLog.create({
        data: {
          orderId: order.id,
          action: "WORKER_ASSIGNED",
          fromStatus: "MENUNGGU_MITRA",
          toStatus: "MENUNGGU_MITRA",
          actorRole: input.actorRole,
          note: `Mitra ${worker.name} ditugaskan (${newAssignedCount}/${order.workersNeeded} pekerja terpenuhi).`,
          metadata: {
            workerId: worker.id,
            workerName: worker.name,
            assignedCount: newAssignedCount,
            workersNeeded: order.workersNeeded,
          },
        },
      });
    }
  });

  return loadOrderDetailOrThrow(prisma, orderId);
}

export async function checkInOrder(
  orderId: string,
  input: { actorRole: ActorRole; note?: string },
): Promise<OrderDetailDto> {
  await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: {
        assignments: {
          where: { status: "ASSIGNED" },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!order) {
      throw notFound("Pesanan tidak ditemukan.");
    }

    assertOrderTransition(order.status as OrderStatus, "BERLANGSUNG");

    if (order.assignments.length < order.workersNeeded) {
      throw conflict(
        "INVALID_STATE_TRANSITION",
        `Check-in tidak dapat dilakukan sebelum kuota mitra penuh (${order.assignments.length}/${order.workersNeeded}).`,
      );
    }

    const transitioned = await tx.order.updateMany({
      where: { id: orderId, status: "TERKONFIRMASI" },
      data: { status: "BERLANGSUNG" },
    });

    if (transitioned.count === 0) {
      throw conflict(
        "INVALID_STATE_TRANSITION",
        "Check-in sudah dilakukan atau status pesanan telah berubah.",
      );
    }

    const now = new Date();
    const policyCodes: string[] = [];

    for (let index = 0; index < order.assignments.length; index += 1) {
      const assignment = order.assignments[index];
      const policyCode = `POL-${order.orderCode}-${String(index + 1).padStart(2, "0")}`;
      policyCodes.push(policyCode);

      await tx.orderAssignment.update({
        where: { id: assignment.id },
        data: {
          status: "CHECKED_IN",
          checkedInAt: now,
          insuranceActive: true,
          insurancePolicyCode: policyCode,
        },
      });
    }

    await tx.activityLog.create({
      data: {
        orderId: order.id,
        action: "WORK_CHECKED_IN",
        fromStatus: "TERKONFIRMASI",
        toStatus: "BERLANGSUNG",
        actorRole: input.actorRole,
        note:
          input.note?.trim() ||
          `Seluruh mitra (${order.assignments.length} orang) berhasil check-in. Polis asuransi kecelakaan kerja mikro aktif (${policyCodes.join(", ")}).`,
        metadata: { policyCodes },
      },
    });
  });

  return loadOrderDetailOrThrow(prisma, orderId);
}

export async function completeOrder(
  orderId: string,
  input: { actorRole: ActorRole; note?: string },
): Promise<OrderDetailDto> {
  await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: {
        assignments: {
          where: { status: "CHECKED_IN" },
        },
      },
    });

    if (!order) {
      throw notFound("Pesanan tidak ditemukan.");
    }

    if (order.status === "SENGKETA") {
      throw conflict(
        "INVALID_STATE_TRANSITION",
        "Pesanan sedang dalam status SENGKETA (SOS). Penyelesaian wajib melalui endpoint mediasi (resolve-dispute).",
      );
    }

    assertOrderTransition(order.status as OrderStatus, "SELESAI");

    // Conditional update mencegah pencairan ganda pada request berulang/simultan
    const transitioned = await tx.order.updateMany({
      where: { id: orderId, status: "BERLANGSUNG" },
      data: { status: "SELESAI" },
    });

    if (transitioned.count === 0) {
      throw conflict(
        "INVALID_STATE_TRANSITION",
        "Pesanan sudah diselesaikan sebelumnya atau status tidak valid untuk penyelesaian.",
      );
    }

    const now = new Date();
    const payoutPerWorker = order.dailyRateSnapshot * order.durationDays;

    for (const assignment of order.assignments) {
      await tx.orderAssignment.update({
        where: { id: assignment.id },
        data: {
          status: "CHECKED_OUT",
          checkedOutAt: now,
          insuranceActive: false,
          payoutAmount: payoutPerWorker,
        },
      });

      await tx.worker.update({
        where: { id: assignment.workerId },
        data: {
          walletBalance: { increment: payoutPerWorker },
          completedJobsCount: { increment: 1 },
          isAvailable: true,
        },
      });
    }

    const totalDisbursed = payoutPerWorker * order.assignments.length;

    await tx.activityLog.create({
      data: {
        orderId: order.id,
        action: "ORDER_COMPLETED",
        fromStatus: "BERLANGSUNG",
        toStatus: "SELESAI",
        actorRole: input.actorRole,
        note:
          input.note?.trim() ||
          `Pekerjaan selesai & check-out terkonfirmasi. Upah ${formatRupiahText(payoutPerWorker)}/mitra (total ${formatRupiahText(totalDisbursed)}) cair dari escrow ke dompet mitra.`,
        metadata: {
          payoutPerWorker,
          totalDisbursed,
          insuranceAllocated: order.insuranceTotal,
          workersPaid: order.assignments.length,
        },
      },
    });
  });

  return loadOrderDetailOrThrow(prisma, orderId);
}

export async function cancelOrder(
  orderId: string,
  input: { actorRole: ActorRole; reason: string },
): Promise<OrderDetailDto> {
  await prisma.$transaction(async (tx) => {
    await lockOrder(tx, orderId);
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: {
        assignments: {
          where: { status: { not: "CANCELLED" } },
        },
      },
    });

    if (!order) {
      throw notFound("Pesanan tidak ditemukan.");
    }

    if (order.status === "SENGKETA") {
      throw conflict(
        "INVALID_STATE_TRANSITION",
        "Pesanan berstatus SENGKETA tidak dapat dibatalkan langsung. Gunakan aksi mediasi (resolve-dispute).",
      );
    }

    assertOrderTransition(order.status as OrderStatus, "DIBATALKAN");

    const compensation = calculateCancelCompensation({
      status: order.status as OrderStatus,
      dailyRateSnapshot: order.dailyRateSnapshot,
      escrowAmount: order.escrowAmount,
      assignedWorkersCount: order.assignments.length,
    });

    const transitioned = await tx.order.updateMany({
      where: { id: orderId, status: order.status },
      data: {
        status: "DIBATALKAN",
        cancelCompensation: compensation.totalCompensation,
      },
    });

    if (transitioned.count === 0) {
      throw conflict(
        "INVALID_STATE_TRANSITION",
        "Pesanan sudah dibatalkan atau status telah berubah.",
      );
    }

    await tx.customer.update({
      where: { id: order.customerId },
      data: {
        walletBalance: { increment: compensation.refundToCustomer },
      },
    });

    for (const assignment of order.assignments) {
      await tx.orderAssignment.update({
        where: { id: assignment.id },
        data: {
          status: "CANCELLED",
          insuranceActive: false,
          payoutAmount: compensation.compensationPerWorker,
        },
      });

      await tx.worker.update({
        where: { id: assignment.workerId },
        data: {
          isAvailable: true,
          ...(compensation.compensationPerWorker > 0
            ? { walletBalance: { increment: compensation.compensationPerWorker } }
            : {}),
        },
      });
    }

    const summaryText =
      compensation.totalCompensation > 0
        ? `Pembatalan sepihak di status TERKONFIRMASI. Kompensasi ongkos jalan ${formatRupiahText(compensation.compensationPerWorker)}/mitra (total ${formatRupiahText(compensation.totalCompensation)}) dicairkan; sisa ${formatRupiahText(compensation.refundToCustomer)} dikembalikan ke pemesan. Alasan: ${input.reason}`
        : `Pesanan dibatalkan di status MENUNGGU_MITRA. Dana escrow 100% (${formatRupiahText(compensation.refundToCustomer)}) dikembalikan ke pemesan. Alasan: ${input.reason}`;

    await tx.activityLog.create({
      data: {
        orderId: order.id,
        action: "ORDER_CANCELLED",
        fromStatus: order.status,
        toStatus: "DIBATALKAN",
        actorRole: input.actorRole,
        note: summaryText,
        metadata: {
          reason: input.reason,
          compensationPerWorker: compensation.compensationPerWorker,
          totalCompensation: compensation.totalCompensation,
          refundToCustomer: compensation.refundToCustomer,
        },
      },
    });
  });

  return loadOrderDetailOrThrow(prisma, orderId);
}

export async function reportSos(
  orderId: string,
  input: { actorRole: ActorRole; reason: string },
): Promise<OrderDetailDto> {
  await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId } });
    if (!order) {
      throw notFound("Pesanan tidak ditemukan.");
    }

    assertOrderTransition(order.status as OrderStatus, "SENGKETA");

    const transitioned = await tx.order.updateMany({
      where: { id: orderId, status: "BERLANGSUNG" },
      data: {
        status: "SENGKETA",
        disputeReason: input.reason,
      },
    });

    if (transitioned.count === 0) {
      throw conflict(
        "INVALID_STATE_TRANSITION",
        "Laporan SOS sudah aktif atau status pesanan tidak lagi BERLANGSUNG.",
      );
    }

    await tx.activityLog.create({
      data: {
        orderId: order.id,
        action: "SOS_REPORTED",
        fromStatus: "BERLANGSUNG",
        toStatus: "SENGKETA",
        actorRole: input.actorRole,
        note: `Laporan darurat (SOS) diterima. Pencairan dana escrow (${formatRupiahText(order.escrowAmount)}) ditahan hingga mediasi selesai. Laporan: ${input.reason}`,
        metadata: { reason: input.reason },
      },
    });
  });

  return loadOrderDetailOrThrow(prisma, orderId);
}

export async function resolveDispute(
  orderId: string,
  input: { decision: DisputeDecision; note: string; actorRole: ActorRole },
): Promise<OrderDetailDto> {
  await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: {
        assignments: {
          where: { status: { not: "CANCELLED" } },
        },
      },
    });

    if (!order) {
      throw notFound("Pesanan tidak ditemukan.");
    }

    if (order.status !== "SENGKETA") {
      throw conflict(
        "INVALID_STATE_TRANSITION",
        `Mediasi hanya dapat dilakukan pada pesanan berstatus SENGKETA (status saat ini: ${order.status}).`,
      );
    }

    const targetStatus: OrderStatus =
      input.decision === "RELEASE_TO_WORKERS" ? "SELESAI" : "DIBATALKAN";
    assertOrderTransition("SENGKETA", targetStatus);

    const transitioned = await tx.order.updateMany({
      where: { id: orderId, status: "SENGKETA" },
      data: {
        status: targetStatus,
        cancelCompensation: 0,
      },
    });

    if (transitioned.count === 0) {
      throw conflict(
        "INVALID_STATE_TRANSITION",
        "Sengketa sudah diselesaikan sebelumnya.",
      );
    }

    const now = new Date();

    if (input.decision === "RELEASE_TO_WORKERS") {
      const payoutPerWorker = order.dailyRateSnapshot * order.durationDays;
      for (const assignment of order.assignments) {
        await tx.orderAssignment.update({
          where: { id: assignment.id },
          data: {
            status: "CHECKED_OUT",
            checkedOutAt: now,
            insuranceActive: false,
            payoutAmount: payoutPerWorker,
          },
        });

        await tx.worker.update({
          where: { id: assignment.workerId },
          data: {
            walletBalance: { increment: payoutPerWorker },
            completedJobsCount: { increment: 1 },
            isAvailable: true,
          },
        });
      }

      await tx.activityLog.create({
        data: {
          orderId: order.id,
          action: "DISPUTE_RESOLVED",
          fromStatus: "SENGKETA",
          toStatus: "SELESAI",
          actorRole: input.actorRole,
          note: `Mediasi memutuskan pencairan upah penuh (${formatRupiahText(payoutPerWorker)}/mitra) kepada mitra. Catatan mediator: ${input.note}`,
          metadata: {
            decision: input.decision,
            payoutPerWorker,
          },
        },
      });
    } else {
      await tx.customer.update({
        where: { id: order.customerId },
        data: {
          walletBalance: { increment: order.escrowAmount },
        },
      });

      for (const assignment of order.assignments) {
        await tx.orderAssignment.update({
          where: { id: assignment.id },
          data: {
            status: "CANCELLED",
            insuranceActive: false,
            payoutAmount: 0,
          },
        });

        await tx.worker.update({
          where: { id: assignment.workerId },
          data: {
            isAvailable: true,
          },
        });
      }

      await tx.activityLog.create({
        data: {
          orderId: order.id,
          action: "DISPUTE_RESOLVED",
          fromStatus: "SENGKETA",
          toStatus: "DIBATALKAN",
          actorRole: input.actorRole,
          note: `Mediasi memutuskan pengembalian penuh dana escrow (${formatRupiahText(order.escrowAmount)}) kepada pemesan. Catatan mediator: ${input.note}`,
          metadata: {
            decision: input.decision,
            refundToCustomer: order.escrowAmount,
          },
        },
      });
    }
  });

  return loadOrderDetailOrThrow(prisma, orderId);
}
