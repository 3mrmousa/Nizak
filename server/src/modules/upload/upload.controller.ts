import type { Request, Response } from "express";
import { asyncHandler } from "../../utils/errors/asyncHandler.js";
import * as uploadService from "./upload.service.js";

export const uploadSingle = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const result = await uploadService.uploadSingleProductImage(req.file);
  res.status(200).json({
    status: "success",
    message: "Product image uploaded successfully",
    data: result,
  });
});

export const uploadMultiple = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const files = req.files as Express.Multer.File[] | undefined;
  const result = await uploadService.uploadMultipleProductImages(files);
  res.status(200).json({
    status: "success",
    message: "Product images uploaded successfully",
    data: result,
  });
});

export const uploadController = {
  uploadSingle,
  uploadMultiple,
};
