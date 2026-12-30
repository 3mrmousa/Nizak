import { Router } from "express";
import { initiate, getByOrder, webhook } from "./payment.controller.js";
import { authenticate } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import {
  initiatePaymentSchema,
  getPaymentByOrderSchema,
} from "./payment.schema.js";

export const paymentRouter = Router();

// Customer
paymentRouter.post(
  "/initiate",
  authenticate,
  validate(initiatePaymentSchema),
  initiate,
);
paymentRouter.get(
  "/order/:orderId",
  authenticate,
  validate(getPaymentByOrderSchema),
  getByOrder,
);

// Webhooks
paymentRouter.post("/webhook", webhook);
