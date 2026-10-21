import type { UploadApiResponse } from "cloudinary";
import cloudinary from "../../config/cloudinary.config.js";
import streamifier from "streamifier";
import AppError from "../errors/AppError.js";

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

export const uploadProductPicsToCloudinary = (
  fileBuffers: Buffer[],
): Promise<UploadApiResponse[]> => {
  return Promise.all(fileBuffers.map((buf) => uploadProductPicToCloudinary(buf)));
};

export const deleteFromCloudinary = async (publicId: string): Promise<void> => {
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (error) {
    throw new AppError("Cloudinary delete failed", 500);
  }
};
