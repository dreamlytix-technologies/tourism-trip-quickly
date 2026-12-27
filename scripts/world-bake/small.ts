// Half-size copies of the heavier files, for phones. Run after the other scripts in this folder.
import sharp from "sharp";
const dir = "public/world/land/";
await Promise.all((["rock", "grass", "trees", "surface"] as const).map(async (n) => { const { width } = await sharp(`${dir}${n}.webp`).metadata(); await sharp(`${dir}${n}.webp`).resize(width / 2).webp({ quality: 78, alphaQuality: 80, exact: n === "trees", smartSubsample: true }).toFile(`${dir}${n}-small.webp`); }));
