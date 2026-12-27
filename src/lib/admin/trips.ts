import { and, asc, eq, gt, inArray, max, sql } from "drizzle-orm";
import { booking, branch, departure, tour, tripStaff, user } from "@/db/schema";
import { longDate } from "../dates";
import { endsOn } from "../trip";
import { record } from "./audit";
import { Refused, type Db, type Person } from "./types";

export const TRIP_LISTS = { now: "Current", coming: "Upcoming", past: "Past" } as const;
export type TripList = keyof typeof TRIP_LISTS;
export const isTripList = (v: unknown): v is TripList => typeof v === "string" && Object.hasOwn(TRIP_LISTS, v);
const PAGE = 20;

/** Every trip that runs: one tour leaving on one day, with everyone confirmed on it. Open dates nobody has booked yet are upcoming too. */
export async function listTrips(db: Db, o: { show: TripList; page?: number }, today: string) {
  const confirmed = eq(booking.status, "confirmed");
  const [booked, dates] = await Promise.all([
    db.select({ tourId: booking.tourId, start: booking.departOn, days: booking.days, title: max(booking.tourTitle), travellers: sql<number>`sum(${booking.travellers})::int` }).from(booking).where(confirmed).groupBy(booking.tourId, booking.departOn, booking.days),
    db.select({ tourId: departure.tourId, start: departure.date, days: tour.days, title: tour.title }).from(departure).innerJoin(tour, eq(tour.id, departure.tourId)).where(and(gt(departure.date, today), eq(departure.open, true), eq(tour.status, "published"))),
  ]);
  const has = new Set(booked.map((t) => `${t.tourId} ${t.start}`));
  const all = [...booked, ...dates.filter((d) => !has.has(`${d.tourId} ${d.start}`)).map((d) => ({ ...d, travellers: 0 }))].map((t) => {
    const end = endsOn(t.start, t.days);
    return { ...t, title: t.title ?? "", end, list: (end < today ? "past" : t.start > today ? "coming" : "now") as TripList };
  });
  const counts = { now: 0, coming: 0, past: 0 };
  for (const t of all) counts[t.list]++;
  // The next to leave comes first; past trips run from the latest back.
  const rows = all.filter((t) => t.list === o.show).sort((a, b) => (o.show === "past" ? b.start.localeCompare(a.start) : a.start.localeCompare(b.start)) || a.title.localeCompare(b.title));
  const pages = Math.max(1, Math.ceil(rows.length / PAGE)), page = Math.min(pages, Math.max(1, o.page ?? 1)), shown = rows.slice((page - 1) * PAGE, page * PAGE), ids = [...new Set(shown.map((t) => t.tourId))];
  const starts = [...new Set(shown.map((t) => t.start))];
  const [people, photos, staff] = shown.length ? await Promise.all([
    db.select({ id: booking.id, tourId: booking.tourId, start: booking.departOn, days: booking.days, name: booking.name, phone: booking.phone, email: booking.email, travellers: booking.travellers, branch: booking.branch, pricePaise: booking.pricePaise, message: booking.message, note: booking.note }).from(booking)
      .where(and(confirmed, inArray(booking.tourId, ids), inArray(booking.departOn, starts))).orderBy(booking.name, booking.id),
    db.select({ id: tour.id, image: tour.image }).from(tour).where(inArray(tour.id, ids)),
    db.select({ tourId: tripStaff.tourId, start: tripStaff.start, id: user.id, name: user.name, role: user.role, phone: user.phoneNumber, email: user.email, off: user.banned, branch: branch.name }).from(tripStaff)
      .innerJoin(user, eq(user.id, tripStaff.userId)).leftJoin(branch, eq(branch.slug, user.branch)).where(and(inArray(tripStaff.tourId, ids), inArray(tripStaff.start, starts))),
  ]) : [[], [], []];
  return { counts, page, pages, trips: shown.map((t) => ({ ...t, image: photos.find((p) => p.id === t.tourId)?.image ?? null, staff: staff.find((s) => s.tourId === t.tourId && s.start === t.start) ?? null, bookings: people.filter((p) => p.tourId === t.tourId && p.start === t.start && p.days === t.days) })) };
}

/** Everyone who can be put in charge of a trip. */
export const tripPeople = (db: Db) => db.select({ id: user.id, name: user.name, branch: branch.name }).from(user).leftJoin(branch, eq(branch.slug, user.branch))
  .where(and(inArray(user.role, ["staff", "admin"]), eq(user.banned, false))).orderBy(asc(user.name), asc(user.id));

/** Puts someone in charge of a trip. An empty choice leaves it with nobody. */
export async function saveTripStaff(db: Db, who: Person, tourId: number, start: string, userId: string) {
  return db.transaction(async (tx) => {
    const [trip] = await tx.select({ title: booking.tourTitle }).from(booking).where(and(eq(booking.tourId, tourId), eq(booking.departOn, start), eq(booking.status, "confirmed"))).limit(1)
      .then(async (r) => r.length ? r : tx.select({ title: tour.title }).from(departure).innerJoin(tour, eq(tour.id, departure.tourId)).where(and(eq(departure.tourId, tourId), eq(departure.date, start))).limit(1));
    if (!trip) throw new Refused("This trip no longer exists.");
    const at = and(eq(tripStaff.tourId, tourId), eq(tripStaff.start, start)), [old] = await tx.select({ id: tripStaff.userId }).from(tripStaff).where(at), name = `${trip.title}, ${longDate(start)}`, link = { link: "/admin/tours?show=now" };
    if ((old?.id ?? "") === userId) return;
    if (!userId) { await tx.delete(tripStaff).where(at); await record(tx, who, "tours", `Took the office staff member off ${name}`, link); return; }
    const person = (await tripPeople(tx)).find((p) => p.id === userId);
    if (!person) throw new Refused("Check the marked fields.", { staff: "Choose someone from the list." });
    await tx.insert(tripStaff).values({ tourId, start, userId }).onConflictDoUpdate({ target: [tripStaff.tourId, tripStaff.start], set: { userId } });
    await record(tx, who, "tours", `Put ${person.name} in charge of ${name}`, link);
  });
}
