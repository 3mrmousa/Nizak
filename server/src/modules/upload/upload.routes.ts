import { Router } from "express";
import { uploadSingle, uploadMultiple } from "./upload.controller.js";
import { authenticate, requireRole } from "../../middlewares/auth.middleware.js";
import { upload } from "../../middlewares/multer.middleware.js";

export const uploadRouter = Router();

uploadRouter.post(
  "/single",
  authenticate,
  requireRole("ADMIN"),
  upload.single("file"),
  uploadSingle,
);

uploadRouter.post(
  "/multiple",
  authenticate,
  requireRole("ADMIN"),
  upload.array("files", 10),
  uploadMultiple,
);
