import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "./icons";

/** The last thing on a page: a large picture that leads to a natural next page. */
export function Onward({ href, title, text, photo }: { href: string; title: string; text: string; photo: string }) {
  return (
    <aside aria-label="Where to go next" className="wrap pb-16 md:pb-24">
      <Link href={href} className="night group relative isolate flex min-h-80 items-end overflow-hidden rounded-[0.75rem_5rem_0.75rem_0.75rem] md:min-h-[27rem]">
        <Image src={`/media/photos/${photo}`} alt="" fill sizes="92vw" className="-z-10 object-cover transition-[scale] duration-700 group-hover:scale-105" />
        <span className="flex w-full max-w-xl items-center justify-between gap-5 rounded-tr-[2.5rem] bg-marigold p-6 text-ink md:p-8">
          <span><strong className="display block text-3xl md:text-5xl">{title}</strong><span className="mt-1.5 block text-lg leading-snug">{text}</span></span>
          <ArrowUpRight className="size-8 shrink-0 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
        </span>
      </Link>
    </aside>
  );
}
