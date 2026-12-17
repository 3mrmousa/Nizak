import { Router } from "express";
import { getAll, getByKey, set } from "./setting.controller.js";
import { authenticate, requireRole } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { getSettingByKeySchema, setSettingSchema } from "./setting.schema.js";

export const settingRouter = Router();

// Public - Read Settings
settingRouter.get("/", getAll);
settingRouter.get("/:key", validate(getSettingByKeySchema), getByKey);

// Admin - Manage Settings
settingRouter.put("/", authenticate, requireRole("ADMIN"), validate(setSettingSchema), set);
