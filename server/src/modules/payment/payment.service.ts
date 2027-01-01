import { db } from "../../prisma/db.js";
import AppError from "../../utils/errors/AppError.js";
import type { InitiatePaymentBodyInput } from "./payment.schema.js";
import {
  createStripeCheckoutSession,
  getStripeCheckoutSession,
} from "./providers/stripe.provider.js";
import type Stripe from "stripe";
import { toMinorUnits } from "../../utils/payment/payment.utils.js";
// ========================= CUSTOMER OPERATIONS =========================

export async function initiatePayment(
  userId: string,
  input: InitiatePaymentBodyInput,
) {
  const { orderId, provider } = input;

  if (provider === "CASH_ON_DELIVERY") {
    throw new AppError("Cash On Delivery Enabled", 400);
  }

  if (provider !== "STRIPE") {
    // temp
    throw new AppError("Temporary Error We Need Only Stripe now", 400);
  }

  const paymentDetails = await db.transaction(async (tx) => {
    const order = await tx.orm.public.CustomerOrder.where({
      id: orderId,
      userId,
    })
      .forNoKeyUpdate()
      .first();

    if (!order) {
      throw new AppError("Order not found", 404);
    }

    if (order.status !== "PENDING") {
      throw new AppError("Order is not awaiting payment", 400);
    }

    const payments = await tx.orm.public.Payment.where({ orderId }).all();

    if (payments.some((p) => p.status === "SUCCEEDED")) {
      throw new AppError("Order already paid", 400);
    }

    // temp
    if (
      payments.some((p) => p.status === "PENDING" && p.provider !== "STRIPE")
    ) {
      throw new AppError("Order has another pending payment", 400);
    }

    const amount = toMinorUnits(order.totalAmount);

    const existingPayment = payments.find(
      (p) => p.status === "PENDING" && p.provider === "STRIPE",
    );

    const payment =
      existingPayment ??
      (await tx.orm.public.Payment.create({
        orderId: order.id,
        amount: order.totalAmount,
        provider,
        status: "PENDING",
        currency: order.currency,
      }));

    return {
      paymentId: payment.id,
      orderId,
      amount: amount,
      currency: order.currency.toLowerCase(),
      transactionId: payment.transactionId,
    };
  });

  const session = paymentDetails.transactionId
    ? await getStripeCheckoutSession(paymentDetails.transactionId)
    : await createStripeCheckoutSession(
        paymentDetails.paymentId,
        paymentDetails.orderId,
        paymentDetails.amount,
        paymentDetails.currency,
      );

  if (session.status !== "open" || !session.url) {
    throw new AppError("Checkout session is not open", 409);
  }

  if (
    session.metadata?.paymentId !== paymentDetails.paymentId ||
    session.metadata?.orderId !== paymentDetails.orderId ||
    session.amount_total !== paymentDetails.amount ||
    session.currency !== paymentDetails.currency
  ) {
    throw new AppError("Checkout session mismatch", 409);
  }

  await db.transaction(async (tx) => {
    const order = await tx.orm.public.CustomerOrder.where({
      id: orderId,
      userId,
    })
      .forNoKeyUpdate()
      .first();

    if (!order) {
      throw new AppError("Order not fount", 404);
    }

    if (order.status === "CANCELLED") {
      throw new AppError("Order has already been cancelled", 409);
    }

    if (order.status !== "PENDING") {
      throw new AppError("Order is not awaiting payment", 400);
    }

    const payment = await tx.orm.public.Payment.where({
      id: paymentDetails.paymentId,
      orderId: order.id,
    }).first();

    if (!payment) {
      throw new AppError("Payment not found", 404);
    }

    if (payment.status !== "PENDING") {
      throw new AppError("Payment is not pending", 409);
    }

    // temp
    if (payment.provider !== "STRIPE") {
      throw new AppError("Temporary Error We Need Only Stripe now", 400);
    }

    if (
      payment.transactionId !== null &&
      payment.transactionId !== session.id
    ) {
      throw new AppError("You session has already been processed", 409);
    }

    if (payment.transactionId === null) {
      await tx.orm.public.Payment.where({
        id: payment.id,
      }).update({
        transactionId: session.id,
      });
    }
  });

  return {
    ...paymentDetails,
    transactionId: session.id,
    checkoutUrl: session.url,
  };
}

export async function getPaymentByOrderId(
  orderId: string,
  userId: string,
  role: "CUSTOMER" | "ADMIN",
) {
  const order = await db.orm.public.CustomerOrder.first({ id: orderId });
  if (!order || (role !== "ADMIN" && order.userId !== userId)) {
    throw new AppError("Order not found", 404);
  }

  const payments = await db.orm.public.Payment.where((p) =>
    p.orderId.eq(orderId),
  ).all();

  return { orderId, payments };
}

// ========================= WEBHOOKS =========================

export async function handleWebhook(event: Stripe.Event) {
  if (event.type !== "checkout.session.completed") {
    return;
  }

  const session = event.data.object;

  if (session.payment_status !== "paid") return;

  const orderId = session.metadata?.orderId;
  const paymentId = session.metadata?.paymentId;

  if (!orderId || !paymentId) return;

  await db.transaction(async (tx) => {
    const order = await tx.orm.public.CustomerOrder.where({ id: orderId })
      .forNoKeyUpdate()
      .first();

    if (!order) {
      throw new AppError("Order not found", 404);
    }

    const payment = await tx.orm.public.Payment.where({
      id: paymentId,
      orderId: order.id,
    }).first();

    if (!payment) {
      throw new AppError("Payment not found", 404);
    }

    // temp
    if (payment.provider !== "STRIPE") {
      throw new AppError("Temporary Error We Need Only Stripe now", 400);
    }

    if (payment.transactionId !== session.id) {
      throw new AppError("Session mismatch", 409);
    }

    if (session.amount_total !== toMinorUnits(payment.amount)) {
      throw new AppError("Payment amount mismatch", 409);
    }

    if (session.currency !== payment.currency.toLowerCase()) {
      throw new AppError("Payment currency mismatch", 409);
    }

    if (toMinorUnits(payment.amount) !== toMinorUnits(order.totalAmount)) {
      throw new AppError("Payment amount mismatch", 409);
    }

    if (payment.currency.toLowerCase() !== order.currency.toLowerCase()) {
      throw new AppError("Payment currency mismatch", 409);
    }

    if (payment.status === "SUCCEEDED") return;

    if (payment.status !== "PENDING") {
      throw new AppError("Invalid payment", 409);
    }

    if (order.status !== "PENDING") {
      throw new AppError("Order is not awaiting payment", 409);
    }

    await tx.orm.public.Payment.where({ id: payment.id }).update({
      status: "SUCCEEDED",
      paidAt: new Date().toISOString(),
    });

    await tx.orm.public.CustomerOrder.where({ id: order.id }).update({
      status: "CONFIRMED",
    });
  });
}

export const paymentService = {
  initiatePayment,
  getPaymentByOrderId,
  handleWebhook,
};
