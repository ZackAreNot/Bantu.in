import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { sendSuccess } from "../lib/response.js";

export const healthRouter = Router();

healthRouter.get("/", async (_req, res) => {
  await prisma.$queryRaw`SELECT 1`;
  return sendSuccess(res, {
    status: "ok",
    database: "connected",
  });
});
