import { Router } from "express";
import { loginHandler, meHandler, registerHandler, updateMeHandler } from "../controllers/auth.controller.js";
import { requireAuth } from "../middlewares/auth.js";

export const authRouter = Router();

authRouter.post("/login", loginHandler);
authRouter.post("/register", registerHandler);
authRouter.get("/me", requireAuth, meHandler);
authRouter.put("/me", requireAuth, updateMeHandler);
