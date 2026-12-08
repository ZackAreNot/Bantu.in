import { Router } from "express";
import {
  createWorker,
  deleteWorker,
  listWorkers,
  updateWorker,
} from "../controllers/workers.controller.js";

export const workersRouter = Router();

workersRouter.get("/", listWorkers);
workersRouter.post("/", createWorker);
workersRouter.put("/:id", updateWorker);
workersRouter.delete("/:id", deleteWorker);
