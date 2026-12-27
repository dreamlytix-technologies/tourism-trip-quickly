"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { type RefObject, use, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { AREA, flight, ISLANDS, type Land, loadLand, river, smooth } from "./land";
import { buildMaterial, groundMaterial, mistMaterial, plainMaterial, shared, skyMaterial, treeMaterial, waterMaterial } from "./materials";
import * as make from "./models";
import { buildPlane } from "./plane";

type Light = { sky: "clouds" | "gold" | "dusk" | "night"; haze: string; hazeSun: string; sun: string; power: number; from: [number, number, number]; above: string; below: string; fill: number; tree: string };
const CLEAR: Light = { sky: "clouds", haze: "#b9cde2", hazeSun: "#d3dfea", sun: "#fff1da", power: 4.1, from: [0.6, 0.72, 0.42], above: "#b4cff2", below: "#8a836d", fill: 1.75, tree: "#ffffff" };
const GOLD: Light = { sky: "gold", haze: "#d3c3ae", hazeSun: "#f3cf98", sun: "#ffc98a", power: 4.6, from: [0.62, 0.36, -0.7], above: "#b6c3d8", below: "#8a6d4e", fill: 1.6, tree: "#ffe6c4" };
const DUSK: Light = { sky: "dusk", haze: "#d9b9ad", hazeSun: "#ffd9a8", sun: "#ffb98a", power: 3.8, from: [0.55, 0.34, -0.76], above: "#b4aed0", below: "#80686a", fill: 1.7, tree: "#f3d0bf" };
const NIGHT: Light = { sky: "night", haze: "#3f5478", hazeSun: "#667a98", sun: "#b4c8ff", power: 2.3, from: [0.33, 0.3, -0.9], above: "#6f93d6", below: "#2c3a58", fill: 1.5, tree: "#62779a" };
/** One light for each stop on the page: snow line, high passes, tea hills, temple towns, beach, open sea. */
const DAY = [CLEAR, CLEAR, { ...CLEAR, haze: "#c3d2dc", hazeSun: "#dfe2d8" }, GOLD, { ...CLEAR, haze: "#c0d8e6" }, DUSK];

/** Lets the page answer taps and scrolls between heavy steps. */
const breathe = () => new Promise<void>((done) => setTimeout(done, 0));
/** Pictures are unpacked away from the main thread, already the right way up. */
const texture = async (file: string, kind: "color" | "data" | "sky", repeat = true) => {
  const image = await createImageBitmap(await (await fetch(`/world/land/${file}.webp`)).blob(), { imageOrientation: file.startsWith("surface") ? "from-image" : "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" }), t = new THREE.Texture(image);
  t.flipY = false; t.needsUpdate = true;
  if (kind === "color") t.colorSpace = THREE.SRGBColorSpace;
  if (kind === "sky") { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; } else if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 6; }
  return t;
};
async function loadAll(small: boolean) {
  const [land, clouds, gold, dusk, night, rock, snow, grass, dry, sand, stone, roof, ripples, trees, surface, rockSurface] = await Promise.all([loadLand(), texture("sky-clouds", "sky"), texture("sky-gold", "sky"), texture("sky-dusk", "sky"), texture("sky-night", "sky"),
    texture(small ? "rock-small" : "rock", "color"), texture("snow", "color"), texture(small ? "grass-small" : "grass", "color"), texture("dry", "color"), texture("sand", "color"), texture("stone", "color"), texture("roof", "color"), texture("ripples", "data"), texture(small ? "trees-small" : "trees", "sky"), texture(small ? "surface-small" : "surface", "data", false), small ? null : texture("rock-surface", "data")]);
  trees.generateMipmaps = true; trees.minFilter = THREE.LinearMipmapLinearFilter; trees.wrapS = THREE.ClampToEdgeWrapping; trees.anisotropy = 4; surface.anisotropy = 8;
  await breathe(); const ground = groundShape(land, small); await breathe(); const forest = plant(land, small), mist = drift(); await breathe();
  return { shapes: { ground, trees: forest, mist }, land, sky: { clouds, gold, dusk, night }, rock, snow, grass, dry, sand, stone, roof, ripples, trees, surface, rockSurface: rockSurface ?? ripples };
}
let files: ReturnType<typeof loadAll> | undefined;
export const loadFiles = (small: boolean) => (files ??= loadAll(small));

const random = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const patch = (x: number, z: number) => Math.sin(x * 0.11 + Math.sin(z * 0.07) * 2.3) * Math.cos(z * 0.093 + Math.sin(x * 0.051) * 2) + Math.sin(x * 0.31 + z * 0.23) * 0.35;

function groundShape(land: Land, small: boolean) {
  const step = small ? 2 : 1, w = Math.floor((land.width - 1) / step) + 1, d = Math.floor((land.depth - 1) / step) + 1, pos = new Float32Array(w * d * 3), index = new Uint32Array((w - 1) * (d - 1) * 6);
  for (let j = 0, i = 0; j < d; j++) for (let k = 0; k < w; k++, i += 3) { pos[i] = AREA.left + k * step; pos[i + 1] = land.heights[j * step * land.width + k * step]!; pos[i + 2] = -(AREA.start + j * step); }
  for (let j = 0, i = 0; j < d - 1; j++) for (let k = 0; k < w - 1; k++) { const a = j * w + k, b = a + w; index[i++] = a; index[i++] = a + 1; index[i++] = b; index[i++] = b; index[i++] = a + 1; index[i++] = b + 1; }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(index, 1)); g.computeVertexNormals(); return g;
}
/** Cards for trees and mist: a place and size, then which picture, brightness and width. */
function cards(list: [number, number, number, number, number, number, number, number][]) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute("spot", new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((c) => c.slice(0, 4))), 4)); g.setAttribute("look", new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((c) => c.slice(4))), 4)); g.instanceCount = list.length; return g;
}
function plant(land: Land, small: boolean) {
  const r = random(11), out: Parameters<typeof cards>[0] = [], n = small ? 0.45 : 1;
  const grow = (count: number, from: number, to: number, spread: number, kind: () => number, size: [number, number], ok: (x: number, y: number, d: number) => boolean) => {
    for (let i = 0, made = 0; i < count * 14 && made < count * n; i++) {
      const d = from + r() * (to - from), x = river(d) + (r() + r() - 1) * spread, y = land.height(x, -d); if (!ok(x, y, d)) continue;
      const steep = Math.hypot(land.height(x + 1, -d) - y, land.height(x, -d - 1) - y); if (steep > 1.5) continue;
      const k = kind(); out.push([x, y - 0.06, -d, size[0] + r() * (size[1] - size[0]), k, r() < 0.5 ? 0 : 1, 0.72 + r() * 0.5, r() < 0.5 ? 1 : -1]); made++;
    }
  };
  grow(8800, 30, 172, 105, () => 0, [0.8, 1.7], (x, y, d) => y > 1.3 && y < 9 + d * 0.11 && patch(x, d) > (d < 70 ? 0.1 : d < 120 ? -0.3 : 0.05));
  grow(5600, 104, 272, 110, () => (r() < 0.6 ? 1 : 2), [0.7, 1.5], (x, y, d) => y > 1.35 && y < 20 && patch(x + 40, d) > (d > 180 ? 0.55 : 0.05));
  grow(420, 205, 284, 70, () => 3, [1.1, 1.9], (x, y, d) => y > 0.9 && patch(x, d + 30) > 0.1);
  grow(700, 184, 268, 26, () => (r() < 0.3 ? 3 : r() < 0.6 ? 1 : 2), [0.8, 1.5], (x, y, d) => y > 1.2 && Math.abs(x - river(d)) > 8);
  for (const [ix, id, ir] of ISLANDS) for (let i = 0; i < (ir > 20 ? 300 : 460) * n; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * ir, x = ix + Math.cos(a) * q, d = id + Math.sin(a) * q, y = land.height(x, -d); if (y > 0.75 && !(ir > 20 && q < 11)) out.push([x, y - 0.06, -d, 0.7 + r() * 0.75, y < 2 ? 3 : r() < 0.5 ? 1 : 2, r() < 0.5 ? 0 : 1, 0.75 + r() * 0.45, r() < 0.5 ? 1 : -1]); }
  return cards(out.sort((a, b) => b[2] - a[2]));
}
const drift = () => { const r = random(97); return cards(Array.from({ length: 26 }, () => { const d = 45 + r() * 150, side = r() < 0.5 ? -1 : 1; return [river(d) + side * (24 + r() * 70), 9 + r() * 16 - d * 0.03, -d, 26 + r() * 34, r(), 0.24 + r() * 0.12, 0.55 + r() * 0.35, 0] as [number, number, number, number, number, number, number, number]; }).sort((a, b) => a[2] - b[2])); };

type Spot = [x: number, y: number, z: number, size: number, turn: number];
function Many({ shape, spots, material, shadow = true }: { shape: () => THREE.BufferGeometry; spots: Spot[]; material: THREE.Material; shadow?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null), g = useMemo(shape, [shape]);
  useEffect(() => {
    const o = new THREE.Object3D();
    spots.forEach(([x, y, z, s, a], i) => { o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.y = a; o.updateMatrix(); ref.current!.setMatrixAt(i, o.matrix); });
    ref.current!.instanceMatrix.needsUpdate = true; ref.current!.computeBoundingSphere();
  }, [spots]);
  useEffect(() => () => g.dispose(), [g]);
  return <instancedMesh ref={ref} args={[g, material, spots.length]} castShadow={shadow} receiveShadow />;
}
function One({ shape, material, ...rest }: { shape: () => THREE.BufferGeometry; material: THREE.Material; position?: [number, number, number]; rotation?: [number, number, number]; scale?: number }) {
  const g = useMemo(shape, [shape]);
  useEffect(() => () => g.dispose(), [g]);
  return <mesh geometry={g} material={material} castShadow receiveShadow {...rest} />;
}
const balloons = [["#a92f2a", "#e8b23a"], ["#1f5a6e", "#ece4d2"], ["#8c3a5a", "#e9a15c"]].map(([a, b]) => () => make.balloon(a!, b!));
const houses = ["#e4dccb", "#d9c39a", "#b7c6cc"].map((c) => () => make.house(c)), blocks = [3, 19, 41].map((s) => () => make.block(s));
const temple2 = () => make.temple("#b9795a"), temple3 = () => make.temple("#d8c7a8"), lamp = () => new THREE.SphereGeometry(0.055, 8, 6);

export type Pilot = { at: number; x: number; y: number; roll: number; side: number };

function World({ pilot, night, small, onReady }: { pilot: RefObject<Pilot>; night: boolean; small: boolean; onReady: () => void }) {
  const f = use(loadFiles(small)), { land, shapes } = f, { camera, size, gl, scene, invalidate } = useThree();
  const kit = useMemo(() => {
    const s = shared(f.sky), dome = skyMaterial(s), room = new THREE.Scene(), ball = new THREE.SphereGeometry(50, 32, 20), pmrem = new THREE.PMREMGenerator(gl);
    s.haze.value.set(CLEAR.haze); s.hazeSun.value.set(CLEAR.hazeSun); room.add(new THREE.Mesh(ball, dome)); const env = pmrem.fromScene(room, 0, 1, 100); pmrem.dispose(); ball.dispose();
    const ground = groundMaterial(s, f, small), build = buildMaterial(s, f), water = waterMaterial(s, land, f.ripples), tree = treeMaterial(s, f.trees), mist = mistMaterial(s), cloth = plainMaterial(s, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }), "cloth"), glow = new THREE.MeshBasicMaterial({ color: "#ffc15e", toneMapped: false });
    const plane = buildPlane((m, key) => plainMaterial(s, m, key), env.texture);
    return { s, dome, ground, build, water, tree, mist, cloth, glow, plane, env };
  }, [f, land, small, gl]);
  useEffect(() => () => { [kit.dome, kit.ground, kit.build, kit.water, kit.tree, kit.mist, kit.cloth, kit.glow, kit.plane, kit.env].forEach((x) => x.dispose()); }, [kit]);
  const sun = useRef<THREE.DirectionalLight>(null), hemi = useRef<THREE.HemisphereLight>(null), domeRef = useRef<THREE.Mesh>(null), craft = useRef<THREE.Group>(null), air = useRef<THREE.Group>(null), afloat = useRef<THREE.Group>(null);
  const [warm, setWarm] = useState(false);
  useEffect(() => {
    let on = true;
    (async () => { for (const t of [...Object.values(f.sky), f.rock, f.snow, f.grass, f.dry, f.sand, f.stone, f.roof, f.ripples, f.trees, f.surface, f.rockSurface]) { if (!on) return; gl.initTexture(t); await breathe(); } await gl.compileAsync(scene, camera); if (on) setWarm(true); })();
    return () => { on = false; };
  }, [f, gl, scene, camera]);
  const now = useRef({ f: -1, t: 0, x: 0, y: 0, bank: 0, spin: 0, day: night ? 1 : 0, first: true });

  const spots = useMemo(() => {
    const r = random(37), place = (count: number, from: number, to: number, spread: number, gap: number, size: [number, number], ok: (x: number, y: number, d: number) => boolean): Spot[] => { const out: Spot[] = []; for (let i = 0; i < count * 40 && out.length < count; i++) { const d = from + r() * (to - from), x = river(d) + (r() - 0.5) * 2 * spread, y = land.height(x, -d); if (ok(x, y, d) && Math.abs(land.height(x + 1, -d) - y) < 0.7 && !out.some((o) => Math.hypot(o[0] - x, o[2] + d) < gap)) out.push([x, y - 0.12, -d, size[0] + r() * (size[1] - size[0]), Math.round(r() * 4) * 1.57 + (r() - 0.5) * 0.5]); } return out; };
    const n = small ? 0.55 : 1, hill = place(110 * n, 86, 178, 44, 0.9, [0.38, 0.6], (x, y, d) => y > 1.4 && y < 12 && patch(x * 1.4, d * 1.4 + 80) > 0.25), town = place(170 * n, 196, 262, 46, 2.1, [0.42, 0.62], (x, y, d) => y > 1.1 && Math.abs(x - river(d)) > 8 && (Math.abs(x - river(d)) < 17 || patch(x, d + 200) > 0.3)), split = (l: Spot[], k: number) => l.filter((_, i) => i % 3 === k);
    return {
      hill: [0, 1, 2].map((k) => split(hill, k)), town: [0, 1, 2].map((k) => split(town, k)),
      boats: ([[104, 1.5], [122, -1.2], [147, 0.8], [196, 1.6], [202, -2], [208, -1.4], [215, 2.4], [221, -0.4], [226, 1.2], [233, -2.2], [246, -1], [300, 6], [322, -6], [346, 9]] as const).map(([d, x], i) => [river(d) + x, 0.02, -d, 0.27, 1.2 + (i * 1.3) % 1.4] as Spot),
      lamps: Array.from({ length: 150 }, () => { const d = 194 + r() * 62; return [river(d) + (r() - 0.5) * 7, 0.06, -d, 0.7 + r() * 0.7, 0] as Spot; }),
    };
  }, [land, small]);
  const on = (x: number, d: number, sink = 0.15): [number, number, number] => [x, Math.max(0, land.height(x, -d)) - sink, -d];

  useEffect(() => { invalidate(); }, [night, size, warm, invalidate]);
  const work = useMemo(() => ({ a: new THREE.Color(), b: new THREE.Color(), look: new THREE.Vector3(), from: new THREE.Vector3(), v: new THREE.Vector3() }), []);
  useFrame((_, dt) => {
    const s = now.current, p = pilot.current!, step = Math.min(dt, 0.05), ease = (a: number, b: number, k: number) => (s.first ? b : THREE.MathUtils.damp(a, b, k, step)), u = kit.s;
    s.t += step;
    const before = s.f;
    s.f = ease(s.f, p.at, 3.2); s.x = ease(s.x, p.x, 3); s.y = ease(s.y, p.y, 3); s.day = ease(s.day, night ? 1 : 0, 3);
    const { d, x, y } = flight(s.f), ahead = d + 30, tall = size.height > size.width, cam = camera as THREE.PerspectiveCamera, fov = tall ? 62 : 46;
    if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
    cam.position.set(x + s.x * 2.2, y - s.y * 1.1, -d + 6);
    cam.lookAt(work.look.set(river(ahead) * 0.8 + s.x * 3, y - 5.2 - s.y * 0.8 + smooth(0.8, 0, s.f) * 4.6, -ahead));

    // Sky, haze and light all blend between stops, and between day and night.
    const i = Math.min(4, Math.max(0, Math.floor(s.f))), t = Math.min(1, Math.max(0, s.f - i)), A = DAY[i]!, B = DAY[i + 1]!, k = s.day;
    const pick = (out: THREE.Color, key: "haze" | "hazeSun" | "sun" | "above" | "below" | "tree", screen = false) => { const set = (c: THREE.Color, hex: string) => (screen ? c.set(hex).convertLinearToSRGB() : c.set(hex)); set(out, A[key]).lerp(set(work.a, B[key]), t); return out.lerp(set(work.a, NIGHT[key]), k); }, mix = (a: number, b: number, n: number) => THREE.MathUtils.lerp(THREE.MathUtils.lerp(a, b, t), n, k);
    u.skyA.value = f.sky[A.sky]; u.skyB.value = f.sky[B.sky]; u.skyMix.value = t; u.night.value = k; u.time.value = s.t; u.density.value = small ? 0.0068 : 0.0058;
    pick(u.haze.value, "haze", true); pick(u.hazeSun.value, "hazeSun", true); pick(u.treeLight.value, "tree", true); pick(u.sunColor.value, "sun", true); u.sunColor.value.multiplyScalar(1 - k * 0.45);
    work.from.set(...A.from).lerp(work.v.set(...B.from), t).lerp(work.v.set(...NIGHT.from), k).normalize(); u.sunDir.value.copy(work.from);
    domeRef.current!.position.copy(cam.position);
    const l = sun.current!; pick(l.color, "sun"); l.intensity = mix(A.power, B.power, NIGHT.power); l.target.position.set(x, 4, -d - 38); l.position.copy(l.target.position).addScaledVector(work.from, 130); l.target.updateMatrixWorld();
    pick(hemi.current!.color, "above"); pick(hemi.current!.groundColor, "below"); hemi.current!.intensity = mix(A.fill, B.fill, NIGHT.fill);

    // The plane keeps to the side the words are not on, leans into turns, and rolls once when asked.
    const v = (s.f - before) / Math.max(step, 0.001), turn = (river(ahead) - river(d)) * 0.04;
    s.bank = ease(s.bank, turn + s.x * 0.45 + THREE.MathUtils.clamp(v * 0.35, -0.5, 0.5) * p.side + 0.1 * p.side, 4); s.spin = ease(s.spin, p.roll, 3.4);
    const a = craft.current!, start = smooth(0.6, 0, s.f), off = tall ? 0.6 * p.side : 3.5 * p.side * (1 - start) + 0.2 * start;
    a.position.set(ease(a.position.x, x + river(ahead) * 0.12 + off + s.x * 2.6, 3.5), y - (tall ? 1.1 + start * 3.6 : 2 + start * 1.9) - s.y * 1.6 + Math.sin(s.t * 1.1) * 0.1, -d - (tall ? 9 : 8));
    a.rotation.set(0.03 + s.y * 0.2 - v * 0.05 + Math.sin(s.t * 0.7) * 0.012, -turn * 0.8 - s.x * 0.2 - 0.12 * p.side * (1 - start), -s.bank - s.spin * Math.PI * 2 + Math.sin(s.t * 0.9) * 0.015);
    kit.plane.prop.rotation.z = s.t * 9; kit.plane.dim(k);
    air.current!.children.forEach((b, n) => { b.position.y = (b.userData.y as number) + Math.sin(s.t * 0.4 + n * 1.7) * 0.5; b.rotation.y = s.t * 0.05 + n; });
    afloat.current!.position.y = Math.sin(s.t * 1.2) * 0.012;
    if (s.first && warm) { s.first = false; onReady(); }
    invalidate();
  });

  return (
    <group visible={warm}>
      <mesh ref={domeRef} material={kit.dome} renderOrder={-1} frustumCulled={false}><sphereGeometry args={[600, 48, 32]} /></mesh>
      <hemisphereLight ref={hemi} />
      <directionalLight ref={sun} castShadow={!small} shadow-mapSize={[2048, 2048]} shadow-bias={-0.0006} shadow-normalBias={0.25} shadow-radius={3}>
        <orthographicCamera attach="shadow-camera" args={[-62, 62, 62, -62, 1, 280]} />
      </directionalLight>
      <mesh geometry={shapes.ground} material={kit.ground} receiveShadow castShadow />
      <mesh geometry={shapes.trees} material={kit.tree} frustumCulled={false} />
      <mesh material={kit.water} rotation-x={-Math.PI / 2} position={[0, 0, -400]} renderOrder={1}><planeGeometry args={[1400, 900]} /></mesh>
      <mesh geometry={shapes.mist} material={kit.mist} frustumCulled={false} renderOrder={2} />
      {houses.map((h, i) => <Many key={i} shape={h} spots={spots.hill[i]!} material={kit.build} />)}
      {blocks.map((h, i) => <Many key={i} shape={h} spots={spots.town[i]!} material={kit.build} />)}
      <group ref={afloat}><Many shape={make.boat} spots={spots.boats} material={kit.cloth} /><Many shape={lamp} spots={spots.lamps} material={kit.glow} shadow={false} /></group>

      <One shape={make.monastery} material={kit.build} position={on(river(80) - 15, 80, 0)} rotation={[0, 0.35, 0]} scale={0.78} />
      <One shape={make.flags} material={kit.cloth} position={[river(84), 6.6, -80]} rotation={[0, 0.25, 0]} />
      <One shape={make.temple} material={kit.build} position={on(river(226) - 11, 226, 0.3)} rotation={[0, 1.2, 0]} scale={0.62} /><One shape={temple2} material={kit.build} position={on(river(236) + 11.5, 236, 0.3)} rotation={[0, 2.1, 0]} scale={0.7} /><One shape={temple3} material={kit.build} position={on(river(252) - 12, 252, 0.3)} rotation={[0, 1.1, 0]} scale={0.55} />
      <One shape={make.ghat} material={kit.build} position={[river(234) + 6.6, 0, -234]} rotation={[0, -Math.PI / 2 + 0.05, 0]} scale={0.62} /><One shape={make.ghat} material={kit.build} position={[river(226) - 6.6, 0, -226]} rotation={[0, Math.PI / 2 + 0.1, 0]} scale={0.62} />
      <One shape={make.fort} material={kit.build} position={on(river(250) + 32, 250, 0.4)} rotation={[0, -0.5, 0]} scale={0.8} />
      <One shape={make.lighthouse} material={kit.build} position={on(20, 330)} scale={0.62} /><One shape={make.pagoda} material={kit.build} position={on(-19, 312, 0.3)} rotation={[0, 0.5, 0]} scale={0.55} /><One shape={make.pagoda} material={kit.build} position={on(22, 386, 0.3)} scale={0.7} />
      <One shape={make.skyline} material={kit.build} position={on(10, 446, 0.4)} scale={1.05} />
      <group ref={air}>{[[214, -13, 13], [246, 16, 17], [268, -20, 15], [356, 13, 14], [404, -14, 17]].map(([d, x, y], i) => <group key={d} position={[river(d!) + x!, y!, -d!]} scale={0.72} userData={{ y }}><One shape={balloons[i % 3]!} material={kit.cloth} /></group>)}</group>
      <group ref={craft}><primitive object={kit.plane.group} scale={0.56} /></group>
    </group>
  );
}

/** Watches how long frames take. A struggling device first gets fewer pixels, then goes back to still pictures. */
function Watch({ onSlow }: { onSlow: () => void }) {
  const setDpr = useThree((s) => s.setDpr), seen = useRef<{ times: number[]; strikes: number }>({ times: [], strikes: 0 });
  useFrame((_, dt) => {
    const w = seen.current;
    if (w.times.push(dt) < 40) return;
    const typical = w.times.sort((a, b) => a - b)[20]!; w.times = [];
    if (typical < 0.024) return;
    w.strikes++; if (typical > 0.12) onSlow(); else if (w.strikes === 1) setDpr(1); else if (typical > 0.045) { if (w.strikes < 4) setDpr(0.75); else onSlow(); }
  });
  return null;
}

export default function Scene({ visible, small, onSlow, ...rest }: { pilot: RefObject<Pilot>; night: boolean; small: boolean; visible: boolean; onReady: () => void; onSlow: () => void }) {
  return (
    <Canvas shadows={small ? false : "percentage"} dpr={[1, small ? 1.4 : 1.25]} frameloop={visible ? "demand" : "never"} camera={{ fov: 46, near: 0.5, far: 900 }} gl={{ antialias: true, alpha: false, powerPreference: "high-performance", toneMapping: THREE.ACESFilmicToneMapping }} aria-hidden="true">
      <World small={small} {...rest} /><Watch onSlow={onSlow} />
    </Canvas>
  );
}
