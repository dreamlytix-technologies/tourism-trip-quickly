import { and, eq, gt, lt } from "drizzle-orm";
import { loginAttempt } from "@/db/schema";
import type { Db } from "./types";

/** Failed tries in 15 minutes. The address limit is looser because an office shares one address. */
export const LOGIN_LIMITS = { person: 5, address: 30, email: 50 };
const WINDOW = 15 * 60_000;

/** Counts this try, then says if it is allowed. Counting first means tries sent at the same moment cannot slip past. */
export async function mayTryLogin(db: Db, email: string, ipHash: string, now = new Date()) {
  await db.delete(loginAttempt).where(lt(loginAttempt.createdAt, new Date(now.getTime() - 86_400_000)));
  await db.insert(loginAttempt).values({ email, ipHash, createdAt: now });
  const recent = gt(loginAttempt.createdAt, new Date(now.getTime() - WINDOW));
  const sameEmail = eq(loginAttempt.email, email), sameAddress = eq(loginAttempt.ipHash, ipHash);
  const [person, address, any] = await Promise.all([
    db.$count(loginAttempt, and(recent, sameEmail, sameAddress)), db.$count(loginAttempt, and(recent, sameAddress)), db.$count(loginAttempt, and(recent, sameEmail)),
  ]);
  return person <= LOGIN_LIMITS.person && address <= LOGIN_LIMITS.address && any <= LOGIN_LIMITS.email;
}
/** After a success. */
export const clearLogins = (db: Db, email: string, ipHash: string) => db.delete(loginAttempt).where(and(eq(loginAttempt.email, email), eq(loginAttempt.ipHash, ipHash)));
