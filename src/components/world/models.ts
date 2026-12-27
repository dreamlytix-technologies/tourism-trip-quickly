import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

type At = { at?: [number, number, number]; turn?: [number, number, number]; size?: number | [number, number, number]; made?: Made };
/** What a shape is made of. The building material draws each one differently. */
type Made = 0 | 1 | 2 | 3 | 3.25 | 4;
const STONE = 1, TILES = 2, WINDOWS = 3, TALL_WINDOWS = 3.25, GLASS = 4;
function part(g: THREE.BufferGeometry, color: string, { at = [0, 0, 0], turn = [0, 0, 0], size = 1, made = 0 }: At = {}) {
  const f = g.index ? g.toNonIndexed() : g, n = f.getAttribute("position").count, c = new THREE.Color(color), rgb = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(rgb, i * 3);
  f.deleteAttribute("uv"); if (!f.getAttribute("color")) f.setAttribute("color", new THREE.BufferAttribute(rgb, 3)); f.setAttribute("made", new THREE.BufferAttribute(new Float32Array(n).fill(made), 1));
  return f.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(...(typeof size === "number" ? [size, size, size] as const : size))));
}
const join = (list: THREE.BufferGeometry[]) => mergeGeometries(list)!;
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const cyl = (a: number, b: number, h: number, s = 20) => new THREE.CylinderGeometry(a, b, h, s);
const lathe = (points: [number, number][], s = 28) => new THREE.LatheGeometry(points.map(([a, b]) => new THREE.Vector2(a, b)), s);
/** A roof with four slopes and eaves that stick out. */
const hip = (w: number, h: number, d: number, ridge = 0.35) => {
  const a = w / 2, b = d / 2, r = a * ridge, v = [-a, 0, b, a, 0, b, r, h, 0, -a, 0, b, r, h, 0, -r, h, 0, a, 0, -b, -a, 0, -b, -r, h, 0, a, 0, -b, -r, h, 0, r, h, 0, a, 0, b, a, 0, -b, r, h, 0, -a, 0, -b, -a, 0, b, -r, h, 0];
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(v.length / 3 * 2), 2)); g.computeVertexNormals(); return g;
};

export const house = (wall: string) => join([part(box(1.5, 1, 1.1), wall, { at: [0, 0.5, 0], made: WINDOWS }), part(hip(1.9, 0.62, 1.5), "#b89582", { at: [0, 1, 0], made: TILES }), part(box(0.9, 0.7, 0.7), wall, { at: [0.95, 0.35, 0.35], made: 0 }), part(hip(1.15, 0.36, 0.95), "#b08c7a", { at: [0.95, 0.7, 0.35], made: TILES })]);
/** Flat-roofed town houses packed together, as on the river front at Varanasi. */
export function block(seed: number) {
  let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, c = ["#d9c3a0", "#cfae86", "#e3d6c0", "#c99a78", "#b9c0b6", "#d8a58c", "#ddd0b4"], list = [];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const w = 0.95 + r() * 0.4, h = 0.9 + r() * 1.7, d = 0.95 + r() * 0.35, x = (i - 1.5) * 1.15, z = (j - 0.5) * 1.2, col = c[Math.floor(r() * c.length)]!; list.push(part(box(w, h, d), col, { at: [x, h / 2, z], made: WINDOWS }), part(box(w + 0.07, 0.09, d + 0.07), "#a8947a", { at: [x, h, z] })); if (r() > 0.45) list.push(part(box(w * 0.45, 0.38, d * 0.5), col, { at: [x + 0.1, h + 0.2, z] })); }
  return join(list);
}
/** The ribbed, curving tower of a north or east Indian temple. */
function spire(color: string, height: number, wide: number) {
  const points: [number, number][] = [], rings = 58;
  for (let i = 0; i <= rings; i++) { const t = i / rings, k = Math.pow(1 - Math.pow(t, 2.3), 0.62); points.push([wide * (0.3 + 0.7 * k) * (i % 4 === 0 ? 0.955 : 1), t * height]); }
  const g = lathe(points, 64), p = g.getAttribute("position"); // Upright ribs around the tower.
  for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), q = 1 / Math.pow(Math.pow(Math.abs(Math.cos(a)), 5) + Math.pow(Math.abs(Math.sin(a)), 5), 0.2), m = q * 0.88 * (1 + 0.045 * Math.sign(Math.cos(a * 12))); p.setX(i, p.getX(i) * m); p.setZ(i, p.getZ(i) * m); }
  g.computeVertexNormals();
  return [part(g, color, { made: STONE }), part(new THREE.TorusGeometry(wide * 0.3, wide * 0.12, 10, 28), color, { at: [0, height + wide * 0.06, 0], turn: [Math.PI / 2, 0, 0] }), part(lathe([[0, 0], [wide * 0.13, 0.02], [wide * 0.16, wide * 0.14], [wide * 0.05, wide * 0.3], [wide * 0.07, wide * 0.4], [0, wide * 0.75]], 16), "#d6a53a", { at: [0, height + wide * 0.16, 0] })];
}
const moved = (list: THREE.BufferGeometry[], x: number, y: number, z: number) => list.map((g) => g.translate(x, y, z));
export function temple(stone = "#c99e6d") {
  const list = [part(box(9.4, 0.5, 6.4), stone, { at: [0, 0.25, 0], made: STONE }), part(box(8.2, 0.45, 5.2), stone, { at: [0, 0.7, 0], made: STONE }), part(box(3.2, 1.7, 3.2), stone, { at: [-1.9, 1.75, 0], made: STONE }), ...moved(spire(stone, 5.6, 1.62), -1.9, 2.5, 0)];
  // The hall in front, with a stepped roof on pillars.
  for (let i = 0; i < 7; i++) list.push(part(box(3.7 - i * 0.48, 0.2, 3.5 - i * 0.45), stone, { at: [1.7, 2.5 + i * 0.22, 0], made: STONE }));
  for (const x of [0.25, 1.2, 2.2, 3.15]) for (const z of [-1.45, 1.45]) list.push(part(cyl(0.13, 0.17, 1.55, 10), stone, { at: [x, 1.7, z] }));
  list.push(part(box(2.4, 1.5, 2), "#3b2a20", { at: [1.7, 1.7, 0] }), part(lathe([[0, 0], [0.18, 0.05], [0.2, 0.2], [0.06, 0.36], [0, 0.8]], 14), "#d6a53a", { at: [1.7, 4, 0] }));
  for (const [x, z] of [[-3.9, -2], [-3.9, 2], [3.9, -2], [3.9, 2]]) list.push(...moved(spire(stone, 1.7, 0.5), x!, 0.9, z!));
  list.push(part(cyl(0.025, 0.025, 1.5, 6), "#6b4a33", { at: [-1.9, 9.6, 0] }), part(box(0.8, 0.36, 0.02), "#d9601f", { at: [-1.5, 10.1, 0] }));
  return join(list);
}
/** Stone steps that run down into the river. */
export const ghat = () => join([...Array.from({ length: 11 }, (_, i) => part(box(15, 0.24, 0.5), i % 3 ? "#c2a784" : "#a98f70", { at: [0, 1.3 - i * 0.22, i * 0.48], made: STONE })), ...[-6, -1.5, 4.2].map((x) => part(cyl(0.5, 0.6, 1.3, 8), "#c79a6c", { at: [x, 0.7, 2], made: STONE })), ...[-4.6, 1.2, 5.6].flatMap((x) => [part(cyl(0.03, 0.03, 0.8, 5), "#6b4a33", { at: [x, 0.75, 3] }), part(new THREE.ConeGeometry(0.75, 0.26, 14), "#c9b48a", { at: [x, 1.2, 3] })])]);
export function fort() {
  const c = "#c4935a", list = [part(box(12, 3, 1), c, { at: [0, 1.5, 0], made: STONE }), part(box(1, 3, 6), c, { at: [-6, 1.5, -3], made: STONE }), part(box(1, 3, 6), c, { at: [6, 1.5, -3], made: STONE }), part(box(5, 5, 3.6), "#cfa06a", { at: [0, 2.5, -3.2], made: WINDOWS }), part(new THREE.SphereGeometry(1.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), "#d8c6a6", { at: [0, 5, -3.2] }), part(box(1.4, 2, 0.3), "#38241a", { at: [0, 1, 0.45] })];
  for (let i = 0; i < 24; i++) list.push(part(box(0.3, 0.34, 1), c, { at: [-5.75 + i * 0.5, 3.15, 0], made: STONE }));
  for (const [x, z] of [[-6, 0], [6, 0], [-2, 0.3], [2, 0.3], [-6, -6], [6, -6]]) list.push(part(cyl(1.05, 1.3, 4.3, 24), c, { at: [x!, 2.15, z!], made: STONE }), part(cyl(1.18, 1.05, 0.4, 24), c, { at: [x!, 4.4, z!], made: STONE }), part(new THREE.SphereGeometry(0.72, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), "#d8c6a6", { at: [x!, 4.6, z!] }));
  return join(list);
}
/** White hill monastery, wider at the foot, with red bands and a gilded roof. */
export function monastery() {
  const list: THREE.BufferGeometry[] = [];
  const wing = (x: number, y: number, z: number, w: number, h: number, d: number) => { const g = box(w, h, d), p = g.getAttribute("position"); for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) { p.setX(i, p.getX(i) * 1.07); p.setZ(i, p.getZ(i) * 1.09); } g.computeVertexNormals(); list.push(part(g, "#e9e2d4", { at: [x, y + h / 2, z], made: TALL_WINDOWS }), part(box(w * 1.015, h * 0.13, d * 1.015), "#6e2622", { at: [x, y + h * 0.96, z] }), part(box(w * 1.04, 0.05, d * 1.04), "#4a3a2c", { at: [x, y + h * 1.03, z] })); };
  wing(0, -0.6, 0, 5.6, 3.4, 2.8); wing(-1.2, 2.8, -0.2, 2.8, 1.5, 2); wing(1.5, 2.8, -0.1, 2, 1.1, 1.8); wing(-0.9, 4.3, -0.3, 1.7, 1.1, 1.4); wing(3.4, -0.6, 0.5, 1.7, 2.2, 1.9); wing(-3.6, -0.6, 0.4, 1.9, 2.6, 2.1); wing(-5.2, -0.6, 1, 1.4, 1.7, 1.4);
  list.push(part(hip(2, 0.5, 1.7, 0.5), "#c8973a", { at: [-0.9, 5.46, -0.3] }), part(lathe([[0, 0], [0.14, 0.03], [0.1, 0.25], [0, 0.55]], 12), "#d6a53a", { at: [-0.9, 5.9, -0.3] }));
  return join(list);
}
export function balloon(a: string, b: string) {
  const line: [number, number][] = [[0.34, -2.1], [0.62, -1.7], [1.1, -1], [1.52, -0.25], [1.7, 0.45], [1.66, 1], [1.4, 1.5], [0.95, 1.86], [0.45, 2.03], [0, 2.08]], curve = new THREE.CatmullRomCurve3(line.map(([x, y]) => new THREE.Vector3(x, y, 0))).getPoints(34);
  const g = lathe(curve.map((p) => [Math.max(0, p.x), p.y]), 96).toNonIndexed(), p = g.getAttribute("position"), rgb = new Float32Array(p.count * 3), A = new THREE.Color(a), B = new THREE.Color(b);
  for (let i = 0; i < p.count; i += 3) { const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3, y = p.getY(i), k = Math.floor(((Math.atan2(z, x) / Math.PI + 1) / 2) * 16); for (let j = 0; j < 3; j++) (k % 2 || (y > 0.35 && y < 0.75) ? A : B).toArray(rgb, (i + j) * 3); }
  for (let i = 0; i < p.count; i++) { const m = 1 + 0.018 * Math.abs(Math.sin(Math.atan2(p.getZ(i), p.getX(i)) * 8)); p.setX(i, p.getX(i) * m); p.setZ(i, p.getZ(i) * m); }
  g.computeVertexNormals(); g.setAttribute("color", new THREE.BufferAttribute(rgb, 3));
  return join([part(g, a), part(box(0.46, 0.36, 0.46), "#7a5534", { at: [0, -3, 0] }), ...[[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].map(([x, z]) => part(cyl(0.008, 0.008, 0.9, 4), "#4a3a2c", { at: [x!, -2.45, z!] }))]);
}
/** A long wooden river boat with a cloth roof. */
export function boat() {
  const g = new THREE.CylinderGeometry(0.42, 0.42, 5, 14, 24, false, Math.PI / 2, Math.PI).rotateZ(Math.PI / 2), p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) { const t = p.getX(i) / 2.5, k = Math.sqrt(Math.max(0.0004, 1 - Math.pow(Math.abs(t), 2.6))); p.setZ(i, p.getZ(i) * k * 1.15); p.setY(i, p.getY(i) * (0.5 + k * 0.35) + Math.pow(Math.abs(t), 3) * 0.42); }
  g.computeVertexNormals();
  return join([part(g, "#5b3a22", { at: [0, 0.22, 0], turn: [0, 0, 0] }), part(box(3.7, 0.04, 0.72), "#8a6440", { at: [0, 0.2, 0] }), part(new THREE.CylinderGeometry(0.62, 0.62, 1.7, 14, 1, true, Math.PI * 0.68, Math.PI * 0.64).rotateZ(Math.PI / 2).rotateX(Math.PI / 2), "#d9c08a", { at: [0, 0.42, 0] }), part(box(1.8, 0.05, 0.92), "#c9a35c", { at: [0, 1, 0] }), ...[[-0.8, -0.38], [0.8, -0.38], [-0.8, 0.38], [0.8, 0.38]].map(([x, z]) => part(cyl(0.02, 0.02, 0.8, 5), "#5b3a22", { at: [x!, 0.6, z!] }))]);
}
/** The many-roofed thatched shrine of Bali's lakes. */
export const pagoda = () => join([part(box(3.6, 0.6, 3.6), "#8d877c", { at: [0, 0.3, 0], made: STONE }), part(box(2.6, 0.5, 2.6), "#9b8f80", { at: [0, 0.8, 0], made: STONE }), ...[0, 1, 2, 3, 4, 5, 6].flatMap((i) => { const w = 2.9 - i * 0.33, y = 1.7 + i * 0.86; return [part(box(w * 0.42, 0.7, w * 0.42), "#7d3f2a", { at: [0, y - 0.3, 0] }), part(hip(w, 0.62, w, 0.12), "#2e2723", { at: [0, y, 0] }), part(box(w, 0.07, w), "#4a3b2c", { at: [0, y, 0] })]; }), part(cyl(0, 0.07, 0.6, 8), "#d6a53a", { at: [0, 7.9, 0] })]);
export const lighthouse = () => join([part(lathe([[1.15, 0], [0.98, 0.8], [0.8, 2.4], [0.66, 4], [0.62, 4.9]], 32), "#e8e4da"), part(lathe([[0.93, 1.35], [0.83, 2.35]].map(([a, b]) => [a! + 0.012, b!] as [number, number]), 32), "#a8322a"), part(lathe([[0.73, 3.2], [0.665, 4]].map(([a, b]) => [a! + 0.012, b!] as [number, number]), 32), "#a8322a"), part(cyl(0.86, 0.86, 0.1, 28), "#33363c", { at: [0, 4.95, 0] }), part(cyl(0.42, 0.42, 0.8, 18), "#f3e3b0", { at: [0, 5.4, 0] }), part(new THREE.SphereGeometry(0.52, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), "#7e2620", { at: [0, 5.8, 0] }), part(box(1.6, 0.9, 1.1), "#e2dccf", { at: [1.7, 0.45, 0.2], made: WINDOWS }), part(hip(1.9, 0.5, 1.4), "#b08c7a", { at: [1.7, 0.9, 0.2], made: TILES })]);
/** A modern city, far off across the water. */
export function skyline() {
  let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, c = ["#8fa3b5", "#a9b4bd", "#7f95aa", "#b8b3a8", "#97a9a6"], list = [];
  for (let i = 0; i < 64; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * 9.5, x = Math.cos(a) * q, z = Math.sin(a) * q, h = (1.2 + r() * 3.6) * (1.7 - q / 8), w = 0.6 + r() * 0.65; list.push(part(box(w, h, w * (0.8 + r() * 0.4)), c[i % 5]!, { at: [x, h / 2, z], turn: [0, r() * 0.5, 0], made: GLASS })); if (r() > 0.6) list.push(part(box(w * 0.6, h * 0.14, w * 0.6), c[i % 5]!, { at: [x, h * 1.07, z], made: GLASS })); }
  const steps: [number, number][] = [[1.25, 0], [1.15, 3], [0.92, 3], [0.88, 6], [0.66, 6], [0.62, 9], [0.42, 9], [0.36, 12], [0.18, 12], [0.12, 14.5], [0.035, 14.6], [0, 18.5]];
  list.push(part(lathe(steps, 9), "#aebfcd", { made: GLASS }), part(cyl(0.7, 0.8, 8.5, 28), "#8ba0b4", { at: [-3.2, 4.25, 1], made: GLASS }), part(box(1.2, 9.6, 1.2), "#9aabb9", { at: [3.4, 4.8, -1], turn: [0, 0.5, 0], made: GLASS }));
  return join(list);
}
export function flags(length = 15) {
  const c = ["#2f5fb0", "#e9e6df", "#b8332f", "#2f7d4a", "#d9a92f"], list = [];
  for (let i = 0; i < 46; i++) { const t = i / 45, y = -Math.sin(t * Math.PI) * 2.2; list.push(part(new THREE.PlaneGeometry(0.24, 0.2), c[i % 5]!, { at: [(t - 0.5) * length, y - 0.12, 0], turn: [Math.sin(i * 7) * 0.5, Math.sin(i * 3) * 0.4, 0] }), part(new THREE.PlaneGeometry(0.24, 0.2), c[i % 5]!, { at: [(t - 0.5) * length, y - 0.12, 0], turn: [Math.sin(i * 7) * 0.5, Math.sin(i * 3) * 0.4 + Math.PI, 0] })); }
  list.push(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 20 }, (_, i) => new THREE.Vector3((i / 19 - 0.5) * length, -Math.sin((i / 19) * Math.PI) * 2.2, 0))), 40, 0.012, 4), "#5a4a3a"));
  return join(list);
}
