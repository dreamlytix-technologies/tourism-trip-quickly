import type { CSSProperties } from "react";
import { CATEGORIES, type TourCard } from "./search";

export type Tint = "marigold" | "coral" | "pink" | "violet" | "sky" | "teal" | "leaf";
export const TINTS: Tint[] = ["marigold", "coral", "pink", "violet", "sky", "teal", "leaf"];
/** One colour per kind of trip, the same everywhere on the site. */
const KIND: Record<string, Tint> = {
  national: "marigold", international: "violet", "hill-station": "sky", batch: "teal", honeymoon: "pink", pilgrimage: "coral",
  offbeat: "leaf", "short-trip": "marigold", desert: "marigold", trekking: "leaf", "durga-puja-offer": "pink",
};
export const kindTint = (key = ""): Tint => KIND[key] ?? "sky";
export const tint = (t: Tint) => ({ "--tint": `var(--color-${t})` }) as CSSProperties;

/** The kind that says most about a tour, for its label and colour. */
export function tourKind(t: Pick<TourCard, "categories" | "categoryNames" | "region">) {
  const key = ["short-trip", "pilgrimage", "desert", "batch", "offbeat", "hill-station", "honeymoon"].find((k) => t.categories.includes(k));
  return { name: key ? (t.categoryNames?.[t.categories.indexOf(key)] ?? CATEGORIES[key]!) : t.region === "national" ? "Domestic" : "International", tint: kindTint(key ?? t.region) };
}
