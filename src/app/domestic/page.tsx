import type { Metadata } from "next";
import { SidePage } from "@/components/tour/side-page";
export const revalidate = 300;
export const metadata: Metadata = {
  title: "Domestic tours", alternates: { canonical: "/domestic" },
  description: "Domestic group tours across India by region: Kashmir and Ladakh, Himachal, Bengal and Sikkim, Rajasthan, Goa, Kerala, Andaman and more, with prices.",
};
export default function Domestic() {
  return <SidePage side="national" title="Domestic tours" where="across India" onward={{ href: "/international", title: "Or fly abroad", text: "Bali, Thailand, Dubai, Nepal and more.", photo: "balicliff-1.jpg" }} />;
}
