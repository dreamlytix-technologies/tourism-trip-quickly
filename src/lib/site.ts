export const SITE = {
  name: "Trip Quickly", url: (process.env.SITE_URL ?? "http://localhost:3100").replace(/\/$/, ""),
  phone: "919547142736", phone2: "918967401433", email: "tripquickly12@gmail.com",
  facebook: "https://www.facebook.com/tripquickly24/", instagram: "https://www.instagram.com/tripquickly24/", youtube: "https://www.youtube.com/@Travelwith_tripquickly",
};
export const whatsapp = (text: string) => `https://wa.me/${SITE.phone}?text=${encodeURIComponent(text)}`;
export const tel = (n: string) => `tel:+${n}`;
/** 919547142736 -> +91 95471 42736 */
export const showPhone = (n: string) =>
  n.startsWith("880") ? `+880 ${n.slice(3, 7)} ${n.slice(7)}` : `+${n.slice(0, 2)} ${n.slice(2, 7)} ${n.slice(7)}`;
export const askAbout = (title: string, days: number) => whatsapp(`Hello Trip Quickly, I want to know more about the ${title} tour (${days} days).`);
/** The header and phone menu. The footer has its own list. */
export const NAV = [["/", "Home"], ["/about", "About"], ["/domestic", "Domestic"], ["/international", "International"], ["/offers", "Offers"], ["/hotels", "Hotels"], ["/gallery", "Gallery"], ["/branches", "Branches"]] as const;
