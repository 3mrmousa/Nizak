import { Router } from "express";
import { getAll, getBySlug, create, update, remove } from "./category.controller.js";
import { authenticate, requireRole } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import {
  createCategorySchema,
  updateCategorySchema,
  categoryQuerySchema,
  getCategoryBySlugSchema,
  deleteCategorySchema,
} from "./category.schema.js";

export const categoryRouter = Router();

// Public - Read Categories
categoryRouter.get("/", validate(categoryQuerySchema), getAll);
categoryRouter.get("/:slug", validate(getCategoryBySlugSchema), getBySlug);

// Admin - Manage Categories
categoryRouter.post("/", authenticate, requireRole("ADMIN"), validate(createCategorySchema), create);
categoryRouter.patch("/:id", authenticate, requireRole("ADMIN"), validate(updateCategorySchema), update);
categoryRouter.delete("/:id", authenticate, requireRole("ADMIN"), validate(deleteCategorySchema), remove);