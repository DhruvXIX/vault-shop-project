import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { prisma } from "@vault/db";
import { emailLayout, sendEmail } from "./email";

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

export const auth = betterAuth({
  appName: "Vault",
  baseURL: appUrl,
  secret: process.env.BETTER_AUTH_SECRET,
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    sendResetPassword: async ({ user, url }) => {
      await sendEmail({
        to: user.email,
        subject: "Reset your Vault password",
        text: `Hi ${user.name},\n\nUse this link to choose a new password (valid for one hour):\n${url}\n\nIf you didn't ask for this, ignore this email.`,
        html: emailLayout(
          "Reset your password",
          `<p>Hi ${user.name},</p><p>Use the button below to choose a new password. The link is valid for one hour.</p>`,
          { label: "Choose a new password", url },
        ),
      });
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    sendVerificationEmail: async ({ user, url }) => {
      await sendEmail({
        to: user.email,
        subject: "Verify your Vault email",
        text: `Hi ${user.name},\n\nConfirm your email address to finish setting up your Vault account:\n${url}\n\nIf you didn't sign up, ignore this email.`,
        html: emailLayout(
          "Verify your email",
          `<p>Hi ${user.name},</p><p>Confirm your email address to finish setting up your Vault account.</p>`,
          { label: "Verify email", url },
        ),
      });
    },
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 10 },
      "/sign-up/email": { window: 60, max: 5 },
      "/request-password-reset": { window: 60, max: 5 },
      "/send-verification-email": { window: 60, max: 5 },
    },
  },
  session: {
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60,
    },
  },
  user: {
    additionalFields: {
      phone: {
        type: "string",
        required: false,
        input: true,
      },
    },
  },
  plugins: [nextCookies()],
});

export type AppSession = typeof auth.$Infer.Session;
