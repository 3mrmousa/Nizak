import {
  uploadProductPicToCloudinary,
  uploadProductPicsToCloudinary,
  uploadPFPToCloudinary,
  deleteFromCloudinary,
} from "../../utils/cloudinary/index.js";
import AppError from "../../utils/errors/AppError.js";

export async function uploadSingleProductImage(file: Express.Multer.File | undefined) {
  if (!file) {
    throw new AppError("No file provided", 400);
  }
  const result = await uploadProductPicToCloudinary(file.buffer);
  return {
    url: result.secure_url,
    publicId: result.public_id,
    originalName: file.originalname,
    size: file.size,
  };
}

export async function uploadMultipleProductImages(files: Express.Multer.File[] | undefined) {
  if (!files || files.length === 0) {
    throw new AppError("No files provided", 400);
  }
  const results = await uploadProductPicsToCloudinary(files.map((f) => f.buffer));
  return results.map((result, idx) => ({
    url: result.secure_url,
    publicId: result.public_id,
    originalName: files[idx]?.originalname ?? "image",
    size: files[idx]?.size ?? 0,
  }));
}

export async function uploadUserPfp(file: Express.Multer.File | undefined) {
  if (!file) {
    throw new AppError("No file provided", 400);
  }
  const result = await uploadPFPToCloudinary(file.buffer);
  return {
    url: result.secure_url,
    publicId: result.public_id,
  };
}

export const uploadService = {
  uploadSingleProductImage,
  uploadMultipleProductImages,
  uploadUserPfp,
  deleteFromCloudinary,
};
