import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { prisma } from "./prisma";
import { isAllowedAuthPath } from "./auth-paths";

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: { enabled: true },
  user: {
    additionalFields: {
      // Every new user is a customer. input: false means the role
      // can never be sent in from a sign-up form.
      role: { type: "string", defaultValue: "customer", input: false },
    },
  },
  hooks: {
    // Only the endpoints the app uses are open (see auth-paths.ts)
    before: createAuthMiddleware(async (ctx) => {
      if (!isAllowedAuthPath(ctx.path)) {
        throw new APIError("NOT_FOUND");
      }
    }),
  },
  telemetry: { enabled: false },
  plugins: [nextCookies()],
});
