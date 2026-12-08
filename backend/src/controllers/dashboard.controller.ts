import type { Request, Response } from "express";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import {
  ORDER_STATUSES,
  type ActorRole,
  type DashboardSummaryDto,
  type OrderStatus,
} from "@bantuin/shared";
import { prisma } from "../lib/prisma.js";
import { sendSuccess } from "../lib/response.js";
import { parseWithSchema } from "../middlewares/validate.js";

const dashboardQuerySchema = z.object({
  categoryId: z.string().uuid("Filter kategori tidak valid.").optional(),
  status: z.enum(ORDER_STATUSES).optional(),
});

const ACTIVE_ESCROW_STATUSES: OrderStatus[] = [
  "MENUNGGU_MITRA",
  "TERKONFIRMASI",
  "BERLANGSUNG",
  "SENGKETA",
];

export async function getDashboardSummary(req: Request, res: Response) {
  const query = parseWithSchema(dashboardQuerySchema, {
    categoryId: req.query.categoryId || undefined,
    status: req.query.status || undefined,
  });

  const orderWhere: Prisma.OrderWhereInput = {
    ...(query.categoryId ? { categoryId: query.categoryId } : {}),
    ...(query.status ? { status: query.status } : {}),
  };

  const activeEscrowWhere: Prisma.OrderWhereInput = {
    ...orderWhere,
    status: query.status
      ? ACTIVE_ESCROW_STATUSES.includes(query.status)
        ? query.status
        : { in: [] }
      : { in: ACTIVE_ESCROW_STATUSES },
  };

  const [
    totalOrders,
    activeEscrowAgg,
    disbursedAgg,
    activeInsurancePolicies,
    availableWorkersCount,
    totalWorkersCount,
    groupedByStatus,
    groupedByCategory,
    categories,
    recentLogsRaw,
  ] = await Promise.all([
    prisma.order.count({ where: orderWhere }),
    prisma.order.aggregate({
      where: activeEscrowWhere,
      _sum: { escrowAmount: true },
    }),
    prisma.orderAssignment.aggregate({
      where: { order: orderWhere },
      _sum: { payoutAmount: true },
    }),
    prisma.orderAssignment.count({
      where: { insuranceActive: true, order: orderWhere },
    }),
    prisma.worker.count({
      where: {
        isAvailable: true,
        isKycVerified: true,
        ...(query.categoryId
          ? { categories: { some: { categoryId: query.categoryId } } }
          : {}),
      },
    }),
    prisma.worker.count({
      where: query.categoryId
        ? { categories: { some: { categoryId: query.categoryId } } }
        : undefined,
    }),
    prisma.order.groupBy({
      by: ["status"],
      where: orderWhere,
      _count: { _all: true },
      _sum: { escrowAmount: true },
    }),
    prisma.order.groupBy({
      by: ["categoryId"],
      where: orderWhere,
      _count: { _all: true },
      _sum: { escrowAmount: true },
    }),
    prisma.category.findMany({
      where: query.categoryId ? { id: query.categoryId } : undefined,
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.activityLog.findMany({
      where: { order: orderWhere },
      orderBy: { createdAt: "desc" },
      take: 8,
      include: {
        order: { select: { orderCode: true, title: true } },
      },
    }),
  ]);

  const statusMap = new Map(
    groupedByStatus.map((row) => [
      row.status as OrderStatus,
      {
        count: row._count._all,
        escrowAmount: row._sum.escrowAmount ?? 0,
      },
    ]),
  );

  const byStatus = ORDER_STATUSES.map((status) => ({
    status,
    count: statusMap.get(status)?.count ?? 0,
    escrowAmount: statusMap.get(status)?.escrowAmount ?? 0,
  }));

  const categoryMap = new Map(
    groupedByCategory.map((row) => [
      row.categoryId,
      {
        count: row._count._all,
        escrowAmount: row._sum.escrowAmount ?? 0,
      },
    ]),
  );

  const byCategory = categories
    .map((cat) => ({
      categoryId: cat.id,
      categoryName: cat.name,
      count: categoryMap.get(cat.id)?.count ?? 0,
      escrowAmount: categoryMap.get(cat.id)?.escrowAmount ?? 0,
    }))
    .sort((a, b) => b.count - a.count || a.categoryName.localeCompare(b.categoryName));

  const summary: DashboardSummaryDto = {
    totals: {
      totalOrders,
      activeEscrowAmount: activeEscrowAgg._sum.escrowAmount ?? 0,
      disbursedWagesAmount: disbursedAgg._sum.payoutAmount ?? 0,
      activeInsurancePolicies,
      availableWorkersCount,
      totalWorkersCount,
    },
    byStatus,
    byCategory,
    recentLogs: recentLogsRaw.map((log) => ({
      id: log.id,
      orderId: log.orderId,
      orderCode: log.order.orderCode,
      orderTitle: log.order.title,
      action: log.action,
      fromStatus: log.fromStatus as OrderStatus | null,
      toStatus: log.toStatus as OrderStatus | null,
      actorRole: log.actorRole as ActorRole,
      note: log.note,
      metadata: (log.metadata as Record<string, unknown> | null) ?? null,
      createdAt: log.createdAt.toISOString(),
    })),
  };

  return sendSuccess(res, summary);
}
