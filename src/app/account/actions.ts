"use server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db/client";
import { user } from "@/db/schema";
import { problems } from "@/lib/admin/fields";
import { Refused, type Result } from "@/lib/admin/types";
import { auth } from "@/lib/auth";
import { cancelRequest, requestBooking } from "@/lib/booking";
import { checkCode, sendCode, type CodeResult } from "@/lib/code-login";
import { enquirySchema } from "@/lib/enquiry";
import { currentTraveller, goNext, HINT } from "@/lib/traveller";

export const sendUserCode = async (_: CodeResult, form: FormData) => sendCode(form);
export async function checkUserCode(_: CodeResult, form: FormData): Promise<CodeResult> {
  const r = await checkCode(form);
  if (!("user" in r)) return r;
  (await cookies()).set(HINT, "1", { maxAge: 7 * 86_400, sameSite: "lax", path: "/" });
  if (!r.user?.name) return { needsName: true };
  redirect(goNext(form.get("next")));
}
export async function saveMyName(_: CodeResult, form: FormData): Promise<CodeResult> {
  const p = enquirySchema.pick({ name: true }).safeParse({ name: form.get("name") ?? undefined }), who = await currentTraveller();
  if (!p.success) return { error: "Check your name.", errors: problems(p.error) };
  if (!who) return { error: "You are logged out. Close this and log in again." };
  await db().update(user).set({ name: p.data.name }).where(eq(user.id, who.id));
  redirect(goNext(form.get("next")));
}

/** For the login popup: says only yes or no. */
export const travellerInside = async () => !!(await currentTraveller());
export async function logOut() {
  await auth().api.signOut({ headers: await headers() });
  (await cookies()).delete(HINT);
  redirect("/");
}

export async function book(slug: string, _: Result, form: FormData): Promise<Result> {
  let id = 0;
  try {
    const who = await currentTraveller();
    if (!who) return { error: "You are logged out. Log in again in another tab, then come back and send." };
    id = await requestBooking(db(), who, z.string().max(200).parse(slug), form);
  } catch (e) {
    if (e instanceof Refused) return { error: e.message, errors: e.errors };
    if (e instanceof z.ZodError) return { error: "Check the marked fields.", errors: problems(e) };
    console.error("Booking not saved", e);
    return { error: "Your booking was not sent because of a fault on our side. Try again, or call or WhatsApp us." };
  }
  revalidatePath("/account");
  redirect(`/account?booked=${id}`);
}

export async function cancelBooking(id: number): Promise<Result> {
  try {
    const who = await currentTraveller();
    if (!who) return { error: "You are logged out. Log in again first." };
    await cancelRequest(db(), who.id, z.number().int().positive().parse(id));
  } catch (e) {
    if (e instanceof Refused) return { error: e.message };
    console.error("Booking not cancelled", e);
    return { error: "This was not cancelled because of a fault on our side. Try again in a minute." };
  }
  revalidatePath("/account");
  return { ok: "Cancelled." };
}
