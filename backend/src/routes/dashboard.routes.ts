import { Router } from "express";
import { getDashboardSummary } from "../controllers/dashboard.controller.js";
import { requireRole } from "../middlewares/auth.js";

const adminOnly = requireRole("ADMIN");

export const dashboardRouter = Router();

dashboardRouter.get("/summary", adminOnly, getDashboardSummary);
