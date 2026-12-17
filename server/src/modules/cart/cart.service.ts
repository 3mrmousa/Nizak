import { Decimal } from "decimal.js";
import { db } from "../../prisma/db.js";
import AppError from "../../utils/errors/AppError.js";
import getOrCreateActiveCart from "../../utils/cart/getOrCreateActiveCart.js";
import type { AddCartItemBodyInput } from "./cart.schema.js";

// Cart
export async function getCart(userId: string) {
  const cart = await getOrCreateActiveCart(userId);
  const items = await db.orm.public.CartItem.where({ cartId: cart.id }).all();

  const itemsWithVariant = await Promise.all(
    items.map(async (item) => {
      const variant = await db.orm.public.ProductVariant.first({
        id: item.variantId,
      });
      let product = null;
      if (variant) {
        product = await db.orm.public.Product.first({ id: variant.productId });
      }
      const price = variant
        ? new Decimal(variant.price.toString())
        : new Decimal(0);
      const lineTotal = price.mul(item.quantity);
      return {
        id: item.id,
        variantId: item.variantId,
        quantity: item.quantity,
        variant,
        product,
        lineTotal: lineTotal.toFixed(2),
      };
    }),
  );

  const totalAmount = itemsWithVariant
    .reduce((sum, i) => sum.plus(i.lineTotal), new Decimal(0))
    .toFixed(2);

  return {
    cartId: cart.id,
    userId,
    status: cart.status,
    items: itemsWithVariant,
    totalAmount,
  };
}

export async function clearCart(userId: string) {
  const cart = await getOrCreateActiveCart(userId);
  await db.orm.public.CartItem.where((ci) => ci.cartId.eq(cart.id)).deleteAll();
  return { userId, cleared: true };
}

// Cart Items
export async function addItem(userId: string, input: AddCartItemBodyInput) {
  const variant = await db.orm.public.ProductVariant.where({
    id: input.variantId,
  })
    .include("product")
    .first();
  if (!variant || variant.product.status !== "ACTIVE") {
    throw new AppError("Product variant not found or unavailable", 404);
  }

  const cart = await getOrCreateActiveCart(userId);

  await db.transaction(async (tx) => {
    await tx.orm.public.Cart.where({ id: cart.id }).forNoKeyUpdate().first();

    const existingItem = await tx.orm.public.CartItem.where({
      cartId: cart.id,
      variantId: input.variantId,
    }).first();

    const newQuantity = existingItem
      ? existingItem.quantity + input.quantity
      : input.quantity;

    if (variant.stock < newQuantity) {
      throw new AppError(
        `Insufficient stock. Only ${variant.stock} available`,
        400,
      );
    }

    if (existingItem) {
      await tx.orm.public.CartItem.where({ id: existingItem.id }).update({
        quantity: newQuantity,
      });
    } else {
      await tx.orm.public.CartItem.create({
        cartId: cart.id,
        variantId: input.variantId,
        quantity: newQuantity,
      });
    }
  });

  return getCart(userId);
}

export async function decreaseItem(userId: string, cartItemId: string) {
  const cart = await getOrCreateActiveCart(userId);

  await db.transaction(async (tx) => {
    await tx.orm.public.Cart.where({ id: cart.id }).forNoKeyUpdate().first();

    const item = await tx.orm.public.CartItem.first({ id: cartItemId });
    if (!item || item.cartId !== cart.id) {
      throw new AppError("Cart item not found in your cart", 404);
    }

    if (item.quantity > 1) {
      await tx.orm.public.CartItem.where({ id: cartItemId }).update({
        quantity: item.quantity - 1,
      });
    } else {
      await tx.orm.public.CartItem.where({ id: cartItemId }).delete();
    }
  });

  return getCart(userId);
}

export async function removeItem(userId: string, cartItemId: string) {
  const cart = await getOrCreateActiveCart(userId);

  const item = await db.orm.public.CartItem.first({ id: cartItemId });
  if (!item || item.cartId !== cart.id) {
    throw new AppError("Cart item not found in your cart", 404);
  }

  await db.orm.public.CartItem.where({ id: cartItemId }).delete();
  return getCart(userId);
}

export const cartService = {
  getCart,
  clearCart,
  addItem,
  decreaseItem,
  removeItem,
};
