import { z } from "zod";

export const getSettingByKeySchema = z.object({
  params: z.object({
    key: z.string().min(1, "Key is required"),
  }),
});

export const setSettingSchema = z.object({
  body: z.object({
    key: z.string().min(1, "Key is required"),
    value: z.any(),
  }),
});

export type GetSettingByKeySchema = z.infer<typeof getSettingByKeySchema>;
export type GetSettingByKeyParamsInput = GetSettingByKeySchema["params"];

export type SetSettingSchema = z.infer<typeof setSettingSchema>;
export type SetSettingBodyInput = SetSettingSchema["body"];
