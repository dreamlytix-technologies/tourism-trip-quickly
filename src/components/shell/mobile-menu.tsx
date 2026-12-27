"use client";
import Link from "next/link";
import { useRef } from "react";
import { NAV } from "@/lib/site";
import { kindTint, tint } from "@/lib/tints";
import { AccountLinks } from "./account-links";
import { ArrowUpRight, Close, Menu } from "./icons";

export function MobileMenu({ counts }: { counts: Record<string, number> }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();
  return (
    <div className="lg:hidden">
      <button type="button" onClick={() => dialog.current?.showModal()} aria-haspopup="dialog" className="btn btn-line -mr-1 min-h-10 px-3.5 text-[0.9375rem]"><Menu />Menu</button>
      <dialog ref={dialog} aria-label="Menu" className="m-0 h-dvh max-h-none w-screen max-w-none bg-void/96 px-5 py-3 text-frost backdrop-blur-2xl backdrop:bg-void/90">
        <div className="flex items-center justify-between border-b border-line pb-3">
          <span className="inline-flex items-center gap-2 font-semibold text-haze">Explore</span>
          <button type="button" onClick={close} className="btn btn-line min-h-10 px-3.5 text-[0.9375rem]"><Close />Close</button>
        </div>
        <nav aria-label="Main">
          <ul className="mt-3 space-y-2">
            {NAV.map(([href, text]) => (
              <li key={href}>
                {counts[href] ? (
                  <Link href={href} onClick={close} style={tint(kindTint(href === "/domestic" ? "national" : "international"))} className="bento flex items-center justify-between gap-3 rounded-2xl px-4 py-4 sm:px-5">
                    <span className="display flex min-w-0 items-center gap-2.5 text-2xl sm:text-3xl"><span className="size-2.5 shrink-0 rounded-full bg-(--tint)" aria-hidden="true" /><span className="truncate">{text}</span></span>
                    <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-(--tint) px-3 py-1.5 text-sm font-semibold text-ink">{counts[href]} tours<ArrowUpRight /></span>
                  </Link>
                ) : (
                  <Link href={href} prefetch={href === "/" ? false : undefined} onClick={close} className="flex items-center justify-between border-b border-line py-3 text-xl font-medium transition-colors hover:text-ion">
                    <span>{text}</span><ArrowUpRight className="text-haze" />
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </nav>
        <section aria-labelledby="menu-account" className="mt-6 pb-6">
          <h2 id="menu-account" className="display mb-2 text-2xl">Your account</h2>
          <AccountLinks onPick={close} />
        </section>
      </dialog>
    </div>
  );
}
