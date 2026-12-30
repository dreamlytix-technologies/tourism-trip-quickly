import { Play } from "../shell/icons";

/** Earlier gifts, from the descriptions of the owner's own YouTube videos. */
const PAST = [
  ["August 2026", "Independence Day", "10% off and a side bag with any tour booked on 15 August.", "4bOPSQ-DtxU"],
  ["December 2025", "Goodbye 2025", "10% off and a trolley bag for the first 30 bookings above ₹10,000.", "9aE-PQea8Gs"],
] as const;
export const PastGifts = () => (
  <section aria-labelledby="past-gifts" className="lg:pl-6">
    <h2 id="past-gifts" className="display text-3xl md:text-4xl">Gifts from earlier offers</h2>
    <ul className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-1">
      {PAST.map(([when, name, what, video]) => (
        <li key={video} className="bento rounded-2xl p-5">
          <p className="text-sm text-haze">{when}</p><h3 className="display text-2xl">{name}</h3><p className="mt-1.5">{what}</p>
          <a href={`https://www.youtube.com/watch?v=${video}`} className="link mt-3 inline-flex min-h-6 items-center gap-1.5 text-sm font-semibold"><Play />Watch the video<span className="sr-only"> about {name}</span></a>
        </li>
      ))}
    </ul>
  </section>
);
