import Image from "next/image";
import { SITE } from "@/lib/site";
import { Facebook, Instagram, YouTube } from "../shell/icons";

/** His own pages, as linked beside this message on tripquickly.in. The YouTube channel is the company's. */
const LINKS = [
  ["Supriyo Das on Facebook", "https://www.facebook.com/supriyodas07", Facebook, "hover:bg-sky"],
  ["Trip Quickly on YouTube", SITE.youtube, YouTube, "hover:bg-coral"],
  ["Supriyo Das on Instagram", "https://www.instagram.com/supriyodas_tripadvisor/", Instagram, "hover:bg-pink"],
] as const;

/** The director's message from the old site, with its English tidied. The bright side of the panel ends halfway through the photo. */
export const Director = () => (
  <section className="wrap pb-6 md:pb-10" aria-labelledby="director">
    <figure className="night relative isolate grid items-center gap-x-14 gap-y-7 overflow-hidden rounded-[0.75rem_3.5rem_0.75rem_0.75rem] bg-abyss px-6 pt-10 pb-9 text-frost md:grid-cols-[14rem_1fr] md:px-14 md:py-14 lg:gap-x-20 lg:px-20">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 h-[8.25rem] bg-sky md:inset-x-auto md:inset-y-0 md:left-0 md:h-auto md:w-[10.5rem] lg:w-[12rem]" />
      <div className="relative mx-auto size-46 md:size-56">
        <span aria-hidden="true" className="absolute -bottom-2 left-1/2 size-9 -translate-x-1/2 rotate-45 rounded-sm bg-marigold md:top-1/2 md:-right-2 md:bottom-auto md:left-auto md:translate-x-0 md:-translate-y-1/2" />
        <Image src="/media/team/supriyo-das-colour.webp" alt="Supriyo Das" width={220} height={220} sizes="14rem" className="relative size-full rounded-full border-[5px] border-marigold object-cover" />
      </div>
      <div>
        <h2 id="director" className="display text-4xl md:text-5xl">Director’s message</h2>
        <blockquote className="mt-4 space-y-3 text-lg leading-relaxed">
          <p>Our aim is to give our clients a better experience through excellent, personal service. We use our local knowledge, and run trips that are socially and environmentally friendly, to meet our customers’ wishes and always exceed their expectations.</p>
          <p>We believe that every traveller is unique, with different interests, preferences and travel goals. We tailor each trip to what you want, whether it’s a family vacation, a romantic getaway, an adventure-packed journey or a relaxing retreat.</p>
        </blockquote>
        <figcaption className="mt-6 flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
          <p><strong className="display block text-2xl">Supriyo Das</strong><span className="text-haze">CEO and Managing Director</span></p>
          <span className="flex gap-2.5">
            {LINKS.map(([name, href, Icon, color]) => <a key={name} href={href} aria-label={name} title={name} className={`grid size-11 place-items-center rounded-full border border-edge text-xl transition-colors hover:text-ink ${color}`}><Icon /></a>)}
          </span>
        </figcaption>
      </div>
    </figure>
  </section>
);
