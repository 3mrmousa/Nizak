import { Router } from "express";
import {
  getBySlug,
  getBySlugForAdmin,
  getByIdForAdmin,
  create,
  update,
  remove,
  uploadImages,
  deleteImage,
  addVariant,
  updateVariant,
  deleteVariant,
  getAllForAdmin,
  getAllForCustomer,
} from "./product.controller.js";
import {
  authenticate,
  requireRole,
} from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { upload } from "../../middlewares/multer.middleware.js";
import {
  createProductSchema,
  updateProductSchema,
  addProductVariantSchema,
  updateProductVariantSchema,
  deleteProductVariantSchema,
  getProductByIdSchema,
  getProductBySlugSchema,
  deleteProductSchema,
  uploadProductImagesSchema,
  deleteProductImageSchema,
  productForCustomerQuerySchema,
  productForAdminQuerySchema,
} from "./product.schema.js";

export const productRouter = Router();

// Admin - Read Products
productRouter.get(
  "/admin",
  authenticate,
  requireRole("ADMIN"),
  validate(productForAdminQuerySchema),
  getAllForAdmin,
);

productRouter.get(
  "/admin/slug/:slug",
  authenticate,
  requireRole("ADMIN"),
  validate(getProductBySlugSchema),
  getBySlugForAdmin,
);

productRouter.get(
  "/admin/:id",
  authenticate,
  requireRole("ADMIN"),
  validate(getProductByIdSchema),
  getByIdForAdmin,
);

// Public - Read Products
productRouter.get(
  "/",
  validate(productForCustomerQuerySchema),
  getAllForCustomer,
);

productRouter.get(
  "/:slug",
  validate(getProductBySlugSchema),
  getBySlug,
);

// Admin - Manage Products
productRouter.post(
  "/",
  authenticate,
  requireRole("ADMIN"),
  upload.array("images", 10),
  validate(createProductSchema),
  create,
);

productRouter.patch(
  "/:id",
  authenticate,
  requireRole("ADMIN"),
  validate(updateProductSchema),
  update,
);

productRouter.delete(
  "/:id",
  authenticate,
  requireRole("ADMIN"),
  validate(deleteProductSchema),
  remove,
);

// Admin - Manage Product Images
productRouter.post(
  "/:id/images",
  authenticate,
  requireRole("ADMIN"),
  upload.array("images", 10),
  validate(uploadProductImagesSchema),
  uploadImages,
);

productRouter.delete(
  "/:id/images/:imageId",
  authenticate,
  requireRole("ADMIN"),
  validate(deleteProductImageSchema),
  deleteImage,
);

// Admin - Manage Product Variants
productRouter.post(
  "/:id/variants",
  authenticate,
  requireRole("ADMIN"),
  validate(addProductVariantSchema),
  addVariant,
);

productRouter.patch(
  "/:id/variants/:variantId",
  authenticate,
  requireRole("ADMIN"),
  validate(updateProductVariantSchema),
  updateVariant,
);

productRouter.delete(
  "/:id/variants/:variantId",
  authenticate,
  requireRole("ADMIN"),
  validate(deleteProductVariantSchema),
  deleteVariant,
);