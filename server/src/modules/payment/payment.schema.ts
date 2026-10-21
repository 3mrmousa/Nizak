import { z } from "zod";

export const initiatePaymentSchema = z.object({
  body: z.object({
    orderId: z.string().uuid("Invalid order ID"),
    provider: z.enum(["PAYMOB", "STRIPE", "CASH_ON_DELIVERY", "OTHER"]),
  }),
});

export const webhookPaymentSchema = z.object({
  body: z.object({
    provider: z.enum(["PAYMOB", "STRIPE", "OTHER"]),
    payload: z.record(z.string(), z.any()),
  }),
});

export const getPaymentByOrderSchema = z.object({
  params: z.object({
    orderId: z.string().uuid("Invalid order ID"),
  }),
});

export type InitiatePaymentSchema = z.infer<typeof initiatePaymentSchema>;
export type InitiatePaymentBodyInput = InitiatePaymentSchema["body"];

export type WebhookPaymentSchema = z.infer<typeof webhookPaymentSchema>;
export type WebhookPaymentBodyInput = WebhookPaymentSchema["body"];

export type GetPaymentByOrderSchema = z.infer<typeof getPaymentByOrderSchema>;
export type GetPaymentByOrderParamsInput = GetPaymentByOrderSchema["params"];
