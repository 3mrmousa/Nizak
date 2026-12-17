import type { Response } from "express";
import type { AuthRequest } from "../../utils/types/AuthRequest.js";
import { asyncHandler } from "../../utils/errors/asyncHandler.js";
import { sendSuccess } from "../../utils/response/sendResponse.js";
import * as cartService from "./cart.service.js";
import type {
  AddCartItemBodyInput,
  DecreaseCartItemParamsInput,
  RemoveCartItemParamsInput,
} from "./cart.schema.js";

// Cart
export const getCart = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const result = await cartService.getCart(req.user.id);
  sendSuccess(res, {
    message: "Cart fetched successfully",
    data: result,
  });
});

export const clearCart = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const result = await cartService.clearCart(req.user.id);
  sendSuccess(res, {
    message: "Cart cleared successfully",
    data: result,
  });
});

// Cart Items
export const addItem = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const body = req.body as AddCartItemBodyInput;
  const result = await cartService.addItem(req.user.id, body);
  sendSuccess(res, {
    message: "Item added to cart successfully",
    data: result,
  });
});

export const decreaseItem = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const params = req.params as DecreaseCartItemParamsInput;
  const result = await cartService.decreaseItem(req.user.id, params.itemId);
  sendSuccess(res, {
    message: "Cart item quantity decreased successfully",
    data: result,
  });
});

export const removeItem = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const params = req.params as RemoveCartItemParamsInput;
  const result = await cartService.removeItem(req.user.id, params.itemId);
  sendSuccess(res, {
    message: "Cart item removed successfully",
    data: result,
  });
});

export const cartController = {
  getCart,
  clearCart,
  addItem,
  decreaseItem,
  removeItem,
};
