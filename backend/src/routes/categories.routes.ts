import { Router } from "express";
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from "../controllers/categories.controller.js";
import { requireRole } from "../middlewares/auth.js";

const adminOnly = requireRole("ADMIN");

export const categoriesRouter = Router();

categoriesRouter.get("/", listCategories);
categoriesRouter.post("/", adminOnly, createCategory);
categoriesRouter.put("/:id", adminOnly, updateCategory);
categoriesRouter.delete("/:id", adminOnly, deleteCategory);
