import type { Request, Response } from "express";
import type { AuthRequest } from "../../utils/types/AuthRequest.js";
import { asyncHandler } from "../../utils/errors/asyncHandler.js";
import AppError from "../../utils/errors/AppError.js";
import { sendSuccess } from "../../utils/response/sendResponse.js";
import * as authService from "./auth.service.js";
import type {
  RegisterRequestBodyInput,
  RegisterVerifyBodyInput,
  LoginBodyInput,
  RefreshTokenBodyInput,
  LogoutBodyInput,
  ForgotPasswordRequestBodyInput,
  ForgotPasswordVerifyBodyInput,
  ForgotPasswordResetBodyInput,
} from "./auth.schema.js";
import generateJWT from "../../utils/tokens/generateJWT.js";
import {
  setRefreshTokenCookie,
  clearAuthCookies,
  REFRESH_COOKIE_NAME,
} from "../../utils/tokens/setRefreshTokenCookie.js";

// Registration
export const registerRequest = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const body = req.body as RegisterRequestBodyInput;
    const result = await authService.registerRequest(body);
    sendSuccess(res, { message: result.message });
  },
);

export const registerVerify = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const body = req.body as RegisterVerifyBodyInput;
    const result = await authService.registerVerify(body);

    const accessToken = generateJWT(res, result.user.id, result.user.role);
    setRefreshTokenCookie(res, result.refreshToken);

    sendSuccess(res, {
      statusCode: 201,
      message: "Registration verified successfully",
      data: {
        user: result.user,
        accessToken,
      },
    });
  },
);

// Session
export const login = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const body = req.body as LoginBodyInput;
    const result = await authService.login(body);

    const accessToken = generateJWT(res, result.user.id, result.user.role);
    setRefreshTokenCookie(res, result.refreshToken);

    sendSuccess(res, {
      message: "Logged in successfully",
      data: {
        user: result.user,
        accessToken,
      },
    });
  },
);

export const refresh = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { refreshToken } = req.body as RefreshTokenBodyInput;
    const token = req.cookies?.[REFRESH_COOKIE_NAME] || refreshToken;

    if (!token) {
      throw new AppError("Refresh token is missing", 401);
    }

    const result = await authService.refreshToken(token);
    const accessToken = generateJWT(res, result.user.id, result.user.role);
    setRefreshTokenCookie(res, result.refreshToken);

    sendSuccess(res, {
      message: "Token refreshed successfully",
      data: {
        accessToken,
      },
    });
  },
);

export const logout = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const body = req.body as LogoutBodyInput;
    const token = req.cookies?.[REFRESH_COOKIE_NAME] || body?.refreshToken;
    await authService.logout(token);

    clearAuthCookies(res);

    sendSuccess(res, { message: "Logged out successfully" });
  },
);

export const logoutAll = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    await authService.revokeAllUserTokens(req.user.id);

    clearAuthCookies(res);

    sendSuccess(res, { message: "All sessions revoked successfully" });
  },
);

// Password Reset
export const forgotPasswordRequest = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const body = req.body as ForgotPasswordRequestBodyInput;
    const result = await authService.forgotPasswordRequest(body);
    sendSuccess(res, { message: result.message });
  },
);

export const forgotPasswordVerify = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const body = req.body as ForgotPasswordVerifyBodyInput;
    const result = await authService.forgotPasswordVerify(body);
    sendSuccess(res, { message: result.message });
  },
);

export const forgotPasswordReset = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const body = req.body as ForgotPasswordResetBodyInput;
    const result = await authService.forgotPasswordReset(body);
    sendSuccess(res, { message: result.message });
  },
);

export const authController = {
  registerRequest,
  registerVerify,
  login,
  refresh,
  logout,
  logoutAll,
  forgotPasswordRequest,
  forgotPasswordVerify,
  forgotPasswordReset,
};
