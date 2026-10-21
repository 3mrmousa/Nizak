export type ChangePasswordSession = {
  userId: string;
};

export type ChangeEmailSession = {
  userId: string;
  currentEmail: string;
  newEmail: string;
  currentHashedOTP: string;
  newHashedOTP?: string;
  step1Verified: boolean;
};

export type ProfileImageJson = {
  secure_url: string;
  public_id: string;
};

