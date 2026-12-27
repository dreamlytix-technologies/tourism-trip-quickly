import { getCategories, getTours } from "@/lib/queries";
import { toursPage } from "@/lib/search";
/** There is no tours page. Old links land here and go on to Domestic or International, keeping what was asked. */
export async function GET(req: Request) {
  const [tours, kinds] = await Promise.all([getTours(), getCategories()]);
  return new Response(null, { status: 307, headers: { location: toursPage(tours, Object.fromEntries(new URL(req.url).searchParams), kinds) } });
}
