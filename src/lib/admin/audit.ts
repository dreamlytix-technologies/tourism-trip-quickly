import { audit, type Changes } from "@/db/schema";
import type { Db, Person } from "./types";

const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
/** The fields that differ, each with its old and new value. */
export function changed<T extends object>(before: T, after: Partial<T>): Changes {
  return Object.fromEntries((Object.keys(after) as (keyof T & string)[]).filter((k) => !same(before[k], after[k])).map((k) => [k, [before[k] ?? null, after[k] ?? null]]));
}
export const record = (db: Db, who: Person, area: string, summary: string, more: { link?: string; changes?: Changes } = {}) =>
  db.insert(audit).values({ userId: who.id, userName: who.name, area, summary, link: more.link, changes: more.changes && Object.keys(more.changes).length ? more.changes : null });
