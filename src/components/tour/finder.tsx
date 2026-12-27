"use client";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { areaBySlug, type Side } from "@/lib/areas";
import { plural } from "@/lib/format";
import { filterTours, isAsking, LENGTHS, parseFilters, toursPage, type TourCard as Tour } from "@/lib/search";
import { whatsapp } from "@/lib/site";
import { FilterForm } from "./filter-form";
import { TourCard } from "./tour-card";

const WHERE = { national: "in India", international: "abroad" } as const;
/** Reads the address apart from the rest, so the page itself is still sent whole, with every tour in it. */
function Asked({ tell }: { tell: (q: string) => void }) {
  const q = useSearchParams().toString();
  useEffect(() => tell(q), [q, tell]);
  return null;
}

/** The search on the Domestic and International pages. While someone is searching, matching tours take the place of the regions. */
export function Finder({ side, tours, kinds, children }: { side: Side; tours: Tour[]; kinds: Record<string, string>; children: React.ReactNode }) {
  const [asked, setAsked] = useState(""), other: Side = side === "national" ? "international" : "national";
  const { filters, here, there } = useMemo(() => {
    const f = parseFilters(Object.fromEntries(new URLSearchParams(asked)), kinds);
    if (areaBySlug(f.region ?? "")?.side !== side) f.region = undefined;
    const find = (s: Side) => (s === other && f.region ? [] : filterTours(tours, { ...f, region: f.region ?? s }));
    return { filters: f, here: find(side), there: find(other) };
  }, [asked, kinds, tours, side, other]);
  const months = useMemo(() => [...new Set(tours.filter((t) => t.region === side).flatMap((t) => t.departures.map((d) => d.slice(0, 7))))].sort(), [tours, side]);
  // A shared link or the chat can still ask for one region. The form has no box for it, so the count names it.
  const area = areaBySlug(filters.region ?? ""), where = area ? `in ${area.name}` : WHERE[side];
  const away = there.length > 0 && <a href={toursPage(tours, { ...filters, region: other }, kinds)} className="btn btn-line">See {plural(there.length, "tour")} {WHERE[other]}</a>;
  const clear = () => { window.history.replaceState(null, "", window.location.pathname); document.getElementById("f-q")?.focus(); };
  return (
    <>
      <Suspense><Asked tell={setAsked} /></Suspense>
      <aside id="find" aria-label="Search and filter" className="mb-8 scroll-mt-24"><FilterForm side={side} kinds={Object.entries(kinds)} filters={filters} months={months} /></aside>
      <div className={isAsking(filters) ? "mb-5 flex flex-wrap items-center gap-3" : "contents"}>
        <p role="status" className={isAsking(filters) ? "mr-auto text-lg font-semibold" : "sr-only"}>{isAsking(filters) && `${plural(here.length, "tour")} ${where}${filters.length ? `, ${LENGTHS[filters.length][2].toLowerCase()}` : ""}`}</p>
        {isAsking(filters) && here.length > 0 && <>{away}<button type="button" onClick={clear} className="btn btn-line">Clear search</button></>}
      </div>
      {!isAsking(filters) ? children : here.length ? (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{here.map((t) => <li key={t.slug}><TourCard tour={t} as="h2" /></li>)}</ul>
      ) : (
        <div className="glass rounded-3xl p-8 md:p-12">
          <h2 className="display text-3xl">No tours {where} match{filters.q && ` “${filters.q}”`}</h2>
          <p className="mt-3 max-w-prose text-haze">Try fewer filters or a nearby place. We may also be able to plan it for you.</p>
          <div className="mt-6 flex flex-wrap gap-3">{away}<button type="button" onClick={clear} className="btn btn-line">Clear search</button><a href={whatsapp(`Hello Trip Quickly, do you have a tour to ${filters.q || "somewhere new"}?`)} className="btn btn-main">Ask on WhatsApp</a></div>
        </div>
      )}
    </>
  );
}
