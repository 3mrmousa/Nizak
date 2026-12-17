import { Router } from "express";
import {
  getMe,
  updateMe,
  updateProfileImage,
  removeProfileImage,
  getAllUsers,
  updateUserRoleStatus,
  verifyCurrentPassword,
  changePassword,
  requestChangeEmail,
  verifyCurrentEmailOtp,
  verifyNewEmailOtp,
  addAddress,
  updateAddress,
  deleteAddress,
} from "./user.controller.js";
import { authenticate, requireRole } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { upload } from "../../middlewares/multer.middleware.js";
import {
  updateProfileSchema,
  updateUserRoleStatusSchema,
  verifyCurrentPasswordSchema,
  changePasswordSchema,
  requestChangeEmailSchema,
  verifyCurrentEmailOtpSchema,
  verifyNewEmailOtpSchema,
  addAddressSchema,
  updateAddressSchema,
  deleteAddressSchema,
} from "./user.schema.js";

export const userRouter = Router();

// Profile
userRouter.get("/me", authenticate, getMe);
userRouter.patch("/me", authenticate, validate(updateProfileSchema), updateMe);
userRouter.patch(
  "/me/image",
  authenticate,
  upload.single("image"),
  updateProfileImage,
);
userRouter.delete("/me/image", authenticate, removeProfileImage);

// Addresses
userRouter.post(
  "/me/addresses",
  authenticate,
  validate(addAddressSchema),
  addAddress,
);
userRouter.patch(
  "/me/addresses/:addressId",
  authenticate,
  validate(updateAddressSchema),
  updateAddress,
);
userRouter.delete(
  "/me/addresses/:addressId",
  authenticate,
  validate(deleteAddressSchema),
  deleteAddress,
);

// Change Password
userRouter.post(
  "/me/change-password/verify",
  authenticate,
  validate(verifyCurrentPasswordSchema),
  verifyCurrentPassword,
);
userRouter.post(
  "/me/change-password",
  authenticate,
  validate(changePasswordSchema),
  changePassword,
);

// Change Email
userRouter.post(
  "/me/change-email/request",
  authenticate,
  validate(requestChangeEmailSchema),
  requestChangeEmail,
);
userRouter.post(
  "/me/change-email/verify-current",
  authenticate,
  validate(verifyCurrentEmailOtpSchema),
  verifyCurrentEmailOtp,
);
userRouter.post(
  "/me/change-email/verify-new",
  authenticate,
  validate(verifyNewEmailOtpSchema),
  verifyNewEmailOtp,
);

// Admin - Manage Users
userRouter.get("/", authenticate, requireRole("ADMIN"), getAllUsers);
userRouter.patch(
  "/:id/role-status",
  authenticate,
  requireRole("ADMIN"),
  validate(updateUserRoleStatusSchema),
  updateUserRoleStatus,
);