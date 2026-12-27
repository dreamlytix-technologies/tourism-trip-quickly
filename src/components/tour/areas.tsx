import Image from "next/image";
import type { Area } from "@/lib/areas";
import { plural, rupees } from "@/lib/format";
import type { TourCard as Tour } from "@/lib/search";
import { tint } from "@/lib/tints";
import { TourCard } from "./tour-card";

type Group = { area: Area; tours: Tour[] };
const low = (tours: Tour[]) => rupees(Math.min(...tours.map((t) => t.salePaise)));

/** Photo tiles that jump to each region further down the page. */
export function AreaTiles({ groups, label }: { groups: Group[]; label: string }) {
  const odd = groups.length % 2 === 1;
  return (
    <nav aria-label={label}>
      <ul className={`grid grid-cols-2 gap-3 md:gap-4 ${groups.length > 4 ? "lg:grid-cols-5" : "lg:grid-cols-4"}`}>
        {groups.map(({ area: a, tours }, i) => (
          <li key={a.slug} className={odd && i === 0 ? "col-span-2" : ""}>
            <a href={`#${a.slug}`} style={tint(a.tint)} className="night group relative isolate flex h-44 items-end overflow-hidden rounded-[0.75rem_2.5rem_0.75rem_0.75rem] md:h-56">
              <Image src={`/media/photos/${a.photo}`} alt="" fill sizes={odd && i === 0 ? "(min-width: 64rem) 34rem, 94vw" : "(min-width: 64rem) 21rem, 48vw"} className="-z-10 object-cover transition-[scale] duration-700 group-hover:scale-105" />
              <span aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-[#0c1033]/95 via-[#0c1033]/45 to-transparent" />
              <span className="w-full border-b-4 border-(--tint) px-4 pt-10 pb-3.5">
                <strong className="display block text-xl text-balance md:text-2xl">{a.name}</strong>
                <span className="mt-1.5 block text-sm leading-snug">{plural(tours.length, "tour")} from {low(tours)}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** One region and its tours. */
export function AreaTours({ area: a, tours }: Group) {
  const places = [...new Set(tours.map((t) => t.title))];
  return (
    <section id={a.slug} aria-labelledby={`${a.slug}-name`} style={tint(a.tint)} className="pt-16 md:pt-20">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-x-8 gap-y-4 border-t-4 border-(--tint) pt-5">
        <div>
          <h2 id={`${a.slug}-name`} className="display text-4xl md:text-5xl">{a.name}</h2>
          <p className="mt-2 max-w-2xl text-haze">{plural(tours.length, "tour")} from {low(tours)} per person{places.length > 1 && `: ${places.slice(0, 5).join(", ")}${places.length > 5 ? " and more" : ""}`}.</p>
        </div>
      </div>
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{tours.map((t) => <li key={t.slug}><TourCard tour={t} /></li>)}</ul>
    </section>
  );
}
