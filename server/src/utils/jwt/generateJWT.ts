import type { Response } from "express";
import jwt from "jsonwebtoken";

export const generateJWT = (res: Response, userId: string, roler: string): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT secret is not defined");
  const token = jwt.sign({ userId, roler }, secret, { expiresIn: "30m" });

  res.cookie("access_token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 30 * 60 * 1000,
  });

  return token;
};

export default generateJWT;
