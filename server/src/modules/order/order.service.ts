import { db } from "../../prisma/db.js";
import AppError from "../../utils/errors/AppError.js";
import { formatPhoneNumber } from "../../utils/phoneNumber/formatPhoneNumber.js";
import type { CheckoutBodyInput, UpdateOrderStatusBodyInput } from "./order.schema.js";

export async function checkout(userId: string, input: CheckoutBodyInput) {
  const cart = await db.orm.public.Cart.where({ userId, status: "ACTIVE" }).first();
  if (!cart) {
    throw new AppError("Active cart not found", 404);
  }

  const cartItems = await db.orm.public.CartItem.where((ci) => ci.cartId.eq(cart.id)).all();
  if (cartItems.length === 0) {
    throw new AppError("Your cart is empty", 400);
  }

  let subtotal = 0;
  const itemsToCreate = [];

  for (const item of cartItems) {
    const variant = await db.orm.public.ProductVariant.first({ id: item.variantId });
    if (!variant) {
      throw new AppError("One of the products in your cart is no longer available", 400);
    }
    if (variant.stock < item.quantity) {
      throw new AppError(`Product variant ${variant.sku} has insufficient stock`, 400);
    }

    const product = await db.orm.public.Product.first({ id: variant.productId });
    const unitPrice = parseFloat(variant.price.toString());
    const lineTotal = unitPrice * item.quantity;
    subtotal += lineTotal;

    itemsToCreate.push({
      variantId: variant.id,
      productName: product?.name ?? "Clothing Item",
      sku: variant.sku,
      size: variant.size,
      color: variant.color,
      unitPrice: unitPrice.toFixed(2),
      quantity: item.quantity,
      lineTotal: lineTotal.toFixed(2),
    });
  }

  const shippingFee = 50.0;
  const totalAmount = subtotal + shippingFee;
  const orderNumber = `NZ-${Date.now().toString().slice(-6)}-${Math.floor(1000 + Math.random() * 9000)}`;

  const formattedAddress = {
    ...input.shippingAddress,
    phone: formatPhoneNumber(input.shippingAddress.phone),
  };

  const order = await db.orm.public.CustomerOrder.create({
    userId,
    orderNumber,
    status: "PENDING",
    currency: "EGP",
    subtotal: subtotal.toFixed(2),
    shippingFee: shippingFee.toFixed(2),
    totalAmount: totalAmount.toFixed(2),
    shippingAddress: formattedAddress,
  });

  const createdOrderItems = [];
  for (const item of itemsToCreate) {
    const orderItem = await db.orm.public.OrderItem.create({
      orderId: order.id,
      variantId: item.variantId,
      productName: item.productName,
      sku: item.sku,
      size: item.size,
      color: item.color,
      unitPrice: item.unitPrice,
      quantity: item.quantity,
      lineTotal: item.lineTotal,
    });
    createdOrderItems.push(orderItem);

    const v = await db.orm.public.ProductVariant.first({ id: item.variantId });
    if (v) {
      await db.orm.public.ProductVariant.where({ id: item.variantId }).update({
        stock: Math.max(0, v.stock - item.quantity),
      });
    }
  }

  await db.orm.public.Cart.where({ id: cart.id }).update({ status: "CONVERTED" });
  await db.orm.public.CartItem.where((ci) => ci.cartId.eq(cart.id)).deleteAll();

  if (input.paymentProvider === "CASH_ON_DELIVERY") {
    await db.orm.public.Payment.create({
      orderId: order.id,
      provider: "CASH_ON_DELIVERY",
      status: "PENDING",
      amount: totalAmount.toFixed(2),
      currency: "EGP",
      transactionId: null,
      paidAt: null,
    });
  }

  return {
    ...order,
    items: createdOrderItems,
  };
}

export async function listUserOrders(userId: string) {
  const orders = await db.orm.public.CustomerOrder.where((o) => o.userId.eq(userId)).all();
  const ordersWithItems = await Promise.all(
    orders.map(async (order) => {
      const items = await db.orm.public.OrderItem.where((oi) => oi.orderId.eq(order.id)).all();
      return { ...order, items };
    }),
  );
  return { orders: ordersWithItems };
}

export async function getOrderById(orderId: string, userId?: string) {
  const order = await db.orm.public.CustomerOrder.first({ id: orderId });
  if (!order) {
    throw new AppError("Order not found", 404);
  }
  if (userId && order.userId !== userId) {
    throw new AppError("Not authorized to view this order", 403);
  }
  const items = await db.orm.public.OrderItem.where((oi) => oi.orderId.eq(order.id)).all();
  const payments = await db.orm.public.Payment.where((p) => p.orderId.eq(order.id)).all();
  return { ...order, items, payments };
}

export async function listAllOrders() {
  const orders = await db.orm.public.CustomerOrder.all();
  const ordersWithItems = await Promise.all(
    orders.map(async (order) => {
      const items = await db.orm.public.OrderItem.where((oi) => oi.orderId.eq(order.id)).all();
      return { ...order, items };
    }),
  );
  return { orders: ordersWithItems, total: ordersWithItems.length };
}

export async function updateStatus(orderId: string, input: UpdateOrderStatusBodyInput) {
  const order = await db.orm.public.CustomerOrder.first({ id: orderId });
  if (!order) {
    throw new AppError("Order not found", 404);
  }
  await db.orm.public.CustomerOrder.where({ id: orderId }).update({
    status: input.status,
  });
  const updated = await db.orm.public.CustomerOrder.first({ id: orderId });
  return updated!;
}

export const orderService = {
  checkout,
  listUserOrders,
  getOrderById,
  listAllOrders,
  updateStatus,
};
