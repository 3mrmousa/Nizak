import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import AppError from "../utils/errors/AppError.js";
import { db } from "../prisma/db.js";
import { asyncHandler } from "../utils/errors/asyncHandler.js";

export interface JWTPayload {
  userId: string;
  role?: "CUSTOMER" | "ADMIN";
  roler?: "CUSTOMER" | "ADMIN" | string;
}

export interface SafeUser {
  id: string;
  userId: string;
  name: string;
  email: string;
  phoneNumber: string;
  emailVerified: boolean;
  image: any;
  role: "CUSTOMER" | "ADMIN";
  status: "ACTIVE" | "SUSPENDED";
  createdAt: string;
  updatedAt: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: SafeUser;
    }
  }
}

const JWT_SECRET = process.env.JWT_SECRET || "default_jwt_secret_change_in_production";

export const authenticate = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    let token = req.cookies?.access_token || req.cookies?.accessToken;

    if (!token && req.headers.authorization?.startsWith("Bearer ")) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      throw new AppError("You are not logged in! Please log in to get access.", 401);
    }

    let decodedToken: JWTPayload;
    try {
      decodedToken = jwt.verify(token, JWT_SECRET) as JWTPayload;
    } catch (_error) {
      throw new AppError("Invalid or expired access token", 401);
    }

    const payloadRole = decodedToken.role || decodedToken.roler;
    if (!decodedToken?.userId || !payloadRole) {
      throw new AppError("Invalid access token payload", 401);
    }

    const user = await db.orm.public.User.first({ id: decodedToken.userId });
    if (!user || user.status === "SUSPENDED") {
      throw new AppError(
        "The user belonging to this token no longer exists or is suspended.",
        401,
      );
    }

    const { password: _password, ...userWithoutPassword } = user;

    req.user = {
      ...userWithoutPassword,
      userId: user.id,
    };

    next();
  },
);

export function requireRole(role: "CUSTOMER" | "ADMIN") {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw new AppError("Authentication required", 401);
    }

    if (req.user.role !== role) {
      throw new AppError("Forbidden: insufficient permissions", 403);
    }

    next();
  };
}
