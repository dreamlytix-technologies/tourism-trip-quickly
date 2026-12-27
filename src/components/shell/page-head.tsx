import Image from "next/image";
import { Header } from "./header";

type Props = {
  title: string; children?: React.ReactNode;
  /** A file in public/media/photos that says something about the page. */
  photo?: string;
  /** Something only this page has: prints, a map, a price tag. */
  aside?: React.ReactNode;
  /** Fills the banner behind the words, in place of one photo. */
  backdrop?: React.ReactNode;
  small?: boolean;
};
/** The banner at the top of a page: a photo, the page's own exhibit, and a wave that leads into the page. */
export function PageHead({ title, children, photo, aside, backdrop, small }: Props) {
  return (
    <>
      <Header />
      <div className="relative -mt-16">
        <div className={`night relative isolate flex flex-col justify-center overflow-hidden pt-24 pb-14 md:pb-32 ${small ? "md:min-h-[24rem]" : "md:min-h-[35rem]"}`}>
          {photo && <Image src={`/media/photos/${photo}`} alt="" fill preload fetchPriority="high" loading="eager" sizes="100vw" className="banner-photo -z-20 object-cover" />}
          {photo && <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgb(12_16_51/0.92),rgb(12_16_51/0.72)_40%,rgb(12_16_51/0.08))] max-md:bg-[linear-gradient(180deg,rgb(12_16_51/0.72),rgb(12_16_51/0.88))]" />}
          {backdrop}
          <div className={`wrap grid items-center gap-9 lg:gap-14 ${aside ? "lg:grid-cols-[1fr_1.05fr]" : ""}`}>
            <div className={backdrop ? "lg:max-w-[42%]" : ""}>
              <h1 className="display max-w-4xl text-[clamp(2.9rem,6.4vw,5.75rem)] leading-[0.92]">{title}</h1>
              {children && <div className={`mt-5 max-w-xl text-lg leading-relaxed md:text-xl ${backdrop ? "lg:max-w-[min(28rem,92%)]" : ""}`}>{children}</div>}
            </div>
            {aside}
          </div>
        </div>
        <svg aria-hidden="true" viewBox="0 0 1440 90" preserveAspectRatio="none" className="absolute -bottom-px left-0 h-10 w-full text-void md:h-20"><path fill="currentColor" d="M0 91V48c120-44 240-44 360-6s240 38 360 0 240-38 360 0 240 38 360 0v49z" /></svg>
      </div>
    </>
  );
}
