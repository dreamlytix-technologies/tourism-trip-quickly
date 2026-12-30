import { randomInt } from "node:crypto";
import { and, asc, desc, eq, inArray, isNotNull, isNull, notExists, or, sql } from "drizzle-orm";
import { z } from "zod";
import { booking, offer, winner } from "@/db/schema";
import { bookingNumber } from "../booking";
import { giftOf } from "../offers";
import { showPhone } from "../site";
import { record } from "./audit";
import { line, optional, toPhone } from "./fields";
import { Refused, type Db, type Person } from "./types";

type Offer = typeof offer.$inferSelect;
export type Winner = typeof winner.$inferSelect;
/** One at a time, so two people saving together can never give away the last gift twice. Ends with the transaction. */
const lock = (tx: Db) => tx.execute(sql`select pg_advisory_xact_lock(hashtext('winners'))`);
const giftsOf = (slug: string) => and(eq(winner.offerSlug, slug), eq(winner.kind, "gift"));

/** Confirmed bookings made while the offer ran, for one of its tours. */
const inOffer = (o: Offer) => {
  const day = sql`(${booking.createdAt} at time zone 'Asia/Kolkata')::date`;
  return and(eq(booking.status, "confirmed"), inArray(booking.tourSlug, o.tourSlugs), o.startsOn ? sql`${day} >= ${o.startsOn}` : undefined, o.endsOn ? sql`${day} <= ${o.endsOn}` : undefined);
};
/** A booking whose price staff still have to work out counts as big enough. */
const bigEnough = (o: Offer) => (o.giftMinPaise ? or(isNull(booking.pricePaise), sql`${booking.pricePaise}::bigint * ${booking.travellers} >= ${o.giftMinPaise}`) : undefined);
const copied = (o: Offer, b: typeof booking.$inferSelect) => ({ offerSlug: o.slug, offerTitle: o.title, bookingId: b.id, name: b.name, phone: b.phone, branch: b.branch, tourTitle: b.tourTitle });

/**
 * Brings the list in line with the bookings and offers. Run it inside the transaction that changed one of them.
 * A booking that is no longer confirmed loses what it has not been given yet, and the next in line gets it. One gift for each booking, from the newest offer.
 */
export async function syncWinners(tx: Db) {
  await lock(tx);
  await tx.delete(winner).where(and(isNull(winner.givenAt), isNotNull(winner.bookingId), notExists(tx.select({ one: sql`1` }).from(booking).where(and(eq(booking.id, winner.bookingId), eq(booking.status, "confirmed"))))));
  for (const o of await tx.select().from(offer).where(isNotNull(offer.gift)).orderBy(desc(offer.id))) {
    const left = giftOf(o, await tx.$count(winner, giftsOf(o.slug)))!.left;
    if (left === 0) continue;
    const next = tx.select().from(booking).where(and(inOffer(o), bigEnough(o), notExists(tx.select({ one: sql`1` }).from(winner).where(and(eq(winner.bookingId, booking.id), eq(winner.kind, "gift")))))).orderBy(asc(booking.createdAt), asc(booking.id));
    const rows = await (left === null ? next : next.limit(left));
    if (rows.length) await tx.insert(winner).values(rows.map((b) => ({ ...copied(o, b), kind: "gift" as const, prize: o.gift! })));
  }
}

const PAGE = 30;
export async function listWinners(db: Db, o: { given: boolean; page?: number }) {
  const where = o.given ? isNotNull(winner.givenAt) : isNull(winner.givenAt), page = Math.max(1, Math.floor(o.page ?? 1) || 1);
  const [rows, waiting, given] = await Promise.all([
    db.select({ winner, status: booking.status }).from(winner).leftJoin(booking, eq(booking.id, winner.bookingId)).where(where)
      .orderBy(...(o.given ? [desc(winner.givenAt), desc(winner.id)] : [asc(winner.createdAt), asc(winner.id)])).limit(PAGE).offset((page - 1) * PAGE),
    db.$count(winner, isNull(winner.givenAt)), db.$count(winner, isNotNull(winner.givenAt)),
  ]);
  return { rows: rows.map((r) => ({ ...r.winner, status: r.status })), page, pages: Math.max(1, Math.ceil((o.given ? given : waiting) / PAGE)), counts: { waiting, given } };
}
/** What these bookings won. */
export const prizesOf = async (db: Db, bookings: number[]) => (bookings.length ? db.select().from(winner).where(inArray(winner.bookingId, bookings)).orderBy(asc(winner.id)) : []);

const sameNumber = (phone: string) => phone.replace(/\D/g, "").slice(-10);
/** Everyone who can still win an offer's lucky draw, each number once: its confirmed bookings of any size, and people added by hand for its gift. */
async function inDraw(db: Db, o: Offer) {
  const [booked, byHand, won] = await Promise.all([
    db.select().from(booking).where(inOffer(o)).orderBy(asc(booking.id)), db.select().from(winner).where(and(giftsOf(o.slug), isNull(winner.bookingId))).orderBy(asc(winner.id)),
    db.select({ phone: winner.phone }).from(winner).where(and(eq(winner.offerSlug, o.slug), eq(winner.kind, "draw"))),
  ]);
  const out = new Set(won.map((w) => sameNumber(w.phone))), pool = new Map<string, Omit<typeof winner.$inferInsert, "kind" | "prize">>();
  for (const p of [...booked.map((b) => copied(o, b)), ...byHand.map((w) => ({ offerSlug: o.slug, offerTitle: o.title, name: w.name, phone: w.phone, branch: w.branch, tourTitle: w.tourTitle }))]) {
    const key = sameNumber(p.phone);
    if (!out.has(key) && !pool.has(key)) pool.set(key, p);
  }
  return { pool: [...pool.values()], drawn: won.length };
}

/** Every offer that gives something, newest first, with how far along it is. */
export async function prizeOffers(db: Db) {
  const [all, counts] = await Promise.all([
    db.select().from(offer).where(or(isNotNull(offer.gift), isNotNull(offer.drawPrize))).orderBy(desc(offer.id)),
    db.select({ slug: winner.offerSlug, all: sql<number>`count(*)::int`, given: sql<number>`count(${winner.givenAt})::int` }).from(winner).where(eq(winner.kind, "gift")).groupBy(winner.offerSlug),
  ]);
  return Promise.all(all.map(async (o) => {
    const n = counts.find((c) => c.slug === o.slug), draw = o.drawPrize ? await inDraw(db, o) : null;
    return {
      id: o.id, slug: o.slug, title: o.title, startsOn: o.startsOn, endsOn: o.endsOn, gift: giftOf(o, n?.all ?? 0), won: (n?.all ?? 0) + o.giftGiven, given: (n?.given ?? 0) + o.giftGiven,
      draw: draw && { prize: o.drawPrize!, places: o.drawPlaces ?? 1, drawn: draw.drawn, entries: draw.pool.length },
    };
  }));
}

/** Neither the winner's name nor their number goes into the change log. */
const known = (w: Pick<Winner, "bookingId">) => (w.bookingId ? `booking ${bookingNumber(w.bookingId)}` : "someone added by hand");
const LINK = { link: "/admin/winners" };

export async function giveWinner(db: Db, who: Person, id: number, given: boolean) {
  await db.transaction(async (tx) => {
    const [w] = await tx.select().from(winner).where(eq(winner.id, id)).for("update");
    if (!w) throw new Refused("This person is no longer on the list.");
    if (!!w.givenAt === given) return;
    await tx.update(winner).set(given ? { givenAt: new Date(), givenBy: who.name } : { givenAt: null, givenBy: null }).where(eq(winner.id, id));
    await record(tx, who, "winners", given ? `Gave ${w.prize} to ${known(w)}` : `Marked ${w.prize} for ${known(w)} as not given yet`, { link: `/admin/winners?list=${given ? "given" : "waiting"}` });
    if (!given) await syncWinners(tx); // The booking may have been cancelled since.
  });
}

export async function addWinner(db: Db, who: Person, form: FormData): Promise<string> {
  const text = (k: string) => form.get(k) ?? undefined;
  const p = z.object({ prize: z.string({ error: "Choose a prize." }).regex(/^(gift|draw):./, "Choose a prize."), name: line(80, "Enter a name."), phone: line(30, "Enter a mobile number."), branch: optional(60), tourTitle: optional(120) })
    .parse({ prize: text("prize"), name: text("name"), phone: text("phone"), branch: text("branch"), tourTitle: text("tourTitle") });
  const number = toPhone(p.phone), kind = p.prize.startsWith("gift:") ? "gift" : "draw", slug = p.prize.slice(5), bad = (field: string, message: string) => new Refused("Check the marked fields.", { [field]: message });
  if (!number) throw bad("phone", "Enter a 10-digit mobile number, for example 98765 43210.");
  await db.transaction(async (tx) => {
    await lock(tx);
    const [o] = await tx.select().from(offer).where(eq(offer.slug, slug)), prize = kind === "gift" ? o?.gift : o?.drawPrize;
    if (!o || !prize) throw bad("prize", "This prize is no longer in the offer. Choose another.");
    const had = await tx.select({ phone: winner.phone }).from(winner).where(and(eq(winner.offerSlug, slug), eq(winner.kind, kind)));
    if (had.some((w) => sameNumber(w.phone) === sameNumber(number))) throw bad("phone", "This number is already on the list for this prize.");
    if (kind === "gift" ? giftOf(o, had.length)!.left === 0 : had.length >= (o.drawPlaces ?? 1)) throw bad("prize", "Every one of these has been won.");
    await tx.insert(winner).values({ offerSlug: slug, offerTitle: o.title, kind, prize, name: p.name, phone: showPhone(number), branch: p.branch, tourTitle: p.tourTitle });
    await record(tx, who, "winners", `Added a winner of ${prize} by hand`, LINK);
  });
  return p.name;
}

export async function drawWinner(db: Db, who: Person, slug: string) {
  return db.transaction(async (tx) => {
    await lock(tx);
    const [o] = await tx.select().from(offer).where(eq(offer.slug, slug));
    if (!o?.drawPrize) throw new Refused("This offer no longer has a lucky draw.");
    const { pool, drawn } = await inDraw(tx, o);
    if (drawn >= (o.drawPlaces ?? 1)) throw new Refused("Every winner of this draw has been picked.");
    if (!pool.length) throw new Refused("Nobody is in this draw yet.");
    const [w] = await tx.insert(winner).values({ ...pool[randomInt(pool.length)]!, kind: "draw", prize: o.drawPrize }).returning();
    await record(tx, who, "winners", `Drew ${known(w!)} for ${o.drawPrize}, out of ${pool.length}`, LINK);
    return w!;
  });
}

/** A gift that came with a booking ends by cancelling the booking; otherwise the next save would bring it back. */
export const canRemove = (w: Pick<Winner, "kind" | "bookingId" | "givenAt">) => !w.givenAt && (w.kind === "draw" || !w.bookingId);
export async function removeWinner(db: Db, who: Person, id: number) {
  await db.transaction(async (tx) => {
    await lock(tx);
    const [w] = await tx.select().from(winner).where(eq(winner.id, id)).for("update");
    if (!w) return;
    if (!canRemove(w)) throw new Refused(w.givenAt ? "This was already given. Mark it as not given first." : "This gift came with a booking. Cancel the booking to free it.");
    await tx.delete(winner).where(eq(winner.id, id));
    await record(tx, who, "winners", `Removed ${known(w)} from the winners of ${w.prize}`, LINK);
    await syncWinners(tx);
  });
}
