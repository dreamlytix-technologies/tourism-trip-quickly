import Link from "next/link";
import { SITE, showPhone, tel, whatsapp } from "@/lib/site";
import { Chat, Facebook, Instagram, Mail, Phone, Up, YouTube } from "./icons";
import { Logo } from "./logo";
import { Shore } from "./shore";

const explore = [["/about", "About"], ["/gallery", "Gallery"], ["/branches", "Branches"]] as const;
const plan = [["/domestic", "Domestic"], ["/international", "International"], ["/offers", "Offers"]] as const;
const more = [["/privacy", "Privacy Policy"], ["/terms", "Terms & Conditions"], ["/cancellation", "Payment and cancellation"]] as const;
const item = "inline-flex items-center gap-2 py-1.5 text-[0.95rem] text-haze transition-[color,translate] duration-200 hover:translate-x-1 hover:text-ion";
export const Footer = () => (
  <Shore note={<><p>© {new Date().getFullYear()} Dreamlytix. All rights reserved.</p><a href="#top" className="btn btn-line min-h-10 px-4 text-sm text-frost md:max-[100rem]:mr-16">Back to top<Up /></a></>}>
    <div className="wrap grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-[auto_auto_auto_auto] md:justify-between lg:grid-cols-[1.6fr_0.8fr_0.8fr_1.1fr_1.2fr] lg:gap-x-10">
      <div className="col-span-2 md:col-span-4 lg:col-span-1">
        <Logo />
        <p className="mt-4 max-w-xs text-[0.95rem] leading-relaxed text-haze">Trip Quickly tours from Kolkata. Head office in Dumdum, corporate office in Raghunathganj.</p>
        <div className="mt-6 flex flex-wrap gap-2.5">
          {([["WhatsApp", whatsapp("Hello Trip Quickly, I want to plan a trip."), Chat, "hover:bg-leaf"], ["Facebook", SITE.facebook, Facebook, "hover:bg-sky"], ["Instagram", SITE.instagram, Instagram, "hover:bg-pink"], ["YouTube", SITE.youtube, YouTube, "hover:bg-coral"]] as const).map(([name, href, Icon, color]) => (
            <a key={name} href={href} aria-label={name} title={name} className={`grid size-11 place-items-center rounded-full border border-edge bg-abyss text-xl text-frost transition-[color,background-color,translate] duration-200 hover:-translate-y-1 hover:text-ink ${color}`}><Icon /></a>
          ))}
        </div>
      </div>
      {([["Explore", "Explore", explore], ["Plan your trip", "Plan your trip", plan], ["Support", "Help and policies", more]] as const).map(([title, label, list]) => (
        <nav key={title} aria-label={label}>
          <p className="inline-flex items-center gap-2 font-semibold mb-3 text-frost/80">{title}</p>
          <ul>{list.map(([href, text]) => <li key={href}><Link href={href} className={item}>{text}</Link></li>)}</ul>
        </nav>
      ))}
      <div className="max-md:col-span-2">
        <p className="inline-flex items-center gap-2 font-semibold mb-3 text-frost/80">Reach us</p>
        <ul>
          {[SITE.phone, SITE.phone2].map((n) => <li key={n}><a href={tel(n)} className={`${item} tabular-nums`}><Phone className="text-ion" />{showPhone(n)}</a></li>)}
          <li><a href={`mailto:${SITE.email}`} className={item}><Mail className="text-ion" />{SITE.email}</a></li>
        </ul>
      </div>
    </div>
  </Shore>
);
