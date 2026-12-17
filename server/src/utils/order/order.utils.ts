import crypto from "crypto";

export const DEFAULT_SHIPPING_FEE = 50.0;
export const DEFAULT_CURRENCY = "EGP";

export function generateOrderNumber(): string {
  const timestamp = Date.now().toString().slice(-6);
  const randomPart = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `NZ-${timestamp}-${randomPart}`;
}

