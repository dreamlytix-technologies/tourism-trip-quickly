import type { Tint } from "./tints";
import type { TourCard } from "./search";

export type Side = "national" | "international";
export type Area = { slug: string; name: string; side: Side; photo: string; tint: Tint; words: string[] };
/** Parts of India and the world that tours are grouped by. A tour belongs to the first one with a word in its title, or else in its stops. */
export const AREAS: Area[] = [
  { slug: "kashmir-ladakh", name: "Kashmir & Ladakh", side: "national", photo: "kashmir-3.jpg", tint: "sky", words: ["kashmir", "ladakh", "srinagar", "leh"] },
  { slug: "himachal-uttarakhand", name: "Himachal & Uttarakhand", side: "national", photo: "manali-3.jpg", tint: "leaf", words: ["shimla", "manali", "spiti", "kedarnath", "haridwar", "rishikesh", "dehradun"] },
  { slug: "varanasi-agra-delhi", name: "Varanasi, Agra & Delhi", side: "national", photo: "varanasi-1.jpg", tint: "coral", words: ["varanasi", "ayodhya", "agra", "mathura", "delhi", "north india"] },
  { slug: "bengal-sikkim", name: "Bengal & Sikkim", side: "national", photo: "darjeeling-4.jpg", tint: "teal", words: ["darjeeling", "sittong", "lamahatta", "gangtok", "pelling", "dooars", "sundarbans", "new jalpaiguri"] },
  { slug: "north-east", name: "North East", side: "national", photo: "meghalaya-1.jpg", tint: "violet", words: ["arunachal", "shillong", "cherrapunji", "tawang", "guwahati", "kaziranga"] },
  { slug: "rajasthan", name: "Rajasthan", side: "national", photo: "rajasthan-1.jpg", tint: "pink", words: ["rajasthan", "jaipur", "udaipur", "jaisalmer"] },
  { slug: "goa-mumbai", name: "Goa & Mumbai", side: "national", photo: "goa-1.jpg", tint: "marigold", words: ["goa", "mumbai"] },
  { slug: "south-india", name: "South India", side: "national", photo: "munnar-2.jpg", tint: "leaf", words: ["kerala", "tirupati", "kanyakumari", "ooty", "mysuru", "vizag", "south india", "kochi", "visakhapatnam"] },
  { slug: "andaman", name: "Andaman", side: "national", photo: "andaman-1.jpg", tint: "teal", words: ["andaman", "port blair"] },
  { slug: "southeast-asia", name: "Southeast Asia", side: "international", photo: "thailand-1.jpg", tint: "teal", words: ["thailand", "phuket", "bangkok", "bali", "singapore", "malaysia", "kuala lumpur", "langkawi", "vietnam"] },
  { slug: "nepal-sri-lanka-maldives", name: "Nepal, Sri Lanka & Maldives", side: "international", photo: "nepal-0.jpg", tint: "leaf", words: ["nepal", "sri lanka", "maldives"] },
  { slug: "dubai-azerbaijan", name: "Dubai & Azerbaijan", side: "international", photo: "dubai-4.jpg", tint: "violet", words: ["dubai", "azerbaijan", "baku"] },
  { slug: "europe", name: "Europe", side: "international", photo: "paris-1.jpg", tint: "pink", words: ["europe", "paris"] },
];
/** A tour to somewhere new still shows, under these. */
const OTHER: Area[] = [
  { slug: "more-india", name: "More of India", side: "national", photo: "ladakh-0.jpg", tint: "sky", words: [] },
  { slug: "more-world", name: "More of the world", side: "international", photo: "vietnam-3.jpg", tint: "sky", words: [] },
];
export const areaBySlug = (slug: string) => [...AREAS, ...OTHER].find((a) => a.slug === slug);

type Placed = Pick<TourCard, "title" | "stops" | "region">;
export function areaOf(t: Placed): Area {
  const own = AREAS.filter((a) => a.side === t.region);
  const within = (text: string) => own.find((a) => a.words.some((w) => new RegExp(`\\b${w}\\b`, "i").test(text)));
  return within(t.title) ?? within(t.stops.join(", ")) ?? OTHER.find((a) => a.side === t.region)!;
}

/** Areas that have tours, in order, each with its tours. */
export function byArea<T extends Placed>(tours: T[], side?: Side): { area: Area; tours: T[] }[] {
  const by = Map.groupBy(tours, (t) => areaOf(t).slug);
  return [...AREAS, ...OTHER].flatMap((area) => (by.has(area.slug) && (!side || area.side === side) ? [{ area, tours: by.get(area.slug)! }] : []));
}
