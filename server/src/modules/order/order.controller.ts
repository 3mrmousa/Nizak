import type { Request, Response } from "express";
import type { AuthRequest } from "../../utils/types/AuthRequest.js";
import { asyncHandler } from "../../utils/errors/asyncHandler.js";
import { sendSuccess } from "../../utils/response/sendResponse.js";
import * as orderService from "./order.service.js";
import type {
  CheckoutBodyInput,
  GetOrderByIdParamsInput,
  CancelOrderBodyInput,
  CancelOrderParamsInput,
  UpdateOrderStatusBodyInput,
  UpdateOrderStatusParamsInput,
} from "./order.schema.js";

// Customer - Orders
export const checkout = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const body = req.body as CheckoutBodyInput;
  const result = await orderService.checkout(req.user.id, body);
  sendSuccess(res, {
    statusCode: 201,
    message: "Order placed successfully",
    data: result,
  });
});

export const getMyOrders = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const result = await orderService.listUserOrders(req.user.id);
  sendSuccess(res, {
    message: "User orders fetched successfully",
    data: result.orders,
  });
});

export const getOrderById = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const params = req.params as GetOrderByIdParamsInput;
  const userId = req.user.role === "ADMIN" ? undefined : req.user.id;
  const result = await orderService.getOrderById(params.id, userId);
  sendSuccess(res, {
    message: "Order fetched successfully",
    data: result,
  });
});

export const cancelMyOrder = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const params = req.params as CancelOrderParamsInput;
  const body = req.body as CancelOrderBodyInput;
  const result = await orderService.cancelMyOrder(params.id, req.user.id, body);
  sendSuccess(res, {
    message: "Order cancelled successfully",
    data: result,
  });
});

// Admin - Orders
export const getAllOrders = asyncHandler(async (_req: Request, res: Response): Promise<void> => {
  const result = await orderService.listAllOrders();
  sendSuccess(res, {
    message: "All orders fetched successfully",
    data: result.orders,
  });
});

export const updateStatus = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const params = req.params as UpdateOrderStatusParamsInput;
  const body = req.body as UpdateOrderStatusBodyInput;
  const result = await orderService.updateStatus(params.id, body);
  sendSuccess(res, {
    message: "Order status updated successfully",
    data: result,
  });
});

export const orderController = {
  checkout,
  getMyOrders,
  getOrderById,
  cancelMyOrder,
  getAllOrders,
  updateStatus,
};
