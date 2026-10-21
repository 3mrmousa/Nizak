import { Router } from "express";
import { getAll, getBySlug, create, update, remove } from "./product.controller.js";
import { authenticate, requireRole } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import {
  createProductSchema,
  updateProductSchema,
  productQuerySchema,
  getProductBySlugSchema,
  deleteProductSchema,
} from "./product.schema.js";

export const productRouter = Router();

productRouter.get("/", validate(productQuerySchema), getAll);
productRouter.get("/:slug", validate(getProductBySlugSchema), getBySlug);
productRouter.post("/", authenticate, requireRole("ADMIN"), validate(createProductSchema), create);
productRouter.patch("/:id", authenticate, requireRole("ADMIN"), validate(updateProductSchema), update);
productRouter.delete("/:id", authenticate, requireRole("ADMIN"), validate(deleteProductSchema), remove);
