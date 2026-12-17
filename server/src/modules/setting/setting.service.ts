import { db } from "../../prisma/db.js";
import AppError from "../../utils/errors/AppError.js";
import type { SetSettingBodyInput } from "./setting.schema.js";

// Public - Read Settings
export async function getAllSettings() {
  const settings = await db.orm.public.SiteSetting.all();
  return { settings };
}

export async function getSettingByKey(key: string) {
  const setting = await db.orm.public.SiteSetting.where((s) => s.key.eq(key)).first();
  if (!setting) {
    throw new AppError("Setting not found", 404);
  }
  return setting;
}

// Admin - Manage Settings
export async function setSetting(input: SetSettingBodyInput, updatedByAdminId?: string) {
  const existing = await db.orm.public.SiteSetting.where((s) => s.key.eq(input.key)).first();
  if (existing) {
    await db.orm.public.SiteSetting.where({ id: existing.id }).update({
      value: input.value,
      updatedByAdminId: updatedByAdminId ?? null,
    });
    const updated = await db.orm.public.SiteSetting.first({ id: existing.id });
    return updated!;
  }
  const created = await db.orm.public.SiteSetting.create({
    key: input.key,
    value: input.value,
    updatedByAdminId: updatedByAdminId ?? null,
  });
  return created;
}

export const settingService = {
  getAllSettings,
  getSettingByKey,
  setSetting,
};
