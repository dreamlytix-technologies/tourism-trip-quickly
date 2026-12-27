import type { Metadata } from "next";
import Link from "next/link";
import { Onward } from "@/components/shell/onward";
import { Payments } from "@/components/shell/exhibits";
import { PageHead } from "@/components/shell/page-head";
import { TermsTables } from "@/components/tour/terms-tables";
import { getTours } from "@/lib/queries";
import { db } from "@/db/client";
import { tour } from "@/db/schema";

export const revalidate = 300;
export const metadata: Metadata = { title: "Payment and cancellation", description: "When to pay for a Trip Quickly tour and what it costs to cancel.", alternates: { canonical: "/cancellation" } };
export default async function Cancellation() {
  const [tours, terms] = await Promise.all([getTours(), db().select({ slug: tour.slug, terms: tour.terms }).from(tour)]);
  const of = (k: string) => tours.filter((t) => terms.find((x) => x.slug === t.slug)?.terms === k);
  return (
    <>
      <PageHead photo="munnar-2.jpg" title="Payment and cancellation" aside={<Payments />}><p>Pay in four parts on the standard terms. Most tours use the standard terms. A few have their own, and every tour page shows the terms that apply to it.</p></PageHead>
      <main id="main" className="wrap space-y-16 py-12">
        <section><h2 className="display mb-6 text-3xl">Standard terms</h2><TermsTables terms="standard" /></section>
        {(["half", "half-30"] as const).map((k) => (
          <section key={k}><h2 className="display text-3xl">{k === "half" ? "Half now, half on the tour" : "Half now, with a 30-day fee"}</h2>
            <p className="mt-3 mb-6">Applies to {of(k).map((t, i) => <span key={t.slug}>{i > 0 && ", "}<Link className="link" href={`/tours/${t.slug}`}>{t.title} ({t.days} days)</Link></span>)}.</p><TermsTables terms={k} /></section>
        ))}
      </main>
      <Onward href="/domestic" title="Find your tour" text="Each tour page shows the terms that apply to it." photo="kerala-1.jpg" />
    </>
  );
}
