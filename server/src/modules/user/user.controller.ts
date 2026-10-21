import type { Request, Response } from "express";
import type { AuthRequest } from "../../utils/types/AuthRequest.js";
import { asyncHandler } from "../../utils/errors/asyncHandler.js";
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

export const getMe = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const result = await userService.getProfile(req.user.id);
  res.status(200).json({
    status: "success",
    message: "User profile fetched successfully",
    data: result,
  });
});

export const updateMe = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const body = req.body as UpdateProfileBodyInput;
  const result = await userService.updateProfile(req.user.id, body);
  res.status(200).json({
    status: "success",
    message: "Profile updated successfully",
    data: result,
  });
});

export const updateProfileImage = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const result = await userService.updateProfileImage(req.user.id, req.file);
    res.status(200).json({
      status: "success",
      message: "Profile image updated successfully",
      data: result,
    });
  },
);

export const removeProfileImage = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const result = await userService.removeProfileImage(req.user.id);
    res.status(200).json({
      status: "success",
      message: "Profile image removed successfully",
      data: result,
    });
  },
);

export const getAllUsers = asyncHandler(async (_req: Request, res: Response): Promise<void> => {
  const result = await userService.listUsers();
  res.status(200).json({
    status: "success",
    message: "Users fetched successfully",
    data: result.users,
  });
});

export const updateUserRoleStatus = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const params = req.params as UpdateUserRoleStatusParamsInput;
  const body = req.body as UpdateUserRoleStatusBodyInput;
  const result = await userService.updateUserRoleStatus(params.id, body);
  res.status(200).json({
    status: "success",
    message: "User role/status updated successfully",
    data: result,
  });
});

export const verifyCurrentPassword = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const body = req.body as VerifyCurrentPasswordBodyInput;
    const result = await userService.verifyCurrentPassword(req.user.id, body);
    res.status(200).json({
      status: "success",
      message: result.message,
    });
  },
);

export const changePassword = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const body = req.body as ChangePasswordBodyInput;
    const result = await userService.changePassword(req.user.id, body);
    res.status(200).json({
      status: "success",
      message: result.message,
    });
  },
);

export const requestChangeEmail = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const body = req.body as RequestChangeEmailBodyInput;
    const result = await userService.requestChangeEmail(req.user.id, body);
    res.status(200).json({
      status: "success",
      message: result.message,
    });
  },
);

export const verifyCurrentEmailOtp = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const body = req.body as VerifyCurrentEmailOtpBodyInput;
    const result = await userService.verifyCurrentEmailOtp(req.user.id, body);
    res.status(200).json({
      status: "success",
      message: result.message,
    });
  },
);

export const verifyNewEmailOtp = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const body = req.body as VerifyNewEmailOtpBodyInput;
    const result = await userService.verifyNewEmailOtp(req.user.id, body);
    res.status(200).json({
      status: "success",
      message: result.message,
      data: result.user,
    });
  },
);

export const addAddress = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const body = req.body as AddAddressBodyInput;
    const result = await userService.addAddress(req.user.id, body);
    res.status(201).json({
      status: "success",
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
    res.status(200).json({
      status: "success",
      message: "Address updated successfully",
      data: result,
    });
  },
);

export const deleteAddress = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const params = req.params as DeleteAddressParamsInput;
    const result = await userService.deleteAddress(req.user.id, params.addressId);
    res.status(200).json({
      status: "success",
      message: result.message,
    });
  },
);

export const userController = {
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
};
