import { z } from "zod";

export const registerRequestSchema = z.object({
  body: z.object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    email: z.string().email("Invalid email address").trim().toLowerCase(),
    password: z.string().min(6, "Password must be at least 6 characters"),
    phoneNumber: z.string().min(10, "Phone must be at least 10 digits"),
  }),
});

export const registerVerifySchema = z.object({
  body: z.object({
    email: z.string().email("Invalid email address").trim().toLowerCase(),
    otp: z.string().length(6, "OTP must be 6 digits"),
  }),
});

export const loginSchema = z.object({
  body: z.object({
    email: z.string().email("Invalid email address").trim().toLowerCase(),
    password: z.string().min(1, "Password is required"),
  }),
});

export const refreshTokenSchema = z.object({
  body: z.object({
    refreshToken: z.string().min(1, "Refresh token is required").optional(),
  }),
});

export const forgotPasswordRequestSchema = z.object({
  body: z.object({
    email: z.string().email("Invalid email address").trim().toLowerCase(),
  }),
});

export const forgotPasswordVerifySchema = z.object({
  body: z.object({
    email: z.string().email("Invalid email address").trim().toLowerCase(),
    otp: z.string().length(6, "OTP must be 6 digits"),
  }),
});

export const forgotPasswordResetSchema = z.object({
  body: z
    .object({
      email: z.string().email("Invalid email address").trim().toLowerCase(),
      password: z.string().min(6, "Password must be at least 6 characters").optional(),
      newPassword: z.string().min(6, "Password must be at least 6 characters").optional(),
    })
    .refine((data) => Boolean(data.password || data.newPassword), {
      message: "Password must be at least 6 characters",
      path: ["password"],
    }),
});

export const logoutSchema = z.object({
  body: z.object({
    refreshToken: z.string().optional(),
  }),
});

export type RegisterRequestSchema = z.infer<typeof registerRequestSchema>;
export type RegisterRequestBodyInput = RegisterRequestSchema["body"];

export type RegisterVerifySchema = z.infer<typeof registerVerifySchema>;
export type RegisterVerifyBodyInput = RegisterVerifySchema["body"];

export type ForgotPasswordRequestSchema = z.infer<typeof forgotPasswordRequestSchema>;
export type ForgotPasswordRequestBodyInput = ForgotPasswordRequestSchema["body"];

export type ForgotPasswordVerifySchema = z.infer<typeof forgotPasswordVerifySchema>;
export type ForgotPasswordVerifyBodyInput = ForgotPasswordVerifySchema["body"];

export type ForgotPasswordResetSchema = z.infer<typeof forgotPasswordResetSchema>;
export type ForgotPasswordResetBodyInput = ForgotPasswordResetSchema["body"];

export type LoginSchema = z.infer<typeof loginSchema>;
export type LoginBodyInput = LoginSchema["body"];

export type RefreshTokenSchema = z.infer<typeof refreshTokenSchema>;
export type RefreshTokenBodyInput = RefreshTokenSchema["body"];

export type LogoutSchema = z.infer<typeof logoutSchema>;
export type LogoutBodyInput = LogoutSchema["body"];

