import { describe, it, expect, afterAll, beforeAll, vi } from "vitest";
import { db } from "../src/prisma/db.js";
import { categoryService } from "../src/modules/category/category.service.js";
import { userService } from "../src/modules/user/user.service.js";
import { productService } from "../src/modules/product/product.service.js";
import { cartService } from "../src/modules/cart/cart.service.js";
import { orderService } from "../src/modules/order/order.service.js";
import { paymentService } from "../src/modules/payment/payment.service.js";
// import { hashPassword } from "../src/utils/password/passwordFunctions.js";
import { getStripeCheckoutSession } from "../src/modules/payment/providers/stripe.provider.js";
import crypto from "node:crypto";
import { resetDB } from "./helpers/reset-db.js";
import Decimal from "decimal.js";
import { toMinorUnits } from "../src/utils/payment/payment.utils.js";
import type Stripe from "stripe";

vi.mock("../src/modules/payment/providers/stripe.provider.js", () => {
  const sessions = new Map();

  return {
    createStripeCheckoutSession: vi.fn(
      async (paymentId, orderId, amount, currency) => {
        const session = {
          id: `cs_test_${paymentId}`,
          status: "open",
          url: "https://checkout.example.test",
          metadata: { paymentId, orderId },
          amount_total: amount,
          currency,
        };

        sessions.set(session.id, session);
        return session;
      },
    ),
    getStripeCheckoutSession: vi.fn(async (id) => sessions.get(id)),
  };
});

let category: Awaited<ReturnType<typeof categoryService.createCategory>>;
let customer: Awaited<ReturnType<typeof db.orm.public.User.create>>;
let address: Awaited<ReturnType<typeof userService.addAddress>>;
let product: Awaited<ReturnType<typeof productService.createProduct>>;
let cart: Awaited<ReturnType<typeof cartService.addItem>>;
let order: Awaited<ReturnType<typeof orderService.checkout>>;
let payment: Awaited<ReturnType<typeof paymentService.initiatePayment>>;

let provider = "STRIPE";

describe("Payment Flow", () => {
  beforeAll(async () => {
    await resetDB();
  });
  afterAll(async () => {
    await resetDB();
  });

  it("connects to the test database", async () => {
    const categories = await db.orm.public.Category.where({
      slug: "test_connection-probe",
    }).all();

    expect(Array.isArray(categories)).toBe(true);
  });

  it("creates a category", async () => {
    category = await categoryService.createCategory({
      name: `test-category-${crypto.randomUUID()}`,
    });

    expect(category.id).toBeDefined();
    expect(category.slug).toBeTruthy();
  });

  it("creates a customer", async () => {
    const id = 123;

    // const hashedPassword = await hashPassword("TestPassword123!")

    customer = await db.orm.public.User.create({
      name: `test-customer-${id}`,
      email: `test-${id}@example.test`,
      password: `tes-password`,
      phoneNumber: `01010101010`,
      role: "CUSTOMER",
      status: "ACTIVE",
      emailVerified: true,
    });

    const profile = await userService.getProfile(customer.id);
    expect(profile.role).toBe("CUSTOMER");
    expect(profile.emailVerified).toBe(true);
  });

  it("Create a address", async () => {
    address = await userService.addAddress(customer.id, {
      label: "Home",
      countryCode: "EG",
      governorate: "Giza",
      city: "6th of October",
      street: "Test Street",
    });

    expect(address.userId).toBe(customer.id);
    expect(address.isDefault).toBe(true);
  });

  it("Create a product", async () => {
    const productName = `test-name-${crypto.randomUUID()}`;
    product = await productService.createProduct({
      categoryId: category.id,
      status: "ACTIVE",
      name: productName,
      variants: [{ color: "Black", size: "M", price: 150.49, stock: 10 }],
    });

    expect(product.categoryId).toBe(category.id);
    expect(product.variants[0].price).toBe("150.49");
    expect(product.variants[0].stock).toBe(10);
    expect(product.variants).toHaveLength(1);
  });

  it("Create a cart", async () => {
    cart = await cartService.addItem(customer.id, {
      variantId: product.variants[0].id,
      quantity: 2,
    });
    const productAfterUpdate = await productService.getProductById(product.id);

    expect(productAfterUpdate.variants[0].stock).toBe(10);
    expect(cart.items[0].quantity).toBe(2);
  });

  it("Create a order", async () => {
    order = await orderService.checkout(customer.id, {
      addressId: address.id,
      paymentProvider: "STRIPE",
    });

    const expectedTotal = new Decimal(cart.totalAmount).plus(50);

    expect(order.status).toBe("PENDING");
    expect(order.totalAmount).toBe(expectedTotal.toString());
    expect(order.shippingAddress).toMatchObject({
      city: address.city,
      street: address.street,
    });
  });

  it("Check payments, exprected 0 payments", async () => {
    const payments = await db.orm.public.Payment.where({
      orderId: order.id,
    }).all();

    expect(payments).toHaveLength(0);
  });

  it("Creates only one payment under concurrent requests", async () => {
    const input = {
      orderId: order.id,
      provider: "STRIPE" as const,
    };
    let secondPayment: Awaited<
      ReturnType<typeof paymentService.initiatePayment>
    >;

    [payment, secondPayment] = await Promise.all([
      paymentService.initiatePayment(customer.id, input),
      paymentService.initiatePayment(customer.id, input),
    ]);

    const total = toMinorUnits(order.totalAmount);

    const payments = await db.orm.public.Payment.where({
      orderId: order.id,
    }).all();

    expect(payments).toHaveLength(1);
    expect(payments[0]).toMatchObject({
      id: payment.paymentId,
      status: "PENDING",
      provider: provider,
      amount: order.totalAmount,
      currency: order.currency,
      transactionId: payment.transactionId,
    });
    expect(payment.orderId).toBe(order.id);
    expect(payment.amount).toBe(total);
    expect(payment.currency).toBe("egp");
    expect(secondPayment.paymentId).toBe(payment.paymentId);
    expect(payment.transactionId).toBe(`cs_test_${payment.paymentId}`);
    expect(secondPayment.transactionId).toBe(payment.transactionId);
  });

  it("Check idempotency on payment", async () => {
    const newPayment = await paymentService.initiatePayment(customer.id, {
      orderId: order.id,
      provider: "STRIPE",
    });

    const payments = await db.orm.public.Payment.where({
      orderId: order.id,
    }).all();

    expect(payments).toHaveLength(1);
    expect(newPayment.paymentId).toBe(payment.paymentId);
    expect(newPayment.transactionId).toBe(payment.transactionId);
    expect(newPayment.checkoutUrl).toBe(payment.checkoutUrl);
    expect(getStripeCheckoutSession).toHaveBeenCalledWith(
      payment.transactionId,
    );
  });

  it("handles a successful Stripe payment", async () => {
    const event = {
      type: "checkout.session.completed",
      data: {
        object: {
          id: payment.transactionId,
          payment_status: "paid",
          amount_total: 35098,
          currency: "egp",
          metadata: {
            paymentId: payment.paymentId,
            orderId: order.id,
          },
        },
      },
    };

    await paymentService.handleWebhook(event as unknown as Stripe.Event);

    const updatedPayment = await db.orm.public.Payment.where({
      id: payment.paymentId,
    }).first();
    const updatedOrder = await db.orm.public.CustomerOrder.where({
      id: order.id,
    }).first();

    expect(updatedOrder?.status).toBe("CONFIRMED");
    expect(updatedPayment?.status).toBe("SUCCEEDED");
    expect(updatedPayment?.paidAt).toBeTruthy();

    await paymentService.handleWebhook(event as unknown as Stripe.Event);
    const secondPayment = await db.orm.public.Payment.where({
      id: payment.paymentId,
    }).first();

    expect(secondPayment?.paidAt).toBe(updatedPayment?.paidAt);
  });
});
