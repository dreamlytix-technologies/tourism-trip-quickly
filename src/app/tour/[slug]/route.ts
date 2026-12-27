import { findRedirect } from "@/lib/queries";
/** Old tour addresses, including merged duplicates. */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const slug = await findRedirect((await params).slug);
  return new Response(null, { status: slug ? 308 : 307, headers: { location: slug ? `/tours/${slug}` : "/domestic" } });
}
