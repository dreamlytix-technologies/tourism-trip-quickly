import * as THREE from "three";
import { AREA, type Land } from "./land";

/** Values every material shares, so light, haze and sky always agree. */
export type Shared = Record<"skyA" | "skyB" | "skyNight" | "skyMix" | "night" | "haze" | "hazeSun" | "sunDir" | "sunColor" | "density" | "time" | "treeLight", THREE.IUniform>;
export const shared = (sky: Record<"clouds" | "gold" | "dusk" | "night", THREE.Texture>): Shared => ({
  skyA: { value: sky.clouds }, skyB: { value: sky.clouds }, skyNight: { value: sky.night }, skyMix: { value: 0 }, night: { value: 0 }, haze: { value: new THREE.Color() }, hazeSun: { value: new THREE.Color() },
  sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunColor: { value: new THREE.Color() }, density: { value: 0.0062 }, time: { value: 0 }, treeLight: { value: new THREE.Color("#fff") },
});

/** Air between the eye and the land: thicker far away and low down, warmer towards the sun. Colours here are screen colours. */
const AIR = /* glsl */ `
uniform vec3 haze; uniform vec3 hazeSun; uniform vec3 sunDir; uniform float density;
vec3 grade(vec3 c){ c = mix(vec3(dot(c,vec3(.3,.59,.11))), c, 1.22); return clamp(mix(c, c*c*(3.-2.*c), .22), 0., 1.); }
vec3 air(vec3 c, vec3 at){ vec3 v = at - cameraPosition; float far = length(v); vec3 dir = v/far; float low = exp(-max(at.y,0.)*.016);
  float f = 1. - exp(-pow(far*density, 1.5)*mix(.55,1.,low)); vec3 h = mix(haze, hazeSun, pow(max(dot(normalize(dir.xz), normalize(sunDir.xz)),0.),6.)*.6); return mix(grade(c), h, f); }`;
const SKY = /* glsl */ `
uniform sampler2D skyA; uniform sampler2D skyB; uniform sampler2D skyNight; uniform float skyMix; uniform float night;
vec3 skyAt(vec3 d){ vec2 uv = vec2(.5 + atan(d.x,-d.z)/6.28318, clamp(asin(clamp(d.y,-1.,1.))/1.5708,.004,.996));
  return mix(mix(texture2D(skyA,uv).rgb, texture2D(skyB,uv).rgb, skyMix), texture2D(skyNight,uv).rgb*vec3(.74,.88,1.16), night); }`;
const NOISE = /* glsl */ `
float hash2(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x),mix(hash2(i+vec2(0,1)),hash2(i+vec2(1,1)),f.x),f.y); }
float cloudy(vec2 p){ float s = 0., a = .5; for(int i=0;i<5;i++){ s += vnoise(p)*a; p = p*2.03+7.1; a *= .5; } return s; }`;

/** Adds the shared haze to one of three's own lit materials, plus any extra colour or normal code. */
function lit<M extends THREE.Material>(m: M, s: Shared, extra: { head?: string; color?: string; normal?: string; glow?: string; uniforms?: Record<string, THREE.IUniform>; vhead?: string; vmain?: string; key: string }) {
  m.onBeforeCompile = (p) => {
    Object.assign(p.uniforms, s, extra.uniforms);
    p.vertexShader = p.vertexShader.replace("#include <common>", `#include <common>\nvarying vec3 vAt; varying vec3 vLocal; varying vec3 vFacing;\n${extra.vhead ?? ""}`)
      .replace("#include <project_vertex>", `#include <project_vertex>\nvec4 at4 = vec4(transformed,1.);\n#ifdef USE_INSTANCING\nat4 = instanceMatrix*at4;\n#endif\nvAt = (modelMatrix*at4).xyz; vLocal = position; vFacing = normal;\n${extra.vmain ?? ""}`);
    p.fragmentShader = p.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vAt; varying vec3 vLocal; varying vec3 vFacing;\nuniform float night; uniform float time;\n${AIR}\n${NOISE}\n${extra.head ?? ""}`)
      .replace("#include <color_fragment>", `#include <color_fragment>\n${extra.color ?? ""}`).replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${extra.normal ?? ""}`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\n${extra.glow ?? ""}`).replace("#include <fog_fragment>", "gl_FragColor.rgb = air(gl_FragColor.rgb, vAt);");
  };
  m.customProgramCacheKey = () => extra.key;
  return m;
}

export function groundMaterial(s: Shared, t: Record<"rock" | "rockSurface" | "snow" | "grass" | "dry" | "sand" | "surface", THREE.Texture>, small: boolean) {
  return lit(new THREE.MeshStandardMaterial({ roughness: 0.96 }), s, {
    key: small ? "ground-small" : "ground",
    uniforms: { tRock: { value: t.rock }, tRockN: { value: t.rockSurface }, tSnow: { value: t.snow }, tGrass: { value: t.grass }, tDry: { value: t.dry }, tSand: { value: t.sand }, tSurface: { value: t.surface } },
    head: /* glsl */ `uniform sampler2D tRock; uniform sampler2D tRockN; uniform sampler2D tSnow; uniform sampler2D tGrass; uniform sampler2D tDry; uniform sampler2D tSand; uniform sampler2D tSurface;
      vec3 gN; float gRock; float gSnow;
      vec3 both(sampler2D x, vec2 p, float a, float b){ return texture2D(x,p*a).rgb*.55 + texture2D(x,p.yx*b+.37).rgb*.45; }
      vec3 sides(sampler2D x, vec3 p, vec3 n, float k){ vec3 w = pow(abs(n),vec3(4.)); w /= w.x+w.y+w.z; return texture2D(x,p.zy*k).rgb*w.x + texture2D(x,p.xz*k).rgb*w.y + texture2D(x,p.xy*k).rgb*w.z; }`,
    color: /* glsl */ `
      vec2 p = vAt.xz; float d = -vAt.z, y = vAt.y; vec3 sf = texture2D(tSurface, vec2((vAt.x - ${AREA.left.toFixed(1)})/${(AREA.right - AREA.left).toFixed(1)}, (d - ${AREA.start.toFixed(1)})/${(AREA.end - AREA.start).toFixed(1)})).rgb;
      gN = vec3(sf.r*2.-1., 0., 1.-sf.g*2.); gN.y = sqrt(max(.02, 1.-dot(gN.xz,gN.xz))); float steep = 1.-gN.y, open = sf.b;
      float big = cloudy(p*.035), mid = cloudy(p*.16+9.), fine = cloudy(p*.9);
      float kSnow = 1.-smoothstep(74.,126.,d), kHills = smoothstep(70.,122.,d)*(1.-smoothstep(160.,204.,d)), kPlain = smoothstep(160.,204.,d)*(1.-smoothstep(262.,284.,d)), kSea = smoothstep(262.,290.,d);
      vec3 rock = sides(tRock,vAt,gN,.075)*.6 + sides(tRock,vAt,gN,.31)*.4; rock = pow(rock,vec3(1.15))*mix(vec3(1.05,1.02,1.),vec3(.8,.84,.9),kSnow)*(.75+big*.6);
      rock *= .82+.3*vnoise(vec2(y*1.7+mid*3., big*4.));
      vec3 grass = both(tGrass,p,.19,.043); grass = mix(grass*vec3(.62,.72,.42), grass*vec3(.95,.92,.55), smoothstep(.3,.7,big)); grass = mix(grass, vec3(.028,.05,.022), smoothstep(.42,.62,mid)*.55);
      vec3 dry = both(tDry,p,.17,.05)*vec3(.95,.86,.66), sand = both(tSand,p,.22,.06)*vec3(1.12,1.02,.84), snow = both(tSnow,p,.09,.021); snow = mix(vec3(.80,.86,.95),vec3(.97,.98,1.),smoothstep(.3,.8,snow.r));
      // Tea gardens: rows of clipped bushes that follow the slope.
      float tea = kHills*smoothstep(.44,.54,cloudy(p*.028+3.7))*smoothstep(1.6,2.6,y)*(1.-smoothstep(11.,15.,y))*(1.-smoothstep(.2,.32,steep));
      float rows = smoothstep(.10,.40,abs(fract(y*3.6+mid*2.6)-.5)); vec3 leaf = mix(vec3(.05,.085,.028),vec3(.11,.19,.045),rows)*(.65+fine*.8); vec3 land = mix(grass, leaf, tea*(1.-smoothstep(60.,130.,length(vAt-cameraPosition))*.5));
      // Farmland: fields of different crops with paths between them.
      vec2 q = mat2(.94,.34,-.34,.94)*p + vec2(vnoise(p*.09),vnoise(p*.09+5.))*3.; vec2 size = vec2(5.2,3.3); q.x += step(.5,fract(q.y/size.y*.5))*2.1; vec2 id = floor(q/size), o = abs(fract(q/size)-.5); float r = hash2(id);
      vec3 crop = r<.34 ? grass*vec3(1.25,1.35,1.) : r<.58 ? dry*vec3(1.05,.98,.72) : r<.8 ? mix(grass,dry,.5) : dry*vec3(.62,.5,.4); crop *= .86+.28*step(.5,fract((r>.5?q.x:q.y)*2.4)); crop = mix(crop, dry*vec3(.72,.66,.5), smoothstep(.455,.485,max(o.x,o.y)));
      land = mix(land, mix(crop, grass*1.05, smoothstep(.56,.66,big)), kPlain);
      land = mix(land, grass*vec3(.7,.95,.6), kSea);
      float shore = mix(1.0,.95,kSea) + mid*mix(.35,.9,kSea) - kPlain*.12; float beach = 1.-smoothstep(shore*.72,shore,y); vec3 bank = mix(sand*mix(vec3(.62,.62,.62),vec3(.86,.8,.7),kPlain), sand, kSea); bank *= mix(.52,1.,smoothstep(.02,.34,y));
      land = mix(land, bank, beach);
      gRock = smoothstep(.2,.38,steep+(fine-.5)*.12)*(1.-beach*.8)*mix(1.,.45,max(kHills,kSea)); gRock = max(gRock, kSnow*smoothstep(8.,26.,y+big*10.-d*.06)); land = mix(land, rock, gRock);
      float line = mix(-3.,8.,smoothstep(8.,90.,d)) + smoothstep(84.,146.,d)*60. + (big-.5)*15.; gSnow = smoothstep(line,line+7.,y+(open-.6)*5.)*(1.-smoothstep(.42,.70,steep+(fine-.5)*.26)); gSnow *= 1.-smoothstep(140.,170.,d);
      land = mix(land, snow, gSnow); diffuseColor.rgb = land*mix(.42,1.,smoothstep(.1,.95,open));`,
    normal: /* glsl */ `
      ${small ? "" : "vec3 rn = texture2D(tRockN, abs(gN.x)>abs(gN.z) ? vAt.zy*.16 : vAt.xy*.16).xyz*2.-1.; vec3 rf = texture2D(tRockN, vAt.xz*.35).xyz*2.-1.; gN = normalize(gN + vec3(rn.x,rn.y,rn.x)*gRock*(1.-gSnow)*.55 + vec3(rf.x,0.,rf.y)*.16*(1.-gSnow*.6));"}
      normal = normalize((viewMatrix*vec4(gN,0.)).xyz);`,
  });
}

/** Walls, stone and roofs. Each shape says what it is made of: 0 plain, 1 cut stone, 2 roof tiles, 3 a wall with windows, 4 a glass tower. */
export function buildMaterial(s: Shared, t: Record<"stone" | "roof", THREE.Texture>) {
  return lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 }), s, {
    key: "build", uniforms: { tStone: { value: t.stone }, tRoof: { value: t.roof } }, vhead: "attribute float made; varying float vMade;", vmain: "vMade = made;",
    head: "uniform sampler2D tStone; uniform sampler2D tRoof; varying float vMade; float lamp;",
    color: /* glsl */ `
      vec3 fn = abs(vFacing); vec2 wall = fn.x>max(fn.y,fn.z) ? vLocal.zy : fn.y>fn.z ? vLocal.xz : vLocal.xy; lamp = 0.; float seed = hash2(floor(vAt.xz*.7));
      float grime = .74+.4*cloudy(wall*2.2+seed*9.); 
      if(vMade>.5&&vMade<1.5) diffuseColor.rgb *= mix(vec3(1.),texture2D(tStone,wall*.42).rgb*1.9,.75)*grime;
      else if(vMade>1.5&&vMade<2.5) diffuseColor.rgb *= texture2D(tRoof,wall*.8).rgb*2.1*grime;
      else if(vMade>2.5&&vMade<3.5){ diffuseColor.rgb *= grime; if(fn.y<.5){ vec2 g = wall*(vMade>3.1 ? vec2(1.5,1.25) : vec2(2.6,2.2)), c = fract(g)-.5; float w = step(abs(c.x),.2)*step(abs(c.y+.04),.27); float on = step(.45,hash2(floor(g)+floor(vAt.xz*.3))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.035,.04,.05), w*.9); lamp = w*on; } }
      else if(vMade>3.5){ vec2 g = wall*vec2(3.4,2.6), c = abs(fract(g)-.5); float w = step(c.x,.42)*step(c.y,.36); diffuseColor.rgb = mix(diffuseColor.rgb*.8, diffuseColor.rgb*(.28+.25*hash2(floor(g))), w); lamp = w*step(.52,hash2(floor(g)+3.))*step(fn.y,.5); }
      else diffuseColor.rgb *= mix(1.,grime,.5);`,
    glow: "totalEmissiveRadiance += vec3(1.,.50,.16)*lamp*night*.75;",
  });
}
export const plainMaterial = (s: Shared, m: THREE.MeshStandardMaterial, key: string) => lit(m, s, { key });

export const skyMaterial = (s: Shared) => new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, uniforms: s as never,
  vertexShader: "varying vec3 v; void main(){ v = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
  fragmentShader: `varying vec3 v; ${SKY} ${AIR.replace("vec3 air(", "vec3 unused(")} void main(){ vec3 d = normalize(v); vec3 h = mix(haze, hazeSun, pow(max(dot(normalize(d.xz),normalize(sunDir.xz)),0.),6.)*.6); vec3 c = mix(h, grade(skyAt(d)), smoothstep(-.005,.13,d.y)); if(night>.01){ vec3 q = d*210., id = floor(q); float r = fract(sin(dot(id,vec3(12.99,78.23,37.72)))*43758.5); c += night*step(.9935,r)*(1.-smoothstep(.12,.42,length(fract(q)-.5)))*smoothstep(.05,.35,d.y)*(.35+.65*fract(r*7919.)); float m = dot(d,sunDir); c = mix(c, vec3(.97,.96,.90)*(.88+.12*sin(d.x*190.)*sin(d.y*230.)), night*smoothstep(.99945,.99962,m)); c += night*vec3(.30,.33,.40)*pow(max(m,0.),260.)*.6; } gl_FragColor = vec4(c,1.); }`,
});

/** River and sea: sky reflections over water that shows its depth. The bed comes from the height map. */
export function waterMaterial(s: Shared, land: Land, ripples: THREE.Texture) {
  const half = new Uint16Array(land.heights.length); for (let i = 0; i < half.length; i++) half[i] = THREE.DataUtils.toHalfFloat(land.heights[i]!);
  const bed = new THREE.DataTexture(half, land.width, land.depth, THREE.RedFormat, THREE.HalfFloatType); bed.minFilter = bed.magFilter = THREE.LinearFilter; bed.needsUpdate = true;
  return new THREE.ShaderMaterial({
    transparent: true, uniforms: { ...s, bed: { value: bed }, ripples: { value: ripples } } as never,
    vertexShader: "varying vec3 w; void main(){ vec4 a = modelMatrix*vec4(position,1.); w = a.xyz; gl_Position = projectionMatrix*viewMatrix*a; }",
    fragmentShader: /* glsl */ `varying vec3 w; uniform sampler2D bed; uniform sampler2D ripples; uniform float time; uniform vec3 sunColor; ${SKY} ${AIR} ${NOISE}
      void main(){
        vec2 uv = vec2((w.x - ${AREA.left.toFixed(1)})/${(AREA.right - AREA.left).toFixed(1)}, (-w.z - ${AREA.start.toFixed(1)})/${(AREA.end - AREA.start).toFixed(1)}); float in1 = step(0.,uv.x)*step(uv.x,1.)*step(uv.y,1.);
        float depth = mix(6., max(0.,-texture2D(bed,uv).r), in1), d = -w.z, sea = smoothstep(262.,310.,d), far = length(w-cameraPosition);
        vec2 p = w.xz; vec3 a = texture2D(ripples,p*.052+vec2(.004,.013)*time).xyz*2.-1., b = texture2D(ripples,p.yx*.137-vec2(.016,.006)*time).xyz*2.-1., c = texture2D(ripples,p*.43+vec2(.03,-.022)*time).xyz*2.-1.;
        vec2 g = (a.xy*mix(.35,1.,sea) + b.xy*.75 + c.xy*.5)*mix(.07,.095,sea)/(1.+far*.01); vec3 n = normalize(vec3(g.x,1.,g.y)), e = normalize(cameraPosition-w);
        float f = .02+.98*pow(1.-max(dot(n,e),0.),5.); vec3 r = reflect(-e,n); r.y = abs(r.y);
        vec3 sky = mix(haze, skyAt(normalize(r)), smoothstep(0.,.2,r.y)); float shut = 1.-smoothstep(150.,215.,d); sky = mix(sky, mix(vec3(.17,.21,.17),vec3(.03,.05,.07),night), shut*(1.-smoothstep(.12,.5,r.y))*.75);
        vec3 deep = mix(mix(vec3(.13,.36,.40),vec3(.20,.30,.27),smoothstep(120.,210.,d)), vec3(.02,.25,.37), sea), shallow = mix(mix(vec3(.42,.62,.60),vec3(.46,.46,.34),smoothstep(120.,210.,d)), vec3(.26,.72,.70), sea);
        float clear = exp(-depth*mix(.9,.62,sea)); vec3 body = mix(deep, shallow, clear); body *= .93+.14*cloudy(p*.03+time*.01); body = mix(body, body*vec3(.12,.17,.30)+vec3(.0,.012,.03), night);
        vec3 col = mix(body, sky, clamp(f*1.15+.05,0.,1.)); float s = max(dot(r,sunDir),0.); col += sunColor*(pow(s,420.)*1.4+pow(s,40.)*.13);
        // Waves break where the beach begins.
        float lace = cloudy(p*1.9+vec2(time*.12,-time*.07)), edge = sin(depth*13.-time*.9+lace*5.)*.5+.5; float foam = sea*(1.-smoothstep(.02,.5,depth))*smoothstep(.42,.75,lace*.75+edge*.45); foam += (1.-sea)*(1.-smoothstep(0.,.2,depth))*smoothstep(.52,.7,lace)*.4;
        foam += sea*smoothstep(.735,.80,cloudy(p*vec2(.55,1.5)+vec2(0.,time*.10)))*.35*(1.-smoothstep(25.,110.,far)); col = mix(col, mix(vec3(.95,.97,.98),vec3(.32,.38,.5),night), clamp(foam,0.,.9));
        gl_FragColor = vec4(air(col,w), smoothstep(0.,mix(.16,.1,sea),depth));
      }`,
  });
}

/** Scanned trees on cards that always face the viewer. */
export const treeMaterial = (s: Shared, sheet: THREE.Texture) => new THREE.ShaderMaterial({
  alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { ...s, sheet: { value: sheet } } as never,
  vertexShader: `attribute vec4 spot; attribute vec4 look; varying vec2 vUv; varying vec3 w; varying float shade; varying float up; uniform float time;
    void main(){ vec3 at = spot.xyz; vec2 to = normalize(cameraPosition.xz-at.xz); vec3 side = vec3(to.y,0.,-to.x); float sway = position.y*position.y*sin(time*1.1+at.x*2.+at.z)*.012; vec3 p = at + (side*(position.x*look.w+sway) + vec3(0.,position.y,0.))*spot.w;
      w = p; up = position.y; shade = look.z; vUv = vec2((look.x+uv.x)*.25, (look.y+uv.y)*.5); gl_Position = projectionMatrix*viewMatrix*vec4(p,1.); }`,
  fragmentShader: `uniform sampler2D sheet; uniform vec3 treeLight; varying vec2 vUv; varying vec3 w; varying float shade; varying float up; ${AIR}
    void main(){ vec4 t = texture2D(sheet,vUv); float a = (t.a-.42)/max(fwidth(t.a),.0001)+.5; if(a<.08) discard; vec3 c = t.rgb*mix(vec3(1.), vec3(.62,.60,.62), step(.75,vUv.x))*shade*mix(.55,1.12,smoothstep(0.,.85,up))*treeLight; gl_FragColor = vec4(air(c,w), clamp(a,0.,1.)); }`,
});

/** Low cloud that hangs in the valleys. */
export const mistMaterial = (s: Shared) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: s as never,
  vertexShader: `attribute vec4 spot; attribute vec4 look; varying vec2 p; varying float seed; varying float fade; uniform float time;
    void main(){ vec3 at = spot.xyz; at.x += sin(time*.03+look.x*6.)*5.; vec3 r = vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), u = vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); vec3 w = at + r*position.x*spot.w + u*(position.y-.5)*spot.w*look.y; p = vec2(position.x,position.y-.5)*2.; seed = look.x*40.; fade = look.z*smoothstep(8.,34.,distance(at,cameraPosition))*(1.-smoothstep(120.,230.,distance(at,cameraPosition))); gl_Position = projectionMatrix*viewMatrix*vec4(w,1.); }`,
  fragmentShader: `varying vec2 p; varying float seed; varying float fade; uniform float time; uniform float night; uniform vec3 haze; uniform vec3 treeLight; ${NOISE}
    void main(){ float r = 1.-smoothstep(.1,1.,length(p)); float n = cloudy(p*vec2(2.6,1.5)+seed+time*.012); float a = smoothstep(.28,.85,r*.85+n*.75-.28)*fade; vec3 c = mix(haze*1.0, vec3(1.), .72*(.45+.55*smoothstep(-.8,.8,p.y+n-.5))); gl_FragColor = vec4(mix(c, haze*1.25, night), a); }`,
});
