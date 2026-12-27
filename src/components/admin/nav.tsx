"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type CSSProperties } from "react";
import { tint } from "@/lib/tints";
import { sectionHref, SECTIONS } from "./sections";

type Item = { href: string; name: string; count?: number };
export function AdminNav({ groups }: { groups: Item[][] }) {
  const now = sectionHref(usePathname()), here = useRef<HTMLAnchorElement>(null);
  // On a phone the menu is one sliding row. Keep the current page in view.
  useEffect(() => { const a = here.current, row = a?.closest("nav"); if (a && row) row.scrollLeft = a.offsetLeft - 20; }, [now]);
  return (
    <nav aria-label="Admin" className="no-bar relative flex overflow-x-auto px-3 py-2 lg:block">
      {groups.map((items, g) => (
        <ul key={g} className={`flex gap-1 lg:flex-col ${g ? "lg:mt-3 lg:border-t lg:border-line lg:pt-3" : ""}`}>
          {items.map(({ href, name, count }) => {
            const on = href === now, { icon: Icon, tint: color } = SECTIONS[href]!;
            return (
              <li key={href} style={tint(color)} className="shrink-0">
                <Link ref={on ? here : undefined} href={href} aria-current={on ? "page" : undefined}
                  className={`flex min-h-11 items-center gap-2.5 rounded-xl py-1 pr-3.5 pl-1.5 text-[0.9375rem] transition-colors ${on ? "bg-(--tint)/30 font-semibold text-frost" : "font-medium text-haze hover:bg-(--tint)/15 hover:text-frost"}`}>
                  <span className={`grid size-8 shrink-0 place-items-center rounded-lg text-ink ${on ? "bg-(--tint)" : "bg-(--tint)/35"}`}><Icon /></span>
                  <span className="flex-1 whitespace-nowrap">{name}</span>
                  {!!count && <span className="rounded-full bg-coral px-2 text-xs leading-5 font-semibold text-ink tabular-nums">{count}<span className="sr-only"> new</span></span>}
                </Link>
              </li>
            );
          })}
        </ul>
      ))}
    </nav>
  );
}

/** Gives the page its section's colour and picture. */
export function AdminMain({ children }: { children: React.ReactNode }) {
  const { tint: color, view } = SECTIONS[sectionHref(usePathname())]!;
  return <main id="main" style={{ ...tint(color), "--view": `url("/world/day-${view}.webp")` } as CSSProperties} className="w-full min-w-0 px-4 py-5 sm:px-6">{children}</main>;
}
