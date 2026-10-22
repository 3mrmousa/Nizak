import { Router } from "express";
import {
  getBySlug,
  getByIdForAdmin,
  create,
  update,
  remove,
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
  deleteProductImageSchema,
  productForCustomerQuerySchema,
  productForAdminQuerySchema,
} from "./product.schema.js";

export const productRouter = Router();

productRouter.get(
  "/",
  validate(productForCustomerQuerySchema),
  getAllForCustomer,
);
productRouter.get(
  "/admin",
  authenticate,
  requireRole("ADMIN"),
  validate(productForAdminQuerySchema),
  getAllForAdmin,
);
productRouter.get(
  "/admin/:id",
  authenticate,
  requireRole("ADMIN"),
  validate(getProductByIdSchema),
  getByIdForAdmin,
);
productRouter.get("/:slug", validate(getProductBySlugSchema), getBySlug);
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
  upload.array("images", 10),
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
productRouter.delete(
  "/:id/images/:imageId",
  authenticate,
  requireRole("ADMIN"),
  validate(deleteProductImageSchema),
  deleteImage,
);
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
