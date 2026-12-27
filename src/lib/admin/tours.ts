import { and, eq } from "drizzle-orm";
import { z } from "zod";
import * as s from "@/db/schema";
import { longDate, todayInIndia } from "@/lib/dates";
import { slugify } from "@/lib/format";
import { findPlace } from "@/lib/places";
import { changed, record } from "./audit";
import { date, line, lines, maybeMoney, maybeWhole, money, picture, whole } from "./fields";
import { isAdmin, Refused, type Db, type Person } from "./types";

type Tour = typeof s.tour.$inferSelect;
export const REGION_NAMES = { national: "Domestic", international: "International" } as const;
export const MODE_NAMES = { train: "Train from Kolkata", flight: "Flight", join: "Join at the first stop" } as const;
export const TERM_NAMES = { standard: "Four payments of 25%", half: "50% and 50%, fees from 15 days before", "half-30": "50% and 50%, fees from 30 days before" } as const;
export const STATUS_NAMES = { draft: "Draft", published: "On the site", archived: "Archived" } as const;
const keys = <T extends object>(o: T) => Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];

const basics = {
  title: line(80, "Enter a title."), region: z.enum(keys(REGION_NAMES), "Choose one."), mode: z.enum(keys(MODE_NAMES), "Choose one."),
  days: whole(1, 60), nights: whole(0, 60),
};
const nightsFit = (t: { days: number; nights: number }) => t.nights <= t.days;
const nightsProblem = () => ({ path: ["nights"], message: "Nights cannot be more than days." });
const newTour = z.object(basics).refine(nightsFit, nightsProblem());
const details = z.object({
  ...basics, hub: line(60, "Enter the main place."), stops: lines(40), categories: z.array(z.string()), included: lines(), excluded: lines(),
  itinerary: z.array(z.string().trim().max(2000, "Use 2,000 characters or fewer for each day.")).max(60).transform((d) => d.filter(Boolean)),
  terms: z.enum(keys(TERM_NAMES), "Choose one."), peakNote: z.boolean(), featured: maybeWhole(0, 998), image: z.union([z.null(), picture]),
}).refine(nightsFit, nightsProblem());

const text = (f: FormData, k: string) => { const v = f.get(k); return typeof v === "string" ? v : undefined; };
const texts = (f: FormData, k: string) => f.getAll(k).filter((v): v is string => typeof v === "string");
const pick = (f: FormData, ...names: string[]) => Object.fromEntries(names.map((n) => [n, text(f, n)]));

/** What a tour still needs before visitors can see it. */
export function missing(t: Pick<Tour, "salePaise" | "stops" | "itinerary">) {
  return [t.salePaise > 0 ? "" : "a price", t.stops.length ? "" : "at least one stop", t.itinerary.length ? "" : "a day plan"].filter(Boolean);
}
const mustBeReady = (t: Pick<Tour, "salePaise" | "stops" | "itinerary">) => {
  const gaps = missing(t);
  if (gaps.length) throw new Refused(`Before this tour can be on the site it needs ${gaps.join(" and ")}.`);
};

const name = (t: Pick<Tour, "title" | "days">) => `${t.title}, ${t.days} days`;
const link = (id: number) => `/admin/tours/${id}`;

/** Holds the tour while it is changed. `version` is the time the form was opened with; without it, no check is made. */
async function hold(tx: Db, id: number, version?: string) {
  const [t] = await tx.select().from(s.tour).where(eq(s.tour.id, id)).for("update");
  if (!t) throw new Refused("This tour no longer exists.");
  if (version !== undefined && t.updatedAt.toISOString() !== version) throw new Refused("Someone else changed this tour while you were editing. Copy anything you need, then reload the page to get the latest version.");
  return t;
}
/** Always later than the last one, so two quick saves never share a version. */
const next = (t: Tour) => new Date(Math.max(Date.now(), t.updatedAt.getTime() + 1));

export async function createTour(db: Db, who: Person, form: FormData) {
  const t = newTour.parse(pick(form, "title", "region", "mode", "days", "nights"));
  const base = `${slugify(t.title) || "tour"}-${t.days}d`;
  return db.transaction(async (tx) => {
    for (let n = 1; ; n++) {
      const slug = n === 1 ? base : `${base}-${n}`;
      const [row] = await tx.insert(s.tour).values({
        ...t, slug, hub: t.title, stops: [], itinerary: [], included: [], excluded: [], categories: [], groupPrices: [], listPaise: 0, salePaise: 0, terms: "standard", status: "draft", updatedAt: new Date(),
      }).onConflictDoNothing({ target: s.tour.slug }).returning({ id: s.tour.id });
      if (!row) continue;
      await record(tx, who, "tours", `Added the tour ${name(t)}`, { link: link(row.id) });
      return row.id;
    }
  });
}

export async function saveDetails(db: Db, who: Person, id: number, form: FormData) {
  const input = details.parse({
    ...pick(form, "title", "region", "mode", "days", "nights", "hub", "stops", "included", "excluded", "terms", "featured"),
    categories: texts(form, "categories"), itinerary: texts(form, "itinerary"), peakNote: form.has("peakNote"), image: text(form, "image") || null,
  });
  await db.transaction(async (tx) => {
    const old = await hold(tx, id, text(form, "version") ?? "");
    const known = new Set((await tx.select({ slug: s.category.slug }).from(s.category)).map((c) => c.slug));
    const after = {
      ...input, categories: input.categories.filter((c) => known.has(c)), itinerary: input.itinerary.map((t, i) => ({ day: i + 1, text: t })),
      // A place we have no map position for still shows by name, just not on the map.
      stops: input.stops.map((n) => { const p = findPlace(n), was = old.stops.find((x) => x.name === n); return was ?? { name: n, lat: p?.lat ?? null, lng: p?.lng ?? null }; }),
    };
    if (old.status === "published") mustBeReady({ ...old, ...after });
    const diff = changed(old, after);
    await tx.update(s.tour).set({ ...after, updatedAt: next(old) }).where(eq(s.tour.id, id));
    if (Object.keys(diff).length) await record(tx, who, "tours", `Changed ${name(after)}: ${Object.keys(diff).map((k) => LABELS[k] ?? k).join(", ")}`, { link: link(id) });
  });
}
const LABELS: Record<string, string> = {
  mode: "travel", hub: "main place", itinerary: "day plan", excluded: "not included", categories: "kinds of trip", terms: "payment terms", peakNote: "peak season note", featured: "position", image: "photo",
};

export async function savePrices(db: Db, who: Person, id: number, form: FormData) {
  if (!isAdmin(who)) throw new Refused("Only an admin can change prices.");
  const p = z.object({ listPaise: money, salePaise: money })
    .refine((x) => x.salePaise > 0, { path: ["salePaise"], message: "Enter a price above zero." })
    .refine((x) => x.listPaise >= x.salePaise, { path: ["listPaise"], message: "The usual price cannot be lower than the selling price." }).parse(pick(form, "listPaise", "salePaise"));
  const each = texts(form, "groupPaise");
  const groupPrices = texts(form, "groupPeople").flatMap((people, i) => {
    if (!people.trim() && !each[i]?.trim()) return [];
    const g = z.object({ people: whole(2, 200), paise: money }).safeParse({ people, paise: each[i] });
    if (!g.success) throw new Refused("Check the group prices.", { groupPrices: `Row ${i + 1}: enter the number of people and the price for each.` });
    return [g.data];
  }).sort((a, b) => a.people - b.people);
  if (new Set(groupPrices.map((g) => g.people)).size !== groupPrices.length) throw new Refused("Check the group prices.", { groupPrices: "Two rows have the same number of people." });
  await db.transaction(async (tx) => {
    const old = await hold(tx, id, text(form, "version") ?? ""), after = { ...p, groupPrices }, changes = changed(old, after);
    if (!Object.keys(changes).length) return;
    await tx.update(s.tour).set({ ...after, updatedAt: next(old) }).where(eq(s.tour.id, id));
    await record(tx, who, "prices", `Changed the price of ${name(old)}`, { link: link(id), changes });
  });
}

export async function setStatus(db: Db, who: Person, id: number, to: string | undefined) {
  const status = z.enum(keys(STATUS_NAMES)).parse(to);
  return db.transaction(async (tx) => {
    const old = await hold(tx, id);
    if (status === old.status) return status;
    if (status === "published") mustBeReady(old);
    await tx.update(s.tour).set({ status, updatedAt: next(old) }).where(eq(s.tour.id, id));
    await record(tx, who, "tours", { published: `Put ${name(old)} on the site`, draft: `Took ${name(old)} off the site`, archived: `Archived ${name(old)}` }[status], { link: link(id) });
    return status;
  });
}

const seats = maybeWhole(1, 1000);
export async function addDeparture(db: Db, who: Person, tourId: number, form: FormData, now = new Date()) {
  const d = z.object({ date: date.refine((v) => v >= todayInIndia(now), "Choose today or a later date."), seatsTotal: seats, pricePaise: maybeMoney })
    .parse(pick(form, "date", "seatsTotal", ...(isAdmin(who) ? ["pricePaise"] : [])));
  await db.transaction(async (tx) => {
    const t = await hold(tx, tourId);
    const added = await tx.insert(s.departure).values({ ...d, pricePaise: d.pricePaise || null, tourId }).onConflictDoNothing().returning({ id: s.departure.id });
    if (!added.length) throw new Refused("This tour already leaves on that date.", { date: "Already added." });
    await record(tx, who, d.pricePaise ? "prices" : "departures", `Added a departure on ${longDate(d.date)} to ${name(t)}`, { link: link(tourId), changes: d.pricePaise ? { pricePaise: [null, d.pricePaise] } : undefined });
  });
}
export async function saveDeparture(db: Db, who: Person, tourId: number, id: number, form: FormData) {
  const d = z.object({ seatsTotal: seats, open: z.boolean() }).parse({ ...pick(form, "seatsTotal"), open: form.has("open") });
  const price = isAdmin(who) ? { pricePaise: z.object({ pricePaise: maybeMoney }).parse(pick(form, "pricePaise")).pricePaise || null } : {};
  await db.transaction(async (tx) => {
    const t = await hold(tx, tourId), here = and(eq(s.departure.id, id), eq(s.departure.tourId, tourId));
    const [old] = await tx.select().from(s.departure).where(here);
    if (!old) throw new Refused("This departure was removed. Reload the page.");
    const after = { ...d, ...price }, changes = changed(old, after);
    if (!Object.keys(changes).length) return;
    await tx.update(s.departure).set(after).where(here);
    await record(tx, who, changes.pricePaise ? "prices" : "departures", `Changed the ${longDate(old.date)} departure of ${name(t)}`, { link: link(tourId), changes });
  });
}
export async function removeDeparture(db: Db, who: Person, tourId: number, id: number) {
  await db.transaction(async (tx) => {
    const t = await hold(tx, tourId);
    const [old] = await tx.delete(s.departure).where(and(eq(s.departure.id, id), eq(s.departure.tourId, tourId))).returning();
    if (old) await record(tx, who, "departures", `Removed the ${longDate(old.date)} departure of ${name(t)}`, { link: link(tourId) });
  });
}
