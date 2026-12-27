import { and, eq, isNotNull } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "@/db/client";
import { account } from "@/db/schema";
import { authReader } from "@/lib/auth";
import type { Person, Role } from "./types";

type Account = { id: string; name: string; email: string; phoneNumber?: string | null; role?: string | null; banned?: boolean | null; createdAt?: Date };
/** Only active staff and admins count. Anyone else is treated as signed out. */
export const toPerson = (u: Account | null | undefined): Person | null =>
  u && !u.banned && (u.role === "staff" || u.role === "admin") ? { id: u.id, name: u.name, email: u.email, phone: u.phoneNumber, role: u.role, addedAt: u.createdAt } : null;

export const currentPerson = cache(async () => toPerson((await authReader().api.getSession({ headers: await headers() }))?.user));

/** Staff login needs one. Accounts from when everyone used a code may have none. */
export const hasPassword = async (userId: string) => (await db().$count(account, and(eq(account.userId, userId), eq(account.providerId, "credential"), isNotNull(account.password)))) > 0;

/** For the top of every admin page. Strangers land on the home page: the way in is Staff login in its menu. */
export async function pageFor(role: Role = "staff"): Promise<Person> {
  const p = await currentPerson();
  if (!p) redirect("/");
  if (role === "admin" && p.role !== "admin") redirect("/admin");
  return p;
}
