import { z } from "zod";

export const variantSchema = z.object({
  sku: z.string().min(1, "SKU is required"),
  size: z.string().min(1, "Size is required"),
  color: z.string().min(1, "Color is required"),
  price: z.number().positive("Price must be positive"),
  stock: z.number().int().nonnegative("Stock cannot be negative"),
});

export const productImageSchema = z.object({
  secure_url: z.string().optional(),
  public_id: z.string().optional(),
  url: z.string().optional(),
  publicId: z.string().optional(),
});

export const productBodySchema = z.object({
  categoryId: z.string().uuid("Invalid category ID"),
  name: z.string().min(2, "Product name is required"),
  slug: z.string().min(2, "Slug is required"),
  description: z.string().optional(),
  image: productImageSchema.optional(),
  status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]).default("DRAFT"),
  variants: z.array(variantSchema).optional(),
});

export const createProductSchema = z.object({
  body: productBodySchema,
});

export const updateProductSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid product ID"),
  }),
  body: productBodySchema.partial(),
});

export const getProductBySlugSchema = z.object({
  params: z.object({
    slug: z.string().min(1, "Slug is required"),
  }),
});

export const deleteProductSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid product ID"),
  }),
});

export const productQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().default(20),
    categoryId: z.string().uuid().optional(),
    status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]).optional(),
    search: z.string().optional(),
  }),
});

export type VariantInput = z.infer<typeof variantSchema>;

export type CreateProductSchema = z.infer<typeof createProductSchema>;
export type CreateProductBodyInput = CreateProductSchema["body"];

export type UpdateProductSchema = z.infer<typeof updateProductSchema>;
export type UpdateProductBodyInput = UpdateProductSchema["body"];
export type UpdateProductParamsInput = UpdateProductSchema["params"];

export type GetProductBySlugSchema = z.infer<typeof getProductBySlugSchema>;
export type GetProductBySlugParamsInput = GetProductBySlugSchema["params"];

export type DeleteProductSchema = z.infer<typeof deleteProductSchema>;
export type DeleteProductParamsInput = DeleteProductSchema["params"];

export type ProductQuerySchema = z.infer<typeof productQuerySchema>;
export type ProductQueryInput = ProductQuerySchema["query"];
