import type { Response } from "express";

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
}

export interface SuccessResponseOptions<T = unknown> {
  statusCode?: number;
  message: string;
  data?: T;
  pagination?: PaginationMeta;
}

export function sendSuccess<T = unknown>(
  res: Response,
  options: SuccessResponseOptions<T>,
): void {
  const { statusCode = 200, message, data, pagination } = options;

  res.status(statusCode).json({
    status: "success",
    message,
    ...(data !== undefined ? { data } : {}),
    ...(pagination !== undefined ? { pagination } : {}),
  });
}

