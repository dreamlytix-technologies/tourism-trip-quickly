import { slugify } from "./format";
import type { TermsKey } from "./terms";

export type RawTour = {
  oldSlug: string; order: number; onHomeCard: boolean; onHomeFooter: boolean;
  title: string; hub: string; region: "national" | "international"; mode: "train" | "flight" | "join";
  days: number; nights: number; route: string[]; itinerary: { day: number; text: string }[];
  included: string[]; excluded: string[]; categories: string[];
  terms: TermsKey; groupPrices: { people: number; paise: number }[];
  listPaise: number; salePaise: number; image: string | null;
};
export type MergeLine = { kept: string; dropped: string[]; newSlug: string };

export const newSlug = (t: Pick<RawTour, "title" | "days">) => `${slugify(t.title)}-${t.days}d`;

const rank = (t: RawTour) => (t.onHomeCard ? 2e6 : t.onHomeFooter ? 1e6 : 0) + t.order;

/** Same destination and same length become one tour: home page card first, then home page link, then newest. */
export function mergeTours(raw: RawTour[]) {
  const groups = new Map<string, RawTour[]>();
  for (const t of raw) {
    if (t.oldSlug === "test") continue;
    const key = newSlug(t);
    groups.set(key, [...(groups.get(key) ?? []), t]);
  }
  const kept: RawTour[] = [];
  const redirects: Record<string, string> = {};
  const report: MergeLine[] = [];
  for (const [slug, group] of groups) {
    const [best, ...rest] = group.sort((a, b) => rank(b) - rank(a));
    kept.push(best!);
    for (const t of group) redirects[t.oldSlug] = slug;
    if (rest.length) report.push({ newSlug: slug, kept: best!.oldSlug, dropped: rest.map((t) => t.oldSlug) });
  }
  return { kept, redirects, report };
}
