"use server";
import { APIError } from "better-auth/api";
import { and, eq, inArray, ne } from "drizzle-orm";
import { revalidatePath, updateTag } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { db } from "@/db/client";
import { branch, session, user } from "@/db/schema";
import { currentPerson, hasPassword, toPerson } from "@/lib/admin/access";
import { record } from "@/lib/admin/audit";
import { isContent, removeContent, saveContent } from "@/lib/admin/content";
import { saveBookingState } from "@/lib/admin/bookings";
import { saveEnquiryState } from "@/lib/admin/enquiries";
import { clearLogins, mayTryLogin } from "@/lib/admin/login";
import { line, problems, toPhone } from "@/lib/admin/fields";
import { addDeparture, createTour, removeDeparture, saveDeparture, saveDetails, savePrices, setStatus } from "@/lib/admin/tours";
import { saveTripStaff } from "@/lib/admin/trips";
import { addWinner, drawWinner, giveWinner, removeWinner } from "@/lib/admin/winners";
import { isAdmin, PASSWORD_MIN, Refused, type Person, type Result } from "@/lib/admin/types";
import { auth } from "@/lib/auth";
import { HINT } from "@/lib/traveller";
import { visitorHash } from "@/lib/visitor";

/** Every action goes through here: checks who is asking, turns problems into messages, and refreshes the public pages. */
async function act(role: "staff" | "admin", work: (who: Person) => Promise<string>, refresh = true): Promise<Result> {
  try {
    const who = await currentPerson();
    if (!who) return { error: "You are signed out. Open the website in another tab, sign in under Staff login, then come back and save." };
    if (role === "admin" && !isAdmin(who)) return { error: "Only an admin can do this." };
    const ok = await work(who);
    if (refresh) { updateTag("content"); revalidatePath("/", "layout"); }
    return { ok };
  } catch (e) {
    if (e instanceof Refused) return { error: e.message, errors: e.errors };
    if (e instanceof z.ZodError) return { error: "Check the marked fields and save again.", errors: problems(e) };
    if (e instanceof APIError) return { error: e.message };
    console.error("Admin action failed", e);
    return { error: "This was not saved because of a fault on our side. Try again in a minute." };
  }
}
const LIVE = "Saved. The website is up to date.";
const number = (v: unknown) => z.number().int().positive().parse(v);

export async function signIn(_: Result, form: FormData): Promise<Result> {
  const email = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 200), password = String(form.get("password") ?? "").slice(0, 200);
  if (!email || !password) return { error: "Fill in both boxes.", errors: { ...(!email && { email: "Enter your email." }), ...(!password && { password: "Enter your password." }) } };
  try {
    const visitor = await visitorHash();
    if (!(await mayTryLogin(db(), email, visitor))) return { error: "Too many tries. Wait 15 minutes, or ask an admin to set a new password." };
    // A traveller's email is looked up as one that nobody has, so the answer and the time it takes are the same as for a stranger.
    const known = toPerson((await db().select().from(user).where(eq(user.email, email)).limit(1))[0]);
    // Next saves the login cookie from this call: see nextCookies in lib/auth.
    await auth().api.signInEmail({ body: { email: known ? email : "nobody@staff.invalid", password }, headers: await headers() });
    await clearLogins(db(), email, visitor);
  } catch (e) {
    if (!(e instanceof APIError)) { console.error("Sign-in failed", e); return { error: "Login is not working right now. Try again in a minute." }; }
    return { error: "The email or password is wrong, or the account is switched off." };
  }
  (await cookies()).delete(HINT); // This login replaces a traveller's in the same browser, so the menu must offer Staff login again.
  redirect("/admin");
}
/** For the sign-in popup: says only yes or no. */
export const staffInside = async () => !!(await currentPerson());
export async function signOut() {
  await auth().api.signOut({ headers: await headers() });
  (await cookies()).delete(HINT);
  redirect("/");
}

export async function newTour(_: Result, form: FormData): Promise<Result> {
  let id = 0;
  const r = await act("admin", async (who) => { id = await createTour(db(), who, form); return ""; }, false);
  if (id) redirect(`/admin/tours/${id}`);
  return r;
}
export const tourDetails = async (id: number, _: Result, form: FormData) => act("admin", async (who) => { await saveDetails(db(), who, number(id), form); return LIVE; });
export const tourPrices = async (id: number, _: Result, form: FormData) => act("admin", async (who) => { await savePrices(db(), who, number(id), form); return LIVE; });
export const tourStatus = async (id: number, _: Result, form: FormData) => act("admin", async (who) =>
  ({ published: "This tour is now on the site.", draft: "This tour is off the site and saved as a draft.", archived: "Archived. Visitors can no longer see it." })[await setStatus(db(), who, number(id), String(form.get("status")))]);
export const departureAdd = async (tour: number, _: Result, form: FormData) => act("admin", async (who) => { await addDeparture(db(), who, number(tour), form); return "Departure added."; });
export const departureSave = async (tour: number, id: number, _: Result, form: FormData) => act("admin", async (who) => {
  if (form.get("remove")) { await removeDeparture(db(), who, number(tour), number(id)); return "Departure removed."; }
  await saveDeparture(db(), who, number(tour), number(id), form);
  return "Saved.";
});

export const tripStaffSave = async (tour: number, start: string, _: Result, form: FormData) => act("admin", async (who) => {
  await saveTripStaff(db(), who, number(tour), z.iso.date().parse(start), z.string().max(100).parse(form.get("staff")));
  revalidatePath("/admin/tours");
  return "Saved.";
}, false);

export const enquirySave = async (id: number, _: Result, form: FormData) => act("staff", async (who) => { await saveEnquiryState(db(), who, number(id), form); revalidatePath("/admin"); return "Saved."; }, false);

/** A confirmed booking can take a gift, so the public pages are refreshed too. That happens after staff have their answer, so they do not wait for it. */
export const bookingSave = async (id: number, _: Result, form: FormData) => act("staff", async (who) => { await saveBookingState(db(), who, number(id), form); revalidatePath("/admin/bookings"); if (form.get("status")) after(() => revalidatePath("/", "layout")); return form.get("status") ? "Saved. The traveller sees the new status in their account." : "Saved."; }, false);

/** Adding, drawing and removing change how many gifts are left, so the public pages follow, after the answer as above. */
const winners = async (role: "staff" | "admin", work: (who: Person) => Promise<string>) => act(role, async (who) => { const ok = await work(who); revalidatePath("/admin/winners"); if (role === "admin") after(() => revalidatePath("/", "layout")); return ok; }, false);
export const winnerGive = async (id: number, given: boolean, _: Result, _form: FormData) => winners("staff", async (who) => { await giveWinner(db(), who, number(id), z.boolean().parse(given)); return "Saved."; });
export const winnerAdd = async (_: Result, form: FormData) => winners("admin", async (who) => `${await addWinner(db(), who, form)} is on the list.`);
export const winnerDraw = async (offer: string, _: Result, _form: FormData) => winners("admin", async (who) => { const w = await drawWinner(db(), who, z.string().max(200).parse(offer)); return `The winner is ${w.name}, ${w.phone}.`; });
export const winnerRemove = async (id: number, _: Result, _form: FormData) => winners("admin", async (who) => { await removeWinner(db(), who, number(id)); return "Removed."; });

export async function contentSave(kind: string, id: string | null, _: Result, form: FormData): Promise<Result> {
  let added = "";
  const r = await act("admin", async (who) => {
    if (!isContent(kind)) throw new Refused("Unknown page.");
    const saved = await saveContent(db(), who, kind, id === null ? null : String(id), form);
    if (id === null) added = saved;
    return LIVE;
  });
  if (added) redirect(`/admin/${kind}?added=1`);
  return r;
}
export async function contentRemove(kind: string, id: string): Promise<Result> {
  const r = await act("admin", async (who) => { if (!isContent(kind)) throw new Refused("Unknown page."); await removeContent(db(), who, kind, String(id)); return "Removed."; });
  if (r.ok) redirect(`/admin/${kind}`);
  return r;
}

const role = z.enum(["staff", "admin"], "Choose one.");
const mobile = z.string({ error: "Enter a mobile number." }).transform((v, ctx) => { const n = toPhone(v); if (!n) { ctx.addIssue({ code: "custom", message: "Enter a 10-digit mobile number, for example 98765 43210." }); return z.NEVER; } return n; });
const email = z.string({ error: "Enter an email." }).trim().toLowerCase().min(1, "Enter an email.").max(200, "Use 200 characters or fewer.").pipe(z.email("Check the email, for example name@example.com."));
const password = z.string({ error: "Enter a password." }).min(PASSWORD_MIN, `Use ${PASSWORD_MIN} characters or more.`).max(128, "Use 128 characters or fewer.");
/** Boxes left empty count as not sent. */
const filled = (form: FormData) => Object.fromEntries([...form].filter(([, v]) => v !== ""));
/** Everyone must have a branch, admins too. */
const branchFor = async (v: unknown) => {
  const slug = z.string().max(120).catch("").parse(v);
  const [b] = slug ? await db().select({ slug: branch.slug, name: branch.name }).from(branch).where(eq(branch.slug, slug)).limit(1) : [];
  if (!b) throw new Refused("Check the marked fields.", { branch: "Choose a branch." });
  return b;
};
const whoHas = async (at: { phone: string } | { email: string }) => (await db().select({ id: user.id, role: user.role }).from(user).where("phone" in at ? eq(user.phoneNumber, at.phone) : eq(user.email, at.email)).limit(1))[0];
export const staffAdd = async (_: Result, form: FormData) => act("admin", async (who) => {
  const p = z.object({ name: line(80, "Enter a name."), email, password, role, phone: mobile, branch: z.string({ error: "Choose a branch." }) }).parse(filled(form)), h = await headers();
  const byEmail = await whoHas({ email: p.email }), byPhone = await whoHas({ phone: p.phone }), had = byEmail ?? byPhone;
  if (byEmail && byEmail.role !== "customer") throw new Refused("Check the marked fields.", { email: "This email already belongs to someone on the office staff list." });
  if (byPhone && (byPhone.role !== "customer" || byPhone.id !== had!.id)) throw new Refused("Check the marked fields.", { phone: byPhone.role === "customer" ? "This number already has another account." : "This number already belongs to someone on the office staff list." });
  const at = await branchFor(p.branch), place = { branch: at.slug, phoneNumber: p.phone, phoneNumberVerified: true };
  if (had) {
    // Someone who logged in as a traveller before keeps that account and its bookings. Their old logins end, because those never needed a password.
    await auth().api.setUserPassword({ body: { userId: had.id, newPassword: p.password }, headers: h });
    await db().transaction(async (tx) => {
      await tx.delete(session).where(eq(session.userId, had.id));
      await tx.update(user).set({ name: p.name, email: p.email, role: p.role, ...place }).where(eq(user.id, had.id));
    });
  } else {
    const { user: made } = await auth().api.createUser({ body: { name: p.name, email: p.email, password: p.password, role: p.role }, headers: h });
    await db().update(user).set(place).where(eq(user.id, made.id));
  }
  await record(db(), who, "staff", `Added ${p.name} as ${p.role === "admin" ? "admin" : "office staff"} at ${at.name}`, { link: "/admin/staff" });
  return `${p.name} can now use Staff login. Give them the password in person or by phone.`;
}, false).then(refreshed);
export const staffChange = async (id: string, _: Result, form: FormData) => act("admin", async (who) => {
  const userId = z.string().max(100).parse(id), h = await headers(), what = form.get("what");
  if (userId === who.id && what !== "branch" && what !== "phone") throw new Refused("You cannot change this on your own account. Ask another admin."); // So there is always one admin left.
  const u = await auth().api.getUser({ query: { id: userId }, headers: h }), log = (summary: string) => record(db(), who, "staff", summary, { link: "/admin/staff" });
  if (what === "off") { await auth().api.banUser({ body: { userId }, headers: h }); await log(`Switched off ${u.name}'s account`); return "Switched off. They are signed out everywhere."; }
  if (what === "on") { await auth().api.unbanUser({ body: { userId }, headers: h }); await log(`Switched ${u.name}'s account back on`); return "Switched on."; }
  if (what === "delete") {
    // Only someone on the staff list, never a traveller. Their login and trips go with the account; the change log keeps their name.
    await db().transaction(async (tx) => {
      const [gone] = await tx.delete(user).where(and(eq(user.id, userId), inArray(user.role, ["staff", "admin"]))).returning({ name: user.name });
      if (!gone) throw new Refused("This person is no longer on the office staff list.");
      await record(tx, who, "staff", `Deleted ${gone.name}'s account`, { link: "/admin/staff" });
    });
    return "Deleted.";
  }
  if (what === "role") { const to = role.parse(form.get("role")); await auth().api.setRole({ body: { userId, role: to }, headers: h }); await log(`Made ${u.name} ${to === "admin" ? "an admin" : "office staff"}`); return "Role updated."; }
  if (what === "branch") {
    const at = await branchFor(form.get("branch"));
    await db().update(user).set({ branch: at.slug }).where(eq(user.id, userId));
    await log(`Moved ${u.name} to the ${at.name} branch`);
    return "Branch updated.";
  }
  if (what === "phone") {
    const { phone } = z.object({ phone: mobile }).parse(filled(form)), had = await whoHas({ phone });
    if (had && had.id !== userId) throw new Refused("Check the marked fields.", { phone: "This number already has another account." });
    await db().update(user).set({ phoneNumber: phone, phoneNumberVerified: true }).where(eq(user.id, userId));
    await log(`Changed ${u.name}'s mobile number`);
    return "Number updated.";
  }
  if (what !== "login") throw new Refused("Unknown change.");
  const p = z.object({ email, password: password.optional() }).parse(filled(form)), had = await whoHas({ email: p.email });
  if (had && had.id !== userId) throw new Refused("Check the marked fields.", { email: "This email already has another account." });
  if (!p.password && !(await hasPassword(userId))) throw new Refused("Check the marked fields.", { password: "Enter a first password." });
  if (p.password) await auth().api.setUserPassword({ body: { userId, newPassword: p.password }, headers: h });
  await db().update(user).set({ email: p.email }).where(eq(user.id, userId));
  await auth().api.revokeUserSessions({ body: { userId }, headers: h });
  await log(`Changed ${u.name}'s ${[u.email !== p.email && "email", p.password && "password"].filter(Boolean).join(" and ") || "login"}`);
  return `Login updated. They are signed out everywhere.${p.password ? " Give them the password in person or by phone." : ""}`;
}, false).then(refreshed);
const refreshed = (r: Result) => { if (r.ok) revalidatePath("/admin/staff"); return r; };

export const ownPassword = async (_: Result, form: FormData) => act("staff", async (who) => {
  const p = z.object({ current: z.string({ error: "Enter your current password." }).max(200), password, again: z.string({ error: "Enter the new password again." }) })
    .refine((x) => x.password === x.again, { path: ["again"], message: "The two new passwords are different." }).parse(filled(form));
  try { await auth().api.changePassword({ body: { currentPassword: p.current, newPassword: p.password }, headers: await headers() }); }
  catch (e) { if (e instanceof APIError) throw new Refused("Check the marked fields.", { current: "This is not your current password." }); throw e; }
  // Not left to the library: it would also replace this login, and the page would then reload as if signed out.
  const here = await auth().api.getSession({ headers: await headers() });
  await db().delete(session).where(and(eq(session.userId, who.id), here ? ne(session.id, here.session.id) : undefined));
  return "Password changed. Your other devices are signed out.";
}, false);
