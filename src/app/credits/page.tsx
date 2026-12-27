import type { Metadata } from "next";
import { PageHead } from "@/components/shell/page-head";
import { PHOTOS } from "@/lib/photos";
export const metadata: Metadata = { title: "Photo credits", alternates: { canonical: "/credits" } };
export default function Credits() {
  return (
    <><PageHead small photo="srilanka-1.jpg" title="Photo credits"><p>Destination photos from Wikimedia Commons, resized and cropped. Other photos belong to Trip Quickly. Skies, trees and ground materials in the 3D world are from Poly Haven (CC0).</p></PageHead>
      <main id="main" className="wrap pb-20"><ul className="grid gap-x-10 md:grid-cols-2">{PHOTOS.map((p) => <li key={p.file} className="border-b border-line py-4"><a href={p.page} className="link font-bold">{p.place}: {p.title}</a><p className="text-haze">By {p.author || "unknown author"}. {p.licenseUrl ? <a href={p.licenseUrl} className="link">{p.license}</a> : p.license}</p></li>)}</ul></main></>
  );
}
