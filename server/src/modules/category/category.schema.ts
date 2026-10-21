import { z } from "zod";

export const categoryBodySchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  slug: z.string().min(2, "Slug must be at least 2 characters"),
});

export const createCategorySchema = z.object({
  body: categoryBodySchema,
});

export const updateCategorySchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid category ID"),
  }),
  body: categoryBodySchema.partial(),
});

export const getCategoryBySlugSchema = z.object({
  params: z.object({
    slug: z.string().min(1, "Slug is required"),
  }),
});

export const deleteCategorySchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid category ID"),
  }),
});

export const categoryQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().default(20),
  }),
});

export type CreateCategorySchema = z.infer<typeof createCategorySchema>;
export type CreateCategoryBodyInput = CreateCategorySchema["body"];

export type UpdateCategorySchema = z.infer<typeof updateCategorySchema>;
export type UpdateCategoryBodyInput = UpdateCategorySchema["body"];
export type UpdateCategoryParamsInput = UpdateCategorySchema["params"];

export type GetCategoryBySlugSchema = z.infer<typeof getCategoryBySlugSchema>;
export type GetCategoryBySlugParamsInput = GetCategoryBySlugSchema["params"];

export type DeleteCategorySchema = z.infer<typeof deleteCategorySchema>;
export type DeleteCategoryParamsInput = DeleteCategorySchema["params"];

export type CategoryQuerySchema = z.infer<typeof categoryQuerySchema>;
export type CategoryQueryInput = CategoryQuerySchema["query"];

