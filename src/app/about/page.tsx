import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { TeamChart } from "@/components/about/team-chart";
import { Onward } from "@/components/shell/onward";
import { Prints } from "@/components/shell/exhibits";
import { PageHead } from "@/components/shell/page-head";
import { ArrowUpRight, Check, Plane } from "@/components/shell/icons";
import { plural } from "@/lib/format";
import { getBranches, getCategories, getTours } from "@/lib/queries";
import { toursPage } from "@/lib/search";
import { TINTS, kindTint, tint } from "@/lib/tints";

export const revalidate = 300;
export const metadata: Metadata = { title: "About us", description: "Group tours since 2017. Who runs Trip Quickly, how our group tours work, what the price covers, and how we grew from West Bengal to Bangladesh.", alternates: { canonical: "/about" } };

/** The company's own figures, as published on tripquickly.in. */
const FIGURES = [["300+", "tours completed"], ["5,000+", "happy travellers"], ["100+", "places visited"], ["50+", "people on the team"]] as const;
/** Dates are from the captions of the company's own photo albums. */
const STORY = [
  { year: "2022", text: "We turned five, and opened three new offices in one year.", events: [
    { when: "21 March", what: "Asansol office opens", photo: "gallery/inau-asansol-office-02" }, { when: "3 July", what: "Rampurhat office opens", photo: "gallery/inau-rampurhat-office-01" },
    { when: "26 November", what: "Basirhat office opens", photo: "gallery/inau-basirhat-office-01" }, { when: "During the year", what: "Five years of Trip Quickly", photo: "gallery/cele-5y-rmg-office-01" }] },
  { year: "2023", text: "Our first office outside India.", events: [{ when: "26 April", what: "Bangladesh office opens", photo: "gallery/inau-bangladesh-office-01" }] },
  { year: "2024", text: "Two more offices, and a day to meet our travellers.", events: [
    { when: "11 February", what: "Behala office opens", photo: "gallery/inau-behala-office-01" }, { when: "10 April", what: "Ranaghat office opens", photo: "gallery/inau-ranaghat-office-01" },
    { when: "During the year", what: "Tourist meet in Asansol", photo: "gallery/asansole-meet-04" }] },
  { year: "2025", text: "A helping hand at home, and Puja trips abroad.", events: [
    { when: "15 August", what: "Mayer Sebashram begins, caring for mothers over 60", photo: "story/mayer-sebashram-2025" },
    { when: "October", what: "28 travellers land in Phuket", photo: "story/phuket-group-2025" }] },
  { year: "2026", text: "Nine years old, and still taking off.", events: [
    { when: "August", what: "Art and Photography Festival for our 9th birthday", photo: "story/art-festival-2026" },
    { when: "November", what: "35 travellers fly to Dubai", photo: "story/dubai-group-2026" }] },
] as const;
/** Newest first, because the path climbs the page: 2022 at the bottom, this year at the top. */
const CLIMB = STORY.map((y) => ({ ...y, events: [...y.events].reverse() })).reverse();
const YEAR_TINTS = ["sky", "pink", "teal", "violet", "marigold"] as const;
const STEPS = [
  ["Pick a tour", "Every tour page shows the route, the plan for each day, the meals and the price before you talk to us."],
  ["Ask us anything", "Message us on WhatsApp, call, or walk into your nearest office. Tell us who is travelling and when."],
  ["Pay in parts", "On most tours you pay 25% when you book and the rest in three more parts before you leave."],
  ["Travel with the group", "Hotels, meals and sightseeing are arranged. You join the group and enjoy the trip."],
] as const;
const COVERED = ["Hotel stay for the whole tour", "Breakfast and dinner, and lunch on most tours", "Sightseeing by car or traveller", "Pick-up and drop at the station or airport, on most tours"];
const EXTRA = ["Flights, and AC train tickets", "Entry fees, on most tours", "Food on the train", "Visas for trips abroad", "Optional activities such as scuba diving or a cruise party"];
const TEAM = [["Supriyo Das", "CEO and Managing Director", "supriyo-das"], ["Satya Ranjan Das", "Director", "satya-ranjan-das"], ["Sanu Lal", "Corporate Office Manager", "sanu-lal"], ["Gour Das", "Digital Marketing Director", "gour-das"]] as const;

export default async function About() {
  const [branches, tours, kinds] = await Promise.all([getBranches(), getTours(), getCategories()]);
  const home = tours.filter((t) => t.region === "national").length, byTrain = tours.filter((t) => t.mode === "train").length;
  const trips = Object.entries(kinds).map(([slug, name]) => ({ slug, name, count: tours.filter((t) => t.categories.includes(slug)).length })).filter((k) => k.count > 0);
  return (
    <>
      <PageHead photo="varanasi-0.jpg" title="About us" aside={<Prints photos={[{ src: "/media/gallery/asansole-meet-03.jpg", caption: "Tourist meet, Asansol, 2024" }, { src: "/media/gallery/cele-5y-rmg-office-03.jpg", caption: "Five years of trips, 2022" }]} />}>
        <p className="display mb-3 text-3xl text-marigold md:text-4xl">Since 2017</p>
        <p>We plan and run group tours from Kolkata, with offices across West Bengal and one in Bangladesh.</p>
      </PageHead>
      <main id="main" className="wrap space-y-20 py-14 md:space-y-28">
        <section aria-labelledby="who" className="grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
          <div>
            <h2 id="who" className="display text-4xl md:text-5xl">A tour company you can walk into</h2>
            <div className="mt-5 max-w-prose space-y-4 text-lg leading-relaxed text-haze">
              <p>Trip Quickly is a group tour company from West Bengal, running trips since 2017. Our head office is in Dumdum, Kolkata, and our corporate office is in Raghunathganj, Murshidabad.</p>
              {tours.length > 0 && <p>We run {plural(tours.length, "tour")} today: {home} across India and {tours.length - home} abroad.{byTrain > 0 && ` On ${byTrain} of them the train from Kolkata is part of the price. On the others you join the group where the tour starts.`}</p>}
              <p>You can plan everything on WhatsApp. If you would rather sit down with someone first, visit any of our {branches.length} offices.</p>
            </div>
          </div>
          <dl className="grid grid-cols-2 content-center gap-x-8 gap-y-7">
            {FIGURES.map(([n, what]) => <div key={what} className="flex flex-col-reverse justify-end border-t border-line pt-4"><dt className="text-haze">{what}</dt><dd className="display text-5xl md:text-6xl">{n}</dd></div>)}
          </dl>
        </section>

        <section aria-labelledby="story">
          <h2 id="story" className="display text-4xl md:text-5xl">How we grew</h2>
          <div className="timeline mt-6 max-w-4xl md:mx-auto">
            <span aria-hidden="true" className="timeline-end grid size-9 place-items-center rounded-full bg-coral text-ink shadow-lg"><Plane className="size-5 -rotate-90" /></span>
            <ol reversed>
              {CLIMB.map((y, n) => {
                const before = CLIMB.slice(0, n).reduce((sum, x) => sum + x.events.length, 0);
                return (
                  <li key={y.year} style={tint(YEAR_TINTS[n]!)} className="pb-5">
                    <div className="timeline-year" data-side={before % 2 ? "left" : "right"}>
                      <h3 className="display rounded-full bg-(--tint) px-3.5 py-1 text-xl text-ink">{y.year}</h3>
                      <p className="text-sm leading-snug text-haze md:text-base">{y.text}</p>
                    </div>
                    <ol reversed>
                      {y.events.map((e, i) => (
                        <li key={e.what} className="timeline-event" data-side={(before + i) % 2 ? "right" : "left"}>
                          <div className="flex items-center gap-3 rounded-xl border border-line bg-abyss p-2 pr-3 shadow-sm">
                            <Image src={`/media/${e.photo}.jpg`} alt="" width={500} height={375} sizes="6rem" className="aspect-[4/3] w-20 shrink-0 rounded-lg object-cover md:w-24" />
                            <div className="min-w-0"><p className="text-sm leading-tight text-haze">{e.when}</p><p className="mt-0.5 leading-snug font-semibold text-balance">{e.what}</p></div>
                          </div>
                        </li>
                      ))}
                    </ol>
                  </li>
                );
              })}
            </ol>
            <span aria-hidden="true" className="timeline-start" />
          </div>
          <p className="mt-6 md:text-center"><Link href="/gallery" className="btn btn-line">See all the photos<ArrowUpRight /></Link></p>
        </section>

        <section aria-labelledby="how">
          <h2 id="how" className="display text-4xl md:text-5xl">How a trip with us works</h2>
          <ol className="mt-8 grid gap-x-8 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(([title, text], i) => (
              <li key={title} style={tint(TINTS[i]!)}>
                <span aria-hidden="true" className="display grid size-14 place-items-center rounded-[0.5rem_1.5rem_0.5rem_0.5rem] bg-(--tint) text-3xl text-ink">{i + 1}</span>
                <h3 className="display mt-4 text-2xl">{title}</h3><p className="mt-1.5 text-haze">{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="price" style={tint("teal")} className="bento rounded-3xl p-7 md:p-10">
          <h2 id="price" className="display text-4xl">What the price covers</h2>
          <div className="mt-6 grid gap-8 md:grid-cols-2">
            <div><h3 className="text-lg font-semibold">Usually included</h3><ul className="mt-3 space-y-2.5">{COVERED.map((x) => <li key={x} className="flex gap-3"><Check className="mt-1 shrink-0 text-ion" />{x}</li>)}</ul></div>
            <div><h3 className="text-lg font-semibold">Usually extra</h3><ul className="mt-3 list-disc space-y-2.5 pl-5 text-haze">{EXTRA.map((x) => <li key={x}>{x}</li>)}</ul></div>
          </div>
          <p className="mt-7 max-w-prose text-haze">This differs from tour to tour. Each tour page has its own full list, so check there before you book.</p>
        </section>

        {trips.length > 0 && (
          <section aria-labelledby="kinds">
            <h2 id="kinds" className="display text-4xl md:text-5xl">Trips for different people</h2>
            <p className="mt-3 max-w-prose text-haze">Families, couples, pilgrims and trekkers want different things from a holiday. Start with the kind you like.</p>
            <ul className="mt-6 flex flex-wrap gap-2.5 xl:gap-2">
              {trips.map((k) => <li key={k.slug} className="xl:grow"><Link href={toursPage(tours, { category: k.slug }, kinds)} style={tint(kindTint(k.slug))} className="flex items-baseline justify-center gap-1.5 rounded-full bg-(--tint) px-4 py-2.5 font-semibold whitespace-nowrap text-ink xl:px-3 xl:text-[0.9375rem] min-[88rem]:text-base transition-transform hover:-translate-y-0.5">{k.name}<span className="text-sm font-medium tabular-nums">{k.count}<span className="sr-only"> {k.count === 1 ? "tour" : "tours"}</span></span></Link></li>)}
            </ul>
          </section>
        )}

        <div className="grid gap-6 md:grid-cols-2">
          <section style={tint("sky")} className="bento rounded-3xl p-7">
            <h2 className="display text-3xl">Our mission</h2>
            <p className="mt-4 max-w-prose text-haze">To give every traveller excellent, personal service, using our local knowledge, on trips that are socially and environmentally friendly. Every traveller is different, so we shape each trip around you, whether that is a family holiday, a romantic getaway, an adventure or a quiet retreat.</p>
          </section>
          <section style={tint("violet")} className="bento rounded-3xl p-7">
            <h2 className="display text-3xl">Our vision</h2>
            <p className="mt-4 max-w-prose text-haze">To give people travel memories that last a lifetime. By 2030 we want to be known across India and abroad for excellent service and responsible travel.</p>
          </section>
        </div>

        <section aria-labelledby="team">
          <h2 id="team" className="display text-4xl md:text-5xl">Who runs Trip Quickly</h2>
          <TeamChart team={TEAM} branches={branches} />
        </section>
      </main>
      <Onward href="/domestic" title="See where we go" text="Mountains, temples and beaches across India." photo="munnar-2.jpg" />
    </>
  );
}
