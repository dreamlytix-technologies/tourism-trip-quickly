import { readPlaces, type GooglePlace } from "@/lib/reviews";
import { samplesOn, sampleReviews } from "@/lib/sample-reviews";
export const dynamic = "force-dynamic";
const FIELDS = "rating,userRatingCount,reviews,googleMapsUri,googleMapsLinks";
const none = () => new Response(null, { status: 204, headers: { "cache-control": "no-store" } });

/** Live Google reviews, or nothing until the key and place IDs are set. The key stays on the server. */
export async function GET() {
  const key = process.env.GOOGLE_MAPS_API_KEY, ids = (process.env.GOOGLE_PLACE_IDS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  if (!key || !ids.length) return samplesOn() ? Response.json(sampleReviews(), { headers: { "cache-control": "no-store" } }) : none();
  const found = await Promise.allSettled(ids.map(async (id) => {
    const r = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(id)}`, { cache: "no-store", signal: AbortSignal.timeout(5000), headers: { "X-Goog-Api-Key": key, "X-Goog-FieldMask": FIELDS } });
    if (!r.ok) throw new Error(`Google Places answered ${r.status} for ${id}`);
    return (await r.json()) as GooglePlace;
  }));
  for (const f of found) if (f.status === "rejected") console.error("Google reviews:", f.reason instanceof Error ? f.reason.message : f.reason);
  const reviews = readPlaces(found.flatMap((f) => (f.status === "fulfilled" ? [f.value] : [])));
  return reviews ? Response.json(reviews, { headers: { "cache-control": "no-store" } }) : none();
}
