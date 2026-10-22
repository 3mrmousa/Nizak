import { or } from "@prisma/orm-postgres/orm-client";
import { db } from "../../prisma/db.js";
import AppError from "../../utils/errors/AppError.js";
import {
  deleteFromCloudinary,
  uploadProductPicsToCloudinary,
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
import type { ImageType } from "../../utils/types/ImageType.js";

export async function listProducts(query: ProductForCustomerQueryInput) {
  const page = query.page ?? 1;
  const limit = query.limit ?? 20;
  const startIndex = (page - 1) * limit;

  let queryBuilder: any = db.orm.public.Product;

  if (query.categoryId) {
    queryBuilder = queryBuilder.where({ categoryId: query.categoryId });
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

export async function getProductBySlug(slug: string) {
  const product = await db.orm.public.Product.where((p) =>
    p.slug.eq(slug),
  ).first();
  if (!product) {
    throw new AppError("Product not found", 404);
  }
  const variants = await db.orm.public.ProductVariant.where((pv) =>
    pv.productId.eq(product.id),
  ).all();

  const category = await db.orm.public.Category.first({
    id: product.categoryId,
  });

  return { ...product, category, variants };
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

export async function createProduct(
  input: CreateProductBodyInput,
  files?: Express.Multer.File[],
) {
  const category = await db.orm.public.Category.first({ id: input.categoryId });
  if (!category) {
    throw new AppError("Category not found", 404);
  }

  const existingSlug = await db.orm.public.Product.where((p) =>
    p.slug.eq(input.slug),
  ).first();
  if (existingSlug) {
    throw new AppError("Product with this slug already exists", 400);
  }

  const uploadResults = await uploadProductPicsToCloudinary(
    files!.map((f) => f.buffer),
  );
  const imageData = uploadResults.map((r) => ({
    secure_url: r.secure_url,
    public_id: r.public_id,
  }));

  const product = await db.orm.public.Product.create({
    categoryId: input.categoryId,
    name: input.name,
    slug: input.slug,
    description: input.description ?? null,
    images: imageData,
    status: input.status ?? "DRAFT",
  });

  const variants = [];
  if (input.variants && input.variants.length > 0) {
    for (const v of input.variants) {
      const sku = v.sku || generateSku(product.slug, v.color, v.size);
      const variant = await db.orm.public.ProductVariant.create({
        productId: product.id,
        sku: sku,
        size: v.size,
        color: v.color,
        price: v.price.toString(),
        stock: v.stock,
      });
      variants.push(variant);
    }
  }

  return { ...product, variants };
}

export async function updateProduct(
  id: string,
  input: UpdateProductBodyInput,
  files?: Express.Multer.File[],
) {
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

  if (input.slug && input.slug !== product.slug) {
    const existing = await db.orm.public.Product.where((p) =>
      p.slug.eq(input.slug!),
    ).first();
    if (existing) {
      throw new AppError("Product with this slug already exists", 400);
    }
  }

  const updateData: Record<string, unknown> = {};
  if (input.categoryId !== undefined) updateData.categoryId = input.categoryId;
  if (input.name !== undefined) updateData.name = input.name;
  if (input.slug !== undefined) updateData.slug = input.slug;
  if (input.description !== undefined)
    updateData.description = input.description;
  if (input.status !== undefined) updateData.status = input.status;

  if (files && files.length > 0) {
    if (product.images.length + files.length > 10) {
      throw new AppError("Product images limit is 10", 400);
    }
    const uploadResults = await uploadProductPicsToCloudinary(
      files.map((f) => f.buffer),
    );
    const newImages = uploadResults.map((r) => ({
      secure_url: r.secure_url,
      public_id: r.public_id,
    }));
    updateData.images = [...product.images, ...newImages];
  }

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

  if (Array.isArray(product.images)) {
    for (const img of product.images) {
      const publicId = (img as any)?.public_id;
      if (publicId) {
        await deleteFromCloudinary(publicId).catch(() => {});
      }
    }
  }

  await db.orm.public.Product.where({ id }).delete();
  return { id, deleted: true };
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
    (img: ImageType) => img.public_id === imageId,
  );
  if (!image) {
    throw new AppError("Image not found", 404);
  }

  const updatedImages = product.images.filter(
    (img: ImageType) => img.public_id !== imageId,
  );

  await db.orm.public.Product.where({ id }).update({ images: updatedImages });

  await deleteFromCloudinary(image.public_id);

  return { id, imageId: image.public_id, deleted: true };
}

export async function addProductVariant(
  id: string,
  input: AddProductVariantBodyInput,
) {
  const product = await db.orm.public.Product.first({ id });
  if (!product) {
    throw new AppError("Product not found", 404);
  }

  const sku = input.sku || generateSku(product.slug, input.color, input.size);

  const existingSku = await db.orm.public.ProductVariant.where((pv) =>
    pv.sku.eq(sku),
  ).first();
  if (existingSku) {
    throw new AppError("Variant with this SKU already exists", 400);
  }

  const variant = await db.orm.public.ProductVariant.create({
    productId: product.id,
    sku,
    size: input.size,
    color: input.color,
    price: input.price.toString(),
    stock: input.stock,
  });

  return variant;
}

export async function updateProductVariant(
  id: string,
  variantId: string,
  input: UpdateProductVariantBodyInput,
) {
  const { color, price, size, stock, sku } = input;

  const product = await db.orm.public.Product.include("variants").first({ id });
  if (!product) {
    throw new AppError("Product not found", 404);
  }

  const variant = product.variants.find((v) => v.id === variantId);
  if (!variant) {
    throw new AppError("Variant not found", 404);
  }

  if (sku && sku !== variant.sku) {
    const existingSku = await db.orm.public.ProductVariant.where((pv) =>
      pv.sku.eq(sku),
    ).first();
    if (existingSku) {
      throw new AppError("Variant with this SKU already exists", 400);
    }
  }

  const updateData: Record<string, unknown> = {};
  if (color !== undefined) updateData.color = color;
  if (price !== undefined) updateData.price = price.toString();
  if (size !== undefined) updateData.size = size;
  if (stock !== undefined) updateData.stock = stock;
  if (sku !== undefined) updateData.sku = sku;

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
  listProducts,
  getProductBySlug,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  deleteProductImage,
  addProductVariant,
  updateProductVariant,
  deleteProductVariant,
};
