import type { TourCard } from "./search";

/** How much less a tour costs than its usual price, in whole percent. */
export const saving = (t: Pick<TourCard, "listPaise" | "salePaise">) => (t.listPaise > t.salePaise ? Math.round((1 - t.salePaise / t.listPaise) * 100) : 0);

type Offer = { id: number; slug: string; title: string; endsOn: string | null; tourSlugs: string[] };
/** The newest running offer that has tours on the site, biggest saving first. Without one, the tours that are reduced most. */
export function latestOffer<T extends Pick<TourCard, "slug" | "listPaise" | "salePaise">>(offers: Offer[], tours: T[]): { offer: Offer | null; tours: T[] } {
  const most = (list: T[]) => [...list].sort((a, b) => saving(b) - saving(a));
  for (const offer of [...offers].sort((a, b) => b.id - a.id)) {
    const on = tours.filter((t) => offer.tourSlugs.includes(t.slug));
    if (on.length) return { offer, tours: most(on) };
  }
  return { offer: null, tours: most(tours.filter((t) => saving(t) > 0)) };
}

type GiftOffer = { gift: string | null; giftPlaces: number | null; giftGiven: number; giftMinPaise: number | null };
export type Gift = { name: string; /** Empty when every booking gets it. */ places: number | null; left: number | null; minPaise: number | null };
/** What an offer gives with a booking. `won` is the number of people on the Winners page who have it. */
export const giftOf = (o: GiftOffer, won: number): Gift | null =>
  o.gift ? { name: o.gift, places: o.giftPlaces, left: o.giftPlaces && Math.max(0, o.giftPlaces - o.giftGiven - won), minPaise: o.giftMinPaise } : null;
/** False once the last one is gone, so nobody is promised a gift that no longer exists. */
export const isLeft = (g: Gift | null): g is Gift => !!g && g.left !== 0;
/** The gift to promise on one tour: the newest offer that still has one. */
export const giftFor = <O extends { id: number; tourSlugs: string[]; gift: Gift | null }>(offers: O[], slug: string) =>
  [...offers].sort((a, b) => b.id - a.id).find((o) => o.tourSlugs.includes(slug) && isLeft(o.gift)) ?? null;
/** "First 20 confirmed bookings of ₹10,000 or more" */
export const giftRule = (g: Gift, rupees: (paise: number) => string) => `${g.places ? `First ${g.places} confirmed bookings` : "Every confirmed booking"}${g.minPaise ? ` of ${rupees(g.minPaise)} or more` : ""}`;
