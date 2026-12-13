import { Router } from "express";
import {
  assignWorkerHandler,
  cancelOrderHandler,
  checkInOrderHandler,
  completeOrderHandler,
  createOrderHandler,
  getOrderById,
  listOrders,
  reportSosHandler,
  resolveDisputeHandler,
  updateOrderInfoHandler,
} from "../controllers/orders.controller.js";
import { requireAuth, requireRole } from "../middlewares/auth.js";

const customerOrAdmin = requireRole("CUSTOMER", "ADMIN");
const workerOrAdmin = requireRole("WORKER", "ADMIN");

export const ordersRouter = Router();

ordersRouter.get("/", listOrders);
ordersRouter.get("/:id", getOrderById);
ordersRouter.post("/", customerOrAdmin, createOrderHandler);
ordersRouter.put("/:id", customerOrAdmin, updateOrderInfoHandler);

// Named transactional domain operations (no generic status patch)
ordersRouter.post("/:id/assign", workerOrAdmin, assignWorkerHandler);
ordersRouter.post("/:id/check-in", workerOrAdmin, checkInOrderHandler);
ordersRouter.post("/:id/complete", customerOrAdmin, completeOrderHandler);
ordersRouter.post("/:id/cancel", customerOrAdmin, cancelOrderHandler);
ordersRouter.post("/:id/report-sos", requireAuth, reportSosHandler);
ordersRouter.post("/:id/resolve-dispute", requireRole("ADMIN"), resolveDisputeHandler);
