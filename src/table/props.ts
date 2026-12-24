/**
 * The things on and around the table: their shapes, where they start, and the
 * simple collision shapes used by the physics. Everything is built in code, so
 * there are no model files to download.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { MAP_HALF_X, MAP_HALF_Z, seeded, surfaceAt, toTable } from "./grid";
import type { WorkId } from "@/data/work";

type V3 = [number, number, number];
type Finish = "matte" | "gloss" | "metal" | "wood";

const finishes: Record<Finish, THREE.MeshStandardMaterial> = {
  matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }),
  gloss: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25 }),
  metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 1 }),
  wood: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42 }),
};

/** Collects coloured shapes and merges them into one mesh per finish. */
export class Kit {
  private parts = new Map<Finish, THREE.BufferGeometry[]>();
  add(geo: THREE.BufferGeometry, finish: Finish, color: string, at: V3 = [0, 0, 0], turn: V3 = [0, 0, 0], size: V3 = [1, 1, 1]) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal") g.deleteAttribute(k);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(...size)));
    const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(a, i * 3);
    g.setAttribute("color", new THREE.BufferAttribute(a, 3));
    this.parts.set(finish, [...(this.parts.get(finish) ?? []), g]);
    return this;
  }
  box(w: number, h: number, d: number, f: Finish, c: string, at?: V3, turn?: V3, r = 0.02) {
    return this.add(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), f, c, at, turn);
  }
  rod(r1: number, r2: number, h: number, f: Finish, c: string, at?: V3, turn?: V3, n = 32) {
    return this.add(new THREE.CylinderGeometry(r1, r2, h, n), f, c, at, turn);
  }
  ball(r: number, f: Finish, c: string, at?: V3, size?: V3) {
    return this.add(new THREE.SphereGeometry(r, 28, 20), f, c, at, [0, 0, 0], size);
  }
  build() {
    const g = new THREE.Group();
    for (const [f, list] of this.parts) {
      const m = new THREE.Mesh(mergeGeometries(list), finishes[f]);
      m.castShadow = m.receiveShadow = true;
      g.add(m);
    }
    return g;
  }
}

export type Shape = { kind: "box"; half: V3; at?: V3 } | { kind: "disc"; half: number; r: number; at?: V3; turn?: V3 } | { kind: "ball"; r: number; at?: V3 };
export type Prop = { id: WorkId; mesh: THREE.Group; shapes: Shape[]; home: V3; turn: V3; weight: number };

function cargoShip() {
  const k = new Kit();
  const hull = new THREE.Shape();
  hull.moveTo(-0.78, -0.2); hull.lineTo(0.45, -0.2); hull.quadraticCurveTo(0.8, -0.16, 0.95, 0);
  hull.quadraticCurveTo(0.8, 0.16, 0.45, 0.2); hull.lineTo(-0.78, 0.2); hull.closePath();
  const slab = (depth: number, s: number) => new THREE.ExtrudeGeometry(hull, { depth, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 }).rotateX(-Math.PI / 2).scale(s, 1, s);
  k.add(slab(0.08, 0.95), "gloss", "#a63a26", [0, -0.2, 0]).add(slab(0.13, 1), "gloss", "#22375c", [0, -0.1, 0]).add(slab(0.015, 0.97), "matte", "#8a5a3c", [0, 0.045, 0]);
  k.box(0.2, 0.42, 0.32, "gloss", "#f4ecd8", [-0.62, 0.27, 0]).box(0.02, 0.06, 0.26, "gloss", "#1c2733", [-0.515, 0.4, 0]).rod(0.05, 0.05, 0.16, "gloss", "#c8402a", [-0.68, 0.54, 0]);
  const colors = ["#c8402a", "#e0a33a", "#2f7a6b", "#efe3c8", "#2d4a78", "#b5653a"];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) for (let l = 0; l < 2 + ((i + j) % 2); l++)
    k.box(0.22, 0.095, 0.11, "matte", colors[(i * 5 + j * 3 + l * 7) % 6], [-0.35 + i * 0.235, 0.12 + l * 0.1, (j - 1) * 0.118], [0, 0, 0], 0.008);
  return k.build();
}

function coin() {
  const k = new Kit().rod(0.27, 0.27, 0.06, "metal", "#d9a441", [0, 0, 0], [0, 0, 0], 48);
  for (const s of [1, -1]) {
    k.add(new THREE.TorusGeometry(0.245, 0.014, 8, 48), "metal", "#e8bd62", [0, 0.032 * s, 0], [Math.PI / 2, 0, 0]);
    // The embossed pattern is a small network: payments joined by links.
    const dots: [number, number][] = [[0, 0], [0.14, 0.05], [-0.1, 0.12], [-0.07, -0.14], [0.09, -0.12]];
    dots.forEach(([x, z], i) => {
      k.rod(i ? 0.026 : 0.04, i ? 0.026 : 0.04, 0.02, "metal", "#8f5f1c", [x, 0.034 * s, z], [0, 0, 0], 16);
      if (i) k.box(Math.hypot(x, z), 0.01, 0.012, "metal", "#8f5f1c", [x / 2, 0.033 * s, z / 2], [0, -Math.atan2(z, x), 0], 0.002);
    });
  }
  return k.build();
}

function chip() {
  const k = new Kit().box(0.78, 0.1, 0.78, "gloss", "#20272a").box(0.42, 0.05, 0.42, "metal", "#d9a441", [0, 0.06, 0]);
  for (let s = 0; s < 4; s++) for (let i = 0; i < 6; i++) {
    const a = (s * Math.PI) / 2, o = (i - 2.5) * 0.115;
    k.box(0.045, 0.025, 0.16, "metal", "#e2b765", [Math.cos(a) * o + Math.sin(a) * 0.45, -0.02, -Math.sin(a) * o + Math.cos(a) * 0.45], [0, a, 0], 0.004);
  }
  return k.build();
}

function microphone() {
  const k = new Kit().ball(0.2, "metal", "#b9b6ad", [0, 0.46, 0]);
  for (let i = 0; i < 6; i++) k.add(new THREE.TorusGeometry(0.203, 0.005, 6, 40), "metal", "#77746c", [0, 0.46, 0], [0, (i / 6) * Math.PI, 0]);
  for (const y of [-0.1, 0, 0.1]) k.add(new THREE.TorusGeometry(Math.sqrt(0.0412 - y * y), 0.005, 6, 40), "metal", "#77746c", [0, 0.46 + y, 0], [Math.PI / 2, 0, 0]);
  return k.rod(0.15, 0.15, 0.06, "metal", "#d9a441", [0, 0.3, 0]).rod(0.14, 0.09, 0.82, "gloss", "#2a2522", [0, -0.14, 0]).rod(0.095, 0.085, 0.05, "metal", "#d9a441", [0, -0.56, 0]).box(0.05, 0.12, 0.03, "gloss", "#c8402a", [0, 0.12, 0.125], [-0.06, 0, 0]).build();
}

function record(label: string, r = 0.5) {
  const k = new Kit().rod(r, r, 0.035, "gloss", "#1a1614", [0, 0, 0], [0, 0, 0], 64).rod(r * 0.34, r * 0.34, 0.042, "matte", label).rod(0.02, 0.02, 0.046, "matte", "#1a1614");
  for (const s of [0.45, 0.56, 0.67, 0.78, 0.9]) k.add(new THREE.TorusGeometry(r * s, 0.004, 5, 64), "gloss", "#3a332e", [0, 0.018, 0], [Math.PI / 2, 0, 0]);
  return k.build();
}

function filmTin() {
  const k = new Kit().rod(0.4, 0.4, 0.1, "metal", "#9aa3a6", [0, 0, 0], [0, 0, 0], 48).add(new THREE.TorusGeometry(0.39, 0.016, 8, 48), "metal", "#c6cccd", [0, 0.05, 0], [Math.PI / 2, 0, 0]);
  k.box(0.36, 0.006, 0.1, "matte", "#efe3c8", [0, 0.053, 0.12], [0, 0, 0], 0.002).box(0.22, 0.007, 0.03, "matte", "#c8402a", [0, 0.055, 0.12], [0, 0, 0], 0.002);
  return k.build();
}

function paper(accent: string, blank = false) {
  const k = new Kit(), rnd = seeded(accent.charCodeAt(2) * 7);
  for (let i = 0; i < 4; i++) k.box(0.92, 0.016, 1.26, "matte", "#f5eedd", [(rnd() - 0.5) * 0.025, -0.027 + i * 0.018, (rnd() - 0.5) * 0.025], [0, (rnd() - 0.5) * 0.03, 0], 0.003);
  const line = (w: number, h: number, c: string, x: number, z: number) => k.box(w, 0.006, h, "matte", c, [x, 0.037, z], [0, 0, 0], 0.002);
  if (blank) return line(0.4, 0.05, accent, 0, -0.1), k.build();
  line(0.66, 0.07, accent, 0, -0.5); line(0.4, 0.025, "#8d8577", 0, -0.42);
  for (const s of [-0.21, 0.21]) for (let i = 0; i < 12; i++) if (!(s > 0 && i > 1 && i < 7)) line(0.35 - (i % 5 === 4 ? 0.13 : 0), 0.017, "#a39a8a", s - (i % 5 === 4 ? 0.065 : 0), -0.32 + i * 0.07);
  line(0.34, 0.3, accent, 0.21, -0.03);
  return k.build();
}

const paperShape: Shape[] = [{ kind: "box", half: [0.46, 0.036, 0.63] }];

const onMap = (lon: number, lat: number, up: number): V3 => {
  const [x, y, z] = surfaceAt(lon, lat);
  return [x, y + up, z];
};

/** Everything that can be picked up. Starts slightly above the map and settles. */
export function looseProps(): Prop[] {
  // Things sit where they mean something (the podcast in New York, the MLX chip
  // near Apple in California) and are spread out so India stays readable.
  // Mumbai's air paper is the smog itself (see fog.ts), not an object.
  const list: Prop[] = [
    { id: "food", mesh: cargoShip(), shapes: [{ kind: "box", half: [0.8, 0.15, 0.2], at: [0.02, -0.06, 0] }, { kind: "box", half: [0.5, 0.16, 0.17], at: [-0.1, 0.22, 0] }], home: onMap(68, -27, 0.35), turn: [0, 0.35, 0], weight: 1.4 },
    { id: "mlx", mesh: chip(), shapes: [{ kind: "box", half: [0.5, 0.06, 0.5] }], home: onMap(-119, 37, 0.3), turn: [0, 0.5, 0], weight: 1.2 },
    { id: "podcast", mesh: microphone(), shapes: [{ kind: "ball", r: 0.2, at: [0, 0.46, 0] }, { kind: "disc", half: 0.44, r: 0.12, at: [0, -0.15, 0] }], home: onMap(-62, 37, 0.5), turn: [Math.PI / 2 - 0.15, 0, 0.6], weight: 1 },
    { id: "tweets", mesh: paper("#b8402a"), shapes: paperShape, home: onMap(136, 14, 0.5), turn: [0, -0.2, 0], weight: 0.5 },
    { id: "incoming", mesh: paper("#2f7a6b", true), shapes: paperShape, home: onMap(-163, 24, 0.4), turn: [0, -0.3, 0], weight: 0.5 },
    { id: "music", mesh: record("#e0a33a", 0.42), shapes: [{ kind: "disc", half: 0.02, r: 0.42 }], home: onMap(98, 61, 0.35), turn: [0, 0, 0], weight: 0.7 },
    { id: "docs", mesh: filmTin(), shapes: [{ kind: "disc", half: 0.05, r: 0.4 }], home: onMap(20, 8, 0.4), turn: [0, 0.4, 0], weight: 0.8 },
  ];
  for (let i = 0; i < 6; i++) {
    const [x, y, z] = onMap(-35, 25, 0.2);
    const stacked = i < 4;
    list.push({ id: "laundering", mesh: coin(), shapes: [{ kind: "disc", half: 0.035, r: 0.27 }], home: stacked ? [x + Math.sin(i * 2) * 0.02, y + i * 0.09, z] : [x - 0.6 + (i - 4) * 0.25, y, z + 0.35 + (i - 4) * 0.5], turn: [0, i, 0], weight: 0.6 });
  }
  // The map is a whole world now, so objects are smaller to keep their scale honest.
  for (const p of list) scaleProp(p, PROP_SCALE);
  return list;
}

const PROP_SCALE = 0.72;
function scaleProp(p: Prop, s: number) {
  p.mesh.scale.setScalar(s);
  p.shapes = p.shapes.map((sh) => {
    const at = sh.at?.map((v) => v * s) as V3 | undefined;
    if (sh.kind === "box") return { ...sh, half: sh.half.map((v) => v * s) as V3, at };
    if (sh.kind === "disc") return { ...sh, half: sh.half * s, r: sh.r * s, at };
    return { ...sh, r: sh.r * s, at };
  });
}

/** A tanpura: long neck, round gourd, four strings. About 4.6 units tall. */
export function tanpura() {
  const k = new Kit();
  // One smooth outline from gourd to neck, then pressed flat at the front for the soundboard.
  const outline = [[0, 0], [0.36, 0.03], [0.62, 0.2], [0.76, 0.46], [0.77, 0.74], [0.67, 1.06], [0.48, 1.36], [0.32, 1.6], [0.235, 1.86], [0.21, 2.2], [0.2, 4.35], [0.16, 4.52], [0, 4.58]].map(([r, y]) => new THREE.Vector2(r, y));
  const body = new THREE.LatheGeometry(new THREE.SplineCurve(outline).getPoints(90), 56);
  const p = body.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0.06) p.setZ(i, 0.06 + (p.getZ(i) - 0.06) * 0.22);
  body.computeVertexNormals();
  k.add(body, "gloss", "#43190b");
  const board = new THREE.SphereGeometry(0.64, 40, 24);
  k.add(board, "wood", "#6b3013", [0, 0.74, 0.12], [0, 0, 0], [1, 1.04, 0.19]);
  k.add(new THREE.TorusGeometry(0.645, 0.011, 8, 72), "matte", "#e2cfa6", [0, 0.74, 0.15], [0, 0, 0], [1, 1.04, 1]);
  k.box(0.27, 2.6, 0.03, "wood", "#5c2810", [0, 2.98, 0.1]);
  for (let i = 0; i < 9; i++) k.box(0.03, 0.1, 0.012, "matte", "#f0e2c4", [0, 1.86 + i * 0.27, 0.117], [0, 0, Math.PI / 4], 0.002);
  k.box(0.36, 0.07, 0.15, "matte", "#f4ead2", [0, 0.62, 0.262]).box(0.26, 0.05, 0.05, "matte", "#f4ead2", [0, 4.12, 0.125]);
  for (const s of [-1, 1]) k.rod(0.028, 0.02, 0.34, "wood", "#2b150a", [s * 0.28, 4.3, 0.02], [0, 0, (s * Math.PI) / 2]).ball(0.075, "gloss", "#2b150a", [s * 0.46, 4.3, 0.02], [1, 0.7, 0.7]);
  for (const s of [-1, 1]) k.rod(0.025, 0.02, 0.26, "wood", "#2b150a", [s * 0.06, 4.4 - s * 0.06, 0.16], [Math.PI / 2, 0, 0]).ball(0.062, "gloss", "#2b150a", [s * 0.06, 4.4 - s * 0.06, 0.29], [0.7, 0.7, 1]);
  const group = k.build();
  // Strings are separate so they can shiver when plucked.
  const strings = [-0.06, -0.02, 0.02, 0.06].map((x) => {
    const a = new THREE.Vector3(x * 1.9, 0.62, 0.303), b = new THREE.Vector3(x, 4.12, 0.158);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, a.distanceTo(b), 5), new THREE.MeshStandardMaterial({ color: "#f3dfae", metalness: 1, roughness: 0.3 }));
    m.position.copy(a).lerp(b, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    group.add(m);
    return m;
  });
  return { group, strings };
}

/**
 * Red threads from Delhi to capitals in the news, and one gold thread for the
 * owner's own path, Mumbai to Stony Brook. They draw themselves in.
 * Pins for Delhi, Mumbai and Stony Brook can be clicked.
 */
export function threads() {
  const g = new THREE.Group();
  const red = new THREE.MeshStandardMaterial({ color: "#c22a1c", roughness: 0.5 });
  const gold = new THREE.MeshStandardMaterial({ color: "#e3b04b", metalness: 0.8, roughness: 0.3 });
  const pinHead = new THREE.SphereGeometry(0.07, 18, 14), pinLeg = new THREE.CylinderGeometry(0.012, 0.012, 0.42, 6);
  const steel = new THREE.MeshStandardMaterial({ color: "#d8d4ca", metalness: 1, roughness: 0.35 });
  const pins: THREE.Object3D[] = [];
  const pin = (lon: number, lat: number, size = 1, head = red, work?: WorkId) => {
    const [x, y, z] = surfaceAt(lon, lat);
    const top = new THREE.Mesh(pinHead, head), leg = new THREE.Mesh(pinLeg, steel);
    top.position.set(x, y + 0.42 * size, z); top.scale.setScalar(size); leg.position.set(x, y + 0.2 * size, z); leg.scale.y = size;
    top.castShadow = true;
    g.add(top, leg);
    if (work) {
      // A pin head is tiny, so clicks land on a larger invisible ball around it.
      const target = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), new THREE.MeshBasicMaterial({ visible: false }));
      target.position.copy(top.position);
      target.userData.work = work;
      g.add(target);
      pins.push(target);
    }
    return top.position;
  };
  const arc = (from: THREE.Vector3, to: THREE.Vector3, lift: number, r: number, m: THREE.Material) => {
    const span = from.distanceTo(to);
    const pts = Array.from({ length: 24 }, (_, i) => from.clone().lerp(to, i / 23).setY(THREE.MathUtils.lerp(from.y, to.y, i / 23) + Math.sin((i / 23) * Math.PI) * span * lift));
    const m2 = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, r, 6), m);
    m2.castShadow = true;
    g.add(m2);
    return m2.geometry;
  };
  const delhi = pin(77.2, 28.6, 1.25, red, "geopolitics");
  // A few capitals, not all: more threads only tangle over India.
  const capitals = [[-77, 38.9], [37.6, 55.7], [116.4, 39.9], [4.4, 50.8], [139.7, 35.7], [36.8, -1.3]] as const;
  const news = capitals.map(([lon, lat]) => arc(delhi, pin(lon, lat, 0.8), 0.08, 0.009, red));
  // The gold thread starts at a small ring in Mumbai, under the smog, with no pin to crowd it.
  const [mx, my, mz] = surfaceAt(72.9, 19.1);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.022, 8, 28), gold);
  ring.rotation.x = Math.PI / 2; ring.position.set(mx, my + 0.03, mz);
  g.add(ring);
  const path = arc(ring.position.clone(), pin(-73.1, 40.9, 1.5, gold, "education"), 0.1, 0.02, gold);
  const draw = (geo: THREE.BufferGeometry, t: number) => geo.setDrawRange(0, Math.floor((geo.index!.count / 6) * THREE.MathUtils.clamp(t, 0, 1)) * 6);
  return { group: g, pins, draw: (t: number) => { news.forEach((l) => draw(l, t * 1.25)); draw(path, t * 1.25 - 0.25); } };
}

function woodTexture() {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 512;
  const x = c.getContext("2d")!, rnd = seeded(21);
  x.fillStyle = "#6a3518"; x.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 900; i++) {
    const y = rnd() * 512, dark = rnd() > 0.45;
    x.strokeStyle = dark ? `rgba(52,22,8,${0.05 + rnd() * 0.16})` : `rgba(196,112,58,${0.03 + rnd() * 0.1})`;
    x.lineWidth = 0.5 + rnd() * 2.2;
    x.beginPath(); x.moveTo(0, y);
    const bend = (rnd() - 0.5) * 26;
    x.bezierCurveTo(340, y + bend, 680, y - bend, 1024, y + (rnd() - 0.5) * 12);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}

/** The table, its brass plate with the owner's name, the chairs and the floor. */
export function room(name: string, displayFont: string) {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.42 });
  const solid = (geo: THREE.BufferGeometry, m: THREE.Material, at: V3) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(...at); mesh.castShadow = mesh.receiveShadow = true; g.add(mesh);
    return mesh;
  };
  const W = MAP_HALF_X * 2, D = MAP_HALF_Z * 2;
  solid(new RoundedBoxGeometry(W + 2.6, 0.42, D + 2.4, 5, 0.16), wood, [0, -0.29, 0]);
  solid(new RoundedBoxGeometry(W + 1.4, 1.1, D + 1.2, 3, 0.05), wood, [0, -1, 0]).material = new THREE.MeshStandardMaterial({ map: wood.map, color: "#a08a7c", roughness: 0.5 });
  for (const x of [-(W / 2 + 0.25), W / 2 + 0.25]) for (const z of [-(D / 2 - 0.2), D / 2 - 0.2]) solid(new THREE.CylinderGeometry(0.34, 0.2, 3, 24), wood, [x, -2.6, z]);
  const brass = new THREE.MeshStandardMaterial({ color: "#c08f45", metalness: 1, roughness: 0.34 });
  for (const s of [-1, 1]) { solid(new RoundedBoxGeometry(W + 0.35, 0.16, 0.12, 2, 0.03), brass, [0, -0.04, s * (D / 2 + 0.12)]); solid(new RoundedBoxGeometry(0.12, 0.16, D + 0.35, 2, 0.03), brass, [s * (W / 2 + 0.12), -0.04, 0]); }

  const c = document.createElement("canvas"); c.width = 1024; c.height = 192;
  const x = c.getContext("2d")!;
  x.fillStyle = "#cf9f55"; x.fillRect(0, 0, 1024, 192);
  x.strokeStyle = "#5c3a12"; x.lineWidth = 5; x.strokeRect(18, 18, 988, 156);
  x.fillStyle = "#3d240a"; x.font = `104px ${displayFont}`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(name, 512, 102);
  const label = new THREE.CanvasTexture(c); label.colorSpace = THREE.SRGBColorSpace; label.anisotropy = 8;
  const plate = solid(new RoundedBoxGeometry(2.7, 0.5, 0.05, 2, 0.02), brass, [0, -1.1, D / 2 + 0.62]);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2.66, 0.47), new THREE.MeshStandardMaterial({ map: label, metalness: 0.55, roughness: 0.42 }));
  face.position.set(0, 0, 0.027); plate.add(face);

  const chair = (cx: number, cz: number, ry: number) => {
    const k = new Kit();
    k.box(1.7, 0.3, 1.5, "matte", "#9c3524", [0, -1.7, 0], undefined, 0.12).box(1.7, 2, 0.28, "matte", "#9c3524", [0, -0.45, -0.75], undefined, 0.12);
    for (const a of [-0.7, 0.7]) for (const b of [-0.6, 0.6]) k.rod(0.06, 0.05, 2.4, "wood", "#3b2010", [a, -2.95, b]);
    const m = k.build(); m.position.set(cx, 0, cz); m.rotation.y = ry; g.add(m);
  };
  [-8.4, -2.9, 2.8, 8.5].forEach((x, i) => chair(x, -(D / 2 + 2.3), [0.1, -0.04, 0.05, -0.12][i]));
  chair(-(W / 2 + 2.6), 0.3, 1.47); chair(W / 2 + 2.6, -0.4, -1.63);

  const floor = new THREE.Mesh(new THREE.CircleGeometry(70, 48), new THREE.MeshStandardMaterial({ color: "#27402f", roughness: 0.95 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -4.1; floor.receiveShadow = true; g.add(floor);
  return g;
}

export const MUMBAI = toTable(72.9, 19.1);
