// Reads the public pages of the old site once and writes content/site.json plus public/media.
// Pages are cached in .cache/site; delete that folder to fetch fresh copies.
import * as cheerio from "cheerio";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { cleanText } from "../src/lib/clean";
import { mergeTours, newSlug, type RawTour } from "../src/lib/merge";
import { findPlace } from "../src/lib/places";
import { TITLES } from "./titles";

const BASE = "https://tripquickly.in";
const CACHE = ".cache/site";
const MEDIA = "public/media";
const CATEGORIES = ["batch", "hill-station", "offbeat", "tracking", "honeymoon", "pilgrimage", "short-trip", "durga-puja-offer", "desert"];

async function get(url: string, binary = false): Promise<Buffer> {
  const file = path.join(CACHE, encodeURIComponent(url.replace(BASE, "")) || "home");
  if (existsSync(file)) return readFile(file);
  const res = await fetch(url, { headers: { "user-agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  const type = res.headers.get("content-type") ?? "";
  if (binary && !type.startsWith("image/")) throw new Error(`Not an image: ${url}`);
  const body = Buffer.from(await res.arrayBuffer());
  await writeFile(file, body);
  return body;
}
const page = async (p: string) => cheerio.load((await get(`${BASE}${p}`)).toString("utf8"));

async function pool<T, R>(items: T[], fn: (item: T) => Promise<R>, size = 6): Promise<R[]> {
  const out: R[] = [];
  let next = 0;
  await Promise.all(Array.from({ length: size }, async () => {
    while (next < items.length) { const i = next++; out[i] = await fn(items[i]!); }
  }));
  return out;
}

async function saveImage(url: string, folder: string): Promise<string> {
  const name = path.basename(new URL(url, BASE).pathname).toLowerCase().replace(/[^a-z0-9.-]/g, "-");
  await mkdir(path.join(MEDIA, folder), { recursive: true });
  await writeFile(path.join(MEDIA, folder, name), await get(new URL(url, BASE).href, true));
  return `/media/${folder}/${name}`;
}
// Group prices printed only on these tours' photos.
const PHOTO_PRICES: Record<string, [number, number][]> = {
  darjeeling: [[4, 6490], [6, 5690], [8, 4990]], lamahatta: [[4, 6490], [6, 5690], [8, 4990]], sittong: [[4, 6490], [6, 5690], [8, 4990]],
};
// Old offer stickers sit in the top right of these photos, so only the clean left part is kept.
const STICKERS: [RegExp, number][] = [
  [/^short-(?!ravangla)/, 226], [/^(andaman-puja-offer-thumb(-3)?|dubai-puja|goa-puja-offer-thumb-[23]|singapore-puja|thailand-puja)/, 248],
  [/^(ap-offer|kashmir-offer|kashmir-thumb-hmo|kerala-offer|ladhak-thumb|manali-offer|shillong-offer|thailand-thumb-hmo)/, 256],
];
async function savePhoto(url: string) {
  const web = await saveImage(url, "tours"), file = path.join("public", web), name = path.basename(web);
  const width = STICKERS.find(([re]) => re.test(name))?.[1];
  const src = await readFile(file);
  if (width) await writeFile(file, await sharp(src).extract({ left: 0, top: 0, width, height: 270 }).jpeg({ quality: 90 }).toBuffer());
  if (name.startsWith("short-ravangla")) {
    // Plain sky on the left is mirrored over the sticker, because the statue is in the centre.
    const sky = await sharp(await sharp(src).extract({ left: 0, top: 0, width: 130, height: 104 }).toBuffer()).flop().resize(182, 104, { fit: "fill" }).toBuffer();
    await writeFile(file, await sharp(src).composite([{ input: sky, left: 218, top: 0 }]).jpeg({ quality: 90 }).toBuffer());
  }
  return web;
}
const paise = (s: string) => Number(s.replace(/[^\d]/g, "")) * 100;
const slugOf = (href = "") => /\/tour\/([^/]+)/.exec(href)?.[1];

await mkdir(CACHE, { recursive: true });
const sitemap = (await get(`${BASE}/wp-sitemap-posts-tour-1.xml`)).toString();
const slugs = [...sitemap.matchAll(/<loc>[^<]*\/tour\/([^/<]+)/g)].map((m) => m[1]!);

const home = await page("/");
const homeCards = new Set<string>();
home(".tour-card-content a[href*='/tour/']").each((_, a) => { const s = slugOf(home(a).attr("href")); if (s) homeCards.add(s); });
const homeFooter = new Set<string>();
home("a[href^='/tour/']").each((_, a) => { const s = slugOf(home(a).attr("href")); if (s && !homeCards.has(s)) homeFooter.add(s); });

// Category pages tell us which tours belong where, and carry each tour's card photo.
const categories = new Map<string, string[]>();
const photos = new Map<string, string>();
const lists = await pool([...CATEGORIES.map((c) => `tour_category%5B%5D=${c}`), "type=international", "type=national"], async (q) => ({ q, $: await page(`/holiday/?${q}`) }));
const international = new Set<string>();
for (const { q, $ } of [{ q: "home", $: home }, ...lists]) {
  $(".tour-card-img").each((_, el) => {
    const card = $(el).parent();
    const slug = slugOf(card.find("a[href*='/tour/']").map((_, a) => $(a).attr("href")).get().find((h) => !h.includes("whatsapp") && !h.includes("wa.me")));
    const img = $(el).children("img").attr("src");
    if (!slug) return;
    if (img) photos.set(slug, img);
    if (q.startsWith("tour_category")) categories.set(slug, [...new Set([...(categories.get(slug) ?? []), q.split("=")[1]!])]);
    if (q === "type=international") international.add(slug);
  });
}

const raw: RawTour[] = await pool(slugs, async (oldSlug) => {
  const $ = await page(`/tour/${oldSlug}/`);
  const box = $(".tour-details-description");
  const text = (sel: string) => box.find(sel).first().children("li").map((_, li) => cleanText($(li).text())).get().filter(Boolean);
  const info = box.find(".short-info").first();
  const [, d, n] = /(\d+)\s*Days?\s*\/\s*(\d+)\s*Nights?/i.exec(info.text()) ?? [];
  const routeText = info.find("li").filter((_, li) => /rout-map-icon/.test($(li).html() ?? "")).first().text();
  const route = routeText.split(">").map((s) => s.trim()).filter(Boolean).map((s) => {
    const name = findPlace(s)?.name ?? cleanText(s);
    return name === "Coral Island" && oldSlug.startsWith("andaman") ? "Coral Island (Andaman)" : name;
  });
  const rupee = info.find("li").filter((_, li) => /rupe-icon/.test($(li).html() ?? "")).first();
  const sale = paise(rupee.find("strong").first().text()), list = paise(rupee.find("small,span,del").first().text());
  const policy = box.find(".tour-policy").text();
  const terms = /25% Amount/.test(policy) ? "standard" : /30 days before cancellation charge 10%/i.test(policy) ? "half-30" : /15 Days before Cancellation Charge 20%/i.test(policy) ? "half" : null;
  if (!terms && oldSlug !== "test") throw new Error(`Unknown payment terms: ${oldSlug}`);
  const written = [...policy.matchAll(/For (\d+) Person Group Rs\. (\d+)/g)].map((m) => [Number(m[1]), Number(m[2])] as [number, number]);
  const groupPrices = (written.length ? written : PHOTO_PRICES[oldSlug] ?? []).map(([people, rs]) => ({ people, paise: rs * 100 })).sort((a, b) => a.people - b.people);
  const included = text(".tour-in-list");
  const named = TITLES[oldSlug];
  if (!named) throw new Error(`No clean title for new page: ${oldSlug}`);
  if (!d || !n || !sale) throw new Error(`Could not read length or price: ${oldSlug} (${d}/${n}/${sale}) ${rupee.html()}`);
  return {
    oldSlug, order: slugs.indexOf(oldSlug), onHomeCard: homeCards.has(oldSlug), onHomeFooter: homeFooter.has(oldSlug),
    title: named[0], hub: named[1], region: international.has(oldSlug) ? "international" : "national",
    mode: included.some((i) => /^Train (Tickets?|Fare)/i.test(i)) ? "train" : "join",
    days: Number(d), nights: Number(n), route: route.length ? route : [named[1]],
    itinerary: text(".tour-plan").map((t, i) => {
      const m = /^Day\s*[-:]?\s*(\d+)\s*[:.-]*\s*/i.exec(t);
      return { day: m ? Number(m[1]) : i + 1, text: m ? t.slice(m[0].length) : t };
    }),
    included, excluded: text(".tour-ex-list"),
    categories: (categories.get(oldSlug) ?? []).map((c) => (c === "tracking" ? "trekking" : c)),
    terms: terms ?? "standard", groupPrices, listPaise: Math.max(list, sale), salePaise: sale, image: photos.get(oldSlug) ?? null,
  } satisfies RawTour;
});

const { kept, redirects, report } = mergeTours(raw);
await pool(kept, async (t) => { t.image = t.image ? await savePhoto(t.image) : null; });

const h = await page("/hotel/");
const hotels = await pool(h(".hotel-list > li").toArray(), async (li) => {
  const el = h(li), ps = el.find(".hotel-content-box-p1 > p");
  const at = (i: number, sel: string) => cleanText(ps.eq(i).find(sel).first().text());
  const price = ps.filter((_, p) => /rupe-icon/.test(h(p).html() ?? "")).first();
  const [sale, tax] = price.find("strong").text().split("+");
  return {
    name: cleanText(el.find("h2").text()).replace("IBNI GANI", "Ibni Gani"), stars: el.find(".hotel-name li").length,
    city: at(0, "span"), area: at(0, "small"), room: at(1, "span"),
    services: at(2, "small").split(",").map((s) => s.trim().replace("Wi Fi", "Wi-Fi")).filter(Boolean),
    listPaise: paise(price.children("span").text()), salePaise: paise(sale ?? ""), taxPaise: paise(tax ?? ""),
    images: await pool(el.find("a.zoom").map((_, a) => h(a).attr("href")).get(), (u) => saveImage(u, "hotels"), 3),
  };
});

const g = await page("/gallery/");
const albums = await pool(g(".gallery-image-slider").toArray(), async (li) => {
  const el = g(li);
  const urls = [...new Set(el.find("a").map((_, a) => g(a).attr("href")).get())].filter((u) => /\.jpe?g$/i.test(u));
  return { title: cleanText(el.text()), images: await pool(urls, (u) => saveImage(u, "gallery"), 3) };
}, 3);

const legal = Object.fromEntries(await pool(["privacy-policy", "terms-and-conditions"], async (slug) => {
  const $ = await page(`/${slug}/`);
  const blocks = $(".agent-achievement").first().find("h2,h3,h4,p,li").map((_, el) =>
    $(el).is("li") && $(el).find("p").length ? null : { tag: el.tagName, text: cleanText($(el).text()) },
  ).get().filter((b) => b.text);
  return [slug, blocks] as const;
}));

await writeFile("content/site.json", JSON.stringify({ tours: kept.map((t) => ({ slug: newSlug(t), ...t })), redirects, hotels, albums, legal }, null, 1));
await writeFile("content/merge-report.json", JSON.stringify(report, null, 1));
console.log({ pages: raw.length, tours: kept.length, merged: report.length, noPhoto: kept.filter((t) => !t.image).map((t) => t.oldSlug),
  noCategory: kept.filter((t) => !t.categories.length).map((t) => t.oldSlug), badDays: raw.filter((t) => t.itinerary.length !== t.days).map((t) => `${t.oldSlug} ${t.itinerary.length}/${t.days}`),
  unmapped: [...new Set(raw.flatMap((t) => t.route.filter((r) => !findPlace(r))))], hotels: hotels.length, albums: albums.map((a) => [a.title, a.images.length]), legal: Object.values(legal).map((b) => (b as unknown[]).length) });
