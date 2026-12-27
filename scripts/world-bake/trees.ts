// Photographs scanned Poly Haven (CC0) trees, and a palm built here, onto one see-through sheet: 4 trees across, seen from 2 sides.
// Run: pnpm exec tsx scripts/world-bake/trees.ts <folder with the glTF trees>
import { chromium } from "@playwright/test";
import { createReadStream, existsSync } from "node:fs";
import { createServer } from "node:http";
import { join, normalize } from "node:path";
import sharp from "sharp";
const models = process.argv[2]!, three = "node_modules/three";
const page = `<!doctype html><script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script><script type="module">
import * as THREE from "three"; import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
const S = 512, r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(S * 4, S * 2); r.setClearColor(0, 0); r.toneMapping = THREE.NoToneMapping; r.autoClear = false; document.body.append(r.domElement);
const light = () => { const g = new THREE.Group(), s = new THREE.DirectionalLight("#fff3dc", 3.4); s.position.set(3, 6, 4); g.add(s, new THREE.HemisphereLight("#dbe8ff", "#6d6a55", 2.1)); return g; };
function palm() {
  const g = new THREE.Group(), bark = new THREE.MeshStandardMaterial({ color: "#8d7a63", roughness: 1 }), leaf = ["#5d7c33", "#4c6e2c", "#6f8a3c", "#7d8a45"].map((c) => new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 0.65 }));
  const bend = (t) => new THREE.Vector3(Math.sin(t * 1.3) * 1.1, t * 8, Math.sin(t * 2) * 0.25);
  for (let i = 0; i < 46; i++) { const a = bend(i / 46), b = bend((i + 1) / 46), m = new THREE.Mesh(new THREE.CylinderGeometry(0.15 - i * 0.0012, 0.19 - i * 0.0012, a.distanceTo(b) * 1.02, 10), bark); m.position.copy(a).lerp(b, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); g.add(m); }
  const head = bend(1); let q = 5; const R = () => (q = (q * 16807) % 2147483647) / 2147483647;
  for (let f = 0; f < 30; f++) { const turn = f * 2.4, up = 1.15 - (f / 30) * 1.9, len = 3.3 + R() * 0.9, mat = leaf[f > 25 ? 3 : f % 3], pts = [];
    let p = head.clone(), a = up; for (let k = 0; k <= 26; k++) { pts.push(p.clone()); a -= 0.055 + k * 0.0022; p = p.clone().add(new THREE.Vector3(Math.cos(turn) * Math.cos(a), Math.sin(a), Math.sin(turn) * Math.cos(a)).multiplyScalar(len / 26)); }
    const v = []; for (let k = 2; k < 26; k++) for (const s of [-1, 1]) for (const h of [0, 0.5]) { const o = pts[k].clone().lerp(pts[k + 1] ?? pts[k], h), dir = pts[k + 1].clone().sub(pts[k]).normalize(), side = new THREE.Vector3(-Math.sin(turn), 0, Math.cos(turn)).multiplyScalar(s), l = 0.95 * Math.sin(Math.min(1, (k + 3) / 30) * 2.9 + 0.2) + 0.12, tip = o.clone().add(side.multiplyScalar(l * 0.8)).add(dir.clone().multiplyScalar(l * 0.55)).add(new THREE.Vector3(0, -l * (0.35 + R() * 0.3), 0)), w = dir.clone().multiplyScalar(0.05); v.push(...o.clone().sub(w).toArray(), ...o.clone().add(w).toArray(), ...tip.toArray()); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); geo.computeVertexNormals(); g.add(new THREE.Mesh(geo, mat)); g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.025, 4), mat)); }
  for (let i = 0; i < 7; i++) { const n = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), new THREE.MeshStandardMaterial({ color: "#7c7434" })); n.position.copy(head).add(new THREE.Vector3(Math.cos(i * 0.9) * 0.28, -0.25, Math.sin(i * 0.9) * 0.28)); g.add(n); }
  return g;
}
const load = async (n, only) => { const { scene } = await new GLTFLoader().loadAsync("/models/" + n + "/" + n + ".gltf"); if (only !== undefined && scene.children.length > 1) scene.children.forEach((c, i) => { c.visible = i === only; }); scene.traverse((o) => { if (o.isMesh) for (const m of [o.material].flat()) { if (m.alphaMode === "BLEND" || m.transparent || m.alphaTest) { m.transparent = false; m.alphaTest = 0.4; } m.side = THREE.DoubleSide; } }); console.log(n, scene.children.map((c) => c.name).join()); return scene; };
const all = await Promise.all([load("fir_sapling_medium", 1), load("tree_small_02"), load("island_tree_02"), palm()]);
all.forEach((tree, i) => { for (let k = 0; k < 2; k++) {
  const s = new THREE.Scene(), g = new THREE.Group(); g.add(tree); g.rotation.y = k * 1.9 + 0.4; s.add(g, light()); s.updateMatrixWorld(true);
  const b = new THREE.Box3(); tree.traverseVisible((o) => { if (o.isMesh) b.union(new THREE.Box3().setFromObject(o, true)); }); const c = b.getCenter(new THREE.Vector3()), z = b.getSize(new THREE.Vector3()), half = Math.max(z.y, z.x) / 2 * 1.02;
  const cam = new THREE.OrthographicCamera(-half, half, half * 2 - 0.01 * half, -0.01 * half, 0.1, 400); cam.position.set(c.x, b.min.y + 0, c.z + 100); cam.rotation.x = 0;
  r.setViewport(i * S, (1 - k) * S, S, S); r.setScissor(i * S, (1 - k) * S, S, S); r.setScissorTest(true); r.render(s, cam);
} });
document.title = "done";
</script>`;
const server = createServer((q, a) => {
  const url = decodeURIComponent(new URL(q.url!, "http://x").pathname); if (url === "/") return void a.setHeader("content-type", "text/html").end(page);
  const file = url.startsWith("/three/") ? join(three, normalize(url.slice(7))) : join(models, normalize(url.slice(8)));
  if (url.includes("..") || !existsSync(file)) return void a.writeHead(404).end();
  if (file.endsWith(".js")) a.setHeader("content-type", "text/javascript"); createReadStream(file).pipe(a);
}).listen(4599);
const b = await chromium.launch({ args: ["--use-angle=metal", "--enable-gpu"] }), p = await b.newPage({ viewport: { width: 2048, height: 1024 } });
p.on("console", (m) => console.log(m.text().slice(0, 300))); p.on("pageerror", (e) => console.log("ERR", e.message));
await p.goto("http://localhost:4599/"); await p.waitForFunction(() => document.title === "done", null, { timeout: 90_000 });
const png = Buffer.from((await p.evaluate(() => document.querySelector("canvas")!.toDataURL("image/png"))).split(",")[1]!, "base64");
await b.close(); server.close();
// Colour bleeds outward under the see-through parts, so far-away trees get no dark or pale edges.
const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true }), { width: w, height: h } = info;
const solid = Buffer.from(data); for (let i = 0; i < w * h; i++) if (data[i * 4 + 3]! < 90) solid[i * 4] = solid[i * 4 + 1] = solid[i * 4 + 2] = solid[i * 4 + 3] = 0; else solid[i * 4 + 3] = 255;
const soft = await sharp(solid, { raw: { width: w, height: h, channels: 4 } }).blur(7).raw().toBuffer();
for (let i = 0; i < w * h; i++) if (data[i * 4 + 3]! < 90) for (let c = 0; c < 3; c++) data[i * 4 + c] = soft[i * 4 + 3]! > 0 ? soft[i * 4 + c]! : [58, 74, 38][c]!;
await sharp(data, { raw: { width: w, height: h, channels: 4 } }).webp({ quality: 78, alphaQuality: 80, exact: true }).toFile("public/world/land/trees.webp");
