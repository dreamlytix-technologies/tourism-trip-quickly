/** The shape of the world: one river from a glacier (d = 0) to the open sea (d = 400). Distances are in scene units along -z; one unit is about 15 metres. */
export const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const AREA = { left: -170, right: 170, start: -40, end: 500 };
export const river = (d: number) => Math.sin(d * 0.031) * 8 + Math.sin(d * 0.012) * 6 + Math.sin(d * 0.071 + 1) * 1.6;
export const zones = (d: number) => ({
  snow: 1 - smooth(74, 126, d), hills: smooth(70, 122, d) * (1 - smooth(160, 204, d)),
  plains: smooth(160, 204, d) * (1 - smooth(262, 284, d)), sea: smooth(262, 296, d),
});
/** x, d, radius, height. The widest one has a flat top for the city. */
export const ISLANDS = [[-21, 314, 13, 7], [22, 332, 11, 6], [-28, 364, 14, 9], [24, 388, 14, 7], [-15, 408, 10, 5], [46, 356, 18, 17], [58, 404, 17, 20], [-54, 394, 19, 19], [-75, 340, 20, 16], [10, 446, 30, 4]] as const;

/** Level ground for the big buildings: x, d, radius, height. */
export const PADS = [[river(80) - 15, 80, 5, 5.2], [river(226) - 11, 226, 5, 1.5], [river(236) + 11.5, 236, 5.5, 1.5], [river(252) - 12, 252, 4.5, 1.5], [river(250) + 32, 252, 8, 2.2]] as const;

/** The land after rain erosion, made by scripts/world-bake/land.ts. */
export type Land = { width: number; depth: number; heights: Float32Array; height: (x: number, z: number) => number };
export async function loadLand(): Promise<Land> {
  const img = await createImageBitmap(await (await fetch("/world/land/height.png")).blob(), { colorSpaceConversion: "none" });
  const c = new OffscreenCanvas(img.width, img.height).getContext("2d", { willReadFrequently: true })!; c.drawImage(img, 0, 0);
  const { data } = c.getImageData(0, 0, img.width, img.height), width = img.width, depth = img.height, heights = new Float32Array(width * depth);
  for (let i = 0; i < heights.length; i++) heights[i] = (data[i * 4]! * 256 + data[i * 4 + 1]!) / 256 - 8;
  return { width, depth, heights, height(x, z) {
    const u = Math.min(width - 1.001, Math.max(0, x - AREA.left)), v = Math.min(depth - 1.001, Math.max(0, -z - AREA.start)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, o = j * width + i;
    return heights[o]! * (1 - a) * (1 - b) + heights[o + 1]! * a * (1 - b) + heights[o + width]! * (1 - a) * b + heights[o + width + 1]! * a * b;
  } };
}

/** Where the camera is for each stop on the page, then how high it flies. */
const STOPS = [0, 58, 134, 212, 288, 366], HIGH = [21, 18, 14, 9.5, 8.5, 10];
const between = (list: number[], f: number) => { const i = Math.min(list.length - 2, Math.max(0, Math.floor(f))), t = Math.min(1, Math.max(0, f - i)); return list[i]! + (list[i + 1]! - list[i]!) * t; };
export const flight = (f: number) => { const d = between(STOPS, f); return { d, x: river(d) * 0.75, y: between(HIGH, f) }; };
