import { Router } from "express";
import { initiate, webhook, getByOrder } from "./payment.controller.js";
import { authenticate } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import {
  initiatePaymentSchema,
  webhookPaymentSchema,
  getPaymentByOrderSchema,
} from "./payment.schema.js";

export const paymentRouter = Router();

paymentRouter.post("/initiate", authenticate, validate(initiatePaymentSchema), initiate);
paymentRouter.post("/webhook", validate(webhookPaymentSchema), webhook);
paymentRouter.get("/order/:orderId", authenticate, validate(getPaymentByOrderSchema), getByOrder);
