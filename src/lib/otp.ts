import { and, eq, gt, lt } from "drizzle-orm";
import { loginAttempt } from "@/db/schema";
import type { Db } from "./admin/types";
import { SITE } from "./site";

export const CODE_MINUTES = 5;
/** Codes for one number in an hour, and for one address in 15 minutes. Each SMS costs money, and nobody should be flooded with them. */
export const CODE_LIMITS = { number: 5, address: 30 };

/** Test mode: the code is shown in the popup. Only for a site on this computer, whatever the setting says. */
export const codesOnScreen = () => process.env.OTP_ON_SCREEN === "1" && /^http:\/\/localhost(:\d+)?$/.test(SITE.url);
/** In test mode this number, a demo traveller, always gets the same code and is never made to wait. */
export const DEMO_CODE = "123456", DEMO_NUMBER = "919000000000";
export const isDemo = (phone: string) => codesOnScreen() && phone === DEMO_NUMBER;
const shown = new Map<string, string>();
/** The code just made for this number in test mode. */
export const takeShown = (phone: string) => { const code = shown.get(phone); shown.delete(phone); return code; };

/** Sends the code. This is the one place to connect an SMS service; `phone` has its country code and no plus sign. */
export async function deliver(phone: string, code: string) {
  if (codesOnScreen()) { shown.set(phone, code); return; }
  throw new Error("No SMS service is connected, so the code was not sent. See Mobile codes in README.");
}

/** Counts this request, then says if it is allowed. Counting first means requests sent at the same moment cannot slip past. */
export async function maySendCode(db: Db, phone: string, ipHash: string, now = new Date()) {
  const key = `code ${phone}`, ago = (minutes: number) => new Date(now.getTime() - minutes * 60_000);
  await db.delete(loginAttempt).where(lt(loginAttempt.createdAt, ago(1440)));
  await db.insert(loginAttempt).values({ email: key, ipHash, createdAt: now });
  const [number, address] = await Promise.all([
    db.$count(loginAttempt, and(eq(loginAttempt.email, key), gt(loginAttempt.createdAt, ago(60)))),
    db.$count(loginAttempt, and(eq(loginAttempt.ipHash, ipHash), gt(loginAttempt.createdAt, ago(15)))),
  ]);
  return number <= CODE_LIMITS.number && address <= CODE_LIMITS.address;
}

/** The login library needs an email for everyone. People who only gave a number get one that can never receive mail. */
const NO_EMAIL = "@phone.invalid";
export const standInEmail = (phone: string) => `${phone}${NO_EMAIL}`;
export const realEmail = (email: string) => (email.endsWith(NO_EMAIL) ? null : email);
