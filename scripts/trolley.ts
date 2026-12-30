// Draws the gift trolley bag, public/media/gift/trolley.webp, from a 3D model made here. Run `pnpm exec tsx scripts/trolley.ts` after changing it.
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import sharp from "sharp";

const scene = `
import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
const W = 1500, H = 1900, r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
r.setSize(W, H); r.setPixelRatio(1); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 0.84; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; document.body.append(r.domElement);
const s = new T.Scene(), cam = new T.PerspectiveCamera(24, W / H, 0.1, 50);
s.environment = new T.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.03).texture; s.environmentIntensity = 0.75;
const key = new T.DirectionalLight("#fff4e2", 2.6); key.position.set(-3.5, 6, 5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 8; Object.assign(key.shadow.camera, { left: -3, right: 3, top: 4, bottom: -3 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; s.add(key);
const rim = new T.DirectionalLight("#9fd0ff", 2.2); rim.position.set(5, 3, -3); s.add(rim);
const bag = new T.Group(); s.add(bag);
// Fine grain, so the shell looks like moulded plastic.
const grain = (() => { const c = document.createElement("canvas"); c.width = c.height = 512; const x = c.getContext("2d"), d = x.createImageData(512, 512); let n = 7; for (let i = 0; i < d.data.length; i += 4) { n = (n * 16807) % 2147483647; const v = 110 + (n % 70); d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(5, 7); return t; })();
const shell = new T.MeshPhysicalMaterial({ color: "#1c5fd8", roughness: 0.36, clearcoat: 0.55, clearcoatRoughness: 0.22, bumpMap: grain, bumpScale: 0.35 });
const dark = new T.MeshStandardMaterial({ color: "#15171f", roughness: 0.55 }), rubber = new T.MeshStandardMaterial({ color: "#1b1c22", roughness: 0.8 });
const steel = new T.MeshStandardMaterial({ color: "#d9dde4", metalness: 1, roughness: 0.22 });
const add = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; bag.add(o); return o; };
/** A box with round corners and enough points to press ribs into its faces. */
function round(w, h, d, rad, ribs) {
  const g = new T.BoxGeometry(w, h, d, ribs ? 260 : 24, ribs ? 200 : 24, 40), p = g.attributes.position, v = new T.Vector3(), c = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); c.set(T.MathUtils.clamp(v.x, -w / 2 + rad, w / 2 - rad), T.MathUtils.clamp(v.y, -h / 2 + rad, h / 2 - rad), T.MathUtils.clamp(v.z, -d / 2 + rad, d / 2 - rad));
    const flat = v.clone(); v.sub(c); if (v.lengthSq() > 0) v.normalize().multiplyScalar(rad).add(c); else v.copy(flat);
    if (ribs && Math.abs(v.z) > d / 2 - rad * 0.35) {
      const edge = T.MathUtils.smoothstep(h / 2 - 0.2 - Math.abs(v.y), 0, 0.14) * T.MathUtils.smoothstep(w / 2 - 0.17 - Math.abs(v.x), 0, 0.05);
      const badge = T.MathUtils.smoothstep(Math.hypot(v.x / 0.42, (v.y - 0.55) / 0.42), 0.98, 1.06);
      const wave = Math.pow(0.5 - 0.5 * Math.cos((v.x / 0.186) * Math.PI * 2), 3);
      v.z -= Math.sign(v.z) * 0.042 * wave * edge * (v.z > 0 ? badge : 1);
    }
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); return g;
}
add(round(1.72, 2.5, 0.86, 0.24, true), shell);
{ const z = new T.Shape(), a = 0.873, b = 1.263, q = 0.25; z.moveTo(-a + q, -b); z.lineTo(a - q, -b); z.quadraticCurveTo(a, -b, a, -b + q); z.lineTo(a, b - q); z.quadraticCurveTo(a, b, a - q, b); z.lineTo(-a + q, b); z.quadraticCurveTo(-a, b, -a, b - q); z.lineTo(-a, -b + q); z.quadraticCurveTo(-a, -b, -a + q, -b);
  add(new T.ExtrudeGeometry(z, { depth: 0.05, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.01, bevelSegments: 3, curveSegments: 40 }), dark, 0, 0, -0.025); // The zip runs all the way round.
  const line = z.getSpacedPoints(420); const teeth = new T.InstancedMesh(new T.BoxGeometry(0.012, 0.03, 0.035), steel, line.length), m = new T.Matrix4(); line.forEach((p, i) => { const n = line[(i + 1) % line.length]; m.makeRotationZ(Math.atan2(n.y - p.y, n.x - p.x)); m.setPosition(p.x, p.y, 0); teeth.setMatrixAt(i, m); }); bag.add(teeth); }
// Handle, half pulled out.
for (const x of [-0.36, 0.36]) { add(new T.CylinderGeometry(0.036, 0.036, 0.95, 32), steel, x, 1.62, -0.2); add(round(0.17, 0.06, 0.17, 0.028), dark, x, 1.265, -0.2); }
add(round(0.92, 0.15, 0.15, 0.07), dark, 0, 2.13, -0.2); add(round(0.2, 0.035, 0.09, 0.016), steel, 0, 2.206, -0.2);
// Carry handles on the top and the side.
const strap = (len) => new T.TubeGeometry(new T.CatmullRomCurve3([[-len, 0], [-len * 0.86, 0.075], [-len * 0.5, 0.1], [len * 0.5, 0.1], [len * 0.86, 0.075], [len, 0]].map(([x, y]) => new T.Vector3(x, y, 0))), 60, 0.036, 16);
add(strap(0.25), dark, 0, 1.24, 0.17); const side = add(strap(0.3), dark, 0.85, 0.15, 0.14); side.rotation.z = -Math.PI / 2;
// A lock beside the side handle.
add(round(0.05, 0.36, 0.2, 0.02), steel, 0.872, -0.55, 0); for (let i = 0; i < 3; i++) add(new T.CylinderGeometry(0.03, 0.03, 0.045, 24), dark, 0.893, -0.47 - i * 0.07, 0);
// Four double wheels.
for (const x of [-0.62, 0.62]) for (const z of [-0.27, 0.27]) {
  add(new T.CylinderGeometry(0.1, 0.13, 0.12, 32), dark, x, -1.29, z);
  for (const k of [-0.052, 0.052]) { const a = add(new T.TorusGeometry(0.082, 0.034, 16, 40), rubber, x + k, -1.42, z + 0.03); a.rotation.y = Math.PI / 2; const h = add(new T.CylinderGeometry(0.062, 0.062, 0.05, 32), steel, x + k, -1.42, z + 0.03); h.rotation.z = Math.PI / 2; }
  add(round(0.055, 0.17, 0.15, 0.024), dark, x, -1.37, z);
}
// The company's round badge.
const mark = (px, draw) => { const c = document.createElement("canvas"); c.width = px[0]; c.height = px[1]; draw(c.getContext("2d"), ...px); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 16; return t; };
const globe = (x, k) => { const g = x.createLinearGradient(4, 8, 36, 40); g.addColorStop(0, "#a4ecff"); g.addColorStop(1, "#2b62e8"); x.save(); x.scale(k, k); x.fillStyle = g; x.beginPath(); x.arc(20, 24, 17, 0, 7); x.fill(); x.strokeStyle = "#fff"; x.lineWidth = 3.5; x.lineCap = "round"; x.stroke(new Path2D("M4 30C16 35 28 28 35 15")); x.fillStyle = "#1d1747"; x.fill(new Path2D("M46 5.5c-.7-1-2.2-1-3.2-.3l-3.7 2.5-7.3-2-1.4 1 5.6 3.5-3.3 2.3-2.3-.6-1 .7 3 2.1 1 3.5 1-.7.2-2.4 3.3-2.2 1.4 6.5 1.4-1 .6-7.5 3.7-2.5c1-.7 1.7-2 1-2.9Z")); x.restore(); };
const plate = add(new T.CylinderGeometry(0.4, 0.4, 0.022, 96), new T.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.3, clearcoat: 0.8 }), 0, 0.55, 0.438); plate.rotation.x = Math.PI / 2;
add(new T.TorusGeometry(0.4, 0.014, 16, 120), steel, 0, 0.55, 0.446);
const face = add(new T.CircleGeometry(0.385, 96), new T.MeshPhysicalMaterial({ roughness: 0.35, clearcoat: 0.6, map: mark([1024, 1024], (x) => { x.fillStyle = "#fff"; x.fillRect(0, 0, 1024, 1024); x.save(); x.translate(275, 150); globe(x, 10); x.restore(); x.fillStyle = "#1d1747"; x.textAlign = "center"; x.font = "700 118px 'Baloo 2', 'Arial Rounded MT Bold', Arial"; x.fillText("Trip Quickly", 512, 735); }) }), 0, 0.55, 0.4505); face.castShadow = false;
// A name tag on the carry handle.
const tag = new T.Group(), shape = new T.Shape(); shape.moveTo(-0.15, 0); shape.lineTo(-0.15, -0.46); shape.quadraticCurveTo(-0.15, -0.5, -0.11, -0.5); shape.lineTo(0.11, -0.5); shape.quadraticCurveTo(0.15, -0.5, 0.15, -0.46); shape.lineTo(0.15, 0); shape.lineTo(0.07, 0.09); shape.lineTo(-0.07, 0.09); const hole = new T.Path(); hole.absarc(0, 0.02, 0.026, 0, 7); shape.holes.push(hole);
const leather = new T.Mesh(new T.ExtrudeGeometry(shape, { depth: 0.016, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.006, bevelSegments: 4 }), new T.MeshPhysicalMaterial({ color: "#ff7a50", roughness: 0.55, clearcoat: 0.15 })); leather.castShadow = leather.receiveShadow = true; tag.add(leather);
const paper = new T.Mesh(new T.PlaneGeometry(0.22, 0.3), new T.MeshStandardMaterial({ roughness: 0.6, map: mark([440, 600], (x) => { x.fillStyle = "#fffdf6"; x.fillRect(0, 0, 440, 600); x.save(); x.translate(110, 60); globe(x, 4.6); x.restore(); x.strokeStyle = "#1d1747"; x.lineWidth = 6; for (const y of [370, 440, 510]) { x.beginPath(); x.moveTo(60, y); x.lineTo(y > 500 ? 260 : 380, y); x.stroke(); } }) })); paper.position.set(0, -0.27, 0.025); tag.add(paper);
tag.position.set(-0.3, 1.17, 0.5); tag.rotation.set(-0.05, 0.1, -0.16); bag.add(tag);
const cord = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[-0.21, 1.31, 0.17], [-0.24, 1.33, 0.32], [-0.29, 1.24, 0.47], [-0.297, 1.19, 0.512]].map((p) => new T.Vector3(...p))), 40, 0.011, 10), dark); cord.castShadow = true; bag.add(cord);
bag.rotation.y = -0.5;
// Only a soft shadow on the floor, so the picture can stand on any colour.
const soft = new T.Mesh(new T.PlaneGeometry(3.1, 2), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: mark([512, 512], (x) => { const g = x.createRadialGradient(256, 256, 30, 256, 256, 250); g.addColorStop(0, "rgba(16,10,50,.6)"); g.addColorStop(0.5, "rgba(16,10,50,.26)"); g.addColorStop(1, "rgba(16,10,50,0)"); x.fillStyle = g; x.fillRect(0, 0, 512, 512); }) })); soft.rotation.x = -Math.PI / 2; soft.rotation.z = -0.5; soft.position.y = -1.53; s.add(soft);
cam.position.set(0.35, 1.25, 10.2); cam.lookAt(0, 0.33, 0); r.render(s, cam); r.render(s, cam); window.done = true;
`;
const root = resolve("node_modules/three");
const server = createServer(async (q, a) => {
  const path = q.url!.split("?")[0]!;
  if (path === "/") { a.setHeader("content-type", "text/html"); a.end(`<body style="margin:0;background:transparent"><script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script><script type="module">${scene}</script>`); return; }
  try { a.setHeader("content-type", "text/javascript"); a.end(await readFile(root + path.replace(/^\/three/, ""))); } catch { a.statusCode = 404; a.end(); }
}).listen(0);
const { port } = server.address() as { port: number };
const b = await chromium.launch({ args: ["--use-angle=metal", "--enable-gpu"] }), page = await b.newPage({ viewport: { width: 1500, height: 1900 } });
page.on("pageerror", (e) => console.error(e.message)); page.on("console", (m) => m.type() === "error" && console.error(m.text()));
await page.goto(`http://localhost:${port}/`);
await page.waitForFunction("window.done", null, { timeout: 30_000 });
const url = await page.evaluate(() => document.querySelector("canvas")!.toDataURL("image/png"));
mkdirSync("public/media/gift", { recursive: true });
await sharp(Buffer.from(url.split(",")[1]!, "base64")).trim({ threshold: 4 }).resize({ height: 1200 }).webp({ quality: 86 }).toFile("public/media/gift/trolley.webp");
await b.close(); server.close();
