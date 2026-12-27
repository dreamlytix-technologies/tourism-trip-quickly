import { expect, test } from "vitest";
import { latestOffer } from "@/lib/offers";

const tour = (slug: string, listPaise: number, salePaise: number) => ({ slug, listPaise, salePaise });
const tours = [tour("a", 100, 95), tour("b", 100, 80), tour("c", 100, 100), tour("d", 100, 70)];
const offer = (id: number, ...tourSlugs: string[]) => ({ id, slug: `o${id}`, title: `Offer ${id}`, endsOn: null, tourSlugs });
const got = (...offers: ReturnType<typeof offer>[]) => { const r = latestOffer(offers, tours); return [r.offer?.id ?? null, r.tours.map((t) => t.slug).join("")]; };

test("the newest offer is shown, biggest saving first", () => expect(got(offer(1, "d"), offer(3, "a", "c", "b"), offer(2, "d"))).toEqual([3, "bac"]));
test("an offer whose tours are not on the site is passed over", () => expect(got(offer(1, "d"), offer(2, "gone"), offer(3))).toEqual([1, "d"]));
test("without an offer, the most reduced tours are shown", () => expect(got()).toEqual([null, "dba"]));
