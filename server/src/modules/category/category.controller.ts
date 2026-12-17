import type { Request, Response } from "express";
import { asyncHandler } from "../../utils/errors/asyncHandler.js";
import { sendSuccess } from "../../utils/response/sendResponse.js";
import * as categoryService from "./category.service.js";
import type {
  CreateCategoryBodyInput,
  UpdateCategoryBodyInput,
  UpdateCategoryParamsInput,
  GetCategoryBySlugParamsInput,
  DeleteCategoryParamsInput,
  CategoryQueryInput,
} from "./category.schema.js";

// Public - Read Categories
export const getAll = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const query = req.query as unknown as CategoryQueryInput;
    const result = await categoryService.listCategories(query);
    sendSuccess(res, {
      message: "Categories fetched successfully",
      data: result.categories,
      pagination: {
        total: result.total,
        page: result.page,
        limit: result.limit,
      },
    });
  },
);

export const getBySlug = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const params = req.params as GetCategoryBySlugParamsInput;
    const result = await categoryService.getCategoryBySlug(params.slug);
    sendSuccess(res, {
      message: "Category fetched successfully",
      data: result,
    });
  },
);

// Admin - Manage Categories
export const create = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const body = req.body as CreateCategoryBodyInput;
    const result = await categoryService.createCategory(body);
    sendSuccess(res, {
      statusCode: 201,
      message: "Category created successfully",
      data: result,
    });
  },
);

export const update = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const params = req.params as UpdateCategoryParamsInput;
    const body = req.body as UpdateCategoryBodyInput;
    const result = await categoryService.updateCategory(params.id, body);
    sendSuccess(res, {
      message: "Category updated successfully",
      data: result,
    });
  },
);

export const remove = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const params = req.params as DeleteCategoryParamsInput;
    const result = await categoryService.deleteCategory(params.id);
    sendSuccess(res, {
      message: "Category deleted successfully",
      data: result,
    });
  },
);

export const categoryController = {
  getAll,
  getBySlug,
  create,
  update,
  remove,
};
