import { headers } from "next/headers";
import { cache } from "react";
import { authReader } from "./auth";
import { realEmail } from "./otp";

/** Whoever is logged in on the website, or null. Staff count too; this never gives access to the admin panel. */
export const currentTraveller = cache(async () => {
  const u = (await authReader().api.getSession({ headers: await headers() }))?.user;
  return u && !u.banned ? { id: u.id, name: u.name, email: realEmail(u.email), phone: u.phoneNumber ?? null } : null;
});
/** Tells the menu that someone is logged in. It holds no secret and gives no access. */
export const HINT = "tq_in";
/** Where to go after logging in. Only our own booking pages are allowed, so a link cannot send people to another site. */
export const goNext = (v: unknown) => (typeof v === "string" && /^\/tours\/[a-z0-9-]+\/book$/.test(v) ? v : "/account");
