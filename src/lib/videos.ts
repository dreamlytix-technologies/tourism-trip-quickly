/** The newest full videos on the company's YouTube channel, from YouTube's own public feed. No key needed. */
export type Video = { id: string; title: string; full: string; date: string };
// The channel's id with UC replaced by UULF: its full videos, without Shorts.
const FEED = "https://www.youtube.com/feeds/videos.xml?playlist_id=UULFJth5OJqWc4Qmwwf8H4qrxw";
const plain = (s: string) => s.replace(/&(amp|lt|gt|quot|#39);/g, (_, e: string) => ({ amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" })[e]!).trim();

/** Titles end in the channel's name and a row of hashtags. This keeps the part that says what the video is about. */
export function shortTitle(full: string) {
  const words = full.replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\uFE0F\u200D]/gu, "").split(/\s*(?:\|+|\/\/)\s*/).find((part) => part.trim()) ?? "";
  return words.replace(/(\s*#[^\s#]+)+[\s।]*$/u, "").replace(/[#_]/g, (c) => (c === "_" ? " " : "")).replace(/\s+/g, " ").trim() || full;
}
export function readFeed(xml: string): Video[] {
  return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].flatMap(([, entry]) => {
    const get = (tag: string) => entry!.match(new RegExp(`<${tag}>([^<]*)</${tag}>`))?.[1] ?? "";
    const id = get("yt:videoId"), full = plain(get("title")), date = get("published");
    return /^[\w-]{11}$/.test(id) && full && !Number.isNaN(Date.parse(date)) ? [{ id, full, title: shortTitle(full), date }] : [];
  });
}
/** Nothing if YouTube can't be reached. The page then shows only the link to the channel. */
export async function getVideos(count = 6): Promise<Video[]> {
  try {
    const r = await fetch(FEED, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(6000) });
    return r.ok ? readFeed(await r.text()).slice(0, count) : [];
  } catch { return []; }
}
