import type { Request } from "express";
import { db } from "../../prisma/db.js";

export type User = NonNullable<
  Awaited<ReturnType<typeof db.orm.public.User.first>>
>;

export type SafeUser = Omit<User, "password">;

export interface AuthRequest extends Request {
  user: SafeUser;
}
