import type { Request, Response } from "express";
import { asyncHandler } from "../../utils/errors/asyncHandler.js";
import * as paymentService from "./payment.service.js";
import type {
  InitiatePaymentBodyInput,
  WebhookPaymentBodyInput,
  GetPaymentByOrderParamsInput,
} from "./payment.schema.js";

export const initiate = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const body = req.body as InitiatePaymentBodyInput;
  const result = await paymentService.initiatePayment(body);
  res.status(200).json({
    status: "success",
    message: "Payment initiated successfully",
    data: result,
  });
});

export const webhook = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const body = req.body as WebhookPaymentBodyInput;
  const result = await paymentService.handleWebhook(body);
  res.status(200).json({
    status: "success",
    message: "Webhook processed successfully",
    data: result,
  });
});

export const getByOrder = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const params = req.params as GetPaymentByOrderParamsInput;
  const result = await paymentService.getPaymentByOrderId(params.orderId);
  res.status(200).json({
    status: "success",
    message: "Payment fetched successfully",
    data: result,
  });
});

export const paymentController = {
  initiate,
  webhook,
  getByOrder,
};
