import { Router } from "express";
import {
  createWorker,
  deleteWorker,
  listWorkers,
  updateWorker,
} from "../controllers/workers.controller.js";
import { requireRole } from "../middlewares/auth.js";

const adminOnly = requireRole("ADMIN");
const workerOrAdmin = requireRole("WORKER", "ADMIN");

export const workersRouter = Router();

workersRouter.get("/", adminOnly, listWorkers);
workersRouter.post("/", adminOnly, createWorker);
workersRouter.put("/:id", workerOrAdmin, updateWorker);
workersRouter.delete("/:id", adminOnly, deleteWorker);
