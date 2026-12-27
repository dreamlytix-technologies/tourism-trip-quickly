import type { Stop } from "@/db/schema";
import { TINTS } from "@/lib/tints";

const W = 640, H = 400, PAD = 62, PAD_Y = 34;
type Point = { x: number; y: number; names: string[]; order: number[] };

/** Real stop positions on a plain grid. No borders are drawn. Decorative: the same stops are listed as text beside it. */
export function RouteMap({ stops }: { stops: Stop[] }) {
  const at = stops.flatMap((s, i) => (s.lat === null || s.lng === null ? [] : [{ name: s.name, lat: s.lat, lng: s.lng, i }]));
  if (new Set(at.map((s) => `${s.lat},${s.lng}`)).size < 2) return null;
  // When the journey from Kolkata dwarfs the tour itself, zoom to the tour and let Kolkata sit at the map's edge.
  const span = (xs: typeof at) => Math.hypot(Math.max(...xs.map((s) => s.lat)) - Math.min(...xs.map((s) => s.lat)), Math.max(...xs.map((s) => s.lng)) - Math.min(...xs.map((s) => s.lng)));
  const local = at.filter((s) => s.name !== "Kolkata");
  const zoomed = local.length < at.length && new Set(local.map((s) => `${s.lat},${s.lng}`)).size > 1 && span(at) > span(local) * 2;
  const fit = zoomed ? local : at;
  const lats = fit.map((s) => s.lat), lngs = fit.map((s) => s.lng);
  const midLat = (Math.min(...lats) + Math.max(...lats)) / 2, midLng = (Math.min(...lngs) + Math.max(...lngs)) / 2;
  const squeeze = Math.cos((midLat * Math.PI) / 180);
  const spanX = (Math.max(...lngs) - Math.min(...lngs)) * squeeze, spanY = Math.max(...lats) - Math.min(...lats);
  const k = Math.min((W - PAD * 2) / Math.max(spanX, 0.02), (H - PAD_Y * 2) / Math.max(spanY, 0.02));
  const pos = at.map((s) => {
    const dx = (s.lng - midLng) * squeeze * k, dy = -(s.lat - midLat) * k;
    const pull = zoomed && s.name === "Kolkata" ? Math.min(1, (W / 2 - 26) / Math.abs(dx || 1), (H / 2 - 26) / Math.abs(dy || 1)) : 1;
    return { ...s, x: W / 2 + dx * pull, y: H / 2 + dy * pull };
  });

  // Stops closer than a marker's width share one marker.
  const points: Point[] = [];
  for (const p of pos) {
    const near = points.find((q) => Math.hypot(q.x - p.x, q.y - p.y) < 26);
    if (near) { if (!near.names.includes(p.name)) near.names.push(p.name); near.order.push(p.i + 1); }
    else points.push({ x: p.x, y: p.y, names: [p.name], order: [p.i + 1] });
  }
  const legs = pos.map((p) => points.find((q) => q.order.includes(p.i + 1))!).filter((p, i, a) => p !== a[i - 1]);
  const line = legs.slice(1).map((b, i) => {
    const a = legs[i]!, bend = 0.14, mx = (a.x + b.x) / 2 - (b.y - a.y) * bend, my = (a.y + b.y) / 2 + (b.x - a.x) * bend;
    return `M${a.x.toFixed(1)} ${a.y.toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
  }).join("");

  // Place each name where it does not cover a marker or another name. Widths are for the phone size, the larger of the two.
  const boxes = points.map((p) => ({ x1: p.x - 15, x2: p.x + 15, y1: p.y - 15, y2: p.y + 15 }));
  const labels = points.flatMap((p) => {
    const text = zoomed && p.names.includes("Kolkata") ? (at.at(-1)?.name === "Kolkata" ? "To and from Kolkata" : "From Kolkata") : p.names.length > 1 ? `${p.names[0]} +${p.names.length - 1}` : p.names[0]!;
    const w = text.length * 7.9;
    for (const [x, y, anchor] of [[p.x + 20, p.y + 6, "start"], [p.x - 20, p.y + 6, "end"], [p.x, p.y - 22, "middle"], [p.x, p.y + 30, "middle"], [p.x - 12, p.y - 22, "end"], [p.x + 12, p.y - 22, "start"], [p.x - 12, p.y + 30, "end"], [p.x + 12, p.y + 30, "start"]] as const) {
      const x1 = anchor === "start" ? x : anchor === "end" ? x - w : x - w / 2;
      const b = { x1, x2: x1 + w, y1: y - 15, y2: y + 5 };
      if (b.x1 < 4 || b.x2 > W - 4 || b.y1 < -4 || b.y2 > H || boxes.some((o) => b.x1 < o.x2 && b.x2 > o.x1 && b.y1 < o.y2 && b.y2 > o.y1)) continue;
      boxes.push(b);
      return [{ x, y, anchor, text }];
    }
    return [];
  });
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" aria-hidden="true">
      <defs>
        <linearGradient id="map-line" x1="0" y1="1" x2="1" y2="0"><stop stopColor="var(--color-violet)" /><stop offset=".5" stopColor="var(--color-pink)" /><stop offset="1" stopColor="var(--color-coral)" /></linearGradient>
        <radialGradient id="map-fade"><stop stopColor="#fff" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
        <mask id="map-edge"><rect width={W} height={H} fill="url(#map-fade)" /></mask>
      </defs>
      <g mask="url(#map-edge)" fill="var(--color-haze)" fillOpacity=".4">{Array.from({ length: 16 * 12 }, (_, i) => <circle key={i} cx={(i % 16) * 42 + 5} cy={Math.floor(i / 16) * 41 + 4} r="1.4" />)}</g>
      <path d={line} pathLength="1" className="draw" fill="none" stroke="url(#map-line)" strokeWidth="4" strokeLinecap="round" />
      {points.map((p, i) => (
        <g key={p.order[0]}><circle cx={p.x} cy={p.y} r="17" fill="var(--color-abyss)" /><circle cx={p.x} cy={p.y} r="13.5" fill={`var(--color-${TINTS[i % TINTS.length]})`} /><text x={p.x} y={p.y + 5} textAnchor="middle" fontSize="14" fontWeight="800" fill="var(--color-ink)">{p.order[0]}</text></g>
      ))}
      {labels.map((l) => <text key={l.text} x={l.x} y={l.y} textAnchor={l.anchor} className="text-[17px] font-normal md:text-[14px]" fill="var(--color-frost)" stroke="var(--color-abyss)" strokeWidth="5" paintOrder="stroke">{l.text}</text>)}
    </svg>
  );
}
