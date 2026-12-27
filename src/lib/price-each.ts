import type { GroupPrice } from "@/db/schema";
/**
 * The price for one person. A departure's own price comes first, then the price for the group's size.
 * Null when the group is smaller than the smallest size we have a price for.
 */
export function priceEach(t: { salePaise: number; groupPrices: GroupPrice[] }, travellers: number, own?: number | null): number | null {
  if (own != null) return own;
  if (!t.groupPrices.length) return t.salePaise;
  return t.groupPrices.filter((g) => g.people <= travellers).sort((a, b) => b.people - a.people)[0]?.paise ?? null;
}
