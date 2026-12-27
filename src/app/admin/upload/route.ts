import { currentPerson } from "@/lib/admin/access";
import { MAX_UPLOAD, savePhoto } from "@/lib/admin/storage";
import { isAdmin, Refused } from "@/lib/admin/types";

const no = (error: string, status: number) => Response.json({ error }, { status });
export async function POST(req: Request) {
  const origin = req.headers.get("origin"); // Only our own pages may send photos.
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== req.headers.get("host")) return no("Send photos from the admin panel.", 403);
  const who = await currentPerson();
  if (!who) return no("You are signed out. Sign in again in another tab.", 401);
  if (!isAdmin(who)) return no("Only an admin can add photos.", 403);
  if (Number(req.headers.get("content-length") ?? Infinity) > MAX_UPLOAD) return no("This photo is too big. Use one under 4 MB.", 413);
  try {
    return Response.json({ path: await savePhoto(new Uint8Array(await req.arrayBuffer())) });
  } catch (e) {
    if (e instanceof Refused) return no(e.message, 400);
    console.error("Photo not saved", e);
    return no("The photo was not saved. Try again in a minute.", 500);
  }
}
