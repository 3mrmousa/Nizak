import { z } from "zod";

export const addCartItemSchema = z.object({
  body: z.object({
    variantId: z.string().uuid("Invalid variant ID"),
    quantity: z.number().int().positive("Quantity must be greater than 0"),
  }),
});

export const updateCartItemSchema = z.object({
  params: z.object({
    itemId: z.string().uuid("Invalid cart item ID"),
  }),
  body: z.object({
    quantity: z.number().int().positive("Quantity must be greater than 0"),
  }),
});

export const removeCartItemSchema = z.object({
  params: z.object({
    itemId: z.string().uuid("Invalid cart item ID"),
  }),
});

export type AddCartItemSchema = z.infer<typeof addCartItemSchema>;
export type AddCartItemBodyInput = AddCartItemSchema["body"];

export type UpdateCartItemSchema = z.infer<typeof updateCartItemSchema>;
export type UpdateCartItemBodyInput = UpdateCartItemSchema["body"];
export type UpdateCartItemParamsInput = UpdateCartItemSchema["params"];

export type RemoveCartItemSchema = z.infer<typeof removeCartItemSchema>;
export type RemoveCartItemParamsInput = RemoveCartItemSchema["params"];
