import { Decimal } from "decimal.js";
import { or } from "@prisma/orm-postgres/orm-client";
import { db } from "../../prisma/db.js";
import AppError from "../../utils/errors/AppError.js";
import {
  deleteFromCloudinary,
  safeUploadProductPicsToCloudinary,
} from "../../utils/cloudinary/index.js";
import type {
  CreateProductBodyInput,
  UpdateProductBodyInput,
  ProductForCustomerQueryInput,
  ProductForAdminQueryInput,
  UpdateProductVariantBodyInput,
  AddProductVariantBodyInput,
} from "./product.schema.js";
import generateSku from "../../utils/sku/generateSku.js";
import generateUniqueProductSlug from "../../utils/slug/generateUniqueProductSlug.js";
import type { ImageType } from "../../utils/types/ImageType.js";

// Admin - Read Products
export async function listProductsForAdmin(query: ProductForAdminQueryInput) {
  const page = query.page ?? 1;
  const limit = query.limit ?? 20;
  const startIndex = (page - 1) * limit;

  let queryBuilder: any = db.orm.public.Product;

  if (query.categoryId) {
    queryBuilder = queryBuilder.where({ categoryId: query.categoryId });
  }

  if (query.status) {
    queryBuilder = queryBuilder.where({ status: query.status });
  }

  if (query.search) {
    const s = `%${query.search.trim().toLowerCase()}%`;
    queryBuilder = queryBuilder.where((p: any) =>
      or(p.name.ilike(s), p.description.ilike(s)),
    );
  }

  const { total } = await queryBuilder.aggregate((a: any) => ({
    total: a.count(),
  }));

  const products = await queryBuilder
    .include("variants")
    .orderBy((p: any) => p.createdAt.desc())
    .limit(limit)
    .offset(startIndex)
    .all();

  return {
    products,
    total,
    page,
    limit,
  };
}

export async function getProductBySlugForAdmin(slug: string) {
  const product = await db.orm.public.Product.where({ slug })
    .include("category")
    .include("variants")
    .first();
  if (!product) {
    throw new AppError("Product not found", 404);
  }
  return product;
}

export async function getProductById(id: string) {
  const product = await db.orm.public.Product.where({ id })
    .include("category")
    .include("variants")
    .first();
  if (!product) {
    throw new AppError("Product not found", 404);
  }
  return product;
}

// Public - Read Products
export async function listProducts(query: ProductForCustomerQueryInput) {
  const page = query.page ?? 1;
  const limit = query.limit ?? 20;
  const startIndex = (page - 1) * limit;

  let queryBuilder = db.orm.public.Product;

  if (query.categoryId) {
    queryBuilder = queryBuilder.where({ categoryId: query.categoryId });
  }

  if (query.search) {
    const s = `%${query.search.trim().toLowerCase()}%`;
    queryBuilder = queryBuilder.where((p) =>
      or(p.name.ilike(s), p.description.ilike(s)),
    );
  }

  queryBuilder = queryBuilder.where({ status: "ACTIVE" });

  const { total } = await queryBuilder.aggregate((a) => ({
    total: a.count(),
  }));

  const products = await queryBuilder
    .include("variants")
    .orderBy((p) => p.createdAt.desc())
    .limit(limit)
    .offset(startIndex)
    .all();

  return {
    products,
    total,
    page,
    limit,
  };
}

export async function getProductBySlug(slug: string) {
  const product = await db.orm.public.Product.where({ slug, status: "ACTIVE" })
    .include("category")
    .include("variants")
    .first();
  if (!product) {
    throw new AppError("Product not found", 404);
  }
  return product;
}

// Admin - Manage Products
export async function createProduct(
  input: CreateProductBodyInput,
  files?: Express.Multer.File[],
) {
  const category = await db.orm.public.Category.first({ id: input.categoryId });
  if (!category) {
    throw new AppError("Category not found", 404);
  }

  const slug = await generateUniqueProductSlug(input.name);

  const imageData = await safeUploadProductPicsToCloudinary(
    (files ?? []).map((f) => f.buffer),
  );

  try {
    return await db.transaction(async (tx) => {
      const product = await tx.orm.public.Product.create({
        categoryId: input.categoryId,
        name: input.name,
        slug,
        description: input.description ?? null,
        images: imageData,
        status: input.status ?? "DRAFT",
      });

      const variants = [];
      if (input.variants && input.variants.length > 0) {
        for (const v of input.variants) {
          const sku = generateSku(product.slug, v.color, v.size);
          const variant = await tx.orm.public.ProductVariant.create({
            productId: product.id,
            sku,
            size: v.size,
            color: v.color,
            price: new Decimal(v.price).toFixed(2),
            stock: v.stock,
          });
          variants.push(variant);
        }
      }

      return { ...product, variants };
    });
  } catch (e: any) {
    await Promise.allSettled(
      imageData.map((img) => deleteFromCloudinary(img.public_id)),
    );
    if (e instanceof AppError) {
      throw e;
    }
    throw new AppError(e.message || e.msg || "Failed to create product", 500);
  }
}

export async function updateProduct(id: string, input: UpdateProductBodyInput) {
  const product = await db.orm.public.Product.first({ id });
  if (!product) {
    throw new AppError("Product not found", 404);
  }
  if (input.categoryId) {
    const category = await db.orm.public.Category.first({
      id: input.categoryId,
    });
    if (!category) {
      throw new AppError("Category not found", 404);
    }
  }

  const updateData: Record<string, unknown> = {};
  if (input.categoryId !== undefined) updateData.categoryId = input.categoryId;
  if (input.name !== undefined) {
    updateData.name = input.name;
    if (input.name !== product.name) {
      updateData.slug = await generateUniqueProductSlug(input.name, product.id);
    }
  }
  if (input.description !== undefined)
    updateData.description = input.description;
  if (input.status !== undefined) updateData.status = input.status;

  if (Object.keys(updateData).length > 0) {
    await db.orm.public.Product.where({ id }).update(updateData);
  }

  const updatedProduct = await db.orm.public.Product.first({ id });
  const variants = await db.orm.public.ProductVariant.where((pv) =>
    pv.productId.eq(id),
  ).all();

  return { ...updatedProduct!, variants };
}

export async function deleteProduct(id: string) {
  const product = await db.orm.public.Product.first({ id });
  if (!product) {
    throw new AppError("Product not found", 404);
  }

  await db.orm.public.Product.where({ id }).delete();

  if (Array.isArray(product.images)) {
    for (const img of product.images) {
      const publicId = (img as any)?.public_id;
      if (publicId) {
        await deleteFromCloudinary(publicId).catch(() => {});
      }
    }
  }
  return { id, deleted: true };
}
// Admin - Manage Product Images
export async function uploadProductImages(
  id: string,
  files: Express.Multer.File[],
) {
  const product = await db.orm.public.Product.first({ id });
  if (!product) {
    throw new AppError("Product not found", 404);
  }

  if (product.images.length + files.length > 10) {
    throw new AppError("Product images limit is 10", 400);
  }

  const newImages = await safeUploadProductPicsToCloudinary(
    files.map((f) => f.buffer),
  );

  const updatedImages = [...product.images, ...newImages];

  try {
    await db.orm.public.Product.where({ id }).update({
      images: updatedImages,
    });
  } catch (e: any) {
    await Promise.allSettled(
      newImages.map((img) => deleteFromCloudinary(img.public_id)),
    );
    if (e instanceof AppError) {
      throw e;
    }
    throw new AppError(
      e.message || e.msg || "Failed to save product images",
      500,
    );
  }

  return { id, images: updatedImages };
}

export async function deleteProductImage(id: string, imageId: string) {
  const product = await db.orm.public.Product.first({ id });
  if (!product) {
    throw new AppError("Product not found", 404);
  }

  if (!Array.isArray(product.images)) {
    throw new AppError("Product images not found", 404);
  }

  const image = product.images.find(
    (img: ImageType) =>
      img.public_id === imageId || img.public_id.endsWith(`/${imageId}`),
  );
  if (!image) {
    throw new AppError("Image not found", 404);
  }

  const updatedImages = product.images.filter(
    (img: ImageType) => img.public_id !== image.public_id,
  );

  await db.orm.public.Product.where({ id }).update({ images: updatedImages });

  await deleteFromCloudinary(image.public_id);

  return { id, imageId: image.public_id, deleted: true };
}

// Admin - Manage Product Variants
export async function addProductVariant(
  id: string,
  input: AddProductVariantBodyInput,
) {
  const product = await db.orm.public.Product.first({ id });
  if (!product) {
    throw new AppError("Product not found", 404);
  }

  const sku = generateSku(product.slug, input.color, input.size);

  const variant = await db.orm.public.ProductVariant.create({
    productId: product.id,
    sku,
    size: input.size,
    color: input.color,
    price: new Decimal(input.price).toFixed(2),
    stock: input.stock,
  });

  return variant;
}

export async function updateProductVariant(
  id: string,
  variantId: string,
  input: UpdateProductVariantBodyInput,
) {
  const { color, price, size, stock } = input;

  const product = await db.orm.public.Product.include("variants").first({ id });
  if (!product) {
    throw new AppError("Product not found", 404);
  }

  const variant = product.variants.find((v) => v.id === variantId);
  if (!variant) {
    throw new AppError("Variant not found", 404);
  }

  const updateData: Record<string, unknown> = {};
  if (color !== undefined) updateData.color = color;
  if (price !== undefined) updateData.price = new Decimal(price).toFixed(2);
  if (size !== undefined) updateData.size = size;
  if (stock !== undefined) updateData.stock = stock;

  if (Object.keys(updateData).length > 0) {
    await db.orm.public.ProductVariant.where({ id: variantId }).update(
      updateData,
    );
  }

  const updatedVariant = await db.orm.public.ProductVariant.first({
    id: variantId,
  });

  return { ...updatedVariant! };
}

export async function deleteProductVariant(id: string, variantId: string) {
  const product = await db.orm.public.Product.include("variants").first({
    id,
  });
  if (!product) {
    throw new AppError("Product not found", 404);
  }

  const variant = product.variants.find((v) => v.id === variantId);
  if (!variant) {
    throw new AppError("Variant not found", 404);
  }

  await db.orm.public.ProductVariant.where({ id: variantId }).delete();
  return { id, variantId, deleted: true };
}

export const productService = {
  listProductsForAdmin,
  getProductBySlugForAdmin,
  getProductById,
  listProducts,
  getProductBySlug,
  createProduct,
  updateProduct,
  deleteProduct,
  uploadProductImages,
  deleteProductImage,
  addProductVariant,
  updateProductVariant,
  deleteProductVariant,
};
