import type { branch } from "@/db/schema";
import type { Tour } from "./queries";
import { SITE } from "./site";

export const JsonLd = ({ data }: { data: object }) => (
  <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
);
export const travelAgency = (branches: (typeof branch.$inferSelect)[]) => ({
  "@context": "https://schema.org", "@type": "TravelAgency", name: SITE.name, url: SITE.url, email: SITE.email, telephone: `+${SITE.phone}`,
  image: `${SITE.url}/og.jpg`, sameAs: [SITE.facebook, SITE.instagram, SITE.youtube], address: branches.find((b) => b.kind === "head")?.address,
  department: branches.map((b) => ({ "@type": "TravelAgency", name: `${SITE.name}, ${b.name}`, address: b.address, telephone: `+${b.phones[0]?.number}` })),
});
export const touristTrip = (t: Tour) => ({
  "@context": "https://schema.org", "@type": "TouristTrip", name: `${t.title}, ${t.days} days`, url: `${SITE.url}/tours/${t.slug}`, image: t.image ? SITE.url + t.image : undefined,
  itinerary: { "@type": "ItemList", itemListElement: t.route.map((s, i) => ({ "@type": "ListItem", position: i + 1, name: s.name })) },
  provider: { "@type": "TravelAgency", name: SITE.name, url: SITE.url },
  offers: { "@type": "Offer", price: t.salePaise / 100, priceCurrency: "INR", url: `${SITE.url}/tours/${t.slug}` },
});
