import { priceBasis } from "@/components/tour/price";
import { AREAS } from "./areas";
import { plural, rupees } from "./format";
import { findPlace } from "./places";
import { BUDGETS, LENGTHS, norm, type TourCard, toursPage } from "./search";
import { showPhone, SITE, tel, whatsapp } from "./site";
import { TERMS } from "./terms";
import { tourKind, type Tint } from "./tints";

/** What the chat window sends and shows. Keep this shape when a real AI service answers instead of `answer` below. */
export type ChatMessage = { role: "user" | "bot"; text: string };
export type ChatTour = { slug: string; title: string; image: string | null; length: string; price: string; basis: string; kind: string; tint: Tint };
export type ChatLink = { label: string; href: string; as: "page" | "call" | "whatsapp" };
export type ChatReply = { text: string; tours?: ChatTour[]; links?: ChatLink[]; /** Ready-made answers to tap. */ chips?: string[] };
export type ChatFacts = {
  tours: TourCard[];
  branches: { name: string; address: string; phones: { number: string }[] }[];
  hotels: { city: string; salePaise: number }[];
  /** The gift running now, if there is one. */ gift?: { title: string; name: string; rule: string; left: number | null };
};

export const STARTERS = ["Mountains", "Beaches", "Temples", "Surprise me"] as const;
const QUESTIONS = ["How do I pay?", "What is included?", "Find a branch"];
const SHOWN = 6;

const page = (label: string, href: string): ChatLink => ({ label, href, as: "page" });
const ask = (text = "Hello Trip Quickly, I want to plan a trip."): ChatLink => ({ label: "WhatsApp us", href: whatsapp(text), as: "whatsapp" });
const call = (number: string = SITE.phone): ChatLink => ({ label: showPhone(number), href: tel(number), as: "call" });

// ---- What the visitor wants ----

type Wish = { places: string[]; kind?: string; side?: TourCard["region"]; budget?: number; days?: readonly [number, number] };
const KINDS: [slug: string, name: string, words: RegExp][] = [
  ["hill-station", "mountain", /\b(mountains?|hills?|snow|pahar|himalayas?)\b/], ["batch", "beach", /\b(beach(es)?|sea|ocean|islands?|samudra)\b/],
  ["pilgrimage", "temple", /\b(temples?|pilgrim(age)?s?|darshan|tirtha|mandir)\b/], ["honeymoon", "honeymoon", /\b(honeymoon|couples?|romantic|wedding)\b/],
  ["trekking", "trekking", /\b(trek(king|s)?|hik(e|ing))\b/], ["desert", "desert", /\b(desert|camels?)\b/], ["offbeat", "offbeat", /\b(offbeat|quiet|hidden)\b/],
];
/** Towns where trips only begin, and names that are also everyday words. */
const NOT_A_WISH = new Set(["kolkata", "calcutta", "sealdah", "new jalpaiguri", "njp", "siliguri", "male", "chicken", "beach house"]);

function placesOf(t: TourCard) {
  const names = [t.title, ...t.title.split(/[&,]/), t.hub, ...t.stops].flatMap((n) => [n, ...(findPlace(n.trim())?.aliases ?? [])]);
  const area = AREAS.flatMap((a) => (a.side === t.region ? a.words : [])).filter((w) => ` ${norm(t.title)} `.includes(` ${w} `));
  return new Set([...names.map(norm), ...names.map((n) => norm(n).replace(/ (valley|lake|island|pass|beach|temple|falls)$/, "")), ...area].filter((n) => n.length > 2 && !NOT_A_WISH.has(n)));
}
/** How many letters differ, for spelling slips such as "kasmir". */
function slips(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) row = row.reduce<number[]>((next, up, j) => [...next, j ? Math.min(up + 1, next[j - 1]! + 1, row[j - 1]! + Number(a[i - 1] !== b[j - 1])) : i], []);
  return row[b.length]!;
}

function read(message: string, tours: TourCard[], guess: boolean): Wish {
  const text = norm(message), names = new Set(tours.flatMap((t) => [...placesOf(t)]));
  let places = [...names].filter((n) => ` ${text} `.includes(` ${n} `));
  if (!places.length && guess) places = [...names].filter((n) => n.length > 5 && !n.includes(" ") && text.split(" ").some((w) => w.length > 5 && slips(w, n) <= (n.length > 8 ? 2 : 1)));
  // "Leh Ladakh" should not also bring in every tour that passes through Leh.
  places = places.filter((n) => !places.some((o) => o !== n && ` ${o} `.includes(` ${n} `)));

  const money = message.toLowerCase().replace(/(\d),(?=\d)/g, "$1").matchAll(/(over |above |more than )?(₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*(k\b|thousand|hazar|lakhs?)?/g);
  const budget = [...money].flatMap(([, over, sign, n, unit]) => {
    const sum = Number(n) * (!unit ? 1 : unit.startsWith("lakh") ? 100_000 : 1000), year = !sign && !unit && sum > 2000 && sum < 2100;
    return !over && !year && sum >= 1000 && sum < 10_000_000 ? [sum] : [];
  })[0];
  const [, a, b, unit, more] = text.match(/\b(\d{1,2})(?: (?:to )?(\d{1,2}))? (days?|din|nights?)( or more)?/) ?? [], n = a ? Number(a) + (unit!.startsWith("night") ? 1 : 0) : 0;
  const days: Wish["days"] = /\b(weekend|short trips?)\b/.test(text) ? [1, 4] : !n ? undefined : more ? [n, 99] : b ? [n, Number(b)] : /\b(up to|under|within|max) \d/.test(text) ? [1, n] : [n - 1, n + 1];
  return {
    places, budget, days, kind: KINDS.find(([, , words]) => words.test(text))?.[0],
    side: /\b(abroad|international|foreign|outside india)\b/.test(text) ? "international" : /\b(domestic|in india|within india)\b/.test(text) ? "national" : undefined,
  };
}
const isEmpty = (w: Wish) => !w.places.length && !w.kind && !w.side && !w.budget && !w.days;
/** A new wish on top of older ones: "beaches", then "under 20,000". A new place starts the search afresh. */
const add = (old: Wish, w: Wish): Wish => ({
  places: w.places.length ? w.places : old.places, kind: w.kind ?? (w.places.length ? undefined : old.kind), side: w.side ?? (w.places.length ? undefined : old.side),
  budget: w.budget ?? old.budget, days: w.days ?? old.days,
});
function find(tours: TourCard[], w: Wish) {
  const titled = (t: TourCard) => w.places.some((p) => ` ${norm(t.title)} `.includes(` ${p} `));
  return tours.filter((t) =>
    (!w.places.length || w.places.some((p) => placesOf(t).has(p))) && (!w.kind || t.categories.includes(w.kind)) && (!w.side || t.region === w.side) &&
    (!w.budget || t.salePaise <= w.budget * 100) && (!w.days || (t.days >= w.days[0] && t.days <= w.days[1])))
    .sort((a, b) => Number(titled(b)) - Number(titled(a)) || (a.featured ?? 999) - (b.featured ?? 999) || a.salePaise - b.salePaise);
}

// ---- What Tuki says ----

const card = (t: TourCard): ChatTour => ({ slug: t.slug, title: t.title, image: t.image, length: plural(t.days, "day"), price: rupees(t.salePaise), basis: priceBasis(t), kind: tourKind(t).name, tint: tourKind(t).tint });
const title = (s: string) => s.replace(/\b[a-z]/g, (c) => c.toUpperCase());
function describe(n: number, w: Wish) {
  const what = [w.side === "international" ? "international" : w.side === "national" ? "domestic" : "", KINDS.find(([k]) => k === w.kind)?.[1] ?? "", n === 1 ? "tour" : "tours"].filter(Boolean).join(" ");
  const length = !w.days ? "" : w.days[1] === 99 ? ` of ${w.days[0]} days or more` : w.days[0] <= 1 ? ` of up to ${w.days[1]} days` : ` of ${w.days[0]} to ${w.days[1]} days`;
  return `${n} ${what}${w.places.length ? ` for ${w.places.slice(0, 2).map(title).join(" and ")}` : ""}${length}${w.budget ? ` under ${rupees(w.budget * 100)}` : ""}`;
}
/** Domestic or International with the same wish, as far as the search there can hold it. */
function searchPage(tours: TourCard[], w: Wish) {
  const q = new URLSearchParams();
  if (w.places[0]) q.set("q", w.places[0]);
  if (w.kind) q.set("category", w.kind);
  if (w.side) q.set("region", w.side);
  if ((BUDGETS as readonly number[]).includes(w.budget ?? 0)) q.set("budget", String(w.budget));
  const length = Object.entries(LENGTHS).find(([, l]) => l[0] === w.days?.[0] && l[1] === w.days[1])?.[0];
  if (length) q.set("length", length);
  return toursPage(tours, Object.fromEntries(q));
}
function suggest(tours: TourCard[], all: Wish, latest: Wish): ChatReply {
  let wish = all, found = find(tours, wish), sorry = "";
  if (!found.length) { wish = latest; found = find(tours, wish); }
  if (!found.length) {
    sorry = `I have no tour that fits all of that (${describe(0, latest).replace(/^0 /, "")}). The closest are `;
    wish = { ...latest, budget: undefined, days: undefined }; found = find(tours, wish).sort((a, b) => a.salePaise - b.salePaise);
  }
  if (!found.length) return { text: "I have no tour like that yet. Our team may be able to plan one for you.", links: [ask(), call()], chips: [...STARTERS] };
  const cheapest = rupees(Math.min(...found.map((t) => t.salePaise)));
  // Only offer choices that lead somewhere.
  const works = (w: Partial<Wish>) => { const n = find(tours, { ...wish, ...w }).length; return n > 0 && n < found.length; };
  const money = wish.budget ? [] : BUDGETS.filter((budget) => works({ budget })).slice(0, 3).map((b) => `Under ${rupees(b * 100)}`);
  const time = wish.days ? [] : Object.values(LENGTHS).filter((l) => works({ days: [l[0], l[1]] })).map((l) => l[2]);
  const chips = money.length ? money : time;
  return {
    text: `${sorry ? `${sorry}these ${describe(found.length, wish)}` : `Here ${found.length === 1 ? "is" : "are"} ${describe(found.length, wish)}`}, from ${cheapest} per person.${money.length ? " What is your budget?" : time.length ? " How long do you want to be away?" : ""}`,
    tours: found.slice(0, SHOWN).map(card), chips: [...chips, "Start again"],
    links: found.length > SHOWN ? [page("See more tours", searchPage(tours, wish))] : undefined,
  };
}

const HELLO = "Hi, I'm Tuki, the Trip Quickly travel bot. Tell me a place, a budget or a mood, and I'll find you a tour.";
/** Fixed answers, tried in order. Those marked `tours` also show tours when the question names a place. */
const TOPICS: { when: RegExp; tours?: true; say: (f: ChatFacts) => ChatReply }[] = [
  { when: /\b(cancel(led|lation|ling)?|refunds?)\b/, say: () => ({ text: `On our standard terms: ${TERMS.standard.cancel.map((c) => `${c.when.toLowerCase()}, the fee is ${c.fee}`).join("; ")}. ${TERMS.standard.cancelNote} A few tours have their own terms, shown on the tour page.`, links: [page("Payment and cancellation", "/cancellation")] }) },
  { when: /\b(pay|payments?|paying|instal?lments?|emi|advance|deposit)\b/, say: () => ({ text: `On our standard terms you pay in ${TERMS.standard.payment.length} parts: ${TERMS.standard.payment.map((p) => `${p.pay} ${p.when.toLowerCase()}`).join(", ")}. A few tours have their own terms, shown on the tour page.`, links: [page("Payment and cancellation", "/cancellation")], chips: ["Can I cancel?", "Show me offers"] }) },
  { when: /\b(hotels?|rooms?|resorts?)\b/, say: (f) => (f.hotels.length ? { text: `Tours come with a hotel. We also have ${plural(f.hotels.length, "hotel")} in ${[...new Set(f.hotels.map((h) => h.city))].join(" and ")} you can ask for on their own, from ${rupees(Math.min(...f.hotels.map((h) => h.salePaise)))} a night plus tax.`, links: [page("See the hotels", "/hotels"), ask("Hello Trip Quickly, I want to check hotel rooms.")] } : { text: "Tours come with a hotel. For a room on its own, ask our team.", links: [ask("Hello Trip Quickly, I want to check hotel rooms.")] }) },
  { when: /\b(gifts?|trolley|suitcase|prizes?|rewards?|prime tourist|lucky draw)\b/, say: (f) => ({
    text: `${f.gift ? `${f.gift.title}: a free ${f.gift.name.toLowerCase()}. ${f.gift.rule}${f.gift.left === null ? "" : `, ${f.gift.left} left`}.` : "There is no gift offer running right now."} Prime Tourists get one international tour free after 10 tours with us.`,
    links: [page("See gifts and offers", "/offers"), ask("Hello Trip Quickly, I want to know about your gifts.")] }) },
  { when: /\b(offers?|discounts?|deals?|puja|sale)\b/, say: (f) => {
    const cut = f.tours.filter((t) => t.categories.includes("durga-puja-offer") && t.listPaise > t.salePaise).sort((a, b) => a.salePaise - b.salePaise);
    return cut.length ? { text: `${plural(cut.length, "tour")} have a reduced price in our Puja specials. The lower price is already on each tour, so there is no code to enter.`, tours: cut.slice(0, SHOWN).map(card), links: [page("See all offers", "/offers")] } : { text: "Any reduced prices are on the Offers page.", links: [page("See offers", "/offers")] };
  } },
  { when: /\b(branch(es)?|offices?|address(es)?|visit you|location)\b/, say: (f) => ({ text: `We have ${plural(f.branches.length, "office")}. Which one is near you?`, chips: f.branches.slice(0, 8).map((b) => b.name), links: [page("All branches", "/branches")] }) },
  { when: /\b(visas?|passports?)\b/, tours: true, say: () => ({ text: "Visas are usually extra on our international tours. What you need depends on the country, so please check with our team before you book.", links: [ask("Hello Trip Quickly, I have a question about visas."), call()] }) },
  { when: /\b(food|meals?|veg|vegetarian|breakfast|lunch|dinner|halal|jain)\b/, tours: true, say: () => ({ text: "Breakfast and dinner are usually included, and lunch on most tours. Food on the train is extra. For a special diet, please tell our team before you book.", links: [ask("Hello Trip Quickly, I have a question about food on a tour.")] }) },
  { when: /\b(includ(e|es|ed|ing)|inclusions?|covers?|extra)\b/, tours: true, say: () => ({ text: "Usually included: hotel, breakfast and dinner, sightseeing, and pick-up and drop. Usually extra: flights, AC train tickets, entry fees and food on the train. Each tour page has its own full list.", chips: ["How do I pay?", ...STARTERS.slice(0, 2)] }) },
  { when: /\b(flights?|trains?|starts?|starting|depart from)\b/, tours: true, say: (f) => ({ text: `${f.tours.filter((t) => t.mode === "train").length} of our tours include the train from Kolkata. On the others you join where the tour starts, and getting there is extra. Each tour page says which.`, links: [ask("Hello Trip Quickly, I have a question about travel to the start of a tour.")] }) },
  { when: /\b(dates?|when|departures?|available|availability|seats?)\b/, tours: true, say: () => ({ text: "Open dates are on each tour page. I can't see seats, so please confirm dates with our team.", links: [ask("Hello Trip Quickly, which dates are open?"), call()] }) },
  { when: /\b(book|booking|reserve)\b/, tours: true, say: () => ({ text: "I can't take bookings myself. Open a tour and press Book this tour. You log in, choose a date and send it, and our team confirms it. You can also message them.", links: [ask("Hello Trip Quickly, I want to book a tour."), call()], chips: ["How do I pay?"] }) },
  { when: /\b(child(ren)?|kids?|baby|senior|parents|elderly|wheelchair)\b/, tours: true, say: () => ({ text: "Prices and comfort for children and older travellers differ by tour. Tell our team the ages and they will advise you.", links: [ask("Hello Trip Quickly, I am travelling with family. Can you help me choose a tour?"), call()] }) },
  { when: /\b(human|person|someone|agent|call|phone|number|whatsapp|contact|talk|email)\b/, say: () => ({ text: "Of course. Message or call our team in Kolkata.", links: [ask(), call()] }) },
];
const SMALL_TALK: [RegExp, string][] = [
  [/\b(thanks?|thank you|dhonnobad|dhanyabad)\b/, "You're welcome. Is there anywhere else you'd like to look at?"], [/\b(bye|goodbye|tata)\b/, "Bye for now. Come back when you feel like a trip."],
  [/\b(who are you|your name|robot|bot|real)\b/, "I'm Tuki, a bot. My name is what Bengalis say when they play peekaboo. I know our tours, prices, terms and branches."],
  [/^(hi+|hello+|hey+|namaste|nomoskar|namaskar|good (morning|afternoon|evening))\b/, HELLO],
];

/**
 * Scripted answers, for now. They use the site's own tours, prices and terms, so nothing here is invented.
 * To use a real AI service, call it in src/app/api/chat/route.ts and return the same ChatReply shape.
 */
export function answer(messages: ChatMessage[], facts: ChatFacts, random = Math.random): ChatReply {
  const said = messages.filter((m) => m.role === "user").map((m) => m.text), last = said.at(-1) ?? "", text = norm(last), { tours } = facts;
  const isReset = (s: string) => /^(start again|start over|reset|menu)$/.test(norm(s));
  if (!text) return { text: HELLO, chips: [...STARTERS] };
  if (isReset(last)) return { text: "Fresh start. Where shall we go?", chips: [...STARTERS, "Trips abroad"] };
  if (/\b(surprise|random|anywhere)\b/.test(text) && tours.length) {
    const t = tours[Math.floor(random() * tours.length)]!;
    return { text: `How about ${t.title}? ${plural(t.days, "day")} from ${rupees(t.salePaise)}, ${priceBasis(t)}.`, tours: [card(t)], chips: ["Surprise me", ...STARTERS.slice(0, 3)] };
  }
  const branch = facts.branches.find((b) => norm(b.name.split(",")[0]!).split(" ").every((w) => ` ${text} `.includes(` ${w} `)));
  if (branch) return { text: `${branch.name}: ${branch.address}.`, links: [...branch.phones.slice(0, 2).map((p) => call(p.number)), page("All branches", "/branches")] };

  const topic = TOPICS.find((t) => t.when.test(text)), wish = read(last, tours, !topic);
  if (topic) {
    const reply = topic.say(facts), named = topic.tours && wish.places.length ? find(tours, wish) : [];
    return named.length ? { ...reply, tours: named.slice(0, SHOWN).map(card) } : { chips: QUESTIONS.filter((q) => norm(q) !== text), ...reply };
  }
  if (!isEmpty(wish)) {
    const since = said.slice(said.findLastIndex(isReset) + 1, -1);
    return suggest(tours, add(since.reduce<Wish>((w, s) => { const next = TOPICS.some((t) => t.when.test(norm(s))) ? null : read(s, tours, true); return next ? add(w, next) : w; }, { places: [] }), wish), wish);
  }
  const chat = SMALL_TALK.find(([when]) => when.test(text));
  if (chat) return { text: chat[1], chips: [...STARTERS] };
  if (/\b(tours?|trips?|holiday|travel|price|cost|how much|cheap(est)?|koto|dam)\b/.test(text)) return { text: "Happy to help. Which kind of trip do you like? You can also type a place or a budget.", chips: [...STARTERS.slice(0, 3), "Honeymoon", "Trips abroad"] };
  return { text: "I didn't catch that. I'm good with places, budgets and trip lengths, such as “Goa under 15,000”. Our team can help with anything else.", chips: [...STARTERS, ...QUESTIONS.slice(0, 1)], links: [ask()] };
}
