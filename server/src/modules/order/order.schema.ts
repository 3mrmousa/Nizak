import { z } from "zod";

export const checkoutSchema = z.object({
  body: z.object({
    addressId: z.string().uuid("Invalid address ID"),
    paymentProvider: z.enum(["PAYMOB", "STRIPE", "CASH_ON_DELIVERY", "OTHER"]),
  }),
});

export const getOrderByIdSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid order ID"),
  }),
});

export const cancelOrderSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid order ID"),
  }),
  body: z.object({
    cancellationReason: z
      .string()
      .trim()
      .min(3, "Cancellation reason must be at least 3 characters"),
  }),
});

export const updateOrderStatusSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid order ID"),
  }),
  body: z
    .object({
      status: z.enum([
        "CONFIRMED",
        "PROCESSING",
        "SHIPPED",
        "DELIVERED",
        "CANCELLED",
      ]),
      cancellationReason: z
        .string()
        .trim()
        .min(3, "Cancellation reason must be at least 3 characters")
        .optional(),
    })
    .superRefine((data, ctx) => {
      if (data.status === "CANCELLED" && !data.cancellationReason) {
        ctx.addIssue({
          code: "custom",
          path: ["cancellationReason"],
          message: "Cancellation reason is required when cancelling an order",
        });
      }
    }),
});

export type CheckoutSchema = z.infer<typeof checkoutSchema>;
export type CheckoutBodyInput = CheckoutSchema["body"];

export type GetOrderByIdSchema = z.infer<typeof getOrderByIdSchema>;
export type GetOrderByIdParamsInput = GetOrderByIdSchema["params"];

export type CancelOrderSchema = z.infer<typeof cancelOrderSchema>;
export type CancelOrderBodyInput = CancelOrderSchema["body"];
export type CancelOrderParamsInput = CancelOrderSchema["params"];

export type UpdateOrderStatusSchema = z.infer<typeof updateOrderStatusSchema>;
export type UpdateOrderStatusBodyInput = UpdateOrderStatusSchema["body"];
export type UpdateOrderStatusParamsInput = UpdateOrderStatusSchema["params"];