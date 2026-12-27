import { readPhoto } from "@/lib/admin/storage";
/** Photos added in the admin panel. A name is never reused, so browsers can keep them for good. */
export async function GET(_: Request, { params }: RouteContext<"/uploads/[name]">) {
  const photo = await readPhoto((await params).name);
  if (!photo) return new Response("Not found", { status: 404 });
  return new Response(photo, { headers: { "content-type": "image/webp", "cache-control": "public, max-age=31536000, immutable" } });
}
