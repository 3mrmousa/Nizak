import { Router } from "express";
import { getCart, addItem, updateItem, removeItem, clearCart } from "./cart.controller.js";
import { authenticate } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { addCartItemSchema, updateCartItemSchema, removeCartItemSchema } from "./cart.schema.js";

export const cartRouter = Router();

cartRouter.use(authenticate);

cartRouter.get("/", getCart);
cartRouter.post("/items", validate(addCartItemSchema), addItem);
cartRouter.patch("/items/:itemId", validate(updateCartItemSchema), updateItem);
cartRouter.delete("/items/:itemId", validate(removeCartItemSchema), removeItem);
cartRouter.delete("/", clearCart);
