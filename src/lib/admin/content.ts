import { asc, eq, getTableColumns, inArray, sql, type SQL } from "drizzle-orm";
import type { PgColumn, PgTable } from "drizzle-orm/pg-core";
import { z } from "zod";
import * as s from "@/db/schema";
import { longDate, todayInIndia } from "@/lib/dates";
import { plural, rupees, slugify } from "@/lib/format";
import { CATEGORIES } from "@/lib/search";
import { changed, record } from "./audit";
import { fromPaise, line, lines, maybeDate, maybeMoney, maybeWhole, money, optional, phones, picture, whole } from "./fields";
import { isAdmin, Refused, type Db, type Person } from "./types";
import { syncWinners } from "./winners";

/** Simple content: each kind is described here once, and one list page, one form and one save serve them all. */
export type Field = {
  name: string; label: string; kind: "text" | "long" | "lines" | "date" | "number" | "money" | "choice" | "photos" | "phones" | "tours";
  rule: z.ZodType; hint?: string; choices?: [string, string][]; optional?: boolean; wide?: boolean; start?: string;
};
export type Row = Record<string, unknown>;
type Kind = {
  one: string; many: string; about: string; page: string; table: PgTable; order: SQL[]; fields: Field[];
  title: (r: Row) => string; note: (r: Row) => string;
  /** The field a new item's web name comes from. */
  slugFrom?: string; /** Fills in what was left empty, before the check. */ fill?: (r: Row) => Row; check?: (r: Row) => Record<string, string> | null;
};
const short = (t: unknown, n = 90) => { const v = String(t ?? ""); return v.length > n ? `${v.slice(0, n).trimEnd()}…` : v; };
const pictures = z.array(picture).max(60, "Use 60 photos or fewer.");
const position: Field = { name: "sort", label: "Position", kind: "number", rule: whole(0, 9999), hint: "lower numbers come first", start: "100" };

const make = {
  offers: {
    one: "offer", many: "Offers", about: "Promotions and gifts, shown on the home page, the Offers page and each tour in them. The discount itself is each tour's selling price.", page: "/offers", table: s.offer, order: [asc(s.offer.id)], slugFrom: "title",
    title: (r) => String(r.title), note: (r) => `${plural((r.tourSlugs as string[]).length, "tour")}${r.gift ? `, gift: ${r.gift}` : ""}${r.drawPrize ? ", lucky draw" : ""}${r.endsOn ? `, ends ${longDate(String(r.endsOn))}` : ""}`,
    // Without a first day, every booking ever made would win.
    fill: (r) => ((r.gift || r.drawPrize) && !r.startsOn ? { ...r, startsOn: todayInIndia() } : r),
    check: (r): Record<string, string> | null => (r.startsOn && r.endsOn && String(r.endsOn) < String(r.startsOn) ? { endsOn: "The end cannot be before the start." }
      : !r.gift && (r.giftPlaces || r.giftGiven || r.giftMinPaise) ? { gift: "Say what the gift is, or empty the gift boxes below." }
      : r.giftPlaces && Number(r.giftGiven) > Number(r.giftPlaces) ? { giftGiven: "This is more than the number of gifts." }
      : r.drawPlaces && !r.drawPrize ? { drawPrize: "Say what they win, or empty the next box." }
      : r.drawPrize && !r.drawPlaces ? { drawPlaces: "Say how many people win." } : null),
    fields: [
      { name: "title", label: "Title", kind: "text", rule: line(80), wide: true },
      { name: "summary", label: "Description", kind: "long", rule: line(600), wide: true },
      { name: "startsOn", label: "First day", kind: "date", rule: maybeDate, optional: true, hint: "empty means now" },
      { name: "endsOn", label: "Last day", kind: "date", rule: maybeDate, optional: true, hint: "empty means no end" },
      { name: "gift", label: "Gift with a booking", kind: "text", rule: optional(40), optional: true, hint: "for example Trolley bag" },
      { name: "giftPlaces", label: "Only for the first", kind: "number", rule: maybeWhole(1, 9999), optional: true, hint: "confirmed bookings; empty means every booking" },
      { name: "giftMinPaise", label: "Smallest booking, ₹", kind: "money", rule: maybeMoney, optional: true, hint: "for the whole group" },
      { name: "giftGiven", label: "Given to people not on the Winners page", kind: "number", rule: z.preprocess((v) => v || "0", whole(0, 9999)), start: "0", hint: "usually 0" },
      { name: "drawPrize", label: "Lucky draw prize", kind: "text", rule: optional(80), optional: true, hint: "on the website, only winners see it" },
      { name: "drawPlaces", label: "People who win the draw", kind: "number", rule: maybeWhole(1, 99), optional: true },
      { name: "tourSlugs", label: "Tours in this offer", kind: "tours", rule: z.array(z.string().max(120)).min(1, "Choose at least one tour."), wide: true },
    ],
  },
  hotels: {
    one: "hotel", many: "Hotels", about: "Shown once an admin has set the nightly rate.", page: "/hotels", table: s.hotel, order: [asc(s.hotel.city), asc(s.hotel.name)], slugFrom: "name",
    title: (r) => String(r.name), note: (r) => `${r.city}, ${r.salePaise ? `${rupees(Number(r.salePaise))} a night` : "no rate yet, so not on the site"}`,
    check: (r) => (Number(r.listPaise) < Number(r.salePaise) ? { listPaise: "The usual rate cannot be lower than the selling rate." } : null),
    fields: [
      { name: "name", label: "Hotel name", kind: "text", rule: line(80) }, { name: "city", label: "City", kind: "text", rule: line(60) },
      { name: "area", label: "Area", kind: "text", rule: line(80) }, { name: "room", label: "Room type", kind: "text", rule: line(60) },
      { name: "stars", label: "Stars", kind: "choice", rule: whole(1, 5), choices: ["1", "2", "3", "4", "5"].map((n) => [n, n]), start: "3" },
      { name: "services", label: "Services", kind: "lines", rule: lines(20), hint: "one on each line", optional: true },
      { name: "listPaise", label: "Usual rate a night, ₹", kind: "money", rule: money }, { name: "salePaise", label: "Selling rate a night, ₹", kind: "money", rule: money }, { name: "taxPaise", label: "Tax, ₹", kind: "money", rule: money },
      { name: "images", label: "Photos", kind: "photos", rule: pictures, wide: true, hint: "the first one is shown" },
    ],
  },
  gallery: {
    one: "album", many: "Gallery", about: "Photo albums on the Gallery page.", page: "/gallery", table: s.galleryAlbum, order: [asc(s.galleryAlbum.id)], slugFrom: "title",
    title: (r) => String(r.title), note: (r) => plural((r.images as string[]).length, "photo"),
    fields: [{ name: "title", label: "Album name", kind: "text", rule: line(100), wide: true }, { name: "images", label: "Photos", kind: "photos", rule: pictures.min(1, "Add at least one photo."), wide: true }],
  },
  branches: {
    one: "branch", many: "Branches", about: "Offices on the Branches page and in the enquiry form on tour pages.", page: "/branches", table: s.branch, order: [asc(s.branch.sort)], slugFrom: "name",
    title: (r) => String(r.name), note: (r) => short(r.address),
    fields: [
      { name: "name", label: "Branch name", kind: "text", rule: line(60) },
      { name: "kind", label: "Type", kind: "choice", rule: z.enum(["head", "corporate", "branch", "international"], "Choose one."), choices: [["head", "Head office"], ["corporate", "Corporate office"], ["branch", "Branch"], ["international", "Outside India"]], start: "branch" },
      { name: "address", label: "Address", kind: "long", rule: line(300), wide: true },
      { name: "phones", label: "Phone numbers", kind: "phones", rule: phones.refine((p) => p.length, "Add at least one number."), hint: "one on each line; add a name after a comma if you like", wide: true }, position,
    ],
  },
  categories: {
    one: "kind of trip", many: "Kinds of trip", about: "Used to filter tours. The nine original ones can be renamed but not removed, because pages link to them.", page: "/domestic#find", table: s.category, order: [asc(s.category.sort), asc(s.category.name)], slugFrom: "name",
    title: (r) => String(r.name), note: (r) => (Object.hasOwn(CATEGORIES, String(r.slug)) ? "Original" : "Added by office staff"),
    fields: [{ name: "name", label: "Name", kind: "text", rule: line(40) }, position],
  },
} satisfies Record<string, Kind>;
export type ContentKey = keyof typeof make;
export const CONTENT: Record<ContentKey, Kind> = make;
export const isContent = (k: string): k is ContentKey => Object.hasOwn(CONTENT, k);

const columns = (k: Kind) => getTableColumns(k.table) as Record<string, PgColumn>;
/** Categories are known by their web name; everything else by number. */
const keyOf = (k: Kind) => columns(k).id ?? columns(k).slug!;
const typedKey = (k: Kind, id: string) => (columns(k).id ? (/^\d{1,9}$/.test(id) ? Number(id) : -1) : id);
export const idOf = (r: Row) => String(r.id ?? r.slug);

export const listContent = async (db: Db, key: ContentKey): Promise<Row[]> => db.select().from(CONTENT[key].table).orderBy(...CONTENT[key].order);
export const getContent = async (db: Db, key: ContentKey, id: string): Promise<Row | null> =>
  (await db.select().from(CONTENT[key].table).where(eq(keyOf(CONTENT[key]), typedKey(CONTENT[key], id))))[0] ?? null;

/** What a form field starts with. */
export function startValue(f: Field, row: Row | null): string | string[] {
  const v = row?.[f.name];
  if (f.kind === "photos" || f.kind === "tours") return (v as string[]) ?? [];
  if (v == null) return f.start ?? "";
  if (f.kind === "money") return fromPaise(v as number);
  if (f.kind === "lines") return (v as string[]).join("\n");
  if (f.kind === "phones") return (v as { number: string; contact?: string }[]).map((p) => p.number + (p.contact ? `, ${p.contact}` : "")).join("\n");
  return String(v);
}

function read(k: Kind, who: Person, form: FormData): Row {
  const fields = k.fields.filter((f) => f.kind !== "money" || isAdmin(who)); // Prices from anyone else are ignored.
  const raw = Object.fromEntries(fields.map((f) => [f.name, f.kind === "photos" || f.kind === "tours" ? form.getAll(f.name) : form.get(f.name) ?? undefined]));
  return z.object(Object.fromEntries(fields.map((f) => [f.name, f.rule]))).parse(raw);
}
const check = (k: Kind, row: Row) => { const bad = k.check?.(row); if (bad) throw new Refused("Check the marked fields.", bad); };
const moneyFields = (k: Kind) => k.fields.filter((f) => f.kind === "money").map((f) => f.name);

export async function saveContent(db: Db, who: Person, key: ContentKey, id: string | null, form: FormData): Promise<string> {
  const k = CONTENT[key], typed = read(k, who, form), input = k.fill?.(typed) ?? typed, values = (v: Row) => v as never;
  return db.transaction(async (tx) => {
    if (id !== null) {
      const [old] = (await tx.select().from(k.table).where(eq(keyOf(k), typedKey(k, id))).for("update")) as Row[];
      if (!old) throw new Refused(`This ${k.one} was removed by someone else.`);
      const row = { ...old, ...input }, diff = changed(old, input);
      check(k, row);
      if (!Object.keys(diff).length) return id;
      await tx.update(k.table).set(values(input)).where(eq(keyOf(k), typedKey(k, id)));
      const prices = Object.fromEntries(Object.entries(diff).filter(([n]) => moneyFields(k).includes(n)));
      await record(tx, who, Object.keys(prices).length ? "prices" : key, `Changed the ${k.one} ${k.title(row)}`, { link: `/admin/${key}/${id}`, changes: prices });
      if (key === "offers") await syncWinners(tx);
      return id;
    }
    const row: Row = { ...Object.fromEntries(moneyFields(k).filter((n) => columns(k)[n]!.notNull).map((n) => [n, 0])), ...input };
    check(k, row);
    const base = k.slugFrom ? slugify(String(row[k.slugFrom])) || k.one.replace(/\W/g, "-") : "";
    for (let n = 1; ; n++) {
      if (base) row.slug = n === 1 ? base : `${base}-${n}`;
      const [added] = (await tx.insert(k.table).values(values(row)).onConflictDoNothing().returning()) as Row[];
      if (!added) continue;
      await record(tx, who, key, `Added the ${k.one} ${k.title(added)}`, { link: `/admin/${key}/${idOf(added)}` });
      if (key === "offers") await syncWinners(tx);
      return idOf(added);
    }
  });
}

export const isBuiltIn = (key: ContentKey, id: string) => key === "categories" && Object.hasOwn(CATEGORIES, id);
export async function removeContent(db: Db, who: Person, key: ContentKey, id: string) {
  const k = CONTENT[key];
  if (isBuiltIn(key, id)) throw new Refused("Pages on the site link to this one, so it can be renamed but not removed.");
  await db.transaction(async (tx) => {
    if (key === "categories") {
      const used = await tx.$count(s.tour, sql`${s.tour.categories} @> ${JSON.stringify([id])}::jsonb`);
      if (used) throw new Refused(`${plural(used, "tour")} still ${used === 1 ? "uses" : "use"} this. Take it off ${used === 1 ? "that tour" : "those tours"} first.`);
    }
    if (key === "offers") {
      const won = await tx.$count(s.winner, inArray(s.winner.offerSlug, tx.select({ slug: s.offer.slug }).from(s.offer).where(eq(s.offer.id, typedKey(k, id) as number))));
      if (won) throw new Refused(`${plural(won, "person has", "people have")} won something in this offer, so it stays for your records. To end it, set its last day.`);
    }
    const [old] = (await tx.delete(k.table).where(eq(keyOf(k), typedKey(k, id))).returning()) as Row[];
    if (old) await record(tx, who, key, `Removed the ${k.one} ${k.title(old)}`);
  });
}
