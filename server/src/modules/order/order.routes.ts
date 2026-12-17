import { Router } from "express";
import {
  checkout,
  getMyOrders,
  getOrderById,
  cancelMyOrder,
  getAllOrders,
  updateStatus,
} from "./order.controller.js";
import { authenticate, requireRole } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import {
  checkoutSchema,
  getOrderByIdSchema,
  cancelOrderSchema,
  updateOrderStatusSchema,
} from "./order.schema.js";

export const orderRouter = Router();

orderRouter.use(authenticate)

// Customer - Orders
orderRouter.post("/checkout", validate(checkoutSchema), checkout);
orderRouter.get("/my-orders", getMyOrders);
orderRouter.get("/:id", validate(getOrderByIdSchema), getOrderById);
orderRouter.patch("/:id/cancel", validate(cancelOrderSchema), cancelMyOrder);

// Admin - Orders
orderRouter.get("/", requireRole("ADMIN"), getAllOrders);
orderRouter.patch(
  "/:id/status",
  requireRole("ADMIN"),
  validate(updateOrderStatusSchema),
  updateStatus,
);