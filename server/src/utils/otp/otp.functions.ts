import crypto from "crypto";

export const generateOTP = () => {
  const otp = crypto.randomInt(100000, 999999).toString();
  const otpHash = crypto.createHash("sha256").update(otp).digest("hex");
  return { otp, otpHash };
};

export const verifyOTP = (otp: string, otpHash: string) => {
  const hash = crypto.createHash("sha256").update(otp).digest("hex");
  return hash === otpHash;
};
