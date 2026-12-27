// Downloads the chosen Wikimedia Commons photos and records their credits in content/photos.json.
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

// candidate -> [place, tours that show it]
const PICKS: Record<string, [string, string[]]> = {
  "kashmir-3": ["Dal Lake, Srinagar", ["kashmir-10d"]], "gulmarg-4": ["Gulmarg", ["kashmir-9d"]], "kashmir-1": ["Dal Lake, Srinagar", ["kashmir-6d"]], "kashmir-4": ["Dal Lake, Srinagar", ["kashmir-vaishno-devi-13d"]],
  "ladakh-0": ["Pangong Lake, Ladakh", ["leh-ladakh-14d"]], "ladakh-2": ["Pangong Lake, Ladakh", ["leh-ladakh-6d"]], "kedarnath-2": ["Kedarnath", ["kedarnath-9d"]],
  "andaman-0": ["Radhanagar Beach, Andaman", ["andaman-7d"]], "andaman-1": ["Radhanagar Beach, Andaman", ["andaman-5d"]], "andaman-4": ["Radhanagar Beach, Andaman", ["andaman-6d"]],
  "balicliff-1": ["Nusa Penida, Bali", ["bali-6d"]], "kerala-1": ["Alleppey, Kerala", ["kerala-10d"]], "munnar-2": ["Munnar, Kerala", ["kerala-6d"]], "kerala-4": ["Alleppey, Kerala", ["kerala-13d"]],
  "goa-2": ["Goa", ["goa-9d"]], "goa-1": ["Palolem, Goa", ["goa-5d"]], "goa-3": ["Palolem, Goa", ["goa-8d"]], "goa-0": ["Palolem, Goa", ["goa-6d"]],
  "manali-3": ["Solang Valley, Manali", ["shimla-kullu-manali-10d"]], "manali-1": ["Solang Valley, Manali", ["shimla-manali-9d"]], "manali-2": ["Solang Valley, Manali", ["shimla-manali-6d"]],
  "spiti-1": ["Key Monastery, Spiti", ["spiti-valley-14d"]], "thailand-1": ["Phi Phi Islands, Thailand", ["phuket-krabi-5d"]], "thailand-0": ["Phi Phi Islands, Thailand", ["phuket-krabi-bangkok-6d"]],
  "bangkok-1": ["Wat Arun, Bangkok", ["thailand-5d"]], "bangkok-0": ["Wat Arun, Bangkok", ["thailand-4d"]], "dubai-4": ["Dubai", ["dubai-5d"]], "vietnam-3": ["Ha Long Bay, Vietnam", ["vietnam-5d"]], "srilanka-1": ["Sigiriya, Sri Lanka", ["sri-lanka-6d"]],
  "rajasthan-1": ["Hawa Mahal, Jaipur", ["rajasthan-6d"]], "jaisalmer-0": ["Jaisalmer Fort", ["rajasthan-15d", "rajasthan-11d"]], "singapore-4": ["Marina Bay, Singapore", ["singapore-malaysia-6d"]], "maldives-1": ["Maldives", ["maldives-5d"]],
  "varanasi-0": ["Varanasi", ["varanasi-3d"]], "varanasi-1": ["Varanasi", ["varanasi-ayodhya-4d", "north-india-13d"]], "tawang-2": ["Tawang Monastery", ["arunachal-pradesh-9d"]], "tawang-0": ["Tawang Monastery", ["arunachal-pradesh-10d"]],
  "darjeeling-4": ["Kangchenjunga from Darjeeling", ["darjeeling-3d"]], "sundarbans-4": ["Sundarbans", ["sundarbans-3d"]], "haridwar-2": ["Rishikesh", ["haridwar-rishikesh-8d"]], "haridwar-4": ["Rishikesh", ["haridwar-ayodhya-9d"]],
  "paris-1": ["Paris", ["europe-9d"]], "nepal-0": ["Pokhara, Nepal", ["nepal-9d"]], "meghalaya-1": ["Nohkalikai Falls, Cherrapunji", ["shillong-cherrapunji-7d"]], "kl-0": ["Kuala Lumpur", ["langkawi-kuala-lumpur-5d"]],
  "ooty-0": ["Nilgiri hills, Ooty", ["coimbatore-ooty-mysuru-6d"]], "kanyakumari-1": ["Kanyakumari", ["kerala-kanyakumari-9d"]], "kanyakumari-4": ["Kanyakumari", ["tirupati-kanyakumari-8d"]],
};
const found = JSON.parse(await readFile(".cache/photos/c.json", "utf8"));
await mkdir("public/media/photos", { recursive: true });
const out = [];
for (const [key, [place, tours]] of Object.entries(PICKS)) {
  const [name, i] = key.split("-") as [string, string], c = found[name][Number(i)], file = `public/media/photos/${key}.jpg`;
  if (!existsSync(file)) {
    for (let tries = 0; ; tries++) {
      const r = await fetch(c.thumb.replace(/\/\d+px-/, "/1920px-"), { headers: { "user-agent": "photo-picker/1.0 (node fetch)" }, signal: AbortSignal.timeout(30_000) });
      if (r.ok) { await writeFile(file, await sharp(Buffer.from(await r.arrayBuffer())).resize({ width: 1920 }).jpeg({ quality: 76, mozjpeg: true }).toBuffer()); break; }
      if (tries > 4) throw new Error(`${r.status} ${key}`);
      await new Promise((s) => setTimeout(s, Math.min(Number(r.headers.get("retry-after")) || 10, 60) * 1000));
    }
    await new Promise((s) => setTimeout(s, 800));
  }
  out.push({ file: file.replace("public", ""), place, tours, title: c.title.replace(/^File:|\.jpe?g$/gi, ""), author: c.author, license: c.license, licenseUrl: c.licenseUrl, page: c.page });
}
await writeFile("content/photos.json", JSON.stringify(out, null, 1));
console.log(out.length, "photos");
