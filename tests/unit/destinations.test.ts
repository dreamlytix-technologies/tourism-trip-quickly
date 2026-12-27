import { expect, test } from "vitest";
import site from "../../content/site.json";
import { destinations } from "../../src/lib/destinations";
import { filterTours, parseFilters, type TourCard } from "../../src/lib/search";

const tours = site.tours.map((t) => ({ ...t, stops: t.route, departures: [], groupPrices: [] })) as unknown as TourCard[];
test("every header place shows its lowest price and leads to all its tours", () => {
  for (const region of ["national", "international"] as const) for (const d of destinations(tours, region)) {
    const own = tours.filter((t) => t.region === region && t.title === d.title);
    expect(d).toMatchObject({ tours: own.length, fromPaise: Math.min(...own.map((t) => t.salePaise)) });
    if (own.length === 1) expect(d.href).toBe(`/tours/${own[0]!.slug}`);
    else { const found = filterTours(tours, parseFilters(Object.fromEntries(new URL(d.href, "http://x").searchParams))).map((t) => t.slug); for (const t of own) expect(found).toContain(t.slug); }
  }
});
