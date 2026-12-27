/** Google Maps reviews. Google's rules: fetch live and never store, credit the author, link to the review, say how they are ordered. */
export type Review = { id: string; author: string; profile: string | null; photo: string | null; rating: number; when: string; text: string; lang: string; url: string; report: string | null };
export type Reviews = { rating: number; count: number; all: string | null; write: string | null; reviews: Review[]; /** Made up, to see the design. */ sample?: true };
type Text = { text?: string; languageCode?: string };
export type GooglePlace = {
  rating?: number; userRatingCount?: number; googleMapsUri?: string; googleMapsLinks?: { reviewsUri?: string; writeAReviewUri?: string };
  reviews?: { name: string; rating?: number; relativePublishTimeDescription?: string; text?: Text; originalText?: Text; googleMapsUri?: string; flagContentUri?: string; authorAttribution?: { displayName?: string; uri?: string; photoUri?: string } }[];
};
const web = (url?: string) => (url?.startsWith("//") ? `https:${url}` : url?.startsWith("https://") ? url : null);

/** Joins the places (one per branch) into one list. Every review with words is kept, good or bad, in Google's order. */
export function readPlaces(places: GooglePlace[]): Reviews | null {
  const rated = places.filter((p) => p.rating && p.userRatingCount), count = rated.reduce((n, p) => n + p.userRatingCount!, 0);
  const reviews = places.flatMap((p) => (p.reviews ?? []).flatMap((r) => {
    const words = r.originalText?.text ? r.originalText : r.text, url = web(r.googleMapsUri) ?? web(p.googleMapsUri), author = r.authorAttribution?.displayName;
    if (!words?.text || !url || !author || !r.rating) return [];
    return [{ id: r.name, author, profile: web(r.authorAttribution!.uri), photo: web(r.authorAttribution!.photoUri), rating: r.rating, when: r.relativePublishTimeDescription ?? "", text: words.text, lang: words.languageCode ?? "", url, report: web(r.flagContentUri) }];
  }));
  if (!count || !reviews.length) return null;
  const first = places[0]!;
  return { rating: rated.reduce((n, p) => n + p.rating! * p.userRatingCount!, 0) / count, count, all: web(first.googleMapsLinks?.reviewsUri) ?? web(first.googleMapsUri), write: web(first.googleMapsLinks?.writeAReviewUri), reviews };
}
