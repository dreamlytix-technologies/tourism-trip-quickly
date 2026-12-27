// Shapes the land for the 3D world and wears it down with simulated rain. Writes a height map and a fine surface map.
// Run: pnpm exec tsx scripts/world-bake/land.ts [preview.png]
import sharp from "sharp";
import { AREA, ISLANDS, PADS, river, smooth, zones } from "../../src/components/world/land";

const hash = (x: number, y: number) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function noise(x: number, y: number) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const g = (a: number, b: number, dx: number, dy: number) => { const t = hash(a, b) * 6.2832; return Math.cos(t) * dx + Math.sin(t) * dy; };
  const a = g(i, j, fx, fy), b = g(i + 1, j, fx - 1, fy), c = g(i, j + 1, fx, fy - 1), d = g(i + 1, j + 1, fx - 1, fy - 1);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 1.5;
}
const fbm = (x: number, y: number, n = 5) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < n; i++) { s += noise(x * f + i * 17.3, y * f - i * 9.1) * a; a *= 0.5; f *= 2.03; } return s; };
/** Sharp crests, with more detail near the top. */
function ridges(x: number, y: number, n = 6) { let s = 0, a = 0.55, f = 1, w = 1; for (let i = 0; i < n; i++) { let r = 1 - Math.abs(noise(x * f + i * 31.7, y * f + i * 11.9)); r *= r; s += r * a * w; w = Math.min(1, r * 1.5); a *= 0.52; f *= 2.07; } return s; }

const STEP = 0.5, W = (AREA.right - AREA.left) / STEP + 1, H = (AREA.end - AREA.start) / STEP + 1, h = new Float32Array(W * H);
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
  const x = AREA.left + i * STEP, d = AREA.start + j * STEP, bend = smooth(200, 250, d) * (1 - smooth(300, 330, d)), k = zones(d + (fbm(x * 0.022 + 5, 2.2, 5) * 34 - smooth(20, 120, Math.abs(x)) * 14) * bend);
  const wx = x + fbm(x * 0.02, d * 0.02, 3) * 14, wd = d + fbm(x * 0.02 + 40, d * 0.02 + 9, 3) * 14, r = Math.abs(x - river(d)) + fbm(x * 0.05, d * 0.05, 3) * 5;
  const near = smooth(5, 34, r), far = smooth(10, 95, r);
  let y = 0;
  if (k.snow) y += k.snow * (1.6 + near * 5 + near * ridges(wx * 0.0165 + 3.1, wd * 0.0165 + 1.7) * (20 + far * 62));
  if (k.hills) y += k.hills * (1.3 + near * 3 + near * (0.35 + ridges(wx * 0.017 + 8, wd * 0.017, 5)) * (6 + far * 22));
  if (k.plains) y += k.plains * (1.15 + smooth(5, 16, r) * 0.7 + far * (fbm(x * 0.02, d * 0.02) + 0.35) * 6);
  if (k.sea) y -= k.sea * (5.5 + fbm(x * 0.03, d * 0.03) * 2);
  y -= (1 - smooth(2.2, 6.8, r)) * 3.4;
  for (const [ix, id, ir, ih] of ISLANDS) {
    const q = Math.hypot(x - ix, d - id) / ir + fbm(x * 0.07 + ix, d * 0.07, 4) * 0.55, f = 1 - smooth(0, 1, q);
    if (q < 1.9) y = Math.max(y, -5.5 + 5.2 * (1 - smooth(0.75, 1.9, q)) + f * (ir > 20 ? Math.min(1, f * 2.4) * ih : ih * (0.45 + ridges(x * 0.06 + ix, d * 0.06, 4) * 0.8)));
  }
  h[j * W + i] = y;
}

const before = h.slice();
// Rain: each drop runs downhill, picks up soil on steep ground and drops it where it slows.
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const flow = new Float32Array(W * H), brush: [number, number, number][] = []; let sum = 0;
for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const w = 3 - Math.hypot(a, b); if (w > 0) { brush.push([a, b, w]); sum += w; } }
const landRows = Math.floor((282 - AREA.start) / STEP);
for (let n = 0; n < 300_000; n++) {
  let x = 4 + rnd() * (W - 9), y = 4 + rnd() * (landRows - 9), dx = 0, dy = 0, speed = 1, water = 1, soil = 0;
  for (let t = 0; t < 70; t++) {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, o = j * W + i, a = h[o]!, b = h[o + 1]!, c = h[o + W]!, e = h[o + W + 1]!;
    const gx = (b - a) * (1 - v) + (e - c) * v, gy = (c - a) * (1 - u) + (e - b) * u, here = a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + e * u * v;
    dx = dx * 0.08 - gx * 0.92; dy = dy * 0.08 - gy * 0.92; const l = Math.hypot(dx, dy); if (l < 1e-6) break; dx /= l; dy /= l; x += dx; y += dy;
    if (x < 4 || y < 4 || x > W - 6 || y > H - 6) break;
    const i2 = Math.floor(x), j2 = Math.floor(y), u2 = x - i2, v2 = y - j2, p = j2 * W + i2, there = h[p]! * (1 - u2) * (1 - v2) + h[p + 1]! * u2 * (1 - v2) + h[p + W]! * (1 - u2) * v2 + h[p + W + 1]! * u2 * v2, drop = there - here;
    if (here < 0.2) break;
    flow[o]! += water; const can = Math.max(-drop, 0.008) * speed * water * 1.9;
    if (soil > can || drop > 0) { const put = drop > 0 ? Math.min(drop, soil) : (soil - can) * 0.3; soil -= put; h[o]! += put * (1 - u) * (1 - v); h[o + 1]! += put * u * (1 - v); h[o + W]! += put * (1 - u) * v; h[o + W + 1]! += put * u * v; }
    else { const take = Math.min((can - soil) * 0.3, -drop); for (const [a2, b2, w] of brush) h[o + b2 * W + a2]! -= (take * w) / sum; soil += take; }
    speed = Math.sqrt(Math.max(0, speed * speed - drop * 3)); water *= 0.985;
  }
}

// Rain may carve the land but not flood it: only the river bed goes under water.
for (let i = 0; i < h.length; i++) if (before[i]! > 0.7) h[i] = Math.max(h[i]!, 0.7 + (before[i]! - 0.7) * 0.35);

for (const [px, pd, pr, ph] of PADS) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const q = Math.hypot(AREA.left + i * STEP - px, AREA.start + j * STEP - pd); if (q < pr * 2) h[j * W + i] = ph + (h[j * W + i]! - ph) * smooth(pr * 0.85, pr * 2, q); }

// Height: one point per unit, 16 bits split over two colour channels.
const w = (W - 1) / 2 + 1, hh = (H - 1) / 2 + 1, out = Buffer.alloc(w * hh * 3);
let top = -99; for (const v of h) top = Math.max(top, v);
for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) { const v = Math.round((Math.min(120, Math.max(-8, h[j * 2 * W + i * 2]!)) + 8) * 256 / 4) * 4; out[(j * w + i) * 3] = v >> 8; out[(j * w + i) * 3 + 1] = v & 255; }
await sharp(out, { raw: { width: w, height: hh, channels: 3 } }).png({ compressionLevel: 9, palette: false }).toFile("public/world/land/height.png");

// Surface: slope to the side and along the path, plus how sheltered each point is.
const at = (x: number, y: number) => { x = Math.min(W - 1.001, Math.max(0, x)); y = Math.min(H - 1.001, Math.max(0, y)); const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, o = j * W + i; return h[o]! * (1 - u) * (1 - v) + h[o + 1]! * u * (1 - v) + h[o + W]! * (1 - u) * v + h[o + W + 1]! * u * v; };
const tw = 1024, th = Math.round(tw * (H - 1) / (W - 1)), s = (W - 1) / tw, map = Buffer.alloc(tw * th * 3), see = Buffer.alloc(tw * th * 3);
for (let j = 0; j < th; j++) for (let i = 0; i < tw; i++) {
  const x = (i + 0.5) * s, y = (j + 0.5) * s, here = at(x, y), sx = (at(x + 1, y) - at(x - 1, y)) / (2 * STEP), sy = (at(x, y + 1) - at(x, y - 1)) / (2 * STEP), l = Math.hypot(sx, sy, 1);
  let shade = 0; for (const q of [3, 8, 18]) for (let a = 0; a < 8; a++) shade += Math.max(0, Math.min(1.2, (at(x + Math.cos(a * 0.785) * q, y + Math.sin(a * 0.785) * q) - here) / (q * STEP)));
  const o = (j * tw + i) * 3, open = Math.max(0, 1 - shade / 24 * 1.25);
  map[o] = 127.5 - (sx / l) * 127; map[o + 1] = 127.5 - (sy / l) * 127; map[o + 2] = open * 255;
  const light = Math.max(0, (-sx * 0.6 + sy * 0.45 + 0.65) / l) * (0.4 + open * 0.6); see[o] = see[o + 1] = see[o + 2] = here < 0 ? 40 : Math.min(255, light * 255); if (here < 0) see[o + 2] = 120 + here * 8;
}
await sharp(map, { raw: { width: tw, height: th, channels: 3 } }).webp({ quality: 88, smartSubsample: true }).toFile("public/world/land/surface.webp");
if (process.argv[2]) await sharp(see, { raw: { width: tw, height: th, channels: 3 } }).png().toFile(process.argv[2]);
console.log({ grid: [w, hh], surface: [tw, th], top });
