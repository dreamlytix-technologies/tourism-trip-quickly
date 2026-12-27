// Turns downloaded Poly Haven (CC0) skies and materials into small files for the 3D world.
// Run: pnpm exec tsx scripts/world-bake/pictures.ts <folder with sky/ and tex/>
import { mkdirSync } from "node:fs";
import sharp from "sharp";
const from = process.argv[2]!, out = "public/world/land";
mkdirSync(out, { recursive: true });

// Skies: keep the half above the horizon and turn each one so its sun sits ahead and to the right.
const W = 2048, H = 1024, AHEAD = 0.5 + Math.atan2(0.42, 1) / (2 * Math.PI);
const info: Record<string, unknown> = {};
await Promise.all(([["clouds", "kloofendal_48d_partly_cloudy_puresky", 1.04], ["gold", "kloppenheim_06_puresky", 1.02], ["dusk", "belfast_sunset_puresky", 1.1], ["night", "qwantani_moonrise_puresky", 0.62]] as const).map(async ([name, file, light]) => {
  const { data } = await sharp(`${from}/sky/${file}.jpg`).resize(W, H, { fit: "fill" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let best = -1, sx = 0, sy = 0;
  for (let y = 0; y < H / 2; y += 2) for (let x = 0; x < W; x += 2) { let v = 0; for (let b = -8; b <= 8; b += 4) for (let a = -8; a <= 8; a += 4) { const o = (Math.max(0, y + b) * W + ((x + a + W) % W)) * 3; v += data[o]! + data[o + 1]! + data[o + 2]! * 0.6; } if (v > best) { best = v; sx = x; sy = y; } }
  const shift = Math.round(sx - AHEAD * W), rows = H / 2, turned = Buffer.alloc(W * rows * 3), low = [0, 0, 0];
  for (let y = 0; y < rows; y++) for (let x = 0; x < W; x++) { const o = (y * W + ((x + shift + 2 * W) % W)) * 3, q = (y * W + x) * 3; for (let c = 0; c < 3; c++) { turned[q + c] = Math.min(255, data[o + c]! * light); if (y > rows - 24 && y < rows - 6 && Math.abs(x - W / 2) < W / 5) low[c]! += turned[q + c]! / (17 * (2 * Math.floor(W / 5))); } }
  await sharp(turned, { raw: { width: W, height: rows, channels: 3 } }).webp({ quality: name === "night" ? 94 : 86, smartSubsample: true }).toFile(`${out}/sky-${name}.webp`);
  info[name] = { horizon: low.map(Math.round), sunUp: ((1 - sy / rows) * 90).toFixed(1) };
}));

// Ground: five materials side by side would bleed into each other, so each keeps its own file.
await Promise.all(([["rock", "rock_face_03", { saturation: 0.32, brightness: 0.98 }], ["snow", "snow_02", { saturation: 0.4, brightness: 1.22 }], ["grass", "forrest_ground_01", { saturation: 0.95, brightness: 0.8 }], ["dry", "withered_grass", { saturation: 0.85, brightness: 0.9 }], ["sand", "aerial_beach_01", { saturation: 1.1, brightness: 1.3 }], ["stone", "red_sandstone_wall", { saturation: 1, brightness: 1.15 }], ["roof", "clay_roof_tiles_02", { saturation: 0.72, brightness: 0.9 }]] as const).map(([name, file, tone]) =>
  sharp(`${from}/tex/${file}_Diffuse.jpg`).resize(name === "rock" || name === "grass" ? 1024 : 512).modulate(tone).webp({ quality: 74 }).toFile(`${out}/${name}.webp`)));
await sharp(`${from}/tex/rock_face_03_nor_gl.jpg`).resize(1024).webp({ quality: 80 }).toFile(`${out}/rock-surface.webp`);

// Water ripples: waves that repeat at the edges, saved as slopes.
const N = 512, r = Buffer.alloc(N * N * 3), waves = Array.from({ length: 70 }, (_, i) => { const f = 2 + Math.floor((i / 70) ** 1.6 * 34), a = i * 2.39996, kx = Math.round(Math.cos(a) * f), ky = Math.round(Math.sin(a) * f), l = Math.hypot(kx, ky) || 1; return [kx, ky, 0.9 / l ** 0.95, i * 1.7]; });
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let gx = 0, gy = 0; for (const [kx, ky, a, p] of waves) { const s = Math.cos(((kx! * x + ky! * y) / N) * 2 * Math.PI + p!) * a!; gx += s * kx! * 0.11; gy += s * ky! * 0.11; } const l = Math.hypot(gx, gy, 1), o = (y * N + x) * 3; r[o] = 127.5 + (gx / l) * 127; r[o + 1] = 127.5 + (gy / l) * 127; r[o + 2] = 127.5 + (1 / l) * 127; }
await sharp(r, { raw: { width: N, height: N, channels: 3 } }).webp({ quality: 82, smartSubsample: true }).toFile(`${out}/ripples.webp`);
console.log(JSON.stringify(info));
