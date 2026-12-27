import type { Metadata } from "next";
import { Onward } from "@/components/shell/onward";
import { OfficeMap } from "@/components/shell/exhibits";
import { PageHead } from "@/components/shell/page-head";
import { ArrowUpRight, Phone } from "@/components/shell/icons";
import { getBranches } from "@/lib/queries";
import { showPhone, tel } from "@/lib/site";
import { JsonLd, travelAgency } from "@/lib/structured-data";
import { TINTS, tint } from "@/lib/tints";

export const revalidate = 300;
export const metadata: Metadata = { title: "Branches", description: "Addresses and phone numbers for Trip Quickly offices in Kolkata, Howrah, Murshidabad, Asansol, Nadia, Birbhum and Bangladesh.", alternates: { canonical: "/branches" } };
const KIND = { head: "Head office", corporate: "Corporate office", branch: "Branch", international: "International office" };
export default async function Branches() {
  const branches = await getBranches();
  return (
    <>
      <JsonLd data={travelAgency(branches)} />
      <PageHead photo="sundarbans-4.jpg" title="Branches" aside={<OfficeMap names={branches.map((b) => b.name)} />}>
        <p>{branches.length} offices you can walk into or call. Find the one nearest you.</p>
      </PageHead>
      <main id="main" className="wrap py-14">
        <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {branches.map((b, i) => (
            <li key={b.slug} style={tint(TINTS[i % TINTS.length]!)} className="bento flex flex-col rounded-2xl p-6 hover:-translate-y-0.5">
              <div className="mb-3 flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 rounded-full border border-line bg-void/60 px-3 py-1 text-sm font-semibold text-haze">
                  <span className="size-2 rounded-full bg-(--tint)" aria-hidden="true" />{KIND[b.kind]}
                </span>
              </div>
              <h2 className="display text-2xl">{b.name}</h2>
              <address className="mt-2.5 text-sm leading-relaxed text-haze not-italic">{b.address}</address>
              <ul className="mt-4 mb-5 space-y-1 border-t border-line pt-4">
                {b.phones.map((p) => (
                  <li key={p.number} className="flex flex-wrap items-center gap-x-1.5">
                    <a href={tel(p.number)} className="link inline-flex items-center gap-2 py-0.5 font-semibold tabular-nums">
                      <Phone className="text-ion" />{showPhone(p.number)}
                    </a>
                    {p.contact && <span className="text-sm whitespace-nowrap text-haze">({p.contact})</span>}
                  </li>
                ))}
              </ul>
              <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.address)}`} className="btn btn-line mt-auto self-start min-h-10 px-4 text-sm">
                Open in Google Maps<span className="sr-only">: {b.name}</span><ArrowUpRight />
              </a>
            </li>
          ))}
        </ul>
      </main>
      <Onward href="/domestic" title="Pick a tour before you visit" text="Compare routes and prices, then talk it over with us." photo="darjeeling-4.jpg" />
    </>
  );
}
