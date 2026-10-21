import type { Request, Response } from "express";
import { asyncHandler } from "../../utils/errors/asyncHandler.js";
import * as productService from "./product.service.js";
import type {
  CreateProductBodyInput,
  UpdateProductBodyInput,
  UpdateProductParamsInput,
  GetProductBySlugParamsInput,
  DeleteProductParamsInput,
  ProductQueryInput,
} from "./product.schema.js";

export const getAll = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const query = req.query as unknown as ProductQueryInput;
  const result = await productService.listProducts(query);
  res.status(200).json({
    status: "success",
    message: "Products fetched successfully",
    data: result.products,
    pagination: {
      total: result.total,
      page: result.page,
      limit: result.limit,
    },
  });
});

export const getBySlug = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const params = req.params as GetProductBySlugParamsInput;
  const result = await productService.getProductBySlug(params.slug);
  res.status(200).json({
    status: "success",
    message: "Product fetched successfully",
    data: result,
  });
});

export const create = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const body = req.body as CreateProductBodyInput;
  const result = await productService.createProduct(body);
  res.status(201).json({
    status: "success",
    message: "Product created successfully",
    data: result,
  });
});

export const update = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const params = req.params as UpdateProductParamsInput;
  const body = req.body as UpdateProductBodyInput;
  const result = await productService.updateProduct(params.id, body);
  res.status(200).json({
    status: "success",
    message: "Product updated successfully",
    data: result,
  });
});

export const remove = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const params = req.params as DeleteProductParamsInput;
  const result = await productService.deleteProduct(params.id);
  res.status(200).json({
    status: "success",
    message: "Product deleted successfully",
    data: result,
  });
});

export const productController = {
  getAll,
  getBySlug,
  create,
  update,
  remove,
};
