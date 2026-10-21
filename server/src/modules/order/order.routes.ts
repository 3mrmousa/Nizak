import { Router } from "express";
import { checkout, getMyOrders, getOrderById, getAllOrders, updateStatus } from "./order.controller.js";
import { authenticate, requireRole } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import {
  checkoutSchema,
  getOrderByIdSchema,
  updateOrderStatusSchema,
} from "./order.schema.js";

export const orderRouter = Router();

orderRouter.post("/checkout", authenticate, validate(checkoutSchema), checkout);
orderRouter.get("/my-orders", authenticate, getMyOrders);
orderRouter.get("/:id", authenticate, validate(getOrderByIdSchema), getOrderById);
orderRouter.get("/", authenticate, requireRole("ADMIN"), getAllOrders);
orderRouter.patch(
  "/:id/status",
  authenticate,
  requireRole("ADMIN"),
  validate(updateOrderStatusSchema),
  updateStatus,
);
