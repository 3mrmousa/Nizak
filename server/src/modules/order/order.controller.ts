import type { Request, Response } from "express";
import type { AuthRequest } from "../../utils/types/AuthRequest.js";
import { asyncHandler } from "../../utils/errors/asyncHandler.js";
import * as orderService from "./order.service.js";
import type {
  CheckoutBodyInput,
  GetOrderByIdParamsInput,
  UpdateOrderStatusBodyInput,
  UpdateOrderStatusParamsInput,
} from "./order.schema.js";

export const checkout = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const body = req.body as CheckoutBodyInput;
  const result = await orderService.checkout(req.user.id, body);
  res.status(201).json({
    status: "success",
    message: "Order placed successfully",
    data: result,
  });
});

export const getMyOrders = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const result = await orderService.listUserOrders(req.user.id);
  res.status(200).json({
    status: "success",
    message: "User orders fetched successfully",
    data: result.orders,
  });
});

export const getOrderById = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const params = req.params as GetOrderByIdParamsInput;
  const result = await orderService.getOrderById(params.id);
  res.status(200).json({
    status: "success",
    message: "Order fetched successfully",
    data: result,
  });
});

export const getAllOrders = asyncHandler(async (_req: Request, res: Response): Promise<void> => {
  const result = await orderService.listAllOrders();
  res.status(200).json({
    status: "success",
    message: "All orders fetched successfully",
    data: result.orders,
  });
});

export const updateStatus = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const params = req.params as UpdateOrderStatusParamsInput;
  const body = req.body as UpdateOrderStatusBodyInput;
  const result = await orderService.updateStatus(params.id, body);
  res.status(200).json({
    status: "success",
    message: "Order status updated successfully",
    data: result,
  });
});

export const orderController = {
  checkout,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateStatus,
};
