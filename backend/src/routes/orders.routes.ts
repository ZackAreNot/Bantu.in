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

export const ordersRouter = Router();

ordersRouter.get("/", listOrders);
ordersRouter.get("/:id", getOrderById);
ordersRouter.post("/", createOrderHandler);
ordersRouter.put("/:id", updateOrderInfoHandler);

// Named transactional domain operations (no generic status patch)
ordersRouter.post("/:id/assign", assignWorkerHandler);
ordersRouter.post("/:id/check-in", checkInOrderHandler);
ordersRouter.post("/:id/complete", completeOrderHandler);
ordersRouter.post("/:id/cancel", cancelOrderHandler);
ordersRouter.post("/:id/report-sos", reportSosHandler);
ordersRouter.post("/:id/resolve-dispute", resolveDisputeHandler);
