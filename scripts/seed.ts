// Creates the tables and loads content/site.json. Safe to run again: content is replaced, enquiries are kept.
import { notInArray, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { readFile } from "node:fs/promises";
import { branches, testimonials } from "../content/company";
import * as s from "../src/db/schema";
import { slugify } from "../src/lib/format";
import type { RawTour } from "../src/lib/merge";
import { photoFor } from "../src/lib/photos";
import { findPlace } from "../src/lib/places";

if (!process.env.DATABASE_URL) process.loadEnvFile(".env");
const db = drizzle(process.env.DATABASE_URL!, { schema: s, casing: "snake_case" });
await migrate(db, { migrationsFolder: "drizzle" });

type Site = {
  tours: (RawTour & { slug: string })[]; redirects: Record<string, string>;
  hotels: Omit<typeof s.hotel.$inferInsert, "slug">[]; albums: { title: string; images: string[] }[];
};
const site: Site = JSON.parse(await readFile("content/site.json", "utf8"));
const FEATURED = ["kashmir-10d", "leh-ladakh-14d", "kedarnath-9d", "andaman-7d", "bali-6d", "kerala-10d", "goa-9d", "shimla-kullu-manali-10d", "vizag-araku-valley-6d",
  "spiti-valley-14d", "thailand-5d", "dubai-5d", "vietnam-5d", "sri-lanka-6d", "haridwar-rishikesh-8d", "arunachal-pradesh-9d", "rajasthan-6d", "singapore-malaysia-6d", "maldives-5d"];

await db.transaction(async (tx) => {
  // Once staff have changed tours or dates, reloading would wipe their work.
  const [d] = await tx.select({ n: sql<number>`count(*)::int` }).from(s.departure);
  const edits = await tx.$count(s.audit, notInArray(s.audit.area, ["enquiries", "staff"]));
  if ((d!.n || edits) && !process.argv.includes("--replace")) throw new Error("Staff have changed content or added departures. Run with --replace to reload the content and lose their changes.");
  await tx.execute(sql`truncate tour, departure, tour_redirect, offer, hotel, gallery_album, branch, testimonial restart identity cascade`);
  const ids = new Map<string, number>();
  for (const t of site.tours) {
    const hub = findPlace(t.hub);
    if (!hub) throw new Error(`Unknown place: ${t.hub}`);
    const [row] = await tx.insert(s.tour).values({
      slug: t.slug, title: t.title, region: t.region, mode: t.mode, days: t.days, nights: t.nights,
      stops: t.route.map((name) => { const p = findPlace(name); return { name, lat: p?.lat ?? null, lng: p?.lng ?? null }; }),
      hub: hub.name, itinerary: t.itinerary, included: t.included, excluded: t.excluded, categories: t.categories,
      terms: t.terms, groupPrices: t.groupPrices, listPaise: t.listPaise, salePaise: t.salePaise, image: photoFor(t.slug)?.file ?? t.image, featured: FEATURED.includes(t.slug) ? FEATURED.indexOf(t.slug) : null, status: "published",
    }).returning({ id: s.tour.id });
    ids.set(t.slug, row!.id);
  }
  await tx.insert(s.tourRedirect).values(Object.entries(site.redirects).map(([oldSlug, slug]) => ({ oldSlug, tourId: ids.get(slug)! })));
  await tx.insert(s.offer).values({
    slug: "puja-specials", title: "Puja specials", summary: "Group tours we run around the Durga Puja holidays, at reduced prices. Ask us for the next Puja dates.",
    tourSlugs: site.tours.filter((t) => t.categories.includes("durga-puja-offer")).map((t) => t.slug),
  });
  await tx.insert(s.hotel).values(site.hotels.map((h) => ({ ...h, slug: slugify(h.name) })));
  await tx.insert(s.galleryAlbum).values(site.albums.map((a) => {
    const title = a.title.replace("Tourist meet Asansol 2024", "Tourist meet, Asansol, 2024").replace("Celebration of Completed 5 Years on 2022", "Celebrating five years, 2022").replace("july", "July").replace("Inauguration of", "Opening of the").replace(" Office", " office").replace(" on ", ", ").replace("03 July", "3 July");
    return { title, slug: slugify(title), images: a.images };
  }));
  await tx.insert(s.branch).values(branches.map((b, sort) => ({ ...b, slug: slugify(b.name), sort })));
  await tx.insert(s.testimonial).values(testimonials.map((text, sort) => ({ text, lang: "bn-Latn", sort })));
});
for (const [name, t] of Object.entries({ tours: s.tour, redirects: s.tourRedirect, hotels: s.hotel, albums: s.galleryAlbum, branches: s.branch, enquiries: s.enquiry }))
  console.log(name, await db.$count(t));
await db.$client.end();
