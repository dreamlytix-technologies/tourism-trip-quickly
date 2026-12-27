import { getCategories, getTours } from "@/lib/queries";
import { toursPage } from "@/lib/search";
/** Old search page: keeps the visitor's search. */
export async function GET(req: Request) {
  const old = new URL(req.url).searchParams, [tours, kinds] = await Promise.all([getTours(), getCategories()]);
  const location = toursPage(tours, {
    q: old.get("searchplace") ?? "", region: old.get("type") ?? "",
    category: old.get("tour_category[]")?.replace("tracking", "trekking").replace("devbhumi-darshan", "pilgrimage") ?? "",
  }, kinds);
  return new Response(null, { status: 308, headers: { location } });
}
