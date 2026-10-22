import type { Request, Response } from "express";
import { asyncHandler } from "../../utils/errors/asyncHandler.js";
import * as productService from "./product.service.js";
import type {
  CreateProductBodyInput,
  UpdateProductBodyInput,
  UpdateProductParamsInput,
  AddProductVariantBodyInput,
  AddProductVariantParamsInput,
  UpdateProductVariantBodyInput,
  UpdateProductVariantParamsInput,
  DeleteProductVariantParamsInput,
  GetProductByIdParamsInput,
  GetProductBySlugParamsInput,
  DeleteProductParamsInput,
  DeleteProductImageParamsInput,
  ProductForAdminQueryInput,
  ProductForCustomerQueryInput,
} from "./product.schema.js";
import AppError from "../../utils/errors/AppError.js";

export const getAllForCustomer = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const query = req.query as unknown as ProductForCustomerQueryInput;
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
  },
);
export const getAllForAdmin = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const query = req.query as unknown as ProductForAdminQueryInput;
    const result = await productService.listProductsForAdmin(query);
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
  },
);

export const getBySlug = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const params = req.params as GetProductBySlugParamsInput;
    const result = await productService.getProductBySlug(params.slug);
    res.status(200).json({
      status: "success",
      message: "Product fetched successfully",
      data: result,
    });
  },
);

export const create = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const body = req.body as CreateProductBodyInput;
    const files = req.files as Express.Multer.File[];
    if (!files) {
      throw new AppError("At least one image is required (max 10)", 400);
    }
    const result = await productService.createProduct(body, files);
    res.status(201).json({
      status: "success",
      message: "Product created successfully",
      data: result,
    });
  },
);

export const update = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const params = req.params as UpdateProductParamsInput;
    const body = req.body as UpdateProductBodyInput;
    const files = req.files as Express.Multer.File[];
    const result = await productService.updateProduct(
      params.id,
      body,
      files,
    );
    res.status(200).json({
      status: "success",
      message: "Product updated successfully",
      data: result,
    });
  },
);

export const remove = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const params = req.params as DeleteProductParamsInput;
    const result = await productService.deleteProduct(params.id);
    res.status(200).json({
      status: "success",
      message: "Product deleted successfully",
      data: result,
    });
  },
);

export const deleteImage = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const params = req.params as DeleteProductImageParamsInput;
    const result = await productService.deleteProductImage(
      params.id,
      params.imageId,
    );
    res.status(200).json({
      status: "success",
      message: "Product image deleted successfully",
      data: result,
    });
  },
);

export const updateVariant = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const params = req.params as UpdateProductVariantParamsInput;
    const body = req.body as UpdateProductVariantBodyInput;
    const result = await productService.updateProductVariant(
      params.id,
      params.variantId,
      body,
    );
    res.status(200).json({
      status: "success",
      message: "Product variant updated successfully",
      data: result,
    });
  },
);

export const deleteVariant = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const params = req.params as DeleteProductVariantParamsInput;
    const result = await productService.deleteProductVariant(
      params.id,
      params.variantId,
    );
    res.status(200).json({
      status: "success",
      message: "Product variant deleted successfully",
      data: result,
    });
  },
);

export const getByIdForAdmin = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const params = req.params as GetProductByIdParamsInput;
    const result = await productService.getProductById(params.id);
    res.status(200).json({
      status: "success",
      message: "Product fetched successfully",
      data: result,
    });
  },
);

export const addVariant = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const params = req.params as AddProductVariantParamsInput;
    const body = req.body as AddProductVariantBodyInput;
    const result = await productService.addProductVariant(params.id, body);
    res.status(201).json({
      status: "success",
      message: "Product variant added successfully",
      data: result,
    });
  },
);

export const productController = {
  getAllForAdmin,
  getAllForCustomer,
  getBySlug,
  getByIdForAdmin,
  create,
  update,
  remove,
  deleteImage,
  addVariant,
  updateVariant,
  deleteVariant,
};
