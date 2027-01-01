import type Stripe from "stripe";
import { stripe } from "../../../config/stripe.config.js";
import AppError from "../../../utils/errors/AppError.js";

export const createStripeCheckoutSession = async (
  paymentId: string,
  orderId: string,
  amount: number,
  currency: string,
): Promise<Stripe.Checkout.Session> => {
  const session = await stripe.checkout.sessions.create(
    {
      mode: "payment",
      metadata: {
        orderId,
        paymentId,
      },
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency,
            unit_amount: amount,
            product_data: {
              name: `Nizak Order ${orderId}`,
            },
          },
        },
      ],
      success_url: "http://localhost:5000/success",
      cancel_url: "http://localhost:5000/cancel",
    },
    { idempotencyKey: `nizak-checkout-${paymentId}` },
  );

  return session;
};

export const getStripeCheckoutSession = async (sessionId: string) => {
  return await stripe.checkout.sessions.retrieve(sessionId);
};

export const verifyStripeWebhook = (
  payload: Buffer,
  signature: string,
): Stripe.Event => {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    throw new Error("Stripe webhook secret not configured");
  }

  try {
    return stripe.webhooks.constructEvent(payload, signature, secret);
  } catch {
    throw new AppError("Invalid Stripe webhook", 400);
  }
};
