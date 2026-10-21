import { randomBytes } from "node:crypto";
import { hashToken } from "./hashToken.js";

export const REFRESH_TOKEN_EXPIRY_DAYS = 7;

export interface GeneratedRefreshToken {
  token: string;
  tokenHash: string;
  expiresAt: string;
}

export function generateRefreshToken(): GeneratedRefreshToken {
  const token = randomBytes(40).toString("hex");
  const tokenHash = hashToken(token);
  const expiresAt = new Date(
    Date.now() + REFRESH_TOKEN_EXPIRY_DAYS * 24 * 60 * 60 * 1000,
  ).toISOString();

  return { token, tokenHash, expiresAt };
}

export { hashToken };
export default generateRefreshToken;
