import type { Request, Response } from "express";
import { asyncHandler } from "../../utils/errors/asyncHandler.js";
import { sendSuccess } from "../../utils/response/sendResponse.js";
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
  UploadProductImagesParamsInput,
  DeleteProductImageParamsInput,
  ProductForAdminQueryInput,
  ProductForCustomerQueryInput,
} from "./product.schema.js";
import AppError from "../../utils/errors/AppError.js";

// Admin - Read Products
export const getAllForAdmin = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const query = req.query as unknown as ProductForAdminQueryInput;
    const result = await productService.listProductsForAdmin(query);
    sendSuccess(res, {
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

export const getBySlugForAdmin = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const params = req.params as GetProductBySlugParamsInput;
    const result = await productService.getProductBySlugForAdmin(params.slug);
    sendSuccess(res, {
      message: "Product fetched successfully",
      data: result,
    });
  },
);

export const getByIdForAdmin = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const params = req.params as GetProductByIdParamsInput;
    const result = await productService.getProductById(params.id);
    sendSuccess(res, {
      message: "Product fetched successfully",
      data: result,
    });
  },
);

// Public - Read Products
export const getAllForCustomer = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const query = req.query as unknown as ProductForCustomerQueryInput;
    const result = await productService.listProducts(query);
    sendSuccess(res, {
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
    sendSuccess(res, {
      message: "Product fetched successfully",
      data: result,
    });
  },
);

// Admin - Manage Products
export const create = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const body = req.body as CreateProductBodyInput;
    const files = req.files as Express.Multer.File[];
    if (!files || files.length === 0 || files.length > 10) {
      throw new AppError("At least one image is required (max 10)", 400);
    }
    const result = await productService.createProduct(body, files);
    sendSuccess(res, {
      statusCode: 201,
      message: "Product created successfully",
      data: result,
    });
  },
);

export const update = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const params = req.params as UpdateProductParamsInput;
    const body = req.body as UpdateProductBodyInput;
    const result = await productService.updateProduct(params.id, body);
    sendSuccess(res, {
      message: "Product updated successfully",
      data: result,
    });
  },
);

export const remove = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const params = req.params as DeleteProductParamsInput;
    const result = await productService.deleteProduct(params.id);
    sendSuccess(res, {
      message: "Product deleted successfully",
      data: result,
    });
  },
);

// Admin - Manage Product Images
export const uploadImages = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const params = req.params as UploadProductImagesParamsInput;
    const files = req.files as Express.Multer.File[];
    if (!files || files.length === 0 || files.length > 10) {
      throw new AppError("At least one image is required (max 10)", 400);
    }
    const result = await productService.uploadProductImages(params.id, files);
    sendSuccess(res, {
      statusCode: 201,
      message: "Product images uploaded successfully",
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
    sendSuccess(res, {
      message: "Product image deleted successfully",
      data: result,
    });
  },
);

// Admin - Manage Product Variants
export const addVariant = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const params = req.params as AddProductVariantParamsInput;
    const body = req.body as AddProductVariantBodyInput;
    const result = await productService.addProductVariant(params.id, body);
    sendSuccess(res, {
      statusCode: 201,
      message: "Product variant added successfully",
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
    sendSuccess(res, {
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
    sendSuccess(res, {
      message: "Product variant deleted successfully",
      data: result,
    });
  },
);

export const productController = {
  getAllForAdmin,
  getBySlugForAdmin,
  getByIdForAdmin,
  getAllForCustomer,
  getBySlug,
  create,
  update,
  remove,
  uploadImages,
  deleteImage,
  addVariant,
  updateVariant,
  deleteVariant,
};
