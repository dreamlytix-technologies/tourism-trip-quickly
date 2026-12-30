import { whatsapp } from "@/lib/site";
import { TINTS, tint } from "@/lib/tints";
import { Chat, Check, Plane, Play } from "../shell/icons";

const NEED = 10, LEAN = [-7, 4, -3, 8, -5, 6, -8, 3, -4, 7];
/** The owner's Prime Tourist scheme, as announced on their YouTube channel on 17 September 2026. `done` is a traveller's own number of finished tours. */
export function Prime({ done, as: H = "h2" }: { done?: number; as?: "h2" | "h3" }) {
  const own = done !== undefined, stamped = own ? Math.min(done, NEED) : NEED, left = NEED - stamped;
  return (
    <div className="night relative flex h-full flex-col overflow-hidden rounded-[0.75rem_0.75rem_3.5rem_0.75rem] bg-[radial-gradient(90%_80%_at_100%_0%,rgb(111_86_220/0.65),transparent),linear-gradient(160deg,#1b2163,#0c1033)] p-6 text-frost md:p-8">
      <p className="font-semibold text-marigold">Prime Tourist</p>
      <H id="prime" className="display mt-1 text-3xl text-balance md:text-4xl">{!own ? "Take 10 tours, get one abroad free" : left ? `${left} more ${left === 1 ? "tour" : "tours"} to a free tour abroad` : "You have earned a free tour abroad"}</H>
      <ol aria-label={own ? `${stamped} of ${NEED} tours finished` : "Ten tours to collect"} className="mt-5 grid max-w-md grid-cols-5 gap-2.5">
        {LEAN.map((turn, i) => {
          const on = i < stamped;
          return (
            <li key={i} style={{ ...tint(TINTS[i % TINTS.length]!), rotate: on ? `${turn}deg` : undefined }} className={`grid aspect-square place-items-center rounded-full border-2 ${on ? "border-(--tint) text-(--tint) outline-1 -outline-offset-7 outline-(--tint) outline-dashed" : "border-dashed border-white/45 text-white/80"}`}>
              <span className="sr-only">Tour </span><span className="display text-xl sm:text-2xl">{i + 1}</span>{own && <span className="sr-only">{on ? ", finished" : ", to come"}</span>}
            </li>
          );
        })}
      </ol>
      <p className="mt-3 flex max-w-md items-center gap-3 rounded-xl bg-marigold px-4 py-2.5 font-semibold text-ink"><Plane className="size-6 shrink-0 rotate-45" />Then one international tour, free</p>
      <ul className="mt-4 space-y-1.5 text-sm">
        {["Double discount for life", "No cancellation charge, conditions apply"].map((x) => <li key={x} className="flex items-start gap-2"><Check className="mt-0.5 shrink-0 text-marigold" />{x}</li>)}
      </ul>
      {own && <p className="mt-3 text-sm text-haze">This counts tours you booked on this website. Travelled with us before? Ask your branch to include those.</p>}
      <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-3 pt-5">
        <a href={whatsapp("Hello Trip Quickly, I want to know how to become a Prime Tourist.")} className="btn btn-line"><Chat />Ask how it works</a>
        <a href="https://www.youtube.com/watch?v=bvehG0IZN9Y" className="link inline-flex min-h-6 items-center gap-1.5 text-sm font-semibold"><Play />Watch Supriyo explain it</a>
      </div>
    </div>
  );
}
