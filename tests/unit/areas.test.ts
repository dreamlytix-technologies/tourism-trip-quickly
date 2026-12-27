import { expect, test } from "vitest";
import site from "../../content/site.json";
import { AREAS, areaOf, byArea } from "../../src/lib/areas";
import { filterTours, parseFilters, type TourCard } from "../../src/lib/search";

const tours = site.tours.map((t) => ({ ...t, stops: t.route, departures: [], groupPrices: [] })) as unknown as TourCard[];
test("every tour sits in exactly one named region, and each region's filter finds the same tours", () => {
  const groups = byArea(tours);
  expect(groups.map((g) => g.area.slug)).toEqual(AREAS.map((a) => a.slug));
  expect(groups.flatMap((g) => g.tours.map((t) => t.slug)).sort()).toEqual(tours.map((t) => t.slug).sort());
  for (const g of groups) expect(filterTours(tours, parseFilters({ region: g.area.slug })).map((t) => t.slug).sort()).toEqual(g.tours.map((t) => t.slug).sort());
});
test("regions go by title before stops, and somewhere new still shows", () => {
  const at = (title: string, stops: string[], region: TourCard["region"] = "national") => areaOf({ title, stops, region }).slug;
  expect(at("Leh Ladakh", ["Jammu", "Manali"])).toBe("kashmir-ladakh");
  expect(at("Spiti Valley", ["Kolkata", "Shimla"])).toBe("himachal-uttarakhand");
  expect(at("North India", ["Varanasi", "Agra", "Haridwar"])).toBe("varanasi-agra-delhi");
  expect(at("Gujarat", ["Kolkata", "Dwarka"])).toBe("more-india");
  expect(at("Japan", ["Tokyo"], "international")).toBe("more-world");
});
