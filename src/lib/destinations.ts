import type { TourCard } from "./search";
export const REGIONS = { national: "Domestic", international: "International" } as const;
export type Destination = { title: string; href: string; fromPaise: number; tours: number };

/** One entry per place, in the order tours are listed, with its lowest price. */
export function destinations(tours: Pick<TourCard, "title" | "slug" | "region" | "salePaise">[], region: keyof typeof REGIONS): Destination[] {
  const by = new Map<string, Destination>();
  for (const t of tours) {
    if (t.region !== region) continue;
    const d = by.get(t.title);
    if (!d) by.set(t.title, { title: t.title, href: `/tours/${t.slug}`, fromPaise: t.salePaise, tours: 1 });
    else by.set(t.title, { ...d, tours: d.tours + 1, fromPaise: Math.min(d.fromPaise, t.salePaise), href: `/${region === "national" ? "domestic" : "international"}?q=${encodeURIComponent(t.title)}#find` });
  }
  return [...by.values()];
}
