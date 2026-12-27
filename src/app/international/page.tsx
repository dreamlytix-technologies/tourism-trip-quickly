import type { Metadata } from "next";
import { SidePage } from "@/components/tour/side-page";
export const revalidate = 300;
export const metadata: Metadata = {
  title: "International tours", alternates: { canonical: "/international" },
  description: "International group tours by region: Thailand, Bali, Vietnam and Singapore, Nepal, Sri Lanka and Maldives, Dubai, Azerbaijan and Europe, with prices.",
};
export default function International() {
  return <SidePage side="international" title="International tours" where="outside India" onward={{ href: "/domestic", title: "Closer to home", text: "Mountains, temples and beaches across India.", photo: "ladakh-0.jpg" }} />;
}
