import type { Request, Response } from "express";
import type { AuthRequest } from "../../utils/types/AuthRequest.js";
import { asyncHandler } from "../../utils/errors/asyncHandler.js";
import { sendSuccess } from "../../utils/response/sendResponse.js";
import * as settingService from "./setting.service.js";
import type {
  GetSettingByKeyParamsInput,
  SetSettingBodyInput,
} from "./setting.schema.js";

// Public - Read Settings
export const getAll = asyncHandler(async (_req: Request, res: Response): Promise<void> => {
  const result = await settingService.getAllSettings();
  sendSuccess(res, {
    message: "Settings fetched successfully",
    data: result,
  });
});

export const getByKey = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const params = req.params as GetSettingByKeyParamsInput;
  const result = await settingService.getSettingByKey(params.key);
  sendSuccess(res, {
    message: "Setting fetched successfully",
    data: result,
  });
});

// Admin - Manage Settings
export const set = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const body = req.body as SetSettingBodyInput;
  const result = await settingService.setSetting(body, req.user.id);
  sendSuccess(res, {
    message: "Setting saved successfully",
    data: result,
  });
});

export const settingController = {
  getAll,
  getByKey,
  set,
};
