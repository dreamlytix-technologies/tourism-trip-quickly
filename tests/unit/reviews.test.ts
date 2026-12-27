import { expect, test } from "vitest";
import { readPlaces } from "../../src/lib/reviews";
const review = (name: string, more = {}) => ({ name, rating: 5, relativePublishTimeDescription: "a month ago", text: { text: "Good", languageCode: "en" }, googleMapsUri: "https://maps.google.com/r", authorAttribution: { displayName: "A", uri: "https://maps.google.com/a", photoUri: "//lh3.googleusercontent.com/a" }, ...more });

test("places join into one weighted rating, keeping low ratings and the original words", () => {
  const got = readPlaces([
    { rating: 5, userRatingCount: 30, googleMapsLinks: { reviewsUri: "https://maps.google.com/all" }, reviews: [review("1", { rating: 1, originalText: { text: "ভালো", languageCode: "bn" } })] },
    { rating: 4, userRatingCount: 10, reviews: [review("2")] },
  ])!;
  expect(got).toMatchObject({ rating: 4.75, count: 40, all: "https://maps.google.com/all", write: null });
  expect(got.reviews.map((r) => [r.id, r.rating, r.text, r.lang, r.photo])).toEqual([["1", 1, "ভালো", "bn", "https://lh3.googleusercontent.com/a"], ["2", 5, "Good", "en", "https://lh3.googleusercontent.com/a"]]);
});
test("nothing to show gives nothing, and unsafe or uncredited reviews are left out", () => {
  expect(readPlaces([])).toBeNull();
  expect(readPlaces([{ rating: 5, userRatingCount: 2 }])).toBeNull();
  expect(readPlaces([{ rating: 5, userRatingCount: 2, reviews: [review("1", { authorAttribution: {} }), review("2", { text: undefined }), review("3", { googleMapsUri: "javascript:alert(1)" })] }])).toBeNull();
});
