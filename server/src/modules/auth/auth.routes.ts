import { Router } from "express";
import {
  registerRequest,
  registerVerify,
  login,
  refresh,
  logout,
  logoutAll,
  forgotPasswordRequest,
  forgotPasswordVerify,
  forgotPasswordReset,
} from "./auth.controller.js";
import { authenticate } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import {
  registerRequestSchema,
  registerVerifySchema,
  loginSchema,
  refreshTokenSchema,
  logoutSchema,
  forgotPasswordRequestSchema,
  forgotPasswordVerifySchema,
  forgotPasswordResetSchema,
} from "./auth.schema.js";

export const authRouter = Router();

// Registration
authRouter.post(
  "/register/request",
  validate(registerRequestSchema),
  registerRequest,
);
authRouter.post(
  "/register/verify",
  validate(registerVerifySchema),
  registerVerify,
);

// Session
authRouter.post("/login", validate(loginSchema), login);
authRouter.post("/refresh", validate(refreshTokenSchema), refresh);
authRouter.post("/logout", validate(logoutSchema), logout);
authRouter.post("/logout-all", authenticate, logoutAll);

// Password Reset
authRouter.post(
  "/forgot-password/request",
  validate(forgotPasswordRequestSchema),
  forgotPasswordRequest,
);
authRouter.post(
  "/forgot-password/verify",
  validate(forgotPasswordVerifySchema),
  forgotPasswordVerify,
);
authRouter.post(
  "/forgot-password/reset",
  validate(forgotPasswordResetSchema),
  forgotPasswordReset,
);

