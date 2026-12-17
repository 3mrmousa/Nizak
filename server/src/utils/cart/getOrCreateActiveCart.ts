import { db } from "../../prisma/db.js";

export default async function getOrCreateActiveCart(userId: string) {
  let cart = await db.orm.public.Cart.where({
    userId,
    status: "ACTIVE",
  }).first();

  if (!cart) {
    cart = await db.orm.public.Cart.create({
      userId,
      status: "ACTIVE",
    });
  }

  return cart;
}

