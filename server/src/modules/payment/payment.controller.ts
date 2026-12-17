import type { Request, Response } from "express";
import { asyncHandler } from "../../utils/errors/asyncHandler.js";
import { sendSuccess } from "../../utils/response/sendResponse.js";
import * as paymentService from "./payment.service.js";
import type {
  InitiatePaymentBodyInput,
  WebhookPaymentBodyInput,
  GetPaymentByOrderParamsInput,
} from "./payment.schema.js";

// Customer - Payments
export const initiate = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const body = req.body as InitiatePaymentBodyInput;
  const result = await paymentService.initiatePayment(body);
  sendSuccess(res, {
    message: "Payment initiated successfully",
    data: result,
  });
});

export const getByOrder = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const params = req.params as GetPaymentByOrderParamsInput;
  const result = await paymentService.getPaymentByOrderId(params.orderId);
  sendSuccess(res, {
    message: "Payment fetched successfully",
    data: result,
  });
});

// Payment Webhook
export const webhook = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const body = req.body as WebhookPaymentBodyInput;
  const result = await paymentService.handleWebhook(body);
  sendSuccess(res, {
    message: "Webhook processed successfully",
    data: result,
  });
});

export const paymentController = {
  initiate,
  getByOrder,
  webhook,
};
