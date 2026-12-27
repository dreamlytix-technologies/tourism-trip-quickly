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
