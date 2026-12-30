import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { randomUUID } from "node:crypto";
import { book } from "@/app/account/actions";
import { AdminForm } from "@/components/admin/form";
import { GiftLine } from "@/components/offers/gift";
import { Header } from "@/components/shell/header";
import { Back } from "@/components/shell/icons";
import { BookingFields } from "@/components/tour/booking-fields";
import { howItStarts, length } from "@/components/tour/price";
import { db } from "@/db/client";
import { bookingsOf, dateRange, findBookable, MOST } from "@/lib/booking";
import { giftFor } from "@/lib/offers";
import { getBranches, getOffers, getTour } from "@/lib/queries";
import { TERMS } from "@/lib/terms";
import { currentTraveller } from "@/lib/traveller";

export const metadata: Metadata = { title: "Book a tour", robots: { index: false } };
export default async function BookPage({ params }: PageProps<"/tours/[slug]/book">) {
  const { slug } = await params, who = await currentTraveller();
  const [t, tour] = await Promise.all([getTour(slug), findBookable(db(), slug)]);
  if (!t || !tour) notFound();
  if (!who) redirect(`/tours/${t.slug}?login=book`);
  const [branches, before, offers] = await Promise.all([getBranches(), bookingsOf(db(), who.id), getOffers()]), offer = giftFor(offers, t.slug), range = dateRange(), first = TERMS[t.terms].payment[0]!;
  return (
    <>
      <Header />
      <main id="main" className="wrap grid grid-cols-1 items-start gap-8 py-8 md:py-12 lg:grid-cols-[1fr_1.25fr] lg:gap-12">
        <div className="lg:sticky lg:top-24">
          <Link href={`/tours/${t.slug}`} className="link mb-4 inline-flex items-center gap-1 font-semibold"><Back />Back to the tour</Link>
          {t.image && <div className="relative aspect-[16/9] overflow-hidden rounded-3xl lg:aspect-[4/3]"><Image src={t.image} alt="" fill preload sizes="(min-width: 64rem) 42vw, 100vw" className="object-cover" /></div>}
          <h1 className="display mt-6 text-4xl md:text-5xl">Book {t.title}</h1>
          <p className="mt-3 text-lg">{length(t)}</p>
          <p className="text-haze">{howItStarts(t)}</p>
          {offer?.gift && <div className="mt-5"><GiftLine gift={offer.gift} title={offer.title} /></div>}
          {t.peakNote && <p className="mt-4 text-sm text-haze">Prices are higher in peak season. We confirm the price for your date before you pay.</p>}
        </div>
        <div className="glass rounded-3xl p-5 sm:p-8">
          <h2 className="display text-3xl">Your booking</h2>
          <p className="mt-1.5 mb-6 text-haze">You pay nothing now. We call you to confirm the date, seats and price.</p>
          <AdminForm action={book.bind(null, t.slug)} submit="Send booking" busy="Sending" className="grid grid-cols-1 gap-4">
            <input type="hidden" name="submissionId" value={randomUUID()} />
            <BookingFields tour={tour} most={MOST} first={range.first} last={range.last} branches={branches.map((b) => b.name)} name={who.name} phone={before[0]?.phone ?? (who.phone ? `+${who.phone}` : "")} payFirst={`After we confirm, the first payment is ${first.pay} of the price.`} />
            <p className="text-sm text-haze">See the <Link href={`/tours/${t.slug}#terms`} target="_blank" className="link">payment and cancellation terms</Link> for this tour.</p>
          </AdminForm>
        </div>
      </main>
    </>
  );
}
