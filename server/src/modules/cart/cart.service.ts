import { db } from "../../prisma/db.js";
import AppError from "../../utils/errors/AppError.js";
import type { AddCartItemBodyInput, UpdateCartItemBodyInput } from "./cart.schema.js";

async function getOrCreateActiveCart(userId: string) {
  let cart = await db.orm.public.Cart.where({ userId, status: "ACTIVE" }).first();

  if (!cart) {
    cart = await db.orm.public.Cart.create({
      userId,
      status: "ACTIVE",
    });
  }

  return cart;
}

export async function getCart(userId: string) {
  const cart = await getOrCreateActiveCart(userId);
  const items = await db.orm.public.CartItem.where((ci) =>
    ci.cartId.eq(cart.id),
  ).all();

  const itemsWithVariant = await Promise.all(
    items.map(async (item) => {
      const variant = await db.orm.public.ProductVariant.first({ id: item.variantId });
      let product = null;
      if (variant) {
        product = await db.orm.public.Product.first({ id: variant.productId });
      }
      const price = variant ? parseFloat(variant.price.toString()) : 0;
      const lineTotal = price * item.quantity;
      return {
        id: item.id,
        variantId: item.variantId,
        quantity: item.quantity,
        variant,
        product,
        lineTotal,
      };
    }),
  );

  const totalAmount = itemsWithVariant.reduce((sum, i) => sum + i.lineTotal, 0);

  return {
    cartId: cart.id,
    userId,
    status: cart.status,
    items: itemsWithVariant,
    totalAmount,
  };
}

export async function addItem(userId: string, input: AddCartItemBodyInput) {
  const variant = await db.orm.public.ProductVariant.first({ id: input.variantId });
  if (!variant) {
    throw new AppError("Product variant not found", 404);
  }

  if (variant.stock < input.quantity) {
    throw new AppError(`Insufficient stock. Only ${variant.stock} available`, 400);
  }

  const cart = await getOrCreateActiveCart(userId);

  const existingItem = await db.orm.public.CartItem.where({
    cartId: cart.id,
    variantId: input.variantId,
  }).first();

  if (existingItem) {
    const newQuantity = existingItem.quantity + input.quantity;
    if (variant.stock < newQuantity) {
      throw new AppError(`Insufficient stock. Only ${variant.stock} available`, 400);
    }
    await db.orm.public.CartItem.where({ id: existingItem.id }).update({
      quantity: newQuantity,
    });
  } else {
    await db.orm.public.CartItem.create({
      cartId: cart.id,
      variantId: input.variantId,
      quantity: input.quantity,
    });
  }

  return getCart(userId);
}

export async function updateItemQuantity(
  userId: string,
  cartItemId: string,
  input: UpdateCartItemBodyInput,
) {
  const cart = await getOrCreateActiveCart(userId);

  const item = await db.orm.public.CartItem.first({ id: cartItemId });
  if (!item || item.cartId !== cart.id) {
    throw new AppError("Cart item not found in your cart", 404);
  }

  const variant = await db.orm.public.ProductVariant.first({ id: item.variantId });
  if (variant && variant.stock < input.quantity) {
    throw new AppError(`Insufficient stock. Only ${variant.stock} available`, 400);
  }

  await db.orm.public.CartItem.where({ id: cartItemId }).update({
    quantity: input.quantity,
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
  return { id: cartItemId, removed: true };
}

export async function clearCart(userId: string) {
  const cart = await getOrCreateActiveCart(userId);
  await db.orm.public.CartItem.where((ci) => ci.cartId.eq(cart.id)).deleteAll();
  return { userId, cleared: true };
}

export const cartService = {
  getCart,
  addItem,
  updateItemQuantity,
  removeItem,
  clearCart,
};
