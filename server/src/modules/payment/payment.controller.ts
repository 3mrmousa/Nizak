import type { Request, Response } from "express";
import type { AuthRequest } from "../../middlewares/auth.middleware.js";
import { asyncHandler } from "../../utils/errors/asyncHandler.js";
import { sendSuccess } from "../../utils/response/sendResponse.js";
import * as paymentService from "./payment.service.js";
import type {
  InitiatePaymentBodyInput,
  GetPaymentByOrderParamsInput,
} from "./payment.schema.js";
import AppError from "../../utils/errors/AppError.js";
import { verifyStripeWebhook } from "./providers/stripe.provider.js";

// ========================= CUSTOMER =========================

export const initiate = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const body = req.body as InitiatePaymentBodyInput;
    const result = await paymentService.initiatePayment(req.user.id, body);
    sendSuccess(res, {
      message: "Payment details prepared",
      data: result,
    });
  },
);

export const getByOrder = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const params = req.params as GetPaymentByOrderParamsInput;
    const result = await paymentService.getPaymentByOrderId(
      params.orderId,
      req.user.id,
      req.user.role,
    );
    sendSuccess(res, {
      message: "Payment fetched successfully",
      data: result,
    });
  },
);

// ========================= WEBHOOKS =========================

export const webhook = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const signature = req.get("stripe-signature");

    if (!signature || !Buffer.isBuffer(req.body)) {
      throw new AppError("Invalid webhook request", 400);
    }

    const event = verifyStripeWebhook(req.body, signature);

    await paymentService.handleWebhook(event);

    sendSuccess(res, {
      message: "Webhook processed successfully",
    });
  },
);

export const paymentController = {
  initiate,
  getByOrder,
  webhook,
};
