import Image from "next/image";
import Link from "next/link";
import { rupees } from "@/lib/format";
import { giftRule, type Gift } from "@/lib/offers";
import { whatsapp } from "@/lib/site";
import { tint } from "@/lib/tints";
import { ArrowUpRight, Bag, Chat, GiftBox } from "../shell/icons";
import { Countdown } from "./countdown";

/** There is a picture of a trolley bag only. Any other gift gets the gift box sign. */
const isTrolley = (g: Gift) => /trolley|suitcase/i.test(g.name);
const lower = (name: string) => name.charAt(0).toLowerCase() + name.slice(1);
export const GiftPicture = ({ gift, className, sizes }: { gift: Gift; className: string; sizes: string }) => (isTrolley(gift)
  ? <Image src="/media/gift/trolley.webp" alt="" width={889} height={1200} sizes={sizes} className={`object-contain ${className}`} />
  : <GiftBox className={className} />);

type Offer = { slug: string; title: string; endsOn: string | null; gift: Gift | null };
/** The gift that comes with an offer, how many are left and how long it runs. `href` leads to the tours, on pages that do not show them. */
export function GiftPanel({ offer: o, href, as: H = "h2" }: { offer: Offer; href?: string; as?: "h2" | "h3" }) {
  const g = o.gift;
  if (!g) return null;
  const left = g.left !== 0;
  return (
    <div style={tint("marigold")} className="tile relative grid h-full grid-cols-[1fr_auto] gap-x-2 overflow-hidden rounded-[0.75rem_3.5rem_0.75rem_0.75rem] p-6 md:gap-x-6 md:p-8">
      <div className="relative z-10 min-w-0 max-sm:col-span-2">
        <p className="font-semibold">{o.title}</p>
        <H id={`gift-${o.slug}`} className="display mt-1 text-4xl text-balance max-sm:pr-24 md:text-5xl">{!left ? `Every ${lower(g.name)} has been claimed` : g.places ? `First ${g.places} bookings get a free ${lower(g.name)}` : `A free ${lower(g.name)} with your booking`}</H>
        {left && <p className="mt-3 max-w-md">{g.minPaise ? `For confirmed bookings of ${rupees(g.minPaise)} or more. ` : "For confirmed bookings. "}One gift for each booking.</p>}
        <div className="mt-5 flex flex-wrap items-start gap-x-8 gap-y-5">
          {g.places !== null && (
            <div className="min-w-0">
              <p className="text-sm font-semibold"><strong className="display text-xl">{g.left}</strong> of {g.places} left</p>
              {g.places <= 40 && <div aria-hidden="true" className="mt-1.5 grid w-fit grid-cols-10 gap-x-0.5 gap-y-1 text-[1.4rem]">{Array.from({ length: g.places }, (_, i) => <Bag key={i} className={i < g.places! - g.left! ? "opacity-25" : ""} />)}</div>}
            </div>
          )}
          {o.endsOn && <Countdown endsOn={o.endsOn} />}
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          {href && <Link href={href} className="btn btn-main">Choose your tour<ArrowUpRight /></Link>}
          <a href={whatsapp(`Hello Trip Quickly, I want to know about the ${lower(g.name)} in your ${o.title}.`)} className="btn btn-line bg-white/45"><Chat />Ask about the gift</a>
        </div>
        {isTrolley(g) && <p className="mt-4 text-sm text-haze">The picture is an example. Your bag may look different.</p>}
      </div>
      <GiftPicture gift={g} sizes="(min-width: 64rem) 20rem, 30vw" className={`self-end max-sm:absolute max-sm:top-4 max-sm:right-3 max-sm:h-32 max-sm:w-auto sm:h-72 sm:w-auto lg:-mr-2 lg:h-[25rem] xl:h-[27rem] ${left ? "" : "opacity-50 grayscale"}`} />
    </div>
  );
}

/** One line about the gift, for a tour and its booking form. */
export const GiftLine = ({ gift: g, title }: { gift: Gift; title: string }) => (
  <p style={tint("marigold")} className="tile flex items-center gap-3 rounded-2xl px-4 py-3 leading-snug">
    <GiftPicture gift={g} sizes="3rem" className="h-14 w-auto shrink-0 text-3xl" />
    <span className="min-w-0"><strong className="block font-semibold">Free {lower(g.name)}{g.left !== null && `, ${g.left} left`}</strong><span className="text-sm">{giftRule(g, rupees)}. {title}.</span></span>
  </p>
);
