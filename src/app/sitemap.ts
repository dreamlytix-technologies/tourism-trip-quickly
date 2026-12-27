import type { MetadataRoute } from "next";
import { getTours } from "@/lib/queries";
import { SITE } from "@/lib/site";
export const revalidate = 3600;
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = ["", "/domestic", "/international", "/offers", "/hotels", "/gallery", "/branches", "/about", "/cancellation", "/privacy", "/terms", "/credits"];
  return [...pages, ...(await getTours()).map((t) => `/tours/${t.slug}`)].map((p) => ({ url: SITE.url + p }));
}
