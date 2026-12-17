import { db } from "../../prisma/db.js";
import AppError from "../../utils/errors/AppError.js";
import type {
  InitiatePaymentBodyInput,
  WebhookPaymentBodyInput,
} from "./payment.schema.js";

// Customer - Payments
export async function initiatePayment(input: InitiatePaymentBodyInput) {
  const order = await db.orm.public.CustomerOrder.first({ id: input.orderId });
  if (!order) {
    throw new AppError("Order not found", 404);
  }

  const payment = await db.orm.public.Payment.create({
    orderId: input.orderId,
    provider: input.provider,
    status: "PENDING",
    amount: order.totalAmount,
    currency: order.currency,
    transactionId: null,
    paidAt: null,
  });

  return {
    paymentId: payment.id,
    orderId: payment.orderId,
    provider: payment.provider,
    status: payment.status,
    amount: payment.amount,
    currency: payment.currency,
    clientSecret: `mock_secret_${payment.id}`,
  };
}

export async function getPaymentByOrderId(orderId: string) {
  const payments = await db.orm.public.Payment.where((p) => p.orderId.eq(orderId)).all();
  return { orderId, payments };
}

// Payment Webhook
export async function handleWebhook(input: WebhookPaymentBodyInput) {
  const { provider, payload } = input;
  const transactionId = (payload["id"] || payload["transaction_id"] || payload["order_id"]) as string | undefined;

  let payment = null;
  if (transactionId) {
    payment = await db.orm.public.Payment.where((p) => p.transactionId.eq(transactionId)).first();
  }

  const success = payload["success"] === true || payload["status"] === "succeeded";

  if (payment) {
    const newStatus = success ? "SUCCEEDED" : "FAILED";
    await db.orm.public.Payment.where({ id: payment.id }).update({
      status: newStatus,
      paidAt: success ? new Date().toISOString() : null,
    });

    if (success) {
      await db.orm.public.CustomerOrder.where({ id: payment.orderId }).update({
        status: "CONFIRMED",
      });
    }
  }

  return {
    provider,
    processed: true,
    status: success ? "SUCCEEDED" : "FAILED",
  };
}

export const paymentService = {
  initiatePayment,
  getPaymentByOrderId,
  handleWebhook,
};
