import type { Request } from "express";
import type { SafeUser } from "../../middlewares/auth.middleware.js";

export type { SafeUser };

/**
 * Request interface for routes protected by the `authenticate` middleware,
 * where `req.user` is guaranteed to be defined and sanitized.
 */
export interface AuthRequest extends Request {
  user: SafeUser;
}
