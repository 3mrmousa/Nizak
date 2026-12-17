import { db } from "../../prisma/db.js";
import AppError from "../../utils/errors/AppError.js";
import generateSlug from "../../utils/slug/generateSlug.js";
import type {
  CreateCategoryBodyInput,
  UpdateCategoryBodyInput,
  CategoryQueryInput,
} from "./category.schema.js";

// Public - Read Categories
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

// Admin - Manage Categories
export async function createCategory(input: CreateCategoryBodyInput) {
  const slug = generateSlug(input.name);
  if (!slug) {
    throw new AppError("Unable to generate a valid slug from category name", 400);
  }

  const existing = await db.orm.public.Category.where((c) =>
    c.slug.eq(slug),
  ).first();
  if (existing) {
    throw new AppError("Category with this slug already exists", 400);
  }
  const category = await db.orm.public.Category.create({
    name: input.name,
    slug,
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

  const updateData: Record<string, unknown> = {};
  if (input.name !== undefined) {
    const newSlug = generateSlug(input.name);
    if (!newSlug) {
      throw new AppError(
        "Unable to generate a valid slug from category name",
        400,
      );
    }

    if (newSlug !== category.slug) {
      const existing = await db.orm.public.Category.where((c) =>
        c.slug.eq(newSlug),
      ).first();
      if (existing) {
        throw new AppError("Category with this slug already exists", 400);
      }
      updateData.slug = newSlug;
    }

    updateData.name = input.name;
  }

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
