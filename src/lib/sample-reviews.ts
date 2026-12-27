import type { Reviews } from "./reviews";
import { SITE } from "./site";

/** Made-up reviews, to see the design before Google is connected. Only for a site on this computer, whatever the setting says. */
export const samplesOn = () => process.env.REVIEWS_SAMPLE === "1" && /^http:\/\/localhost(:\d+)?$/.test(SITE.url);
const MAPS = "https://www.google.com/maps";
const PEOPLE: [author: string, rating: number, when: string, text: string][] = [
  ["Ananya Sen", 5, "2 weeks ago", "Kashmir with my parents. Hotels were clean, the food was homely, and the tour manager looked after everyone from Kolkata and back."],
  ["Rohit Ghosh", 5, "a month ago", "Our first trip to Goa by train. Everything was on time and we never had to look for a meal or a cab. The beach days had enough free time too."],
  ["Priya Mondal", 4, "a month ago", "Good trip to Darjeeling and well planned. The early start for Tiger Hill was worth it. One hotel was a little far from the market."],
  ["Sourav Dutta", 5, "2 months ago", "Took the Bali tour for our honeymoon. Airport pick-up, hotel and sightseeing were all arranged. We only had to enjoy it."],
  ["Farhana Akter", 5, "3 months ago", "We joined from Rajshahi. The team explained every step on the phone and answered at any hour. We will travel with them again."],
  ["Debjit Roy", 4, "4 months ago", "Kedarnath was well managed, even with the crowd. Keep some extra time for the walk. The group felt like family by the end."],
];
export const sampleReviews = (): Reviews => ({
  sample: true, rating: 4.7, count: 128, all: MAPS, write: MAPS,
  reviews: PEOPLE.map(([author, rating, when, text], i) => ({ id: `sample-${i}`, author, profile: null, photo: null, rating, when, text, lang: "en", url: MAPS, report: null })),
});
