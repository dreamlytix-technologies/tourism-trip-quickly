import { basename, join } from "node:path";
import type { Metadata } from "next";
import Image from "next/image";
import type { CSSProperties } from "react";
import sharp from "sharp";
import { Cinema } from "@/components/gallery/cinema";
import { YouTube } from "@/components/shell/icons";
import { Onward } from "@/components/shell/onward";
import { Wall } from "@/components/shell/exhibits";
import { PageHead } from "@/components/shell/page-head";
import { readPhoto } from "@/lib/admin/storage";
import { getAlbums } from "@/lib/queries";
import { SITE } from "@/lib/site";
import { TINTS, tint } from "@/lib/tints";
import { getVideos } from "@/lib/videos";

export const revalidate = 300;
export const metadata: Metadata = { title: "Gallery", description: "Photos from Trip Quickly branch openings and traveller meets, and our newest YouTube videos.", alternates: { canonical: "/gallery" } };
/** Width divided by height, read from the file. A photo that can't be read gets the usual 4 by 3. */
async function shape(src: string) {
  try {
    const file = src.startsWith("/uploads/") ? await readPhoto(basename(src)) : join(process.cwd(), "public/media/gallery", basename(src));
    const { width, height } = (await sharp(file!).metadata()).autoOrient;
    return width / height;
  } catch { return 4 / 3; }
}
export default async function Gallery() {
  const [albums, videos] = await Promise.all([getAlbums(), getVideos()]);
  const shapes = new Map(await Promise.all(albums.flatMap((a) => a.images).map(async (src) => [src, await shape(src)] as const)));
  return (
    <>
      <PageHead title="Gallery" backdrop={<Wall photos={[0, 1].flatMap((n) => albums.flatMap((a) => a.images[n] ?? [])).slice(0, 12)} />}><p>Branch openings and traveller meets. You can also <a className="link" href="#videos">watch our videos</a>.</p></PageHead>
      <main id="main" className="wrap py-14">
        {/* One wall of whole, uncropped photos. Each tile is as wide as its shape needs, so every row lines up on both sides. */}
        <div className="photo-wall">
          {albums.map((a, n) => {
            const [, title, date] = a.title.match(/^(.+?)(?:, ((?:\d{1,2} \w+, )?\d{4}))?$/) ?? [, a.title];
            return (
              <section key={a.slug} aria-labelledby={a.slug} style={tint(TINTS[n % TINTS.length]!)} className="contents">
                <div className="wall-title flex flex-col justify-between gap-3 rounded-2xl bg-(--tint) p-5 text-ink">
                  <h2 id={a.slug} className="display text-2xl leading-tight text-balance">{title}</h2>
                  <p className="font-medium">{date && <span className="block">{date}</span>}<span className="block">{a.images.length} {a.images.length === 1 ? "photo" : "photos"}</span></p>
                </div>
                <ul className="contents">
                  {a.images.map((src, i) => (
                    <li key={src} style={{ "--shape": shapes.get(src) } as CSSProperties} className="wall-photo relative overflow-hidden rounded-2xl border-b-[6px] border-(--tint) bg-(--tint)">
                      <Image src={src} alt={`${a.title}, photo ${i + 1} of ${a.images.length}`} fill loading={n === 0 ? "eager" : "lazy"} sizes="(min-width: 64rem) 28rem, (min-width: 40rem) 45vw, 92vw" className="object-cover transition-transform duration-500 hover:scale-[1.04]" />
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
        <section id="videos" aria-labelledby="videos-title" className="night mt-14 scroll-mt-24 rounded-3xl border border-line p-5 md:p-9">
          <div className={`flex flex-wrap items-center justify-between gap-4 ${videos.length ? "mb-6" : ""}`}>
            <h2 id="videos-title" className="display text-3xl md:text-4xl">Watch us on YouTube</h2>
            <a href={SITE.youtube} className="btn btn-main"><YouTube />Visit our channel</a>
          </div>
          {videos.length > 0 && <Cinema videos={videos} />}
        </section>
      </main>
      <Onward href="/domestic" title="Join the next group" text="See every tour in India, with its price and day-by-day plan." photo="ladakh-2.jpg" />
    </>
  );
}
