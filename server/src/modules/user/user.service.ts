import type {
  UpdateProfileBodyInput,
  UpdateUserRoleStatusBodyInput,
  VerifyCurrentPasswordBodyInput,
  ChangePasswordBodyInput,
  RequestChangeEmailBodyInput,
  VerifyCurrentEmailOtpBodyInput,
  VerifyNewEmailOtpBodyInput,
  AddAddressBodyInput,
  UpdateAddressBodyInput,
} from "./user.schema.js";
import type {
  ChangePasswordSession,
  ChangeEmailSession,
  ProfileImageJson,
} from "./user.store.js";
import { formatPhoneNumber } from "../../utils/phoneNumber/formatPhoneNumber.js";
import { db } from "../../prisma/db.js";
import AppError from "../../utils/errors/AppError.js";
import {
  hashPassword,
  comparePassword,
} from "../../utils/password/passwordFunctions.js";
import { generateOTP, verifyOTP } from "../../utils/otp/otp.functions.js";
import {
  setOTPSession,
  getOtpSession,
  deleteOtpSession,
} from "../../utils/redis/redis.otp.js";
import {
  sendPasswordChangedMail,
  sendChangeEmailCurrentOtpMail,
  sendChangeEmailNewOtpMail,
  sendEmailChangedMail,
} from "../../utils/mail/auth.mail.js";
import {
  uploadPFPToCloudinary,
  deleteFromCloudinary,
} from "../../utils/cloudinary/index.js";

// Profile
export async function getProfile(userId: string) {
  const user = await db.orm.public.User.first({ id: userId });
  if (!user) {
    throw new AppError("User not found", 404);
  }
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phoneNumber: user.phoneNumber,
    emailVerified: user.emailVerified,
    image: user.image,
    role: user.role,
    status: user.status,
    createdAt: user.createdAt,
  };
}

export async function updateProfile(
  userId: string,
  input: UpdateProfileBodyInput,
) {
  const user = await db.orm.public.User.first({ id: userId });
  if (!user) {
    throw new AppError("User not found", 404);
  }

  const dataToUpdate: Record<string, unknown> = {};
  if (input.name !== undefined) dataToUpdate.name = input.name;
  if (input.phoneNumber !== undefined) {
    dataToUpdate.phoneNumber = formatPhoneNumber(input.phoneNumber);
  }

  if (Object.keys(dataToUpdate).length > 0) {
    await db.orm.public.User.where({ id: userId }).update(dataToUpdate);
  }

  const updatedUser = await db.orm.public.User.first({ id: userId });
  return {
    id: updatedUser!.id,
    name: updatedUser!.name,
    email: updatedUser!.email,
    phoneNumber: updatedUser!.phoneNumber,
    emailVerified: updatedUser!.emailVerified,
    image: updatedUser!.image,
    role: updatedUser!.role,
    status: updatedUser!.status,
  };
}

export async function updateProfileImage(
  userId: string,
  file: Express.Multer.File | undefined,
) {
  if (!file) {
    throw new AppError("No image file provided", 400);
  }

  const user = await db.orm.public.User.first({ id: userId });
  if (!user) {
    throw new AppError("User not found", 404);
  }

  const uploadResult = await uploadPFPToCloudinary(file.buffer);

  const profilePictureJson: ProfileImageJson = {
    secure_url: uploadResult.secure_url,
    public_id: uploadResult.public_id,
  };

  if (user.image) {
    const oldPublicId = (user.image as unknown as ProfileImageJson)?.public_id;
    if (oldPublicId) {
      await deleteFromCloudinary(oldPublicId).catch(() => {});
    }
  }

  await db.orm.public.User.where({ id: userId }).update({
    image: profilePictureJson,
  });

  const updatedUser = await db.orm.public.User.first({ id: userId });
  return {
    id: updatedUser!.id,
    name: updatedUser!.name,
    email: updatedUser!.email,
    phoneNumber: updatedUser!.phoneNumber,
    emailVerified: updatedUser!.emailVerified,
    image: updatedUser!.image,
    role: updatedUser!.role,
    status: updatedUser!.status,
  };
}

export async function removeProfileImage(userId: string) {
  const user = await db.orm.public.User.first({ id: userId });
  if (!user) {
    throw new AppError("User not found", 404);
  }

  if (user.image) {
    const publicId = (user.image as unknown as ProfileImageJson)?.public_id;
    if (publicId) {
      await deleteFromCloudinary(publicId).catch(() => {});
    }
  }

  await db.orm.public.User.where({ id: userId }).update({
    image: null,
  });

  const updatedUser = await db.orm.public.User.first({ id: userId });
  return {
    id: updatedUser!.id,
    name: updatedUser!.name,
    email: updatedUser!.email,
    phoneNumber: updatedUser!.phoneNumber,
    emailVerified: updatedUser!.emailVerified,
    image: null,
    role: updatedUser!.role,
    status: updatedUser!.status,
  };
}

// Addresses
export async function addAddress(userId: string, input: AddAddressBodyInput) {
  const {
    label,
    countryCode,
    governorate,
    city,
    area,
    street,
    building,
    floor,
    apartment,
    landmark,
    phoneNumber,
    latitude,
    longitude,
  } = input;

  const user = await db.orm.public.User.first({ id: userId });
  if (!user) {
    throw new AppError("User not found", 404);
  }

  const existingAddresses = await db.orm.public.Address.where({ userId }).all();

  let isDefault = true;

  if (existingAddresses.length > 0) {
    isDefault = false;
  }

  const address = await db.orm.public.Address.create({
    userId,
    label,
    countryCode: countryCode ?? "EG",
    governorate,
    city,
    street,
    area: area ?? null,
    building: building ?? null,
    floor: floor ?? null,
    apartment: apartment ?? null,
    landmark: landmark ?? null,
    phoneNumber: phoneNumber ? formatPhoneNumber(phoneNumber) : null,
    latitude: latitude ?? null,
    longitude: longitude ?? null,
    isDefault,
  });

  return address;
}

export async function updateAddress(
  userId: string,
  addressId: string,
  input: UpdateAddressBodyInput,
) {
  const user = await db.orm.public.User.first({ id: userId });
  if (!user) {
    throw new AppError("User not found", 404);
  }

  const userAddresses = await db.orm.public.Address.where({ userId }).all();
  const address = userAddresses.find((a) => a.id === addressId);
  if (!address) {
    throw new AppError("Address not found", 404);
  }

  const otherAddresses = userAddresses.filter((a) => a.id !== addressId);
  const dataToUpdate: Record<string, unknown> = {};

  if (input.label !== undefined) dataToUpdate.label = input.label;
  if (input.countryCode !== undefined)
    dataToUpdate.countryCode = input.countryCode;
  if (input.governorate !== undefined)
    dataToUpdate.governorate = input.governorate;
  if (input.city !== undefined) dataToUpdate.city = input.city;
  if (input.area !== undefined) dataToUpdate.area = input.area;
  if (input.street !== undefined) dataToUpdate.street = input.street;
  if (input.building !== undefined) dataToUpdate.building = input.building;
  if (input.floor !== undefined) dataToUpdate.floor = input.floor;
  if (input.apartment !== undefined) dataToUpdate.apartment = input.apartment;
  if (input.landmark !== undefined) dataToUpdate.landmark = input.landmark;
  if (input.phoneNumber !== undefined) {
    dataToUpdate.phoneNumber = input.phoneNumber
      ? formatPhoneNumber(input.phoneNumber)
      : null;
  }
  if (input.latitude !== undefined) dataToUpdate.latitude = input.latitude;
  if (input.longitude !== undefined) dataToUpdate.longitude = input.longitude;

  if (input.isDefault !== undefined) {
    if (input.isDefault) {
      if (!address.isDefault) {
        await db.orm.public.Address.where({ userId, isDefault: true }).update({
          isDefault: false,
        });
      }
      dataToUpdate.isDefault = true;
    } else {
      if (address.isDefault) {
        if (otherAddresses.length === 0) {
          throw new AppError(
            "Cannot remove default status from your only address",
            400,
          );
        }
        await db.orm.public.Address.where({ id: otherAddresses[0]!.id }).update(
          {
            isDefault: true,
          },
        );
        dataToUpdate.isDefault = false;
      } else {
        dataToUpdate.isDefault = false;
      }
    }
  }

  if (Object.keys(dataToUpdate).length > 0) {
    await db.orm.public.Address.where({ id: addressId }).update(dataToUpdate);
  }

  const updatedAddress = await db.orm.public.Address.first({ id: addressId });
  return updatedAddress!;
}

export async function deleteAddress(userId: string, addressId: string) {
  const user = await db.orm.public.User.first({ id: userId });
  if (!user) {
    throw new AppError("User not found", 404);
  }

  const userAddresses = await db.orm.public.Address.where({ userId }).all();
  const address = userAddresses.find((a) => a.id === addressId);
  if (!address) {
    throw new AppError("Address not found", 404);
  }

  await db.orm.public.Address.where({ id: addressId }).delete();

  if (address.isDefault) {
    const nextAddress = userAddresses.find((a) => a.id !== addressId);
    if (nextAddress) {
      await db.orm.public.Address.where({ id: nextAddress.id }).update({
        isDefault: true,
      });
    }
  }

  return { message: "Address deleted successfully" };
}

// Change Password
export async function verifyCurrentPassword(
  userId: string,
  input: VerifyCurrentPasswordBodyInput,
) {
  const user = await db.orm.public.User.first({ id: userId });
  if (!user || !user.password) {
    throw new AppError("User not found", 404);
  }

  if (user.status === "SUSPENDED") {
    throw new AppError("Account has been suspended", 403);
  }

  const isMatch = await comparePassword(input.currentPassword, user.password);
  if (!isMatch) {
    throw new AppError("Current password is incorrect", 400);
  }

  const sessionData: ChangePasswordSession = {
    userId,
  };

  await setOTPSession(`change-password:${userId}`, sessionData, 600);

  return {
    message: "Current password verified. You may now enter your new password.",
  };
}

export async function changePassword(
  userId: string,
  input: ChangePasswordBodyInput,
) {
  const session = await getOtpSession<ChangePasswordSession>(
    `change-password:${userId}`,
  );

  if (!session) {
    throw new AppError(
      "Password verification session has expired or is invalid. Please verify your current password first.",
      400,
    );
  }

  const user = await db.orm.public.User.first({ id: userId });
  if (!user || !user.password) {
    await deleteOtpSession(`change-password:${userId}`);
    throw new AppError("User not found", 404);
  }

  if (user.status === "SUSPENDED") {
    await deleteOtpSession(`change-password:${userId}`);
    throw new AppError("Account has been suspended", 403);
  }

  const isSamePassword = await comparePassword(
    input.newPassword,
    user.password,
  );
  if (isSamePassword) {
    throw new AppError(
      "New password cannot be the same as your current password",
      400,
    );
  }

  const hashedPassword = await hashPassword(input.newPassword);

  await db.orm.public.User.where({ id: userId }).update({
    password: hashedPassword,
  });

  // Revoke all existing sessions for this user for security
  await db.orm.public.RefreshToken.where((rt) =>
    rt.userId.eq(userId),
  ).updateAll({ revokedAt: new Date().toISOString() });

  await deleteOtpSession(`change-password:${userId}`);

  try {
    await sendPasswordChangedMail(user.email, user.name);
  } catch (err) {
    console.error("Failed to send password changed notification email:", err);
  }

  return {
    message:
      "Password changed successfully. Please log in with your new password.",
  };
}

// Change Email
export async function requestChangeEmail(
  userId: string,
  input: RequestChangeEmailBodyInput,
) {
  const user = await db.orm.public.User.first({ id: userId });
  if (!user || user.status === "SUSPENDED") {
    throw new AppError("User account not found or suspended", 401);
  }

  if (
    input.currentEmail &&
    input.currentEmail.trim().toLowerCase() !== user.email.toLowerCase()
  ) {
    throw new AppError("Current email does not match your account email", 400);
  }

  const newEmail = input.newEmail.trim().toLowerCase();
  if (newEmail === user.email.toLowerCase()) {
    throw new AppError("New email must be different from current email", 400);
  }

  const existingUser = await db.orm.public.User.where((u) =>
    u.email.eq(newEmail),
  ).first();
  if (existingUser) {
    throw new AppError(
      "This email address is already in use by another account",
      400,
    );
  }

  const { otp, otpHash } = generateOTP();

  const sessionData: ChangeEmailSession = {
    userId,
    currentEmail: user.email,
    newEmail,
    currentHashedOTP: otpHash,
    step1Verified: false,
  };

  await setOTPSession(`change-email:${userId}`, sessionData, 600);
  await sendChangeEmailCurrentOtpMail(user.email, otp);

  return {
    message: "Verification code sent to your current email address",
  };
}

export async function verifyCurrentEmailOtp(
  userId: string,
  input: VerifyCurrentEmailOtpBodyInput,
) {
  const session = await getOtpSession<ChangeEmailSession>(
    `change-email:${userId}`,
  );

  if (!session) {
    throw new AppError(
      "Change email session has expired or does not exist. Please request a new code.",
      400,
    );
  }

  const isValid = verifyOTP(input.otp, session.currentHashedOTP);
  if (!isValid) {
    throw new AppError("Invalid verification code for current email", 400);
  }

  const { otp: newOtp, otpHash: newHashedOTP } = generateOTP();

  session.step1Verified = true;
  session.newHashedOTP = newHashedOTP;

  await setOTPSession(`change-email:${userId}`, session, 600);
  await sendChangeEmailNewOtpMail(session.newEmail, newOtp);

  return {
    message:
      "Current email verified. A verification code has been sent to your new email address.",
  };
}

export async function verifyNewEmailOtp(
  userId: string,
  input: VerifyNewEmailOtpBodyInput,
) {
  const session = await getOtpSession<ChangeEmailSession>(
    `change-email:${userId}`,
  );

  if (!session) {
    throw new AppError(
      "Change email session has expired or does not exist. Please start the process again.",
      400,
    );
  }

  if (!session.step1Verified || !session.newHashedOTP) {
    throw new AppError(
      "Step 1 (current email verification) must be completed before verifying the new email",
      400,
    );
  }

  const isValid = verifyOTP(input.otp, session.newHashedOTP);
  if (!isValid) {
    throw new AppError("Invalid verification code for new email", 400);
  }

  const normalizedNewEmail = session.newEmail.trim().toLowerCase();
  const existingUser = await db.orm.public.User.where((u) =>
    u.email.eq(normalizedNewEmail),
  ).first();
  if (existingUser && existingUser.id !== userId) {
    await deleteOtpSession(`change-email:${userId}`);
    throw new AppError(
      "This email address is already in use by another account",
      400,
    );
  }

  await db.orm.public.User.where({ id: userId }).update({
    email: normalizedNewEmail,
    emailVerified: true,
  });

  await deleteOtpSession(`change-email:${userId}`);

  const user = await db.orm.public.User.first({ id: userId });
  if (user) {
    sendEmailChangedMail(
      session.currentEmail,
      normalizedNewEmail,
      user.name,
    ).catch((err) => {
      console.error("Failed to send email changed confirmation:", err);
    });
  }

  return {
    message: "Email address changed successfully",
    user: {
      id: user!.id,
      name: user!.name,
      email: normalizedNewEmail,
    },
  };
}

// Admin - Manage Users
export async function listUsers() {
  const users = await db.orm.public.User.all();
  const safeUsers = users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    phoneNumber: u.phoneNumber,
    emailVerified: u.emailVerified,
    image: u.image,
    role: u.role,
    status: u.status,
    createdAt: u.createdAt,
  }));
  return { users: safeUsers, total: safeUsers.length };
}

export async function updateUserRoleStatus(
  userId: string,
  input: UpdateUserRoleStatusBodyInput,
) {
  const user = await db.orm.public.User.first({ id: userId });
  if (!user) {
    throw new AppError("User not found", 404);
  }

  const updateData: Record<string, unknown> = {};
  if (input.role !== undefined) updateData.role = input.role;
  if (input.status !== undefined) updateData.status = input.status;

  if (Object.keys(updateData).length > 0) {
    await db.orm.public.User.where({ id: userId }).update(updateData);
  }

  const updatedUser = await db.orm.public.User.first({ id: userId });
  return {
    id: updatedUser!.id,
    name: updatedUser!.name,
    email: updatedUser!.email,
    role: updatedUser!.role,
    status: updatedUser!.status,
  };
}

export const userService = {
  getProfile,
  updateProfile,
  updateProfileImage,
  removeProfileImage,
  addAddress,
  updateAddress,
  deleteAddress,
  verifyCurrentPassword,
  changePassword,
  requestChangeEmail,
  verifyCurrentEmailOtp,
  verifyNewEmailOtp,
  listUsers,
  updateUserRoleStatus,
};
