import { plural, rupees } from "@/lib/format";
import type { TourCard } from "@/lib/search";

/** What the main price is for: per person, and for the short trips, in a group of what size. */
export const priceBasis = (t: Pick<TourCard, "groupPrices">) =>
  t.groupPrices[0] ? `per person, group of ${t.groupPrices[0].people}` : "per person";
export const length = (t: Pick<TourCard, "days" | "nights">) => `${plural(t.days, "day")}, ${plural(t.nights, "night")}`;
export const howItStarts = (t: Pick<TourCard, "mode" | "from">) =>
  t.mode === "train" ? "Train from Kolkata included" : t.mode === "flight" ? "Flight from Kolkata included" : t.from.name === "Kolkata" ? "Starts in Kolkata" : `Starts in ${t.from.name === "Ngurah Rai" ? "Bali" : t.from.name}, getting there is extra`;
export const Was = ({ t }: { t: Pick<TourCard, "listPaise" | "salePaise"> }) =>
  t.listPaise > t.salePaise ? <s className="text-sm text-haze"><span className="sr-only">Usual price </span>{rupees(t.listPaise)}</s> : null;
