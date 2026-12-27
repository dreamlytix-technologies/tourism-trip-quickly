import { AwsClient } from "aws4fetch";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { Refused } from "./types";

/** Cloudflare R2 when its settings exist, otherwise a folder on this computer. Either way the site serves them from /uploads. */
const NAME = /^[0-9a-f-]{36}\.webp$/;
const r2 = () => {
  const { R2_ACCOUNT_ID: account, R2_ACCESS_KEY_ID: accessKeyId, R2_SECRET_ACCESS_KEY: secretAccessKey, R2_BUCKET: bucket } = process.env;
  if (!account || !accessKeyId || !secretAccessKey || !bucket) return null;
  const client = new AwsClient({ accessKeyId, secretAccessKey, service: "s3", region: "auto" });
  return (name: string, init?: RequestInit) => client.fetch(`https://${account}.r2.cloudflarestorage.com/${bucket}/${name}`, init);
};
const folder = () => join(/* turbopackIgnore: true */ process.cwd(), "uploads");

export async function readPhoto(name: string): Promise<Uint8Array<ArrayBuffer> | null> {
  if (!NAME.test(name)) return null;
  const cloud = r2();
  if (cloud) {
    const r = await cloud(name);
    if (r.status === 404) return null;
    if (!r.ok) throw new Error(`Photo storage answered ${r.status}`);
    return new Uint8Array(await r.arrayBuffer());
  }
  return readFile(join(folder(), name)).then((b) => new Uint8Array(b), () => null);
}

export const MAX_UPLOAD = 4_000_000; // Vercel refuses bodies over 4.5 MB. The browser shrinks photos first.
/** Redraws the picture, which drops anything hidden in the file, including where it was taken. */
export async function redraw(bytes: Uint8Array) {
  if (bytes.length > MAX_UPLOAD) throw new Refused("This photo is too big. Use one under 4 MB.");
  try {
    const image = sharp(bytes, { limitInputPixels: 60_000_000 }), { format } = await image.metadata();
    if (!["jpeg", "png", "webp", "heif", "gif"].includes(format ?? "")) throw new Error("Not a photo");
    return await image.rotate().resize(2400, 2400, { fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
  } catch { throw new Refused("This file could not be read as a photo. Use a JPG, PNG or WebP."); }
}
export async function savePhoto(bytes: Uint8Array) {
  const picture = await redraw(bytes), name = `${randomUUID()}.webp`, cloud = r2();
  if (cloud) {
    const r = await cloud(name, { method: "PUT", body: new Uint8Array(picture), headers: { "content-type": "image/webp" } });
    if (!r.ok) throw new Error(`Photo storage answered ${r.status}`);
  } else {
    await mkdir(folder(), { recursive: true });
    await writeFile(join(folder(), name), picture);
  }
  return `/uploads/${name}`;
}
