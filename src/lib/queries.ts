import { and, asc, eq, gt, sql } from "drizzle-orm";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { todayInIndia, upcoming } from "./dates";
import { giftFor, giftOf } from "./offers";
import { findPlace } from "./places";
import type { TourCard } from "./search";

type Row = typeof s.tour.$inferSelect;
type Departure = typeof s.departure.$inferSelect;
const label = (name: string) => ({ name, code: findPlace(name)?.code ?? name.slice(0, 3).toUpperCase() });

function toCard(t: Row, departures: Departure[], names: Record<string, string>): TourCard {
  const stops = t.stops.map((x) => x.name);
  const from = label(t.mode === "train" ? "Kolkata" : (stops[0] ?? t.hub));
  // A tour that starts at its main place shows the farthest stop instead, so a ticket never reads "IXZ to IXZ".
  const start = findPlace(from.name);
  const away = (name: string) => { const p = findPlace(name); return p && start ? Math.hypot(p.lat - start.lat, p.lng - start.lng) : 0; };
  const farthest = stops.reduce((a, b) => (away(b) > away(a) ? b : a), from.name);
  return {
    id: t.id, slug: t.slug, title: t.title, region: t.region, mode: t.mode, days: t.days, nights: t.nights, listPaise: t.listPaise, salePaise: t.salePaise,
    image: t.image, categories: t.categories, categoryNames: t.categories.map((c) => names[c] ?? c), stops, from, to: label(t.hub === from.name ? farthest : t.hub), hub: t.hub, featured: t.featured, groupPrices: t.groupPrices,
    departures: upcoming(departures.filter((d) => d.tourId === t.id && d.open).map((d) => d.date)),
  };
}

/** Kept for five minutes. If the database is down, the last good copy is still shown. */
const tourRows = unstable_cache(() => Promise.all([
  db().select().from(s.tour).where(eq(s.tour.status, "published")), db().select().from(s.departure), db().select().from(s.category).orderBy(asc(s.category.sort), asc(s.category.name)),
]), ["tour-rows"], { revalidate: 300, tags: ["content"] });
const named = (rows: { slug: string; name: string }[]) => Object.fromEntries(rows.map((c) => [c.slug, c.name]));
/** Kinds of trip in menu order: slug to name. */
export const getCategories = cache(async () => named((await tourRows())[2]));
export const getTours = cache(async (): Promise<TourCard[]> => {
  const [[tours, departures, kinds], offers] = await Promise.all([tourRows(), getOffers().catch(() => [])]), names = named(kinds);
  return tours.map((t) => { const g = giftFor(offers, t.slug)?.gift; return { ...toCard(t, departures, names), ...(g && t.salePaise >= (g.minPaise ?? 0) && { gift: g.name }) }; }).sort((a, b) => (a.featured ?? 999) - (b.featured ?? 999) || a.salePaise - b.salePaise);
});

export const getTour = cache(async (slug: string) => {
  const [t] = await db().select().from(s.tour).where(and(eq(s.tour.slug, slug), eq(s.tour.status, "published"))).limit(1);
  if (!t) return null;
  const departures = await db().select().from(s.departure).where(eq(s.departure.tourId, t.id));
  const card = toCard(t, departures, await getCategories());
  return {
    ...card, route: t.stops, itinerary: t.itinerary, included: t.included, excluded: t.excluded, terms: t.terms, peakNote: t.peakNote,
    dates: card.departures.map((date) => ({ date, pricePaise: departures.find((d) => d.date === date)?.pricePaise ?? t.salePaise })),
  };
});
export type Tour = NonNullable<Awaited<ReturnType<typeof getTour>>>;

export const findRedirect = async (oldSlug: string) => {
  const [r] = await db().select({ slug: s.tour.slug }).from(s.tourRedirect).innerJoin(s.tour, eq(s.tour.id, s.tourRedirect.tourId)).where(eq(s.tourRedirect.oldSlug, oldSlug)).limit(1);
  return r?.slug ?? null;
};
/** Offers running today. A limited gift comes with how many are left. */
export const getOffers = cache(async () => {
  const today = todayInIndia(), [all, won] = await Promise.all([
    db().select().from(s.offer).orderBy(asc(s.offer.id)),
    db().select({ slug: s.winner.offerSlug, n: sql<number>`count(*)::int` }).from(s.winner).where(eq(s.winner.kind, "gift")).groupBy(s.winner.offerSlug),
  ]);
  return all.filter((o) => (!o.startsOn || o.startsOn <= today) && (!o.endsOn || o.endsOn >= today)).map((o) => ({ ...o, gift: giftOf(o, won.find((w) => w.slug === o.slug)?.n ?? 0) }));
});
/** A hotel without a rate yet is not shown. */
export const getHotels = unstable_cache(() => db().select().from(s.hotel).where(gt(s.hotel.salePaise, 0)).orderBy(asc(s.hotel.city), asc(s.hotel.salePaise)), ["hotels"], { revalidate: 300, tags: ["content"] });
export const getAlbums = () => db().select().from(s.galleryAlbum).orderBy(asc(s.galleryAlbum.id));
/** Kept like the tours, so the branches page still opens if the database is down. */
export const getBranches = cache(unstable_cache(() => db().select().from(s.branch).orderBy(asc(s.branch.sort)), ["branches"], { revalidate: 300, tags: ["content"] }));
export const getTestimonials = () => db().select().from(s.testimonial).orderBy(asc(s.testimonial.sort));
