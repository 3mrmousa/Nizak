import { Decimal } from "decimal.js";
import { db } from "../../prisma/db.js";
import AppError from "../../utils/errors/AppError.js";
import {
  DEFAULT_CURRENCY,
  DEFAULT_SHIPPING_FEE,
  generateOrderNumber,
} from "../../utils/order/order.utils.js";
import type {
  CheckoutBodyInput,
  CancelOrderBodyInput,
  UpdateOrderStatusBodyInput,
} from "./order.schema.js";

type OrderTx = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function restoreStockAndFailPendingPayments(
  tx: OrderTx,
  orderId: string,
): Promise<void> {
  const orderItems = await tx.orm.public.OrderItem.where({ orderId }).all();

  const sortedItems = [...orderItems].sort((a, b) =>
    (a.variantId ?? "").localeCompare(b.variantId ?? ""),
  );

  for (const item of sortedItems) {
    if (!item.variantId) continue;

    const variant = await tx.orm.public.ProductVariant.where({
      id: item.variantId,
    })
      .forNoKeyUpdate()
      .first();

    if (variant) {
      await tx.orm.public.ProductVariant.where({ id: variant.id }).update({
        stock: variant.stock + item.quantity,
      });
    }
  }

  await tx.orm.public.Payment.where({
    orderId,
    status: "PENDING",
  }).updateAll({ status: "FAILED" });
}

export async function checkout(userId: string, input: CheckoutBodyInput) {
  const savedAddress = await db.orm.public.Address.where({
    id: input.addressId,
    userId,
  }).first();
  if (!savedAddress) {
    throw new AppError("Shipping address not found", 404);
  }

  // Immutable snapshot of the address at order time
  const shippingAddressSnapshot = {
    label: savedAddress.label,
    countryCode: savedAddress.countryCode,
    governorate: savedAddress.governorate,
    city: savedAddress.city,
    area: savedAddress.area,
    street: savedAddress.street,
    building: savedAddress.building,
    floor: savedAddress.floor,
    apartment: savedAddress.apartment,
    landmark: savedAddress.landmark,
    phoneNumber: savedAddress.phoneNumber,
    latitude: savedAddress.latitude,
    longitude: savedAddress.longitude,
  };
  
  return await db.transaction(async (tx) => {
    const cart = await tx.orm.public.Cart.where({ userId, status: "ACTIVE" })
      .forNoKeyUpdate()
      .first();
    if (!cart) {
      throw new AppError("Active cart not found", 404);
    }

    const cartItems = await tx.orm.public.CartItem.where({
      cartId: cart.id,
    }).all();
    if (cartItems.length === 0) {
      throw new AppError("Your cart is empty", 400);
    }

    // Lock variants in deterministic order to avoid deadlocks across concurrent checkouts
    const sortedCartItems = [...cartItems].sort((a, b) =>
      a.variantId.localeCompare(b.variantId),
    );

    let subtotal = new Decimal(0);
    const preparedItems = [];

    for (const item of sortedCartItems) {
      const variant = await tx.orm.public.ProductVariant.where({
        id: item.variantId,
      })
        .forNoKeyUpdate()
        .first();
      if (!variant) {
        throw new AppError(
          "One of the products in your cart is no longer available",
          400,
        );
      }

      const product = await tx.orm.public.Product.first({
        id: variant.productId,
      });
      if (!product || product.status !== "ACTIVE") {
        throw new AppError(
          `Product ${product?.name ?? variant.sku} is no longer available`,
          400,
        );
      }

      if (variant.stock < item.quantity) {
        throw new AppError(
          `Product variant ${variant.sku} has ${variant.stock} in stock`,
          400,
        );
      }

      const unitPrice = new Decimal(variant.price.toString());
      const lineTotal = unitPrice.mul(item.quantity);
      subtotal = subtotal.plus(lineTotal);

      preparedItems.push({
        variantId: variant.id,
        productName: product.name,
        sku: variant.sku,
        size: variant.size,
        color: variant.color,
        unitPrice: unitPrice.toFixed(2),
        quantity: item.quantity,
        lineTotal: lineTotal.toFixed(2),
        remainingStock: variant.stock - item.quantity,
      });
    }

    const shippingFee = new Decimal(DEFAULT_SHIPPING_FEE);
    const totalAmount = subtotal.plus(shippingFee);

    const order = await tx.orm.public.CustomerOrder.create({
      userId,
      addressId: savedAddress.id,
      orderNumber: generateOrderNumber(),
      status: "PENDING",
      cancellationReason: null,
      currency: DEFAULT_CURRENCY,
      subtotal: subtotal.toFixed(2),
      shippingFee: shippingFee.toFixed(2),
      totalAmount: totalAmount.toFixed(2),
      shippingAddress: shippingAddressSnapshot,
    });

    const createdOrderItems = [];
    for (const item of preparedItems) {
      const orderItem = await tx.orm.public.OrderItem.create({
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

      await tx.orm.public.ProductVariant.where({ id: item.variantId }).update({
        stock: item.remainingStock,
      });
    }

    await tx.orm.public.Cart.where({ id: cart.id }).update({
      status: "CONVERTED",
    });
    await tx.orm.public.CartItem.where({ cartId: cart.id }).deleteAll();

    if (input.paymentProvider === "CASH_ON_DELIVERY") {
      await tx.orm.public.Payment.create({
        orderId: order.id,
        provider: "CASH_ON_DELIVERY",
        status: "PENDING",
        amount: totalAmount.toFixed(2),
        currency: DEFAULT_CURRENCY,
        transactionId: null,
        paidAt: null,
      });
    }

    return {
      ...order,
      items: createdOrderItems,
    };
  });
}

export async function listUserOrders(userId: string) {
  const orders = await db.orm.public.CustomerOrder.where({ userId })
    .include("orderItems")
    .orderBy((o) => o.createdAt.desc())
    .all();
  return { orders };
}

export async function getOrderById(orderId: string, userId?: string) {
  const order = await db.orm.public.CustomerOrder.where({ id: orderId })
    .include("orderItems")
    .include("payments")
    .first();
  if (!order) {
    throw new AppError("Order not found", 404);
  }
  if (userId && order.userId !== userId) {
    throw new AppError("Not authorized to view this order", 403);
  }
  return order;
}

export async function cancelMyOrder(
  orderId: string,
  userId: string,
  input: CancelOrderBodyInput,
) {
  return await db.transaction(async (tx) => {
    const order = await tx.orm.public.CustomerOrder.where({ id: orderId })
      .forNoKeyUpdate()
      .first();
    if (!order) {
      throw new AppError("Order not found", 404);
    }

    if (order.userId !== userId) {
      throw new AppError("Not authorized to cancel this order", 403);
    }

    if (order.status !== "PENDING" && order.status !== "CONFIRMED") {
      throw new AppError("Order can no longer be cancelled", 400);
    }

    if (order.status === "CONFIRMED") {
      const payments = await tx.orm.public.Payment.where({ orderId }).all();
      const hasPaidOnline = payments.some(
        (p) => p.status === "SUCCEEDED" && p.provider !== "CASH_ON_DELIVERY",
      );
      if (hasPaidOnline) {
        throw new AppError(
          "Paid orders cannot be self-cancelled. Please contact support for a refund.",
          400,
        );
      }
    }

    await restoreStockAndFailPendingPayments(tx, orderId);

    await tx.orm.public.CustomerOrder.where({ id: orderId }).update({
      status: "CANCELLED",
      cancellationReason: input.cancellationReason,
    });

    const updated = await tx.orm.public.CustomerOrder.where({ id: orderId })
      .include("orderItems")
      .include("payments")
      .first();
    return updated!;
  });
}

// Admin - Orders
export async function listAllOrders() {
  const orders = await db.orm.public.CustomerOrder.include("orderItems")
    .orderBy((o) => o.createdAt.desc())
    .all();
  return { orders, total: orders.length };
}

export async function updateStatus(
  orderId: string,
  input: UpdateOrderStatusBodyInput,
) {
  return await db.transaction(async (tx) => {
    const order = await tx.orm.public.CustomerOrder.where({ id: orderId })
      .forNoKeyUpdate()
      .first();
    if (!order) {
      throw new AppError("Order not found", 404);
    }

    if (order.status === input.status) {
      return order;
    }

    if (order.status === "CANCELLED" || order.status === "DELIVERED") {
      throw new AppError(
        `Cannot change status of a ${order.status.toLowerCase()} order`,
        400,
      );
    }

    if (input.status === "CANCELLED") {
      await restoreStockAndFailPendingPayments(tx, orderId);

      await tx.orm.public.CustomerOrder.where({ id: orderId }).update({
        status: "CANCELLED",
        cancellationReason: input.cancellationReason ?? null,
      });
    } else if (input.status === "DELIVERED") {
      // Mark pending cash-on-delivery payment as succeeded on delivery
      await tx.orm.public.Payment.where({
        orderId,
        provider: "CASH_ON_DELIVERY",
        status: "PENDING",
      }).updateAll({
        status: "SUCCEEDED",
        paidAt: new Date().toISOString(),
      });

      await tx.orm.public.CustomerOrder.where({ id: orderId }).update({
        status: "DELIVERED",
      });
    } else {
      await tx.orm.public.CustomerOrder.where({ id: orderId }).update({
        status: input.status,
      });
    }

    const updated = await tx.orm.public.CustomerOrder.where({ id: orderId })
      .include("orderItems")
      .include("payments")
      .first();
    return updated!;
  });
}

export const orderService = {
  checkout,
  listUserOrders,
  getOrderById,
  cancelMyOrder,
  listAllOrders,
  updateStatus,
};
