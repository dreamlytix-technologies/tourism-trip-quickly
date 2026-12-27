import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import type * as schema from "@/db/schema";

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;
export type Role = "staff" | "admin";
export type Person = { id: string; name: string; email: string; /** With the country code. */ phone?: string | null; role: Role; /** When the account was made. */ addedAt?: Date };
/** What every admin form gets back. */
export type Result = { ok?: string; error?: string; errors?: Record<string, string> };
/** A problem to show to the person, as opposed to a fault in the program. */
export class Refused extends Error {
  constructor(message: string, readonly errors?: Record<string, string>) { super(message); }
}
export const isAdmin = (p: Pick<Person, "role">) => p.role === "admin";

/** Characters in a staff password. */
export const PASSWORD_MIN = 10;
