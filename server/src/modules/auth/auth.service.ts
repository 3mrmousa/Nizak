import { db } from "../../prisma/db.js";
import AppError from "../../utils/errors/AppError.js";
import {
  hashPassword,
  comparePassword,
} from "../../utils/password/passwordFunctions.js";
import { formatPhoneNumber } from "../../utils/phoneNumber/formatPhoneNumber.js";
import {
  generateRefreshToken,
  hashToken,
} from "../../utils/tokens/generateRefreshToken.js";
import { generateOTP, verifyOTP } from "../../utils/otp/otp.functions.js";
import {
  setOTPSession,
  getOtpSession,
  deleteOtpSession,
} from "../../utils/redis/redis.otp.js";
import {
  sendRegisterRequestOtpMail,
  sendWelcomeMail,
  sendForgotPasswordOtpMail,
  sendPasswordChangedMail,
} from "../../utils/mail/auth.mail.js";
import type {
  RegisterSession,
  ForgotPasswordSession,
  ResetPasswordAuthSession,
} from "./auth.store.js";
import type {
  RegisterRequestBodyInput,
  RegisterVerifyBodyInput,
  LoginBodyInput,
  ForgotPasswordRequestBodyInput,
  ForgotPasswordVerifyBodyInput,
  ForgotPasswordResetBodyInput,
} from "./auth.schema.js";

// Registration
export async function registerRequest(input: RegisterRequestBodyInput) {
  const email = input.email.trim().toLowerCase();
  const existingUser = await db.orm.public.User.where((u) =>
    u.email.eq(email),
  ).first();
  if (existingUser) {
    throw new AppError("Email is already registered", 400);
  }

  const { otp, otpHash } = generateOTP();
  const hashedPassword = await hashPassword(input.password);
  const formattedPhone = formatPhoneNumber(input.phoneNumber);

  const sessionData: RegisterSession = {
    hashedOTP: otpHash,
    data: {
      name: input.name,
      email,
      password: hashedPassword,
      phoneNumber: formattedPhone,
    },
  };

  await setOTPSession(email, sessionData, 600);
  await sendRegisterRequestOtpMail(email, otp);

  return { message: "Verification OTP has been sent to your email" };
}

export async function registerVerify(input: RegisterVerifyBodyInput) {
  const email = input.email.trim().toLowerCase();
  const session = await getOtpSession<RegisterSession>(email);
  if (!session) {
    throw new AppError("Verification code has expired or is invalid", 400);
  }

  const isValid = verifyOTP(input.otp, session.hashedOTP);
  if (!isValid) {
    throw new AppError("Invalid verification code", 400);
  }

  const normalizedSessionEmail = session.data.email.trim().toLowerCase();
  const existingUser = await db.orm.public.User.where((u) =>
    u.email.eq(normalizedSessionEmail),
  ).first();
  if (existingUser) {
    await deleteOtpSession(email);
    throw new AppError("Email is already registered", 400);
  }

  const user = await db.orm.public.User.create({
    name: session.data.name,
    email: normalizedSessionEmail,
    password: session.data.password,
    phoneNumber: session.data.phoneNumber,
  });

  await deleteOtpSession(email);

  sendWelcomeMail(user.email, user.name, user.role).catch((err) => {
    console.error("Failed to send welcome email:", err);
  });

  const { token: refreshToken, tokenHash, expiresAt } = generateRefreshToken();

  await db.orm.public.RefreshToken.create({
    userId: user.id,
    tokenHash,
    expiresAt,
  });

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phoneNumber: user.phoneNumber,
      role: user.role,
      status: user.status,
    },
    refreshToken,
  };
}

// Session
export async function login(input: LoginBodyInput) {
  const email = input.email.trim().toLowerCase();
  const user = await db.orm.public.User.where((u) => u.email.eq(email)).first();
  if (!user || !user.password) {
    throw new Error("Invalid email or password");
  }

  if (user.status === "SUSPENDED") {
    throw new Error("Account has been suspended");
  }

  const isMatch = await comparePassword(input.password, user.password);
  if (!isMatch) {
    throw new Error("Invalid email or password");
  }

  const { token: refreshToken, tokenHash, expiresAt } = generateRefreshToken();

  await db.orm.public.RefreshToken.create({
    userId: user.id,
    tokenHash,
    expiresAt,
  });

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phoneNumber: user.phoneNumber,
      role: user.role,
      status: user.status,
    },
    refreshToken,
  };
}

export async function refreshToken(rawToken: string) {
  if (!rawToken) {
    throw new Error("Refresh token is required");
  }

  const tokenHash = hashToken(rawToken);
  const storedToken = await db.orm.public.RefreshToken.where((rt) =>
    rt.tokenHash.eq(tokenHash),
  ).first();

  if (!storedToken) {
    throw new Error("Invalid refresh token");
  }

  if (storedToken.revokedAt) {
    await db.orm.public.RefreshToken.where((rt) =>
      rt.userId.eq(storedToken.userId),
    ).updateAll({ revokedAt: new Date().toISOString() });

    throw new Error("Refresh token has already been revoked");
  }

  if (new Date(storedToken.expiresAt).getTime() < Date.now()) {
    throw new Error("Refresh token has expired");
  }

  const user = await db.orm.public.User.first({ id: storedToken.userId });
  if (!user || user.status === "SUSPENDED") {
    throw new Error("User account is inactive or not found");
  }

  // Revoke the old token
  await db.orm.public.RefreshToken.where({ id: storedToken.id }).update({
    revokedAt: new Date().toISOString(),
  });

  // Generate new token with 7 days from now
  const {
    token: newRefreshToken,
    tokenHash: newHash,
    expiresAt: newExpiry,
  } = generateRefreshToken();

  await db.orm.public.RefreshToken.create({
    userId: user.id,
    tokenHash: newHash,
    expiresAt: newExpiry,
  });

  return {
    user: {
      id: user.id,
      role: user.role,
    },
    refreshToken: newRefreshToken,
  };
}

export async function logout(rawToken?: string, userId?: string) {
  if (rawToken) {
    const tokenHash = hashToken(rawToken);
    const stored = await db.orm.public.RefreshToken.where((rt) =>
      rt.tokenHash.eq(tokenHash),
    ).first();

    if (stored && !stored.revokedAt) {
      await db.orm.public.RefreshToken.where({ id: stored.id }).update({
        revokedAt: new Date().toISOString(),
      });
    }
  } else if (userId) {
    await db.orm.public.RefreshToken.where((rt) =>
      rt.userId.eq(userId),
    ).updateAll({ revokedAt: new Date().toISOString() });
  }

  return { message: "Logged out successfully" };
}

export async function revokeAllUserTokens(userId: string) {
  await db.orm.public.RefreshToken.where((rt) =>
    rt.userId.eq(userId),
  ).updateAll({ revokedAt: new Date().toISOString() });

  return { message: "All sessions have been revoked" };
}

// Password Reset
export async function forgotPasswordRequest(
  input: ForgotPasswordRequestBodyInput,
) {
  const email = input.email.trim().toLowerCase();
  const user = await db.orm.public.User.where((u) => u.email.eq(email)).first();

  if (!user) {
    throw new AppError("No account found with this email address", 404);
  }

  if (user.status === "SUSPENDED") {
    throw new AppError("Account has been suspended", 403);
  }

  const existingSession = await getOtpSession<ForgotPasswordSession>(
    `forgot-password:${email}`,
  );

  const existingSession_ = await getOtpSession<ResetPasswordAuthSession>(
    `reset-auth:${email}`,
  );

  if (existingSession || existingSession_) {
    throw new AppError(
      "You have an existing OTP request. Please wait 20 minutes before requesting a new one.",
      400,
    );
  }

  const { otp, otpHash } = generateOTP();

  const sessionData: ForgotPasswordSession = {
    hashedOTP: otpHash,
    data: {
      email,
    },
  };

  await setOTPSession(`forgot-password:${email}`, sessionData, 600);
  await sendForgotPasswordOtpMail(email, otp);

  return { message: "Password reset OTP has been sent to your email" };
}

export async function forgotPasswordVerify(
  input: ForgotPasswordVerifyBodyInput,
) {
  const email = input.email.trim().toLowerCase();
  const session = await getOtpSession<ForgotPasswordSession>(
    `forgot-password:${email}`,
  );

  if (!session) {
    throw new AppError("Verification code has expired or is invalid", 400);
  }

  const isValid = verifyOTP(input.otp, session.hashedOTP);
  if (!isValid) {
    throw new AppError("Invalid verification code", 400);
  }

  await deleteOtpSession(`forgot-password:${email}`);

  const authSession: ResetPasswordAuthSession = {
    email,
  };
  await setOTPSession(`reset-auth:${email}`, authSession, 600);

  return {
    message: "OTP verified successfully. You may now reset your password.",
  };
}

export async function forgotPasswordReset(input: ForgotPasswordResetBodyInput) {
  const email = input.email.trim().toLowerCase();
  const authSession = await getOtpSession<ResetPasswordAuthSession>(
    `reset-auth:${email}`,
  );

  if (!authSession) {
    throw new AppError(
      "Password reset session has expired or is invalid. Please request a new code.",
      400,
    );
  }

  const user = await db.orm.public.User.where((u) => u.email.eq(email)).first();

  if (!user) {
    await deleteOtpSession(`reset-auth:${email}`);
    throw new AppError("User not found", 404);
  }

  const rawPassword = (input.password || input.newPassword)!;
  const hashedPassword = await hashPassword(rawPassword);

  await db.orm.public.User.where({ id: user.id }).update({
    password: hashedPassword,
  });

  // Revoke all existing sessions for this user for security
  await db.orm.public.RefreshToken.where((rt) =>
    rt.userId.eq(user.id),
  ).updateAll({ revokedAt: new Date().toISOString() });

  await deleteOtpSession(`reset-auth:${email}`);

  try {
    await sendPasswordChangedMail(user.email, user.name);
  } catch (err) {
    console.error("Failed to send password changed notification email:", err);
  }

  return {
    message:
      "Password has been reset successfully. Please log in with your new password.",
  };
}

export const authService = {
  registerRequest,
  registerVerify,
  login,
  refreshToken,
  logout,
  revokeAllUserTokens,
  forgotPasswordRequest,
  forgotPasswordVerify,
  forgotPasswordReset,
};
