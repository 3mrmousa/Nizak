import { db } from "../../prisma/db.js";
import AppError from "../errors/AppError.js";
import generateSlug from "./generateSlug.js";

export default async function generateUniqueProductSlug(
  name: string,
  excludeProductId?: string,
): Promise<string> {
  const baseSlug = generateSlug(name);
  if (!baseSlug) {
    throw new AppError(
      "Unable to generate a valid slug from product name",
      400,
    );
  }

  let candidate = baseSlug;
  let counter = 2;

  while (true) {
    const existing = await db.orm.public.Product.where((p) =>
      p.slug.eq(candidate),
    ).first();

    if (!existing || existing.id === excludeProductId) {
      return candidate;
    }

    candidate = `${baseSlug}-${counter}`;
    counter += 1;
  }
}

