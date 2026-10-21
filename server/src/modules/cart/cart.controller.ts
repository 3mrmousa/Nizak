import type { Response } from "express";
import type { AuthRequest } from "../../utils/types/AuthRequest.js";
import { asyncHandler } from "../../utils/errors/asyncHandler.js";
import * as cartService from "./cart.service.js";
import type {
  AddCartItemBodyInput,
  UpdateCartItemBodyInput,
  UpdateCartItemParamsInput,
  RemoveCartItemParamsInput,
} from "./cart.schema.js";

export const getCart = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const result = await cartService.getCart(req.user.id);
  res.status(200).json({
    status: "success",
    message: "Cart fetched successfully",
    data: result,
  });
});

export const addItem = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const body = req.body as AddCartItemBodyInput;
  const result = await cartService.addItem(req.user.id, body);
  res.status(200).json({
    status: "success",
    message: "Item added to cart successfully",
    data: result,
  });
});

export const updateItem = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const params = req.params as UpdateCartItemParamsInput;
  const body = req.body as UpdateCartItemBodyInput;
  const result = await cartService.updateItemQuantity(req.user.id, params.itemId, body);
  res.status(200).json({
    status: "success",
    message: "Cart item updated successfully",
    data: result,
  });
});

export const removeItem = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const params = req.params as RemoveCartItemParamsInput;
  const result = await cartService.removeItem(req.user.id, params.itemId);
  res.status(200).json({
    status: "success",
    message: "Cart item removed successfully",
    data: result,
  });
});

export const clearCart = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const result = await cartService.clearCart(req.user.id);
  res.status(200).json({
    status: "success",
    message: "Cart cleared successfully",
    data: result,
  });
});

export const cartController = {
  getCart,
  addItem,
  updateItem,
  removeItem,
  clearCart,
};
