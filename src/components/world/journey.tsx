"use client";
import { Component, lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Plane, Roll } from "../shell/icons";
import type { Pilot } from "./scene";

const load = () => import("./scene");
const Scene = lazy(load);

/** 3D only where it will run well: no reduced motion, no data saver, enough memory, and a real graphics chip. */
function canFly() {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || nav.connection?.saveData || (nav.deviceMemory ?? 8) < 4 || (nav.hardwareConcurrency ?? 8) < 4) return false;
  const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  // Some browsers draw 3D on the main processor when there is no graphics chip. That is far too slow here.
  const info = gl?.getExtension("WEBGL_debug_renderer_info"), chip = gl && info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return !!gl && !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(chip);
}
class Fallback extends Component<{ children: React.ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override render() { return this.state.failed ? null : this.props.children; }
}
const round = "grid size-10 place-items-center rounded-full shadow-md transition-[scale] hover:scale-110 active:scale-95";
const watchTheme = (changed: () => void) => { const o = new MutationObserver(changed); o.observe(document.documentElement, { attributeFilter: ["data-theme"] }); return () => o.disconnect(); };

/** The page scrolls over one 3D world. Every child marked data-stop is a place the plane flies to. */
export function Journey({ stops, children }: { stops: { id: string; name: string }[]; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null), pilot = useRef<Pilot>({ at: 0, x: 0, y: 0, roll: 0, side: 1 });
  const [near, setNear] = useState(0), [mode, setMode] = useState<{ small: boolean }>(), [ready, setReady] = useState(false), [visible, setVisible] = useState(true);
  const night = useSyncExternalStore(watchTheme, () => document.documentElement.dataset.theme === "dark", () => false);

  useEffect(() => {
    const el = box.current!, list = [...el.querySelectorAll<HTMLElement>("[data-stop]")];
    const read = () => {
      const eye = innerHeight / 2, mid = list.map((s, i) => { const r = s.getBoundingClientRect(); return i ? r.top + r.height / 2 : r.top + Math.min(r.height, innerHeight) / 2; });
      let at = 0;
      for (let i = 0; i < mid.length - 1; i++) if (mid[i]! <= eye) at = i + Math.min(1, (eye - mid[i]!) / (mid[i + 1]! - mid[i]!));
      pilot.current.at = at;
      const n = Math.round(at);
      pilot.current.side = Number(list[n]!.dataset.plane ?? 1);
      setNear(n);
    };
    const point = (e: PointerEvent) => { if (e.pointerType === "mouse") { pilot.current.x = (e.clientX / innerWidth) * 2 - 1; pilot.current.y = (e.clientY / innerHeight) * 2 - 1; } };
    const seen = new IntersectionObserver(([e]) => setVisible(e!.isIntersecting));
    read(); seen.observe(el);
    addEventListener("scroll", read, { passive: true }); addEventListener("resize", read); addEventListener("pointermove", point, { passive: true });
    // The picture shows first. The 3D code comes once the page is usable: sooner on computers, later on phones.
    let timer: ReturnType<typeof setTimeout> | undefined;
    const small = matchMedia("(pointer: coarse), (max-width: 48rem)").matches, events = ["pointerdown", "scroll", "keydown"] as const;
    const go = () => { events.forEach((e) => removeEventListener(e, go)); clearTimeout(timer); if (canFly()) load().then(() => setMode({ small })).catch(() => {}); };
    timer = setTimeout(go, small ? 3500 : 250); events.forEach((e) => addEventListener(e, go, { once: true, passive: true }));
    return () => { clearTimeout(timer); seen.disconnect(); events.forEach((e) => removeEventListener(e, go)); removeEventListener("scroll", read); removeEventListener("resize", read); removeEventListener("pointermove", point); };
  }, []);

  return (
    <div ref={box} data-world={ready ? "live" : "still"} className="relative -mt-16">
      <div className="sticky top-0 h-svh overflow-hidden">
        {stops.map((s, i) => <div key={s.id} aria-hidden="true" data-still={i} className={`still absolute inset-0 transition-opacity duration-700 ${i === near && !ready ? "" : "opacity-0"} ${Math.abs(i - near) > 1 || (i && !near) ? "hidden" : ""}`} />)}
        {mode && <Fallback><Suspense><div className={`absolute inset-0 transition-opacity duration-700 ${ready ? "" : "opacity-0"}`}><Scene pilot={pilot} night={night} small={mode.small} visible={visible} onReady={() => setReady(true)} onSlow={() => { setReady(false); setMode(undefined); }} /></div></Suspense></Fallback>}
        {/* A flight path. The plane sits at the current stop; pointing at the path shows every name. */}
        <nav aria-label="Fly to" className="group/path absolute top-1/2 right-5 z-20 hidden -translate-y-1/2 rounded-full bg-[#0c1033]/80 px-0.5 py-2 text-white shadow-lg backdrop-blur-md lg:block">
          <span aria-hidden="true" className="absolute inset-x-0 top-[1.625rem] bottom-[1.625rem] mx-auto w-0.5 rounded-full bg-white/25"><span className="block size-full origin-top rounded-full bg-coral transition-[scale] duration-500 motion-reduce:transition-none" style={{ scale: `1 ${near / (stops.length - 1)}` }} /></span>
          <ol>
            {stops.map((s, i) => (
              <li key={s.id}>
                <a href={`#${s.id}`} aria-current={i === near ? "true" : undefined} className="group/stop relative grid size-9 place-items-center rounded-full">
                  <span aria-hidden="true" className={`size-2 rounded-full transition-[scale] group-hover/stop:scale-150 ${i < near ? "bg-coral" : "bg-white"}`} />
                  <span className={`absolute top-1/2 right-full -translate-y-1/2 pr-2.5 transition-opacity duration-200 ${i === near ? "" : "pointer-events-none opacity-0 group-focus-within/path:pointer-events-auto group-focus-within/path:opacity-100 group-hover/path:pointer-events-auto group-hover/path:opacity-100"}`}>
                    <span className={`block rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap shadow-md transition-colors ${i === near ? "bg-coral text-ink" : "bg-[#0c1033]/90 text-white group-hover/stop:bg-white group-hover/stop:text-ink"}`}>{s.name}</span>
                  </span>
                </a>
              </li>
            ))}
          </ol>
          <span aria-hidden="true" className="pointer-events-none absolute top-2 left-0.5 grid size-9 place-items-center transition-[translate] duration-500 ease-out motion-reduce:transition-none" style={{ translate: `0 ${near * 2.25}rem` }}>
            <span className="grid size-6.5 place-items-center rounded-full bg-coral text-ink shadow-md"><Plane className="size-4 rotate-90" /></span>
          </span>
        </nav>
        {ready && (
          <div className="absolute bottom-24 left-5 z-20 flex gap-2 md:bottom-6">
            <button type="button" onClick={() => { pilot.current.roll += 1; }} aria-label="Do a barrel roll" title="Do a barrel roll" className={`${round} bg-marigold text-ink max-md:hidden`}><Roll /></button>
          </div>
        )}
      </div>
      <div className="pointer-events-none relative z-10 -mt-[100svh] overflow-x-clip [&_[data-panel]]:pointer-events-auto">{children}</div>
    </div>
  );
}
