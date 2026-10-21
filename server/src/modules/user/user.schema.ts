import { z } from "zod";

export const updateProfileSchema = z.object({
  body: z.object({
    name: z.string().min(2, "Name must be at least 2 characters").optional(),
    phoneNumber: z
      .string()
      .min(10, "Phone must be at least 10 digits")
      .optional(),
  }),
});

export const updateUserRoleStatusSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid user ID"),
  }),
  body: z.object({
    role: z.enum(["CUSTOMER", "ADMIN"]).optional(),
    status: z.enum(["ACTIVE", "SUSPENDED"]).optional(),
  }),
});

export const verifyCurrentPasswordSchema = z.object({
  body: z.object({
    currentPassword: z.string().min(1, "Current password is required"),
  }),
});

export const changePasswordSchema = z.object({
  body: z.object({
    newPassword: z
      .string()
      .min(6, "New password must be at least 6 characters"),
  }),
});

export type UpdateProfileSchema = z.infer<typeof updateProfileSchema>;
export type UpdateProfileBodyInput = UpdateProfileSchema["body"];

export type UpdateUserRoleStatusSchema = z.infer<
  typeof updateUserRoleStatusSchema
>;
export type UpdateUserRoleStatusBodyInput = UpdateUserRoleStatusSchema["body"];
export type UpdateUserRoleStatusParamsInput =
  UpdateUserRoleStatusSchema["params"];

export type VerifyCurrentPasswordSchema = z.infer<
  typeof verifyCurrentPasswordSchema
>;
export type VerifyCurrentPasswordBodyInput =
  VerifyCurrentPasswordSchema["body"];

export type ChangePasswordSchema = z.infer<typeof changePasswordSchema>;
export type ChangePasswordBodyInput = ChangePasswordSchema["body"];

export const requestChangeEmailSchema = z.object({
  body: z.object({
    newEmail: z
      .string()
      .email("Invalid new email address")
      .trim()
      .toLowerCase(),
    currentEmail: z
      .string()
      .email("Invalid current email address")
      .trim()
      .toLowerCase()
      .optional(),
  }),
});

export const verifyCurrentEmailOtpSchema = z.object({
  body: z.object({
    otp: z.string().length(6, "OTP must be 6 digits"),
  }),
});

export const verifyNewEmailOtpSchema = z.object({
  body: z.object({
    otp: z.string().length(6, "OTP must be 6 digits"),
  }),
});

export type RequestChangeEmailSchema = z.infer<typeof requestChangeEmailSchema>;
export type RequestChangeEmailBodyInput = RequestChangeEmailSchema["body"];

export type VerifyCurrentEmailOtpSchema = z.infer<
  typeof verifyCurrentEmailOtpSchema
>;
export type VerifyCurrentEmailOtpBodyInput =
  VerifyCurrentEmailOtpSchema["body"];

export type VerifyNewEmailOtpSchema = z.infer<typeof verifyNewEmailOtpSchema>;
export type VerifyNewEmailOtpBodyInput = VerifyNewEmailOtpSchema["body"];

export const addAddressSchema = z.object({
  body: z.object({
    label: z.string().min(1, "Label is required"),
    countryCode: z
      .string()
      .length(2, "Country code must be 2 characters (e.g. EG)")
      .default("EG")
      .optional(),
    governorate: z.string().min(1, "Governorate is required"),
    city: z.string().min(1, "City is required"),
    area: z.string().optional(),
    street: z.string().min(1, "Street is required"),
    building: z.string().optional(),
    floor: z.string().optional(),
    apartment: z.string().optional(),
    landmark: z.string().optional(),
    phoneNumber: z
      .string()
      .min(10, "Phone number must be at least 10 digits")
      .optional(),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),
  }),
});

export type AddAddressBodyInput = z.infer<typeof addAddressSchema>["body"];

export const updateAddressSchema = z.object({
  params: z.object({
    addressId: z.string().uuid("Invalid address ID"),
  }),
  body: z.object({
    label: z.string().min(1, "Label is required").optional(),
    countryCode: z
      .string()
      .length(2, "Country code must be 2 characters (e.g. EG)")
      .optional(),
    governorate: z.string().min(1, "Governorate is required").optional(),
    city: z.string().min(1, "City is required").optional(),
    area: z.string().optional(),
    street: z.string().min(1, "Street is required").optional(),
    building: z.string().optional(),
    floor: z.string().optional(),
    apartment: z.string().optional(),
    landmark: z.string().optional(),
    phoneNumber: z
      .string()
      .min(10, "Phone number must be at least 10 digits")
      .optional(),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),
    isDefault: z.boolean().optional(),
  }),
});

export type UpdateAddressSchema = z.infer<typeof updateAddressSchema>;
export type UpdateAddressBodyInput = UpdateAddressSchema["body"];
export type UpdateAddressParamsInput = UpdateAddressSchema["params"];

export const deleteAddressSchema = z.object({
  params: z.object({
    addressId: z.string().uuid("Invalid address ID"),
  }),
});

export type DeleteAddressSchema = z.infer<typeof deleteAddressSchema>;
export type DeleteAddressParamsInput = DeleteAddressSchema["params"];
