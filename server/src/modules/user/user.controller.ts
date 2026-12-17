import type { Request, Response } from "express";
import type { AuthRequest } from "../../utils/types/AuthRequest.js";
import { asyncHandler } from "../../utils/errors/asyncHandler.js";
import { sendSuccess } from "../../utils/response/sendResponse.js";
import * as userService from "./user.service.js";
import type {
  UpdateProfileBodyInput,
  UpdateUserRoleStatusBodyInput,
  UpdateUserRoleStatusParamsInput,
  VerifyCurrentPasswordBodyInput,
  ChangePasswordBodyInput,
  RequestChangeEmailBodyInput,
  VerifyCurrentEmailOtpBodyInput,
  VerifyNewEmailOtpBodyInput,
  AddAddressBodyInput,
  UpdateAddressBodyInput,
  UpdateAddressParamsInput,
  DeleteAddressParamsInput,
} from "./user.schema.js";

// Profile
export const getMe = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const result = await userService.getProfile(req.user.id);
  sendSuccess(res, {
    message: "User profile fetched successfully",
    data: result,
  });
});

export const updateMe = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const body = req.body as UpdateProfileBodyInput;
  const result = await userService.updateProfile(req.user.id, body);
  sendSuccess(res, {
    message: "Profile updated successfully",
    data: result,
  });
});

export const updateProfileImage = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const result = await userService.updateProfileImage(req.user.id, req.file);
    sendSuccess(res, {
      message: "Profile image updated successfully",
      data: result,
    });
  },
);

export const removeProfileImage = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const result = await userService.removeProfileImage(req.user.id);
    sendSuccess(res, {
      message: "Profile image removed successfully",
      data: result,
    });
  },
);

// Addresses
export const addAddress = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const body = req.body as AddAddressBodyInput;
    const result = await userService.addAddress(req.user.id, body);
    sendSuccess(res, {
      statusCode: 201,
      message: "Address added successfully",
      data: result,
    });
  },
);

export const updateAddress = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const params = req.params as UpdateAddressParamsInput;
    const body = req.body as UpdateAddressBodyInput;
    const result = await userService.updateAddress(
      req.user.id,
      params.addressId,
      body,
    );
    sendSuccess(res, {
      message: "Address updated successfully",
      data: result,
    });
  },
);

export const deleteAddress = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const params = req.params as DeleteAddressParamsInput;
    const result = await userService.deleteAddress(req.user.id, params.addressId);
    sendSuccess(res, { message: result.message });
  },
);

// Change Password
export const verifyCurrentPassword = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const body = req.body as VerifyCurrentPasswordBodyInput;
    const result = await userService.verifyCurrentPassword(req.user.id, body);
    sendSuccess(res, { message: result.message });
  },
);

export const changePassword = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const body = req.body as ChangePasswordBodyInput;
    const result = await userService.changePassword(req.user.id, body);
    sendSuccess(res, { message: result.message });
  },
);

// Change Email
export const requestChangeEmail = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const body = req.body as RequestChangeEmailBodyInput;
    const result = await userService.requestChangeEmail(req.user.id, body);
    sendSuccess(res, { message: result.message });
  },
);

export const verifyCurrentEmailOtp = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const body = req.body as VerifyCurrentEmailOtpBodyInput;
    const result = await userService.verifyCurrentEmailOtp(req.user.id, body);
    sendSuccess(res, { message: result.message });
  },
);

export const verifyNewEmailOtp = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const body = req.body as VerifyNewEmailOtpBodyInput;
    const result = await userService.verifyNewEmailOtp(req.user.id, body);
    sendSuccess(res, {
      message: result.message,
      data: result.user,
    });
  },
);

// Admin - Manage Users
export const getAllUsers = asyncHandler(async (_req: Request, res: Response): Promise<void> => {
  const result = await userService.listUsers();
  sendSuccess(res, {
    message: "Users fetched successfully",
    data: result.users,
  });
});

export const updateUserRoleStatus = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const params = req.params as UpdateUserRoleStatusParamsInput;
  const body = req.body as UpdateUserRoleStatusBodyInput;
  const result = await userService.updateUserRoleStatus(params.id, body);
  sendSuccess(res, {
    message: "User role/status updated successfully",
    data: result,
  });
});

export const userController = {
  getMe,
  updateMe,
  updateProfileImage,
  removeProfileImage,
  addAddress,
  updateAddress,
  deleteAddress,
  verifyCurrentPassword,
  changePassword,
  requestChangeEmail,
  verifyCurrentEmailOtp,
  verifyNewEmailOtp,
  getAllUsers,
  updateUserRoleStatus,
};
