import * as THREE from "three";

/** The body of a four-seat light aircraft: a run of rounded cross-sections from nose to tail. z, half width, half height, centre height. */
const BODY = [[-2.05, 0.2, 0.2, -0.02], [-2, 0.3, 0.28, -0.02], [-1.8, 0.4, 0.36, -0.02], [-1.3, 0.47, 0.42, 0], [-0.95, 0.5, 0.45, 0.02], [-0.6, 0.53, 0.58, 0.14], [-0.25, 0.54, 0.64, 0.2], [0.4, 0.53, 0.63, 0.19], [0.95, 0.46, 0.54, 0.14], [1.6, 0.33, 0.4, 0.1], [2.4, 0.19, 0.26, 0.1], [3.1, 0.08, 0.16, 0.12], [3.3, 0.02, 0.08, 0.13]] as const;
function body() {
  const curve = [1, 2, 3].map((k) => new THREE.CatmullRomCurve3(BODY.map((b) => new THREE.Vector3(b[0], b[k]!, 0)), false, "centripetal")), R = 90, S = 48, pos = [], uv = [], index = [];
  for (let i = 0; i <= R; i++) { const t = i / R, [w, h, c] = curve.map((q) => q.getPoint(t)); for (let j = 0; j <= S; j++) { const a = (j / S) * Math.PI * 2, x = Math.sin(a), y = -Math.cos(a), n = 1 / Math.pow(Math.pow(Math.abs(x), 2.7) + Math.pow(Math.abs(y), 2.7), 1 / 2.7); pos.push(x * n * w!.y, y * n * h!.y + c!.y, w!.x); uv.push((w!.x + 2.05) / 5.35, j / S); } }
  for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) { const a = i * (S + 1) + j, b = a + S + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals(); return g;
}
/** A wing or tail surface with a real aerofoil shape that narrows and rounds off at the tip. */
function wing(span: number, root: number, tip: number, thick: number, sweep = 0) {
  const S = 26, N = 22, pos = [], uv = [], index = [], foil = (t: number) => 5 * (0.2969 * Math.sqrt(t) - 0.126 * t - 0.3516 * t * t + 0.2843 * t ** 3 - 0.1036 * t ** 4);
  for (let i = 0; i <= S; i++) { const q = i / S, end = q > 0.93 ? Math.sqrt(Math.max(0.0001, 1 - ((q - 0.93) / 0.07) ** 2)) : 1, c = (root + (tip - root) * q) * (0.55 + 0.45 * end); for (let j = 0; j <= N * 2; j++) { const u = j <= N ? 1 - j / N : (j - N) / N, t = u * u, y = foil(t) * thick * c * end * (j <= N ? 1 : -0.55); pos.push(q * span, y, sweep * q + (t - 0.3) * c); uv.push(q, j / (N * 2)); } }
  for (let i = 0; i < S; i++) for (let j = 0; j < N * 2; j++) { const a = i * (N * 2 + 1) + j, b = a + N * 2 + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals(); return g;
}
function canvas(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const e = document.createElement("canvas"); e.width = w; e.height = h; draw(e.getContext("2d")!); const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const NAVY = "#171d4a", RED = "#c93a26", GOLD = "#e59a1c", WHITE = "#dcdad4";
/** Paintwork: left to right is nose to tail, top to bottom goes around from the belly over the roof. */
const paint = () => canvas(2048, 1024, (c) => {
  c.fillStyle = WHITE; c.fillRect(0, 0, 2048, 1024); const X = (z: number) => ((z + 2.05) / 5.35) * 2048;
  for (const flip of [false, true]) {
    c.save(); if (flip) { c.translate(0, 1024); c.scale(1, -1); } // y 0 is the belly line, 256 the waist, 512 the roof.
    c.fillStyle = NAVY; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 200); c.bezierCurveTo(X(-0.5), 205, X(1), 150, 2048, 250); c.lineTo(2048, 0); c.fill();
    c.lineWidth = 17; c.strokeStyle = GOLD; c.beginPath(); c.moveTo(0, 214); c.bezierCurveTo(X(-0.5), 219, X(1), 166, 2048, 266); c.stroke(); c.lineWidth = 9; c.strokeStyle = RED; c.beginPath(); c.moveTo(0, 235); c.bezierCurveTo(X(-0.5), 240, X(1), 189, 2048, 289); c.stroke();
    c.fillStyle = "#10161f"; const pane = (a: number, b: number, y1: number, y2: number, lean = 0) => { c.beginPath(); c.moveTo(X(a) + lean, y2); c.lineTo(X(b), y2); c.lineTo(X(b), y1); c.lineTo(X(a), y1); c.closePath(); c.lineJoin = "round"; c.lineWidth = 12; c.strokeStyle = "#10161f"; c.fill(); c.stroke(); };
    pane(-0.42, 0.02, 296, 372, 34); pane(0.12, 0.6, 296, 372); pane(0.7, 1.12, 304, 362);
    c.beginPath(); c.moveTo(X(-0.93), 330); c.lineTo(X(-0.55), 320); c.lineTo(X(-0.4), 420); c.lineTo(X(-0.4), 512); c.lineTo(X(-0.86), 512); c.fill(); c.restore();
  }
});
const wingPaint = () => canvas(1024, 256, (c) => { c.fillStyle = WHITE; c.fillRect(0, 0, 1024, 256); c.fillStyle = GOLD; c.fillRect(800, 0, 22, 256); c.fillStyle = RED; c.fillRect(822, 0, 60, 256); c.fillStyle = NAVY; c.fillRect(882, 0, 142, 256); c.strokeStyle = "rgba(40,45,60,.35)"; c.lineWidth = 2; for (const y of [34, 222]) { c.beginPath(); c.moveTo(60, y); c.lineTo(960, y); c.stroke(); } for (const x of [60, 470, 480, 960]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 34); c.moveTo(x, 222); c.lineTo(x, 256); c.stroke(); } });

/** Builds the aircraft. Returns the group and the parts that need cleaning up or turning. */
export function buildPlane(finish: (m: THREE.MeshStandardMaterial, key: string) => THREE.Material, env: THREE.Texture) {
  const gloss = { roughness: 0.42, metalness: 0, clearcoat: 0.7, clearcoatRoughness: 0.12, envMap: env, envMapIntensity: 0.14 }, trash: { dispose(): void }[] = [], shiny: [THREE.MeshPhysicalMaterial, number][] = [], g = new THREE.Group();
  const mat = (key: string, o: THREE.MeshPhysicalMaterialParameters) => { const m = new THREE.MeshPhysicalMaterial(o); if (o.envMap) shiny.push([m, o.envMapIntensity ?? 1]); finish(m, `plane-${key}`); trash.push(m); if (o.map) trash.push(o.map); return m; };
  const skin = mat("skin", { ...gloss, map: paint() }), top = mat("wing", { ...gloss, map: wingPaint(), side: THREE.DoubleSide }), white = mat("white", { ...gloss, color: WHITE, side: THREE.DoubleSide }), navy = mat("navy", { ...gloss, color: NAVY, side: THREE.DoubleSide }), metal = mat("metal", { color: "#c9ccd2", roughness: 0.22, metalness: 1, envMap: env, envMapIntensity: 0.7 }), rubber = mat("rubber", { color: "#17181b", roughness: 0.9 });
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, at: [number, number, number] = [0, 0, 0], turn: [number, number, number] = [0, 0, 0], size: [number, number, number] = [1, 1, 1]) => { trash.push(geo); const e = new THREE.Mesh(geo, m); e.position.set(...at); e.rotation.set(...turn); e.scale.set(...size); e.castShadow = true; g.add(e); return e; };
  add(body(), skin);
  const main = wing(4.7, 1.24, 0.92, 0.15), tail = wing(1.5, 0.78, 0.5, 0.1, 0.16), fin = wing(1.18, 1.05, 0.52, 0.1, 0.62);
  for (const s of [1, -1] as const) {
    add(main, top, [0, 0.83, -0.12], [0, 0, 0.03 * s], [s, 1, 1]); add(tail, white, [0, 0.2, 2.95], [0, 0, 0], [s, 1, 1]);
    const strut = new THREE.CylinderGeometry(0.028, 0.028, 2.15, 8); add(strut, white, [1.38 * s, 0.25, -0.2], [0, 0, -1.07 * s], [1, 1, 2]);
    add(new THREE.CylinderGeometry(0.035, 0.045, 0.95, 8), white, [0.72 * s, -0.56, 0.28], [0, 0, 0.85 * s]); add(new THREE.TorusGeometry(0.13, 0.075, 12, 24), rubber, [1.08 * s, -0.9, 0.28], [0, Math.PI / 2, 0]); add(new THREE.SphereGeometry(0.2, 18, 12), white, [1.08 * s, -0.83, 0.3], [0, 0, 0], [0.6, 0.85, 1.75]);
  }
  add(fin, navy, [0, 0.2, 2.55], [0, 0, Math.PI / 2]);
  add(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 8), metal, [0, -0.55, -1.5]); add(new THREE.TorusGeometry(0.11, 0.065, 12, 24), rubber, [0, -0.9, -1.5], [0, Math.PI / 2, 0]);
  add(new THREE.SphereGeometry(0.2, 24, 14), metal, [0, -0.02, -2.06], [0, 0, 0], [1, 1, 1.7]);
  // At speed a propeller is a faint, streaked disc.
  const blur = canvas(256, 256, (c) => { const q = c.createConicGradient(0, 128, 128); for (let i = 0; i <= 8; i++) q.addColorStop(i / 8, i % 4 === 0 ? "rgba(40,42,50,.5)" : "rgba(60,64,74,.10)"); c.fillStyle = q; c.beginPath(); c.arc(128, 128, 126, 0, 7); c.fill(); c.strokeStyle = "rgba(237,167,42,.5)"; c.lineWidth = 4; c.beginPath(); c.arc(128, 128, 123, 0, 7); c.stroke(); });
  const disc = new THREE.MeshBasicMaterial({ map: blur, transparent: true, side: THREE.DoubleSide, depthWrite: false }); trash.push(blur, disc);
  const prop = add(new THREE.CircleGeometry(1.02, 48), disc, [0, -0.02, -2.18]); prop.castShadow = false;
  return { group: g, prop, dim: (night: number) => shiny.forEach(([m, full]) => { m.envMapIntensity = full * (1 - night * 0.85); }), dispose: () => trash.forEach((t) => t.dispose()) };
}
