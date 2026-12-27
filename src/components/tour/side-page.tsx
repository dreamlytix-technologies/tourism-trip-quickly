import Link from "next/link";
import { byArea, type Side } from "@/lib/areas";
import { destinations } from "@/lib/destinations";
import { rupees } from "@/lib/format";
import { getCategories, getTours } from "@/lib/queries";
import { Onward } from "../shell/onward";
import { Strips } from "../shell/exhibits";
import { PageHead } from "../shell/page-head";
import { AreaTiles, AreaTours } from "./areas";
import { Finder } from "./finder";

const STRIPS = {
  national: [["ladakh-2.jpg", "Ladakh"], ["rajasthan-1.jpg", "Jaipur"], ["kerala-1.jpg", "Kerala"], ["andaman-1.jpg", "Andaman"]],
  international: [["nepal-0.jpg", "Nepal"], ["dubai-4.jpg", "Dubai"], ["paris-1.jpg", "Paris"], ["balicliff-1.jpg", "Bali"]],
} as const;
/** The Domestic and International pages: a search, regions, every tour in each, then all places with prices. */
export async function SidePage({ side, title, where, onward }: { side: Side; title: string; where: string; onward: React.ComponentProps<typeof Onward> }) {
  const [all, kinds] = await Promise.all([getTours(), getCategories()]), tours = all.filter((t) => t.region === side), groups = byArea(tours, side);
  const places = destinations(all, side).sort((a, b) => a.title.localeCompare(b.title));
  return (
    <>
      <PageHead title={title} backdrop={<Strips photos={[...STRIPS[side]]} />}>
        <p>{tours.length} group tours {where}{tours.length > 0 && <>, from {rupees(Math.min(...tours.map((t) => t.salePaise)))} per person</>}. Pick a region to jump to its tours.</p>
      </PageHead>
      <main id="main" className="wrap pt-8 pb-20">
        <Finder side={side} tours={all} kinds={kinds}>
          <AreaTiles groups={groups} label="Regions" />
          {groups.map((g) => <AreaTours key={g.area.slug} {...g} />)}
        </Finder>
        <section aria-labelledby="places" className="pt-16 md:pt-20">
          <h2 id="places" className="display text-4xl md:text-5xl">Every place, A to Z</h2>
          <p className="mt-2 text-haze">Lowest price per person.</p>
          <ul className="mt-6 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {places.map((d) => (
              <li key={d.title}>
                <Link href={d.href} className="group flex items-baseline justify-between gap-4 border-b border-line py-3">
                  <span className="font-medium transition-colors group-hover:text-ion">{d.title}</span>
                  <span className="shrink-0 text-haze tabular-nums">{rupees(d.fromPaise)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <Onward {...onward} />
    </>
  );
}
