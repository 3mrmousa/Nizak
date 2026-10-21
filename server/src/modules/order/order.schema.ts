import { z } from "zod";

export const shippingAddressSchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters"),
  phone: z.string().min(10, "Phone must be at least 10 digits"),
  addressLine1: z.string().min(5, "Address must be at least 5 characters"),
  addressLine2: z.string().optional(),
  city: z.string().min(2, "City is required"),
  state: z.string().optional(),
  postalCode: z.string().optional(),
  country: z.string().min(2, "Country is required"),
});

export const checkoutSchema = z.object({
  body: z.object({
    shippingAddress: shippingAddressSchema,
    paymentProvider: z.enum(["PAYMOB", "STRIPE", "CASH_ON_DELIVERY", "OTHER"]),
  }),
});

export const getOrderByIdSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid order ID"),
  }),
});

export const updateOrderStatusSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid order ID"),
  }),
  body: z.object({
    status: z.enum(["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"]),
  }),
});

export type ShippingAddressInput = z.infer<typeof shippingAddressSchema>;

export type CheckoutSchema = z.infer<typeof checkoutSchema>;
export type CheckoutBodyInput = CheckoutSchema["body"];

export type GetOrderByIdSchema = z.infer<typeof getOrderByIdSchema>;
export type GetOrderByIdParamsInput = GetOrderByIdSchema["params"];

export type UpdateOrderStatusSchema = z.infer<typeof updateOrderStatusSchema>;
export type UpdateOrderStatusBodyInput = UpdateOrderStatusSchema["body"];
export type UpdateOrderStatusParamsInput = UpdateOrderStatusSchema["params"];
