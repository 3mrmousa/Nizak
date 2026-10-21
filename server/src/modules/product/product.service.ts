import { db } from "../../prisma/db.js";
import AppError from "../../utils/errors/AppError.js";
import type {
  CreateProductBodyInput,
  UpdateProductBodyInput,
  ProductQueryInput,
} from "./product.schema.js";

export async function listProducts(query: ProductQueryInput) {
  let products = await db.orm.public.Product.all();

  if (query.categoryId) {
    products = products.filter((p) => p.categoryId === query.categoryId);
  }
  if (query.status) {
    products = products.filter((p) => p.status === query.status);
  }
  if (query.search) {
    const s = query.search.toLowerCase();
    products = products.filter(
      (p) =>
        p.name.toLowerCase().includes(s) ||
        (p.description && p.description.toLowerCase().includes(s)),
    );
  }

  const total = products.length;
  const page = query.page ?? 1;
  const limit = query.limit ?? 20;
  const startIndex = (page - 1) * limit;
  const paginated = products.slice(startIndex, startIndex + limit);

  const productsWithVariants = await Promise.all(
    paginated.map(async (p) => {
      const variants = await db.orm.public.ProductVariant.where((pv) =>
        pv.productId.eq(p.id),
      ).all();
      return { ...p, variants };
    }),
  );

  return {
    products: productsWithVariants,
    total,
    page,
    limit,
  };
}

export async function getProductBySlug(slug: string) {
  const product = await db.orm.public.Product.where((p) => p.slug.eq(slug)).first();
  if (!product) {
    throw new AppError("Product not found", 404);
  }
  const variants = await db.orm.public.ProductVariant.where((pv) =>
    pv.productId.eq(product.id),
  ).all();

  const category = await db.orm.public.Category.first({ id: product.categoryId });

  return { ...product, category, variants };
}

export async function createProduct(input: CreateProductBodyInput) {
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

  const product = await db.orm.public.Product.create({
    categoryId: input.categoryId,
    name: input.name,
    slug: input.slug,
    description: input.description ?? null,
    image: input.image ?? null,
    status: input.status ?? "DRAFT",
  });

  const variants = [];
  if (input.variants && input.variants.length > 0) {
    for (const v of input.variants) {
      const variant = await db.orm.public.ProductVariant.create({
        productId: product.id,
        sku: v.sku,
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

export async function updateProduct(id: string, input: UpdateProductBodyInput) {
  const product = await db.orm.public.Product.first({ id });
  if (!product) {
    throw new AppError("Product not found", 404);
  }

  if (input.categoryId) {
    const category = await db.orm.public.Category.first({ id: input.categoryId });
    if (!category) {
      throw new AppError("Category not found", 404);
    }
  }

  if (input.slug && input.slug !== product.slug) {
    const existing = await db.orm.public.Product.where((p) => p.slug.eq(input.slug!)).first();
    if (existing) {
      throw new AppError("Product with this slug already exists", 400);
    }
  }

  const updateData: Record<string, unknown> = {};
  if (input.categoryId !== undefined) updateData.categoryId = input.categoryId;
  if (input.name !== undefined) updateData.name = input.name;
  if (input.slug !== undefined) updateData.slug = input.slug;
  if (input.description !== undefined) updateData.description = input.description;
  if (input.image !== undefined) updateData.image = input.image;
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
  return { id, deleted: true };
}

export const productService = {
  listProducts,
  getProductBySlug,
  createProduct,
  updateProduct,
  deleteProduct,
};
