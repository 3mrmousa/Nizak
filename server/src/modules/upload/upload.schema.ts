import { z } from "zod";

export const uploadQuerySchema = z.object({
  query: z.object({
    folder: z.string().optional().default("products"),
  }),
});

export type UploadQuerySchema = z.infer<typeof uploadQuerySchema>;
export type UploadQueryInput = UploadQuerySchema["query"];
