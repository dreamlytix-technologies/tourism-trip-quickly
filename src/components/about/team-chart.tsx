import Image from "next/image";
import { sampleStaff } from "@/lib/sample-team";
import { TINTS, tint } from "@/lib/tints";

type Leader = readonly [name: string, role: string, photo: string];
const KIND: Record<string, string> = { head: "Head office", corporate: "Corporate office", international: "Bangladesh office" };
const Face = ({ p: [name, role, photo], big }: { p: Leader; big?: boolean }) => (
  <>
    <Image src={`/media/team/${photo}.webp`} alt="" width={223} height={223} sizes={big ? "9rem" : "7rem"} className={`mx-auto rounded-full border-4 border-(--tint) bg-abyss object-cover ${big ? "size-28 md:size-36" : "size-20 md:size-28"}`} />
    <h3 className={`display mt-2.5 ${big ? "text-2xl md:text-3xl" : "text-lg md:text-xl"}`}>{name}</h3>
    <p className="text-sm leading-snug text-haze">{role}</p>
  </>
);

/** The company as a chart: the managing director, the three who lead with him, then every branch. The lines are drawn in globals.css. */
export function TeamChart({ team, branches }: { team: readonly Leader[]; branches: { slug: string; name: string; kind: string }[] }) {
  const [top, ...leaders] = team;
  return (
    <div className="chart mt-8">
      <div style={tint(TINTS[0]!)} className="text-center"><Face p={top!} big /></div>
      <ul className="chart-leaders">
        {leaders.map((p, i) => <li key={p[0]} style={tint(TINTS[i + 1]!)} className="text-center"><Face p={p} /></li>)}
      </ul>
      <ul aria-label="Branches" className="chart-branches">
        {branches.map((b, i) => {
          const staff = sampleStaff(i), name = b.name.replace(", Bangladesh", "");
          return (
            <li key={b.slug} style={tint(TINTS[i % TINTS.length]!)}>
              <div className="h-full overflow-hidden rounded-xl border border-line bg-abyss shadow-sm">
                <div className="bg-(--tint) px-3 py-2 text-ink"><h3 className="leading-tight font-semibold">{name}</h3><p className="text-xs">{KIND[b.kind] ?? "Branch"}</p></div>
                {staff.length > 0 && (
                  <ul className="space-y-2.5 p-3">
                    {staff.map((p) => (
                      <li key={p.name} className="flex items-center gap-2.5">
                        <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-[color-mix(in_srgb,var(--tint)_28%,transparent)] text-xs font-semibold">{p.name.split(" ").map((w) => w[0]).join("")}</span>
                        <p className="min-w-0 text-sm leading-tight font-semibold">{p.name}<span className="block text-xs font-normal text-haze">{p.role}</span></p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
