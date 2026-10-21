import nodemailer from "nodemailer";

export const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

export const baseEmailLayout = (title: string, content: string) => `
  <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f9fafb; padding: 40px 20px; text-align: center;">
    <div style="max-width: 600px; margin: auto; background-color: #ffffff; padding: 40px; border-radius: 12px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05); text-align: left; border: 1px solid #f3f4f6;">
      <div style="text-align: center; margin-bottom: 30px;">
        <h1 style="color: #111827; margin: 0; font-size: 26px; font-weight: 800; letter-spacing: 3px; text-transform: uppercase;">NAIZAK</h1>
        <p style="margin: 4px 0 0 0; font-size: 12px; color: #6b7280; letter-spacing: 1.5px; text-transform: uppercase;">Clothing & Fashion</p>
      </div>
      <h2 style="color: #111827; font-size: 20px; font-weight: 600; margin-top: 0; margin-bottom: 24px; text-align: center;">${title}</h2>
      <div style="color: #374151; font-size: 15px; line-height: 1.6;">
        ${content}
      </div>
      <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #e5e7eb; text-align: center; color: #9ca3af; font-size: 13px;">
        <p style="margin: 0;">&copy; ${new Date().getFullYear()} Naizak. All rights reserved.</p>
      </div>
    </div>
  </div>
`;
