export type RegisterSession = {
  hashedOTP: string;
  data: {
    name: string;
    email: string;
    password: string;
    phoneNumber: string;
  };
};

export type ForgotPasswordSession = {
  hashedOTP: string;
  data: {
    email: string;
  };
};

export type ResetPasswordAuthSession = {
  email: string;
};