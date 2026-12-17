import { z } from "zod";

export const variantSchema = z.object({
  size: z.string().min(1, "Size is required"),
  color: z.string().min(1, "Color is required"),
  price: z.coerce.number().positive("Price must be positive"),
  stock: z.coerce.number().int().nonnegative("Stock cannot be negative"),
});


export const productBodySchema = z.object({
  categoryId: z.string().uuid("Invalid category ID"),
  name: z.string().min(2, "Product name is required"),
  description: z.string().optional(),
  status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]).default("DRAFT"),
  variants: z
    .preprocess((val) => {
      if (typeof val === "string") {
        try {
          return JSON.parse(val);
        } catch {
          return val;
        }
      }
      return val;
    }, z.array(variantSchema))
    .optional(),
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

export const addProductVariantSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid product ID"),
  }),
  body: variantSchema,
});

export const updateProductVariantSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid product ID"),
    variantId: z.string().uuid("Invalid variant ID"),
  }),
  body: variantSchema.partial(),
});

export const deleteProductVariantSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid product ID"),
    variantId: z.string().uuid("Invalid variant ID"),
  }),
});

export const getProductByIdSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid product ID"),
  }),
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

export const uploadProductImagesSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid product ID"),
  }),
});

export const deleteProductImageSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid product ID"),
    imageId: z.string().min(1, "Image ID is required"),
  }),
});

export const productForCustomerQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
    categoryId: z.string().uuid().optional(),
    search: z.string().optional(),
  }),
});

export const productForAdminQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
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

export type AddProductVariantSchema = z.infer<typeof addProductVariantSchema>;
export type AddProductVariantBodyInput = AddProductVariantSchema["body"];
export type AddProductVariantParamsInput = AddProductVariantSchema["params"];

export type UpdateProductVariantSchema = z.infer<
  typeof updateProductVariantSchema
>;
export type UpdateProductVariantBodyInput = UpdateProductVariantSchema["body"];
export type UpdateProductVariantParamsInput =
  UpdateProductVariantSchema["params"];

export type DeleteProductVariantSchema = z.infer<
  typeof deleteProductVariantSchema
>;
export type DeleteProductVariantParamsInput =
  DeleteProductVariantSchema["params"];

export type GetProductByIdSchema = z.infer<typeof getProductByIdSchema>;
export type GetProductByIdParamsInput = GetProductByIdSchema["params"];

export type GetProductBySlugSchema = z.infer<typeof getProductBySlugSchema>;
export type GetProductBySlugParamsInput = GetProductBySlugSchema["params"];

export type DeleteProductSchema = z.infer<typeof deleteProductSchema>;
export type DeleteProductParamsInput = DeleteProductSchema["params"];

export type UploadProductImagesSchema = z.infer<typeof uploadProductImagesSchema>;
export type UploadProductImagesParamsInput = UploadProductImagesSchema["params"];

export type DeleteProductImageSchema = z.infer<typeof deleteProductImageSchema>;
export type DeleteProductImageParamsInput = DeleteProductImageSchema["params"];

export type ProductForCustomerQuerySchema = z.infer<
  typeof productForCustomerQuerySchema
>;
export type ProductForCustomerQueryInput =
  ProductForCustomerQuerySchema["query"];

export type ProductForAdminQuerySchema = z.infer<
  typeof productForAdminQuerySchema
>;
export type ProductForAdminQueryInput = ProductForAdminQuerySchema["query"];
