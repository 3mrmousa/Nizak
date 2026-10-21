import type { Request, Response } from "express";
import type { AuthRequest } from "../../utils/types/AuthRequest.js";
import { asyncHandler } from "../../utils/errors/asyncHandler.js";
import * as settingService from "./setting.service.js";
import type {
  GetSettingByKeyParamsInput,
  SetSettingBodyInput,
} from "./setting.schema.js";

export const getAll = asyncHandler(async (_req: Request, res: Response): Promise<void> => {
  const result = await settingService.getAllSettings();
  res.status(200).json({
    status: "success",
    message: "Settings fetched successfully",
    data: result,
  });
});

export const getByKey = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const params = req.params as GetSettingByKeyParamsInput;
  const result = await settingService.getSettingByKey(params.key);
  res.status(200).json({
    status: "success",
    message: "Setting fetched successfully",
    data: result,
  });
});

export const set = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const body = req.body as SetSettingBodyInput;
  const result = await settingService.setSetting(body, req.user.id);
  res.status(200).json({
    status: "success",
    message: "Setting saved successfully",
    data: result,
  });
});

export const settingController = {
  getAll,
  getByKey,
  set,
};
