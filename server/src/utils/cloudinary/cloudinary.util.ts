import type { UploadApiResponse } from "cloudinary";
import cloudinary from "../../config/cloudinary.config.js";
import streamifier from "streamifier";
import AppError from "../errors/AppError.js";
import type { ImageType } from "../types/ImageType.js";

export const uploadPFPToCloudinary = (
  fileBuffer: Buffer,
): Promise<UploadApiResponse> => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "Naizak/ProfilePictures",
      },
      (error, result) => {
        if (error || !result) {
          return reject(error);
        }
        resolve(result);
      },
    );

    streamifier.createReadStream(fileBuffer).pipe(stream);
  });
};

export const uploadProductPicToCloudinary = (
  fileBuffer: Buffer,
): Promise<UploadApiResponse> => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "Naizak/ProductPictures",
      },
      (error, result) => {
        if (error || !result) {
          return reject(error);
        }
        resolve(result);
      },
    );

    streamifier.createReadStream(fileBuffer).pipe(stream);
  });
};

export const safeUploadProductPicsToCloudinary = async (
  fileBuffers: Buffer[],
): Promise<ImageType[]> => {
  if (fileBuffers.length <= 0) {
    return [];
  }

  const results = await Promise.allSettled(
    fileBuffers.map((fileBuffer) => uploadProductPicToCloudinary(fileBuffer)),
  );

  const succeeded: ImageType[] = results
    .filter((result) => result.status === "fulfilled")
    .map((result) => ({
      public_id: result.value.public_id,
      secure_url: result.value.secure_url,
    }));

  const hasFailed = results.some((result) => result.status === "rejected");

  if (hasFailed) {
    await Promise.allSettled(
      succeeded.map((img) => deleteFromCloudinary(img.public_id)),
    );
    throw new AppError("Failed to upload product pictures", 500);
  }

  return succeeded;
};

export const deleteFromCloudinary = async (publicId: string): Promise<void> => {
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (error) {
    throw new AppError("Cloudinary delete failed", 500);
  }
};
