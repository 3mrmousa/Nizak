import { z } from "zod";

export const addCartItemSchema = z.object({
  body: z.object({
    variantId: z.string().uuid("Invalid variant ID"),
    quantity: z.number().int().positive("Quantity must be greater than 0").default(1),
  }),
});

export const decreaseCartItemSchema = z.object({
  params: z.object({
    itemId: z.string().uuid("Invalid cart item ID"),
  }),
});

export const removeCartItemSchema = z.object({
  params: z.object({
    itemId: z.string().uuid("Invalid cart item ID"),
  }),
});

export type AddCartItemSchema = z.infer<typeof addCartItemSchema>;
export type AddCartItemBodyInput = AddCartItemSchema["body"];

export type DecreaseCartItemSchema = z.infer<typeof decreaseCartItemSchema>;
export type DecreaseCartItemParamsInput = DecreaseCartItemSchema["params"];

export type RemoveCartItemSchema = z.infer<typeof removeCartItemSchema>;
export type RemoveCartItemParamsInput = RemoveCartItemSchema["params"];
