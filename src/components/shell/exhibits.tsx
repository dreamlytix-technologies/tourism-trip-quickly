import Image from "next/image";
import { TERMS } from "@/lib/terms";
import { TINTS } from "@/lib/tints";

/** Places side by side in slanted strips, for the pages that are about many places. */
export function Strips({ photos }: { photos: (readonly [file: string, place: string])[] }) {
  return (
    <div className="flex max-lg:order-first max-lg:mb-7 max-lg:h-52 max-lg:w-full max-lg:px-4 lg:absolute lg:inset-y-0 lg:right-[-3%] lg:left-[42%] lg:-z-10">
      {photos.map(([file, place], i) => (
        <div key={file} className="strip relative min-w-0 flex-1" style={{ animationDelay: `${i * 90}ms` }}>
          <div className="absolute inset-y-0 -right-[14%] -left-[14%] overflow-hidden [clip-path:polygon(24%_0,98%_0,76%_100%,2%_100%)]">
            <Image src={`/media/photos/${file}`} alt="" fill loading="eager" sizes="(min-width: 64rem) 60vw, 80vw" className="object-cover" />
            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#0c1033]/85 via-transparent to-[#0c1033]/45" />
            <p className="display absolute inset-x-0 bottom-3 pr-[22%] text-center text-sm md:text-xl lg:bottom-28">{place}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

/** Two or three printed photos, laid on top of each other. */
export function Prints({ photos }: { photos: { src: string; caption: string }[] }) {
  const lean = ["-rotate-3 z-10", "rotate-3 -ml-[9%] mt-10", "-rotate-2 -ml-[9%]"];
  return (
    <ul className="flex items-start justify-center max-md:mx-auto max-md:max-w-md">
      {photos.map((p, i) => (
        <li key={p.src} className={`relative min-w-0 flex-1 rounded-md bg-white p-2 pb-3 shadow-[0_24px_50px_-18px_rgb(0_0_0/0.8)] md:p-3 ${lean[i % 3]}`}>
          <Image src={p.src} alt="" width={700} height={525} loading="eager" sizes="(min-width: 64rem) 19rem, 45vw" className="aspect-[4/3] w-full rounded-sm object-cover" />
          <p className="mt-2.5 text-center text-xs leading-snug font-medium text-ink md:text-base">{p.caption}</p>
        </li>
      ))}
    </ul>
  );
}

/** A hanging tag with one fact worth knowing. */
export function Tag({ top, big, small }: { top: string; big: string; small: string }) {
  return (
    <div className="tag relative w-fit rounded-[0.75rem_4rem_0.75rem_0.75rem] bg-marigold py-7 pr-14 pl-8 text-ink shadow-[0_24px_50px_-18px_rgb(0_0_0/0.8)] md:py-9 md:pr-20 md:pl-10 lg:justify-self-center">
      <span aria-hidden="true" className="absolute top-5 right-6 size-6 rounded-full bg-[#0c1033]" />
      <p className="text-lg font-semibold">{top}</p>
      <p className="display text-7xl md:text-9xl">{big}</p>
      <p className="mt-1 max-w-64 text-lg leading-snug">{small}</p>
    </div>
  );
}

/** A leaning wall of the company's own photos. */
export function Wall({ photos }: { photos: string[] }) {
  return (
    <div aria-hidden="true" className="max-lg:order-first max-lg:relative max-lg:h-56 max-lg:overflow-hidden lg:absolute lg:inset-y-0 lg:right-0 lg:left-[44%] lg:-z-10 lg:overflow-hidden">
      <div className="absolute -inset-x-6 -top-14 grid rotate-[-7deg] grid-cols-4 gap-2.5 lg:-top-24 lg:grid-cols-3 lg:gap-4">
        {photos.map((src, i) => <Image key={src} src={src} alt="" width={500} height={375} loading="eager" sizes="(min-width: 64rem) 20vw, 27vw" className={`aspect-[4/3] w-full rounded-lg object-cover ${i % 3 === 1 ? "lg:translate-y-10" : ""}`} />)}
      </div>
      <div className="absolute inset-0 bg-[linear-gradient(90deg,#0c1033,transparent_30%)] max-lg:bg-[linear-gradient(0deg,#0c1033,transparent_45%)]" />
    </div>
  );
}

type Side = "right" | "left" | "above";
/** Where each office town is. A branch in a town not listed here is still on the page, just not on this map. */
const TOWNS: [name: RegExp, lat: number, lng: number, label?: Side][] = [
  [/raghunathganj/i, 24.46, 88.07], [/berhampore/i, 24.1, 88.25], [/basirhat/i, 22.66, 88.89], [/ranaghat/i, 23.18, 88.56], [/asansol/i, 23.68, 86.98],
  [/rampurhat/i, 24.18, 87.78, "left"], [/kulti/i, 23.73, 86.8, "above"], [/rajshahi|natore/i, 24.41, 88.98, "above"], [/bolpur/i, 23.67, 87.68, "left"],
  [/durgapur/i, 23.52, 87.31], [/burdwan|bardhaman/i, 23.23, 87.86, "left"],
  // These sit a few kilometres from Dumdum. They are drawn in the right direction but further out, so each one can be read.
  [/howrah/i, 22.55, 88.06, "left"], [/barasat/i, 22.87, 88.6], [/behala/i, 22.3, 88.13, "left"],
];
const HEAD = /dumdum/i;
const at = (lat: number, lng: number) => ({ x: (lng - 86.6) * 215 + 30, y: (24.62 - lat) * 200 + 25 });
/** Every office, joined to the head office. No borders. The same offices are listed with addresses on the page. */
export function OfficeMap({ names }: { names: string[] }) {
  const home = at(22.62, 88.42);
  const spots = TOWNS.flatMap(([match, lat, lng, label = "right"]) => {
    const name = names.find((n) => match.test(n));
    return name ? [{ ...at(lat, lng), label, text: name.split(",")[0]! }] : [];
  });
  const text = { fontWeight: 700, fill: "#fff6e3", stroke: "#0c1033", strokeWidth: 5, paintOrder: "stroke" } as const;
  return (
    <svg viewBox="0 0 640 510" aria-hidden="true" className="mx-auto h-auto w-full max-w-[38rem]">
      {spots.map((s) => <path key={s.text} d={`M${home.x} ${home.y}Q${(home.x + s.x) / 2 + (s.y - home.y) * 0.16} ${(home.y + s.y) / 2 - (s.x - home.x) * 0.16} ${s.x} ${s.y}`} pathLength="1" className="draw" fill="none" stroke="#ffcb3d" strokeWidth="2.5" strokeOpacity="0.75" />)}
      {spots.map((s, i) => {
        const [dx, dy, anchor] = ({ above: [0, -19, "middle"], left: [-17, 7, "end"], right: [17, 7, "start"] } as const)[s.label];
        return (
          <g key={s.text}>
            <circle cx={s.x} cy={s.y} r="10" fill={`var(--color-${TINTS[i % TINTS.length]})`} stroke="#0c1033" strokeWidth="3" />
            <text x={s.x + dx} y={s.y + dy} textAnchor={anchor} fontSize="19" {...text}>{s.text}</text>
          </g>
        );
      })}
      {names.some((n) => HEAD.test(n)) && (
        <g>
          <circle cx={home.x} cy={home.y} r="17" fill="var(--color-coral)" stroke="#0c1033" strokeWidth="3" />
          <text x={home.x - 12} y={home.y + 44} fontSize="23" {...text}>Dumdum, head office</text>
        </g>
      )}
    </svg>
  );
}

const PART = 4;
/** The standard payments. Each column is what you have paid by then: earlier parts faded, this part solid. */
export function Payments() {
  return (
    <ol className="grid grid-cols-4 items-end gap-2 md:gap-3">
      {TERMS.standard.payment.map((p, i, all) => (
        <li key={p.when}>
          <div className="flex items-start overflow-hidden rounded-[0.5rem_1.5rem_0.5rem_0.5rem] p-3 text-ink md:p-4" style={{ background: `var(--color-${(["marigold", "coral", "pink", "teal"] as const)[i % 4]})`, height: `${PART}rem` }}><strong className="display text-2xl md:text-4xl">{p.pay}</strong></div>
          {all.slice(0, i).map((q) => <div key={q.when} aria-hidden="true" className="mt-1 rounded-lg bg-white/25" style={{ height: `${PART - 0.25}rem` }} />)}
          <p className="mt-1 min-h-[3.4em] rounded-lg bg-[#0c1033]/80 px-2 py-1.5 text-sm leading-snug md:min-h-0 md:px-3 md:text-base">{p.when}</p>
        </li>
      ))}
    </ol>
  );
}
