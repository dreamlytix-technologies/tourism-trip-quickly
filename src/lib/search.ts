import { areaBySlug, areaOf } from "./areas";
import { findPlace } from "./places";

export type TourCard = {
  id: number; slug: string; title: string; region: "national" | "international"; mode: "train" | "flight" | "join";
  days: number; nights: number; listPaise: number; salePaise: number; image: string | null; categories: string[]; /** Names for `categories`, in the same order. */ categoryNames?: string[];
  stops: string[]; from: { name: string; code: string }; to: { name: string; code: string };
  hub: string; departures: string[]; featured: number | null; groupPrices: { people: number; paise: number }[];
  /** A gift that one person booking this tour gets, while there are some left. */ gift?: string;
};

/** The kinds the site's own pages link to. Staff can rename them and add more: see getCategories. */
export const CATEGORIES: Record<string, string> = {
  "hill-station": "Hill stations", batch: "Beaches", honeymoon: "Honeymoon", pilgrimage: "Pilgrimage",
  offbeat: "Offbeat", "short-trip": "Short trips", desert: "Desert", trekking: "Trekking", "durga-puja-offer": "Puja specials",
};
export const LENGTHS = { short: [1, 4, "Up to 4 days"], week: [5, 7, "5 to 7 days"], long: [8, 99, "8 days or more"] } as const;
export const BUDGETS = [10000, 20000, 30000, 50000] as const;
export const SORTS = { popular: "Popular first", price: "Lowest price", short: "Shortest first" } as const;

export type Filters = {
  /** All of India, everywhere abroad, or one area's slug. */
  region?: string; q: string; category?: string; length?: keyof typeof LENGTHS;
  budget?: number; month?: string; sort: keyof typeof SORTS;
};
type Params = Record<string, string | string[] | undefined>;

export function parseFilters(p: Params, categories: Record<string, string> = CATEGORIES): Filters {
  const one = (k: string) => { const v = p[k]; return (Array.isArray(v) ? v[0] : v)?.trim() ?? ""; };
  const has = <T extends object>(o: T, k: string): k is string & keyof T => Object.hasOwn(o, k);
  const region = one("region"), category = one("category"), length = one("length"), sort = one("sort"), month = one("month");
  const budget = Number(one("budget"));
  return {
    q: one("q").slice(0, 80),
    region: region === "national" || region === "international" || areaBySlug(region) ? region : undefined,
    category: has(categories, category) ? category : undefined,
    length: has(LENGTHS, length) ? length : undefined,
    budget: (BUDGETS as readonly number[]).includes(budget) ? budget : undefined,
    month: /^\d{4}-(0[1-9]|1[0-2])$/.test(month) ? month : undefined,
    sort: has(SORTS, sort) ? sort : "popular",
  };
}

const FILLER = new Set("a an and at by days for from group holiday in of package packages the to tour tours travel trip trips with".split(" "));
export const norm = (s: string) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const haystack = (t: TourCard) =>
  ` ${norm([t.title, t.region, ...(t.categoryNames ?? t.categories.map((c) => CATEGORIES[c] ?? c)), ...t.stops.flatMap((s) => [s, ...(findPlace(s)?.aliases ?? [])])].join(" "))}`;

export function filterTours(tours: TourCard[], f: Filters): TourCard[] {
  const typed = norm(f.q).split(" ").filter(Boolean), words = typed.filter((w) => !FILLER.has(w));
  if (f.q && !typed.length) return [];
  const range = f.length && LENGTHS[f.length];
  const pick = (matches: (h: string) => boolean) => tours.filter((t) =>
    (!f.region || t.region === f.region || areaOf(t).slug === f.region) &&
    (!f.category || t.categories.includes(f.category)) &&
    (!range || (t.days >= range[0] && t.days <= range[1])) &&
    (!f.budget || t.salePaise <= f.budget * 100) &&
    (!f.month || t.departures.some((d) => d.startsWith(f.month!))) &&
    (!words.length || matches(haystack(t))));
  // Tours matching every word; if there are none, tours matching any of them.
  let out = pick((h) => words.every((w) => h.includes(` ${w}`)));
  if (!out.length && words.length > 1) out = pick((h) => words.some((w) => w.length > 2 && h.includes(` ${w}`)));
  const popular = (t: TourCard) => t.featured ?? 999;
  // A title match should beat a tour that only passes through the place.
  const hit = (t: TourCard) => (words.length && words.every((w) => ` ${norm(t.title)}`.includes(` ${w}`)) ? 0 : 1);
  return out.sort((a, b) =>
    f.sort === "price" ? a.salePaise - b.salePaise : f.sort === "short" ? a.days - b.days || a.salePaise - b.salePaise
      : hit(a) - hit(b) || popular(a) - popular(b) || a.salePaise - b.salePaise);
}

/** Whether anything has been asked for beyond the plain list. */
export const isAsking = (f: Filters) => !!(f.q || f.region || f.category || f.length || f.budget || f.month) || f.sort !== "popular";
/** Where a search is shown: on Domestic or International, whichever was asked for or else has more of the matching tours. */
export function toursPage(tours: TourCard[], asked: Params | Filters, categories: Record<string, string> = CATEGORIES): string {
  const text = Object.fromEntries(Object.entries(asked).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v === undefined ? undefined : String(v)]));
  const f = parseFilters(text, categories), area = areaBySlug(f.region ?? "");
  const count = (region: string) => filterTours(tours, { ...f, region }).length;
  const side = area?.side ?? f.region ?? (count("international") > count("national") ? "international" : "national");
  const q = new URLSearchParams(), path = side === "national" ? "/domestic" : "/international";
  for (const [k, v] of Object.entries({ ...f, region: area?.slug, sort: f.sort === "popular" ? undefined : f.sort })) if (v) q.set(k, String(v));
  return !q.size ? path : area && q.size === 1 ? `${path}#${area.slug}` : `${path}?${q}#find`;
}
