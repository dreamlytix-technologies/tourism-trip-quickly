import { desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { booking } from "@/db/schema";
import type { BookingStatus } from "../booking";
import { record } from "./audit";
import { optional } from "./fields";
import { Refused, type Db, type Person } from "./types";
import { syncWinners } from "./winners";

export const STATUS_NAME: Record<BookingStatus, string> = { requested: "To confirm", confirmed: "Confirmed", cancelled: "Cancelled" };
export const isBookingStatus = (v: unknown): v is BookingStatus => typeof v === "string" && Object.hasOwn(STATUS_NAME, v);
const PAGE = 30;

export async function listBookings(db: Db, o: { status: BookingStatus; page?: number }) {
  const where = eq(booking.status, o.status);
  const page = Math.max(1, o.page ?? 1);
  const [rows, total, counts] = await Promise.all([
    db.select().from(booking).where(where).orderBy(desc(booking.createdAt), desc(booking.id)).limit(PAGE).offset((page - 1) * PAGE), db.$count(booking, where),
    db.select({ status: booking.status, n: sql<number>`count(*)::int` }).from(booking).groupBy(booking.status),
  ]);
  return { rows, total, pages: Math.max(1, Math.ceil(total / PAGE)), page, counts: Object.fromEntries(counts.map((c) => [c.status, c.n])) as Partial<Record<BookingStatus, number>> };
}

export async function saveBookingState(db: Db, who: Person, id: number, form: FormData) {
  // Without a status only the note is saved, so an old page cannot move a booking back.
  const { status: to, note } = z.object({ status: z.enum(["requested", "confirmed", "cancelled"], "Choose one.").optional(), note: optional(2000) }).parse({ status: form.get("status") ?? undefined, note: form.get("note") ?? undefined });
  await db.transaction(async (tx) => {
    const [old] = await tx.select().from(booking).where(eq(booking.id, id)).for("update");
    if (!old) throw new Refused("This booking no longer exists.");
    const status = to ?? old.status;
    if (old.status === status && old.note === note) return;
    await tx.update(booking).set({ status, note }).where(eq(booking.id, id));
    if (old.status !== status && (old.status === "confirmed" || status === "confirmed")) await syncWinners(tx);
    // The customer's name and number stay out of the log.
    if (old.status !== status) await record(tx, who, "bookings", `Moved booking TQ${1000 + id} to ${STATUS_NAME[status]}`, { link: `/admin/bookings?status=${status}` });
  });
}
