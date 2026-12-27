import { and, asc, desc, eq, gt, ne, sql } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { booking, departure, tour, type GroupPrice } from "@/db/schema";
import { date, optional, whole } from "./admin/fields";
import { Refused, type Db } from "./admin/types";
import { todayInIndia } from "./dates";
import { enquirySchema } from "./enquiry";
import { priceEach } from "./price-each";

export type BookingStatus = (typeof booking.$inferSelect)["status"];
export const MOST = 30;
/** New requests one account may send in an hour. */
export const HOURLY = 5;
export const bookingNumber = (id: number) => `TQ${1000 + id}`;

const addDays = (iso: string, n: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
/** The first and last day someone may ask for: tomorrow, up to a year and a half ahead. */
export const dateRange = (now = new Date()) => { const today = todayInIndia(now); return { first: addDays(today, 1), last: addDays(today, 548) }; };

export type Bookable = { id: number; slug: string; title: string; days: number; nights: number; salePaise: number; groupPrices: GroupPrice[]; dates: { date: string; pricePaise: number | null; seats: number | null }[] };
/** A tour as the booking form and the check on the server both see it. */
export async function findBookable(db: Db, slug: string, now = new Date()): Promise<Bookable | null> {
  const [t] = await db.select().from(tour).where(and(eq(tour.slug, slug), eq(tour.status, "published"))).limit(1);
  if (!t) return null;
  const dates = await db.select({ date: departure.date, pricePaise: departure.pricePaise, seats: departure.seatsTotal }).from(departure)
    .where(and(eq(departure.tourId, t.id), eq(departure.open, true), gt(departure.date, todayInIndia(now)))).orderBy(asc(departure.date));
  return { id: t.id, slug: t.slug, title: t.title, days: t.days, nights: t.nights, salePaise: t.salePaise, groupPrices: t.groupPrices, dates };
}

const form = z.object({
  submissionId: z.uuid().catch(() => randomUUID()),
  date, travellers: whole(1, MOST), name: enquirySchema.shape.name, phone: enquirySchema.shape.phone, branch: enquirySchema.shape.branch, message: optional(1000),
});

/** Saves a request and gives its id. The price always comes from the database, never from the form. */
export async function requestBooking(db: Db, who: { id: string; email: string | null }, slug: string, data: FormData, now = new Date()) {
  const p = form.parse(Object.fromEntries(data));
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(7142737)`); // One at a time, so two people cannot take the last seat.
    const t = await findBookable(tx, slug, now);
    if (!t) throw new Refused("This tour is not open for booking any more. Please choose another one.");
    const [sent] = await tx.select().from(booking).where(eq(booking.submissionId, p.submissionId)).limit(1);
    if (sent && sent.userId === who.id && sent.tourId === t.id && sent.departOn === p.date && sent.travellers === p.travellers) return sent.id; // Pressed twice.

    const open = t.dates.find((d) => d.date === p.date), range = dateRange(now);
    if (t.dates.length && !open) throw new Refused("Check the marked fields.", { date: "Choose one of the open dates." });
    if (p.date < range.first || p.date > range.last) throw new Refused("Check the marked fields.", { date: "Choose a date from tomorrow, up to a year and a half ahead." });
    if (open?.seats != null) {
      const [taken] = await tx.select({ n: sql<number>`coalesce(sum(${booking.travellers}), 0)::int` }).from(booking).where(and(eq(booking.tourId, t.id), eq(booking.departOn, p.date), ne(booking.status, "cancelled")));
      const left = Math.max(0, open.seats - taken!.n);
      if (p.travellers > left) throw new Refused("Check the marked fields.", left ? { travellers: `Only ${left} ${left === 1 ? "seat is" : "seats are"} left on this date.` } : { date: "This date is full. Choose another one." });
    }
    if (await tx.$count(booking, and(eq(booking.userId, who.id), gt(booking.createdAt, new Date(now.getTime() - 3_600_000)))) >= HOURLY) throw new Refused("You have sent several bookings in the last hour. Please call or WhatsApp us instead.");

    const [row] = await tx.insert(booking).values({
      submissionId: sent ? randomUUID() : p.submissionId, userId: who.id, email: who.email, tourId: t.id, tourSlug: t.slug, tourTitle: t.title, days: t.days,
      departOn: p.date, dateOpen: !!open, travellers: p.travellers, pricePaise: priceEach(t, p.travellers, open?.pricePaise), name: p.name, phone: p.phone, branch: p.branch, message: p.message, createdAt: now,
    }).returning({ id: booking.id });
    return row!.id;
  });
}

/** The staff note is left out on purpose. */
export const bookingsOf = (db: Db, userId: string) => db.select({
  id: booking.id, tourSlug: booking.tourSlug, tourTitle: booking.tourTitle, days: booking.days, departOn: booking.departOn, dateOpen: booking.dateOpen, travellers: booking.travellers,
  pricePaise: booking.pricePaise, name: booking.name, message: booking.message, phone: booking.phone, branch: booking.branch, status: booking.status, createdAt: booking.createdAt,
}).from(booking).where(eq(booking.userId, userId)).orderBy(desc(booking.createdAt), desc(booking.id)).limit(100);

/** Travellers can take back a request. Once it is confirmed, fees may apply, so staff do it. */
export async function cancelRequest(db: Db, userId: string, id: number) {
  const done = await db.update(booking).set({ status: "cancelled" }).where(and(eq(booking.id, id), eq(booking.userId, userId), eq(booking.status, "requested"))).returning({ id: booking.id });
  if (!done.length) throw new Refused("This booking can no longer be cancelled here. Please call or WhatsApp us.");
}
