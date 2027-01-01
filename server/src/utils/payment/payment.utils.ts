import { Decimal } from "decimal.js";
import AppError from "../errors/AppError.js";

export function toMinorUnits(amount: string): number {
  const minorUnits = new Decimal(amount).mul(100);

  if (
    !minorUnits.gt(0) ||
    !minorUnits.isInteger() ||
    !Number.isSafeInteger(minorUnits.toNumber())
  ) {
    throw new AppError("Invalid payment amount", 400);
  }

  return minorUnits.toNumber();
}

