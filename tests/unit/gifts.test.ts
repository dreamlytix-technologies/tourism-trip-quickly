import { expect, test } from "vitest";
import { rupees } from "@/lib/format";
import { giftFor, giftOf, giftRule, isLeft } from "@/lib/offers";

const base = { gift: "Trolley bag", giftPlaces: 20, giftGiven: 5, giftMinPaise: 1_000_000 };
test("counts what is left from branches and this site together, never below zero", () => {
  expect(giftOf(base, 3)!.left).toBe(12);
  expect(giftOf(base, 40)!.left).toBe(0);
  expect(giftOf({ ...base, giftPlaces: null }, 40)!.left).toBeNull();
  expect(giftOf({ ...base, gift: null }, 0)).toBeNull();
});
test("a gift that has run out is not promised", () => {
  const offer = (id: number, booked: number, ...tourSlugs: string[]) => ({ id, tourSlugs, gift: giftOf(base, booked) });
  expect([isLeft(giftOf(base, 14)), isLeft(giftOf(base, 15)), isLeft(giftOf({ ...base, giftPlaces: null }, 99)), isLeft(null)]).toEqual([true, false, true, false]);
  expect(giftFor([offer(1, 0, "goa"), offer(2, 0, "goa"), offer(3, 15, "goa")], "goa")?.id).toBe(2);
  expect(giftFor([offer(1, 0, "goa")], "bali")).toBeNull();
});
test("says who gets it", () => {
  expect(giftRule(giftOf(base, 0)!, rupees)).toBe("First 20 confirmed bookings of ₹10,000 or more");
  expect(giftRule(giftOf({ ...base, giftPlaces: null, giftMinPaise: null }, 0)!, rupees)).toBe("Every confirmed booking");
});
