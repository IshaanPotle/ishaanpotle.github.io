/**
 * All ~5,900 map tiles, drawn in one call and animated on the graphics card.
 *
 * Every tile knows two places: A (the map) and B (the open world). `morph`
 * moves between them. B is rewritten only while the map is fully showing
 * (`setWorld`), so a switch between worlds always passes back through the map.
 * The same movement code runs in the shadow pass, or shadows would stay behind.
 */
import * as THREE from "three";
import { R, seeded, tiles, toTable } from "./grid";
import type { FloorMode, Target } from "./worlds";

const RIPPLES = 8;

/**
 * One hex prism with its top at y = 0 and a small bevel to catch the light.
 * Indexed, so each corner is shaded once rather than once per triangle: the
 * vertex shader is the expensive part, and it runs for ~16,000 tiles twice a frame.
 */
function hexGeometry() {
  const pos: number[] = [], col: number[] = [], index: number[] = [];
  const bevel = R * 0.14, r1 = R * 0.985;
  const ring = (r: number, y: number) =>
    Array.from({ length: 6 }, (_, i) => {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      return [Math.cos(a) * r, y, Math.sin(a) * r];
    });
  const top = ring(r1 - bevel, 0), rim = ring(r1, -bevel), low = ring(r1, -1);
  const vert = (p: number[], shade: number) => { pos.push(...p); col.push(shade, shade, shade); return pos.length / 3 - 1; };
  const c = vert([0, 0, 0], 1), cap = top.map((p) => vert(p, 1));
  for (let i = 0; i < 6; i++) index.push(c, cap[(i + 1) % 6], cap[i]);
  for (let i = 0; i < 6; i++) {
    const n = (i + 1) % 6;
    // Each face gets its own corners, so its normal stays flat and crisp.
    const q = [vert(top[i], 1), vert(top[n], 1), vert(rim[n], 1), vert(rim[i], 1)];
    index.push(q[0], q[1], q[2], q[0], q[2], q[3]);
    // Darker towards the base: cheap contact shading between neighbours.
    const s = [vert(rim[i], 0.85), vert(rim[n], 0.85), vert(low[n], 0.3), vert(low[i], 0.3)];
    index.push(s[0], s[1], s[2], s[0], s[2], s[3]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Soft random field, used to group tiles into patches of soil. */
function patch(lon: number, lat: number) {
  return Math.sin(lon * 0.23 + Math.sin(lat * 0.31) * 2.1) + Math.sin(lat * 0.37 + Math.sin(lon * 0.19 + 1.3) * 1.9) + Math.sin((lon - lat) * 0.16 + 4);
}
const SOIL = ["#8f3a20", "#b5562c", "#c98a3f", "#dcb776", "#a8482a"];
const GREEN = ["#4d6330", "#6b7d3a", "#8d9450", "#3f5a35"];

/**
 * Physical relief colours: soil, forest, rock, snow. Patches follow terrain and
 * a noise field, never countries, so the map takes no side on any border.
 */
function landColor(lon: number, lat: number, h: number, jitter: number) {
  const bump = (a: number, b: number, c: number, d: number) => Math.exp(-(((lon - a) / c) ** 2) - ((lat - b) / d) ** 2);
  const dry = Math.min(1, bump(12, 24, 26, 8) * 1.2 + bump(46, 24, 11, 9) * 1.2 + bump(60, 33, 10, 6) + bump(71, 27, 3.5, 3) * 0.9 + bump(62, 42, 12, 5) * 0.8 + bump(88, 40, 14, 4) + bump(104, 43, 9, 4) * 0.9
    + bump(134, -25, 12, 7) * 1.1 + bump(-112, 33, 7, 5) + bump(-70, -23, 2, 6) + bump(21, -24, 6, 5) * 0.8 + bump(-69, -45, 4, 6) * 0.7);
  const wet = Math.min(1, bump(20, 1, 13, 7) + bump(103, 12, 9, 12) + bump(75, 11, 2.2, 6) + bump(93, 25, 4, 4) + bump(12, 53, 24, 6) * 0.7 + bump(106, 27, 7, 5) * 0.6
    + bump(-60, -5, 14, 8) * 1.1 + bump(-82, 37, 10, 8) * 0.8 + bump(115, -2, 14, 6) + bump(-95, 55, 25, 6) * 0.8 + bump(100, 60, 40, 6) * 0.7 + bump(-48, -22, 6, 5) * 0.6);
  const f = (patch(lon, lat) + 3) / 6;
  const pick = (list: string[]) => new THREE.Color(list[Math.min(list.length - 1, Math.floor(THREE.MathUtils.clamp(f + (jitter - 0.5) * 0.05, 0, 0.999) * list.length))]);
  const c = pick(SOIL).lerp(new THREE.Color("#d9a85c"), dry * 0.3);
  if (wet + (f - 0.5) * 0.5 > 0.42 + dry * 0.35) c.copy(pick(GREEN));
  if (h > 0.36) c.lerp(new THREE.Color("#7c6656"), Math.min(1, (h - 0.36) / 0.18));
  if (h > 0.62 || Math.abs(lat) > 66) c.lerp(new THREE.Color("#f2ede2"), Math.abs(lat) > 66 ? 0.85 : Math.min(1, (h - 0.62) / 0.08));
  return c.offsetHSL((jitter - 0.5) * 0.012, 0, (jitter - 0.5) * 0.05);
}

const MOVE = /* glsl */ `
attribute vec3 aA; attribute vec3 aB; attribute vec4 aLen; attribute vec4 aRnd; attribute vec3 aPivot; attribute vec2 aSpin;
uniform float uTime, uMorph, uIntro, uFloor, uRipOn; uniform vec3 uPointer; uniform vec4 uRip[${RIPPLES}];
float vT;
mat3 turn(vec3 k, float a){ float c=cos(a), s=sin(a), d=1.-c;
  return mat3(c+k.x*k.x*d, k.y*k.x*d+k.z*s, k.z*k.x*d-k.y*s, k.x*k.y*d-k.z*s, c+k.y*k.y*d, k.z*k.y*d+k.x*s, k.x*k.z*d+k.y*s, k.y*k.z*d-k.x*s, c+k.z*k.z*d); }
float swell(vec2 p){ return sin(p.x*1.1+uTime*1.1)*.07 + sin(p.y*1.9-uTime*.9+p.x*.6)*.05 + sin((p.x+p.y)*3.1+uTime*1.7)*.018; }
float touch(vec2 p){
  float y = -.07*uPointer.z*exp(-dot(p-uPointer.xy,p-uPointer.xy)*3.2);
  if(uRipOn > .5) for(int i=0;i<${RIPPLES};i++){ float age=uTime-uRip[i].z; if(uRip[i].w<=0.||age<0.||age>2.4) continue;
    float d=distance(p,uRip[i].xy); y += uRip[i].w*sin((d-age*3.4)*7.)*exp(-pow((d-age*3.4)*1.5,2.))*exp(-age*1.7); }
  return y; }
void moveTile(inout vec3 p, inout vec3 n){
  // Each tile leaves at its own moment, so the map peels away instead of jumping.
  float t = clamp((uMorph - aRnd.x*.5)/.5, 0., 1.); t = t*t*(3.-2.*t); vT = t;
  float grow = clamp(uIntro*1.7 - aRnd.w, 0., 1.); float g1 = grow-1.; grow = 1. + 2.4*g1*g1*g1 + 1.4*g1*g1;
  vec3 a = aA;
  if(t < 1.) a.y = mix(-.04, a.y, grow) + touch(a.xz) + aLen.z*sin(a.x*2.+a.z*1.4+uTime*1.3)*.012;
  // Fast path: the map at rest is most of the time, and needs none of the world maths.
  if(t <= 0.){ if(p.y < -.5) p.y = -max(a.y + .06, .03); p += a; return; }
  vec3 b = aB; mat3 tilt = mat3(1.); float rise = 0.;
  if(aLen.w > .5){
    // Moving parts: spin about y or z through the group's pivot, or bob like a boat.
    if(aSpin.x == 1.) tilt = turn(vec3(0.,1.,0.), uTime*aSpin.y);
    else if(aSpin.x == 2.) tilt = turn(vec3(0.,0.,1.), uTime*aSpin.y);
    else if(aSpin.x == 3.) tilt = turn(vec3(0.,0.,1.), sin(uTime*.8)*.022) * turn(vec3(1.,0.,0.), sin(uTime*.62+1.)*.035);
    b = tilt*(b - aPivot) + aPivot;
    if(aSpin.x == 3.) b.y += sin(uTime*.9)*.05;
  } else {
    float d = length(b.xz);
    if(uFloor == 0.) rise = swell(b.xz);
    else if(uFloor == 1.){ float bar = floor((b.x + 20.)/.6); rise = max(0., .55*abs(sin(bar*1.7 + uTime*2.6 + sin(uTime*1.1 + bar*.4)*2.))*exp(-abs(b.z)*.22) - .05) * step(3.2, max(abs(b.x)*.95, abs(b.z)*1.05)); }
    else if(uFloor == 2.) rise = .09*sin(d*4. - uTime*3.)*exp(-d*.12);
    else rise = .012*sin(b.x*1.3 + uTime*.7)*sin(b.z*1.7 - uTime*.5);
    b.y += rise + touch(b.xz);
  }
  float len = mix(a.y + .06, aLen.y + max(0., rise), t);
  if(p.y < -.5) p.y = -max(len, .03);
  if(t >= 1.){ p = tilt*p; n = tilt*n; p += b; return; }
  float arc = sin(t*3.14159);
  // Whole turns only, so tiles always land flat.
  vec3 axis = normalize(vec3(aRnd.y-.5, .25, aRnd.z-.5));
  mat3 spin = turn(axis, t*6.28318*(aLen.w > .5 ? 2. : 1.));
  mat3 rot = t > .999 ? tilt : spin;
  p = rot*p; n = rot*n;
  vec3 at = mix(a, b, t);
  float lift = aLen.w > .5 ? 1.9 : .35;
  at.y += arc*lift*(.5+aRnd.y); at.xz += arc*(aRnd.yz-.5)*1.6*step(.5, aLen.w);
  p += at;
}`;

export class TileField {
  mesh: THREE.Mesh;
  private ripple = 0;
  private uniforms = {
    uTime: { value: 0 }, uMorph: { value: 0 }, uIntro: { value: 0 }, uFloor: { value: 0 }, uRipOn: { value: 0 },
    uPointer: { value: new THREE.Vector3(99, 99, 0) },
    uRip: { value: Array.from({ length: RIPPLES }, () => new THREE.Vector4(0, 0, -9, 0)) },
  };

  private geo: THREE.InstancedBufferGeometry;

  constructor() {
    const base = hexGeometry();
    const g = (this.geo = new THREE.InstancedBufferGeometry());
    g.setAttribute("position", base.getAttribute("position"));
    g.setAttribute("normal", base.getAttribute("normal"));
    g.setAttribute("color", base.getAttribute("color"));
    g.setIndex(base.getIndex());
    g.instanceCount = tiles.length;

    const rnd = seeded(3);
    const n = tiles.length;
    const A = new Float32Array(n * 3), L = new Float32Array(n * 4), Q = new Float32Array(n * 4), CA = new Float32Array(n * 3);
    const [homeX, homeZ] = toTable(72.9, 19.1); // the map grows outwards from Mumbai
    tiles.forEach((t, i) => {
      A.set([t.x, t.height, t.z], i * 3);
      L[i * 4 + 2] = t.land ? 0 : 1;
      Q.set([0, rnd(), rnd(), (Math.hypot(t.x - homeX, t.z - homeZ) / 21) * 0.7], i * 4);
      const c = t.land ? landColor(t.lon, t.lat, t.height, rnd()) : new THREE.Color("#17545c").offsetHSL(0, 0, (rnd() - 0.5) * 0.03);
      c.toArray(CA, i * 3);
    });
    g.setAttribute("aA", new THREE.InstancedBufferAttribute(A, 3));
    g.setAttribute("aB", new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute("aPivot", new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute("aSpin", new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2));
    g.setAttribute("aLen", new THREE.InstancedBufferAttribute(L, 4));
    g.setAttribute("aRnd", new THREE.InstancedBufferAttribute(Q, 4));
    g.setAttribute("aColA", new THREE.InstancedBufferAttribute(CA, 3));
    g.setAttribute("aColB", new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3));

    const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
    material.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.uniforms);
      s.vertexShader = s.vertexShader
        .replace("#include <common>", `#include <common>\nattribute vec3 aColA; attribute vec3 aColB; varying float vWet; vec3 tileP;\n${MOVE}`)
        .replace("#include <color_vertex>", `#include <color_vertex>\n{ float t = clamp((uMorph - aRnd.x*.5)/.5, 0., 1.); vColor *= mix(aColA, aColB, t); vWet = mix(aLen.z, 1.-aLen.w, t); }`)
        .replace("#include <beginnormal_vertex>", `vec3 objectNormal = normal; tileP = position; moveTile(tileP, objectNormal);`)
        .replace("#include <begin_vertex>", `vec3 transformed = tileP;`);
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", `#include <common>\nvarying float vWet;`)
        .replace("#include <roughnessmap_fragment>", `float roughnessFactor = mix(roughness, .28, vWet);`);
    };
    const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    depth.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.uniforms);
      s.vertexShader = s.vertexShader
        .replace("#include <common>", `#include <common>\n${MOVE}`)
        .replace("#include <begin_vertex>", `vec3 transformed = position; vec3 unusedN = vec3(0.,1.,0.); moveTile(transformed, unusedN);`);
    };
    this.mesh = new THREE.Mesh(g, material);
    this.mesh.customDepthMaterial = depth;
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false; // tiles move in the shader, so the bounds here are wrong
  }

  /** Load a world's targets into B. Call only while the map is fully showing. */
  setWorld(targets: Target[], floor: FloorMode) {
    const g = this.geo, rnd = seeded(8);
    const B = g.getAttribute("aB") as THREE.InstancedBufferAttribute, C = g.getAttribute("aColB") as THREE.InstancedBufferAttribute;
    const P = g.getAttribute("aPivot") as THREE.InstancedBufferAttribute, S = g.getAttribute("aSpin") as THREE.InstancedBufferAttribute;
    const L = g.getAttribute("aLen") as THREE.InstancedBufferAttribute, Q = g.getAttribute("aRnd") as THREE.InstancedBufferAttribute;
    const top = Math.max(1, ...targets.filter((b) => b.solid).map((b) => b.pos.y));
    targets.forEach((b, i) => {
      B.setXYZ(i, b.pos.x, b.pos.y, b.pos.z);
      C.setXYZ(i, b.color.r, b.color.g, b.color.b);
      P.setXYZ(i, ...b.group.pivot);
      S.setXY(i, b.group.axis, b.group.speed);
      L.setY(i, b.len); L.setW(i, b.solid ? 1 : 0);
      // Sculptures build from the bottom up; the floor settles in any order.
      Q.setX(i, b.solid ? THREE.MathUtils.clamp((b.pos.y / top) * 0.75 + rnd() * 0.25 + 0.05, 0, 1) : rnd() * 0.5);
    });
    for (const a of [B, C, P, S, L, Q]) a.needsUpdate = true;
    this.uniforms.uFloor.value = floor;
  }

  private rippleUntil = -1;

  /** True while a ripple is still running, so the caller knows shadows must follow. */
  get rippling() { return this.uniforms.uTime.value < this.rippleUntil; }

  set(time: number, morph: number, intro: number) {
    this.uniforms.uTime.value = time;
    this.uniforms.uRipOn.value = time < this.rippleUntil ? 1 : 0;
    this.uniforms.uMorph.value = morph;
    this.uniforms.uIntro.value = intro;
  }
  pointer(x: number, z: number, strength: number) {
    const p = this.uniforms.uPointer.value;
    p.x = x; p.y = z;
    p.z += (strength - p.z) * 0.12;
  }
  /** A wave through the tiles, for example when something lands. */
  splash(x: number, z: number, time: number, amount: number) {
    this.uniforms.uRip.value[this.ripple++ % RIPPLES].set(x, z, time, Math.min(amount, 0.16));
    this.rippleUntil = time + 2.4;
  }
}
