"use client";
import Image from "next/image";
import { useState } from "react";
import { Play } from "@/components/shell/icons";
import type { Video } from "@/lib/videos";

const lang = (s: string) => (/[\u0980-\u09ff]/.test(s) ? "bn" : undefined);
const day = (iso: string) => new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date(iso));

/** One screen and a list. Nothing is loaded from YouTube's player until someone presses play. */
export function Cinema({ videos }: { videos: Video[] }) {
  const [on, setOn] = useState(0), [playing, setPlaying] = useState(false), [noBig, setNoBig] = useState<string[]>([]);
  const now = videos[on]!;
  return (
    <div className="grid gap-5 lg:grid-cols-[1.75fr_1fr] lg:gap-7">
      <div className="min-w-0">
        <div className="relative aspect-video overflow-hidden rounded-2xl bg-black">
          {playing ? (
            <iframe key={now.id} src={`https://www.youtube-nocookie.com/embed/${now.id}?autoplay=1&rel=0`} title={now.full} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" className="absolute inset-0 size-full" />
          ) : (
            <button type="button" onClick={() => setPlaying(true)} className="group absolute inset-0 cursor-pointer">
              <Image src={`https://i.ytimg.com/vi/${now.id}/${noBig.includes(now.id) ? "hqdefault" : "maxresdefault"}.jpg`} onError={() => setNoBig((all) => [...all, now.id])} alt="" fill sizes="(min-width: 64rem) 52rem, 92vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
              <span className="absolute inset-0 m-auto grid size-16 place-items-center rounded-full bg-coral text-ink shadow-xl transition-transform group-hover:scale-110 md:size-20"><Play className="size-8 md:size-10" /></span>
              <span className="sr-only">Play: {now.title}</span>
            </button>
          )}
        </div>
        <h3 lang={lang(now.title)} className="mt-4 text-xl leading-snug font-semibold md:text-2xl">{now.title}</h3>
        <p className="mt-1 text-haze">{day(now.date)}</p>
      </div>
      <ol aria-label="Newest videos" className="flex min-w-0 flex-col gap-2">
        {videos.map((v, i) => (
          <li key={v.id}>
            <button type="button" aria-current={i === on || undefined} onClick={() => { setOn(i); setPlaying(true); }} className="flex w-full cursor-pointer items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-white/10 aria-[current]:bg-white/15">
              <span className="relative aspect-video w-28 shrink-0 overflow-hidden rounded-lg bg-black"><Image src={`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`} alt="" fill sizes="7rem" className="object-cover" /></span>
              <span className="min-w-0">
                <span lang={lang(v.title)} className="line-clamp-2 leading-snug font-medium">{v.title}</span>
                <span className="mt-0.5 block text-sm text-haze">{day(v.date)}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
