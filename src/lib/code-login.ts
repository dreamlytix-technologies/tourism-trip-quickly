import { APIError } from "better-auth/api";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { db } from "@/db/client";
import { user, verification } from "@/db/schema";
import { toPhone } from "./admin/fields";
import { toPerson } from "./admin/access";
import { clearLogins, mayTryLogin } from "./admin/login";
import type { Result } from "./admin/types";
import { auth } from "./auth";
import { codesOnScreen, DEMO_CODE, isDemo, maySendCode, takeShown } from "./otp";
import { visitorHash } from "./visitor";

/** `sent` moves the popup on to the code. `test` is only there in test mode. */
export type CodeResult = Result & { sent?: { phone: string; test?: string }; needsName?: boolean };
const WAIT = "Too many tries. Wait a while, or call or WhatsApp us.";

export async function sendCode(form: FormData): Promise<CodeResult> {
  const phone = toPhone(String(form.get("phone") ?? "").slice(0, 40));
  if (!phone) return { error: "Check your mobile number.", errors: { phone: "Enter a 10-digit mobile number, for example 98765 43210." } };
  try {
    if (!isDemo(phone) && !(await maySendCode(db(), phone, await visitorHash()))) return { error: WAIT };
    await auth().api.sendPhoneNumberOTP({ body: { phoneNumber: phone } });
    let code = takeShown(phone);
    // The library picks the code itself, so the one it has just saved is replaced. ":0" is its count of wrong tries.
    if (isDemo(phone)) { await db().update(verification).set({ value: `${DEMO_CODE}:0` }).where(eq(verification.identifier, `phone-number-otp-${phone}`)); code = DEMO_CODE; }
    return { sent: { phone, ...(codesOnScreen() && { test: `Your code is ${code}.` }) } };
  } catch (e) {
    console.error("Code not sent", e);
    return { error: "We could not send the code. Try again in a minute, or call or WhatsApp us." };
  }
}

/** Logs in the traveller who has this number, and makes an account if there is none. Staff need their password, so a code never logs them in. */
export async function checkCode(form: FormData) {
  const phone = toPhone(String(form.get("phone") ?? "").slice(0, 40)), code = String(form.get("code") ?? "").replace(/\D/g, "");
  const wrong = (text: string) => ({ error: "You are not logged in yet.", errors: { code: text } });
  if (!phone || code.length !== 6) return wrong("Enter the 6-digit code.");
  try {
    const visitor = await visitorHash(), key = `check ${phone}`;
    if (!isDemo(phone) && !(await mayTryLogin(db(), key, visitor))) return { error: WAIT };
    const staff = !!toPerson((await db().select().from(user).where(eq(user.phoneNumber, phone)).limit(1))[0]);
    // Next saves the login cookie from this call: see nextCookies in lib/auth.
    const { user: who } = await auth().api.verifyPhoneNumber({ body: { phoneNumber: phone, code, disableSession: staff }, headers: await headers() });
    await clearLogins(db(), key, visitor);
    if (staff) return { error: "This number belongs to our team. Close this and use Staff login, with your email and password." }; // Only said after the right code, so nobody else can find out.
    return { user: who };
  } catch (e) {
    if (!(e instanceof APIError)) { console.error("Login failed", e); return { error: "Login is not working right now. Try again in a minute." }; }
    const why = String(e.body?.code);
    if (why === "BANNED_USER") return { error: "This account is switched off. Please call or WhatsApp us." };
    return wrong(why === "INVALID_OTP" ? "This code is wrong." : why === "TOO_MANY_ATTEMPTS" ? "Too many wrong tries. Send a new code." : "This code has run out. Send a new one.");
  }
}
