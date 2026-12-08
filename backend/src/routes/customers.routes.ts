import { Router } from "express";
import {
  createCustomer,
  deleteCustomer,
  listCustomers,
  topUpCustomerWallet,
  updateCustomer,
} from "../controllers/customers.controller.js";

export const customersRouter = Router();

customersRouter.get("/", listCustomers);
customersRouter.post("/", createCustomer);
customersRouter.put("/:id", updateCustomer);
customersRouter.post("/:id/top-up", topUpCustomerWallet);
customersRouter.delete("/:id", deleteCustomer);
