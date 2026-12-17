import { Router } from "express";
import { getCart, addItem, decreaseItem, removeItem, clearCart } from "./cart.controller.js";
import { authenticate } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { addCartItemSchema, decreaseCartItemSchema, removeCartItemSchema } from "./cart.schema.js";

export const cartRouter = Router();

cartRouter.use(authenticate);

// Cart
cartRouter.get("/", getCart);
cartRouter.delete("/", clearCart);

// Cart Items
cartRouter.post("/items", validate(addCartItemSchema), addItem);
cartRouter.patch("/items/:itemId/decrease", validate(decreaseCartItemSchema), decreaseItem);
cartRouter.delete("/items/:itemId", validate(removeCartItemSchema), removeItem);