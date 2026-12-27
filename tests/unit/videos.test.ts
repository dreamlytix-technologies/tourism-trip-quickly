import { expect, test } from "vitest";
import { readFeed, shortTitle } from "../../src/lib/videos";

test("the feed gives safe videos with short titles", () => {
  const entry = (id: string, title: string) => `<entry><yt:videoId>${id}</yt:videoId><title>${title}</title><published>2026-09-23T12:36:06+00:00</published></entry>`;
  expect(readFeed(`<feed><title>Channel</title>${entry("Pskd1OSvMgI", "Goa &amp; Kerala || Trip Quickly #shorts")}${entry("bad id", "x")}</feed>`)).toEqual([{ id: "Pskd1OSvMgI", full: "Goa & Kerala || Trip Quickly #shorts", title: "Goa & Kerala", date: "2026-09-23T12:36:06+00:00" }]);
  expect(readFeed("<html>Not found</html>")).toEqual([]);
});
test("titles lose emoji, the channel name and closing hashtags, but keep hashtags inside the sentence", () => {
  expect(shortTitle("✈️ হঠাৎ Flight Cancel হলে কী করবেন?  || Trip Quickly with Supriyo || #flight ")).toBe("হঠাৎ Flight Cancel হলে কী করবেন?");
  expect(shortTitle("Offer 🥳 #GOA মাত্র ₹8,999/- থেকে || Trip Quickly Tourism")).toBe("Offer GOA মাত্র ₹8,999/- থেকে");
  expect(shortTitle("#rajasthan #travel")).toBe("#rajasthan #travel");
});
