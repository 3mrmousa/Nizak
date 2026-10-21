import { db } from "../../prisma/db.js";
import AppError from "../../utils/errors/AppError.js";
import type {
  CreateCategoryBodyInput,
  UpdateCategoryBodyInput,
  CategoryQueryInput,
} from "./category.schema.js";

export async function listCategories(query?: CategoryQueryInput) {
  const page = query?.page ?? 1;
  const limit = query?.limit ?? 20;

  const categories = await db.orm.public.Category
    .limit(limit)
    .offset((page - 1) * limit)
    .all();

  return {
    categories,
    total: categories.length,
    page,
    limit,
  };
}

export async function getCategoryBySlug(slug: string) {
  const category = await db.orm.public.Category.where((c) =>
    c.slug.eq(slug),
  ).first();
  if (!category) {
    throw new AppError("Category not found", 404);
  }
  return category;
}

export async function createCategory(input: CreateCategoryBodyInput) {
  const existing = await db.orm.public.Category.where((c) =>
    c.slug.eq(input.slug),
  ).first();
  if (existing) {
    throw new AppError("Category with this slug already exists", 400);
  }
  const category = await db.orm.public.Category.create({
    name: input.name,
    slug: input.slug,
  });
  return category;
}

export async function updateCategory(
  id: string,
  input: UpdateCategoryBodyInput,
) {
  const category = await db.orm.public.Category.first({ id });
  if (!category) {
    throw new AppError("Category not found", 404);
  }
  if (input.slug && input.slug !== category.slug) {
    const existing = await db.orm.public.Category.where((c) =>
      c.slug.eq(input.slug!),
    ).first();
    if (existing) {
      throw new AppError("Category with this slug already exists", 400);
    }
  }

  const updateData: Record<string, unknown> = {};
  if (input.name !== undefined) updateData.name = input.name;
  if (input.slug !== undefined) updateData.slug = input.slug;

  if (Object.keys(updateData).length > 0) {
    await db.orm.public.Category.where({ id }).update(updateData);
  }

  const updatedCategory = await db.orm.public.Category.first({ id });
  return updatedCategory!;
}

export async function deleteCategory(id: string) {
  const category = await db.orm.public.Category.first({ id });
  if (!category) {
    throw new AppError("Category not found", 404);
  }
  await db.orm.public.Category.where({ id }).delete();
  return { id, deleted: true };
}

export const categoryService = {
  listCategories,
  getCategoryBySlug,
  createCategory,
  updateCategory,
  deleteCategory,
};
