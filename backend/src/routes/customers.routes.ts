import { Router } from "express";
import {
  createCustomer,
  deleteCustomer,
  listCustomers,
  topUpCustomerWallet,
  updateCustomer,
} from "../controllers/customers.controller.js";
import { requireRole } from "../middlewares/auth.js";

const adminOnly = requireRole("ADMIN");
const customerOrAdmin = requireRole("CUSTOMER", "ADMIN");

export const customersRouter = Router();

customersRouter.get("/", adminOnly, listCustomers);
customersRouter.post("/", adminOnly, createCustomer);
customersRouter.put("/:id", customerOrAdmin, updateCustomer);
customersRouter.post("/:id/top-up", customerOrAdmin, topUpCustomerWallet);
customersRouter.delete("/:id", adminOnly, deleteCustomer);
