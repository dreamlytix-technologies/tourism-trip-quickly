import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { admin, phoneNumber } from "better-auth/plugins";
import { adminAc, userAc } from "better-auth/plugins/admin/access";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { PASSWORD_MIN } from "./admin/types";
import { CODE_MINUTES, deliver, standInEmail } from "./otp";
import { SITE } from "./site";

const make = (cookies: boolean) => betterAuth({
  appName: SITE.name, baseURL: SITE.url, secret: process.env.AUTH_SECRET,
  database: drizzleAdapter(db(), { provider: "pg", transaction: true, schema: { user: s.user, session: s.session, account: s.account, verification: s.verification } }),
  emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: PASSWORD_MIN }, // For staff and admins. Travellers log in with a code sent to their mobile.
  session: { expiresIn: 7 * 86_400, disableSessionRefresh: true }, // Everyone signs in again once a week.
  telemetry: { enabled: false },
  // What staff may do is decided in admin/access.ts. Here, only admins may manage accounts.
  plugins: [admin({ defaultRole: "customer", adminRoles: ["admin"], roles: { admin: adminAc, staff: userAc, customer: userAc } }),
    phoneNumber({
      expiresIn: CODE_MINUTES * 60, otpLength: 6, allowedAttempts: 3, sendOTP: ({ phoneNumber: to, code }) => deliver(to, code),
      signUpOnVerification: { getTempEmail: standInEmail, getTempName: () => "" }, // A traveller. They are asked for a name next.
    }), ...(cookies ? [nextCookies()] : [])],
});
let instance: ReturnType<typeof make> | undefined, reader: ReturnType<typeof make> | undefined;
/**
 * There is no public /api/auth address on purpose. Sign-in goes through our own action, which limits attempts.
 * Built on first use, so a page build does not need the secret.
 */
export const auth = () => (instance ??= make(true));
/** For checking who is signed in. It never touches cookies: clearing one while saving would reload the page and lose what was typed. */
export const authReader = () => (reader ??= make(false));
