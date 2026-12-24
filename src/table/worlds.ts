/**
 * The worlds: what the map tiles rebuild into when something is opened.
 *
 * Every world is a set of solid cells (the sculpture) plus a floor made from the
 * leftover tiles. A sculpture is described by `shape(x, y, z)`: return a colour
 * (and optionally a motion group) if that point is solid, or null. The voxelizer
 * keeps only the outer skin, since nobody sees inside.
 *
 * Add a world: write a `World` below, add it to `worlds`, and set `world: true`
 * on the matching entry in src/data/work.ts.
 */
import * as THREE from "three";
import { DX, DZ, isLand, seeded, tiles } from "./grid";
import type { WorkId } from "@/data/work";

export const LAYER = 0.11; // height of one layer of cells

/** How a group of cells moves: 0 still, 1 spin around y, 2 spin around z, 3 bob like a boat. */
export type Motion = { pivot: [number, number, number]; axis: 0 | 1 | 2 | 3; speed: number };
/** Floor behaviour in the shader: 0 waves, 1 equalizer, 2 rings from the centre, 3 calm. */
export type FloorMode = 0 | 1 | 2 | 3;
export type View = { pos: [number, number, number]; at: [number, number, number] };

export type Target = { pos: THREE.Vector3; len: number; color: THREE.Color; solid: boolean; group: Motion };
type Cell = { x: number; z: number; k: number; color: string; group: number };
type Hit = string | [string, number] | null;

type World = {
  view: View;
  floor: FloorMode;
  floorColor: (x: number, z: number, r: () => number) => string;
  groups?: Motion[];
  cells: () => Generator<void, Cell[]>;
};

const STILL: Motion = { pivot: [0, 0, 0], axis: 0, speed: 0 };
const TALL: View = { pos: [5.4, 5.6, 13], at: [-1.7, 2.5, 0] };
const LOW: View = { pos: [5.2, 4.1, 10], at: [-1.35, 0.6, 0.2] };

// ---------- helpers for shapes ----------
const hyp = Math.hypot;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** Distance from point p to the segment a-b. */
function seg(p: number[], a: number[], b: number[]) {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
  const t = clamp((ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2), 0, 1);
  return hyp(ap[0] - ab[0] * t, ap[1] - ab[1] * t, ap[2] - ab[2] * t);
}
const stripes = (v: number, w: number) => ((v % w) + w) % w;

/**
 * Samples a shape on the tile lattice and keeps the outer skin.
 * A generator, so the work can be spread over many frames (see `prepareWorlds`).
 */
function* voxelize(b: { x: [number, number]; z: [number, number]; top: number }, shape: (x: number, y: number, z: number) => Hit): Generator<void, Cell[]> {
  const i0 = Math.floor(b.x[0] / DX), i1 = Math.ceil(b.x[1] / DX), j0 = Math.floor(b.z[0] / DZ), j1 = Math.ceil(b.z[1] / DZ);
  const K = Math.ceil(b.top / LAYER), W = i1 - i0 + 3, D = j1 - j0 + 3;
  const grid: Hit[] = new Array(W * D * K).fill(null);
  const at = (i: number, j: number, k: number) => (i < i0 || i > i1 || j < j0 || j > j1 || k < 0 || k >= K ? null : grid[((j - j0) * W + (i - i0)) * K + k]);
  const pos = (i: number, j: number) => [i * DX + ((((j % 2) + 2) % 2) * DX) / 2, j * DZ];
  for (let j = j0; j <= j1; j++) {
    for (let i = i0; i <= i1; i++) {
      const [x, z] = pos(i, j);
      for (let k = 0; k < K; k++) grid[((j - j0) * W + (i - i0)) * K + k] = shape(x, (k + 0.5) * LAYER, z);
    }
    yield;
  }
  const out: Cell[] = [];
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const odd = ((j % 2) + 2) % 2, s = odd ? 0 : -1;
    const near: [number, number][] = [[i - 1, j], [i + 1, j], [i + s, j - 1], [i + s + 1, j - 1], [i + s, j + 1], [i + s + 1, j + 1]];
    for (let k = 0; k < K; k++) {
      const h = at(i, j, k);
      if (!h) continue;
      const skin = k === 0 || !at(i, j, k + 1) || !at(i, j, k - 1) || near.some(([a, c]) => !at(a, c, k));
      if (!skin) continue;
      const [x, z] = pos(i, j);
      const [color, group] = typeof h === "string" ? [h, 0] : h;
      out.push({ x, z, k, color, group });
    }
  }
  return out;
}

// ---------- the worlds ----------
const CARGO = ["#c8402a", "#e0a33a", "#2f7a6b", "#efe3c8", "#2d4a78", "#b5653a"];

const ship: World = {
  view: LOW, floor: 0, groups: [{ pivot: [0, 0, 0], axis: 3, speed: 1 }],
  floorColor: (x, z, r) => (Math.abs(Math.abs(z) - 0.75) < 0.22 && Math.abs(x) < 3.7 && r() > 0.45 ? "#dfeee6" : "#1d6a70"),
  cells: function* () {
    const beam = (x: number, y: number) => {
      const u = x / 3.5, flare = 0.82 + 0.18 * Math.min(1, y / 0.5);
      if (u > 0.5) return 0.78 * flare * Math.sqrt(Math.max(0, 1 - ((u - 0.5) / 0.5) ** 2));
      return 0.78 * flare * (u < -0.88 ? 0.86 : 1);
    };
    return yield* voxelize({ x: [-3.6, 3.6], z: [-1, 1], top: 2.1 }, (x, y, z) => {
      const w = beam(x, y);
      if (Math.abs(x) <= 3.5 && Math.abs(z) < w && y < 0.66) return [y < 0.22 ? "#a63a26" : y > 0.55 ? "#efe3c8" : "#22375c", 1];
      if (x > -3.05 && x < -2.45 && Math.abs(z) < 0.6 && y < 1.6) return [Math.abs(y - 1.35) < 0.06 && x > -2.7 ? "#1c2733" : "#f4ecd8", 1];
      if (x > -2.95 && x < -2.6 && Math.abs(z) < 0.2 && y < 1.95) return [y > 1.7 && y < 1.8 ? "#efe3c8" : "#a8321f", 1];
      const along = Math.floor((x + 2.15) / (DX * 5)), slot = stripes(x + 2.15, DX * 5);
      if (x > -2.15 && x < 2.3 && along < 5 && slot < DX * 4 && Math.abs(z) < w - 0.08 && y >= 0.66) {
        const lane = Math.floor((z + 1) / (DZ * 2));
        const stacks = 2 + ((along * 7 + lane * 5) % 3 === 0 ? 0 : 1) + (along === 1 || along === 2 ? 1 : 0);
        if (y < 0.66 + stacks * 0.22) return [CARGO[(along * 31 + lane * 17 + Math.floor((y - 0.66) / 0.22) * 11) % 6], 1];
      }
      return null;
    });
  },
};

const coin: World = {
  view: TALL, floor: 3, groups: [{ pivot: [0, 0, 0], axis: 1, speed: 0.55 }],
  floorColor: (_x, _z, r) => (r() > 0.97 ? "#d9a441" : "#22304a"),
  cells: function* () {
    const nodes = [[0, 0], [1.05, 0.55], [-0.95, 0.75], [-0.75, -0.95], [0.85, -0.8], [0.15, 1.3], [1.4, -0.1]];
    const links = [[0, 1], [0, 2], [0, 3], [0, 4], [1, 5], [2, 5], [1, 6], [4, 6], [3, 4]];
    return yield* voxelize({ x: [-2.3, 2.3], z: [-0.5, 0.5], top: 4.7 }, (x, y, z) => {
      const u = x, v = y - 2.45, r = hyp(u, v), face = Math.abs(z);
      if (r > 2.15) return null;
      if (r > 1.9) return face < 0.3 ? ["#e8bd62", 1] : null;
      if (face < 0.2) return ["#d9a441", 1];
      if (face < 0.31) {
        const hitNode = nodes.findIndex(([a, b]) => hyp(u - a, v - b) < 0.24);
        if (hitNode >= 0) return [hitNode === 6 ? "#c8402a" : "#9a6a22", 1];
        if (links.some(([a, b]) => seg([u, v, 0], [...nodes[a], 0], [...nodes[b], 0]) < 0.08)) return [links.some(([a, b]) => (a === 6 || b === 6) && seg([u, v, 0], [...nodes[a], 0], [...nodes[b], 0]) < 0.08) ? "#c8402a" : "#9a6a22", 1];
      }
      return null;
    });
  },
};

const GEARS = [
  { c: [-1.4, 2.4], pr: 1.5, teeth: 15, color: "#d9a441" },
  { c: [0.866, 3.457], pr: 1.0, teeth: 10, color: "#b5653a" },
  { c: [2.245, 2.3], pr: 0.8, teeth: 8, color: "#9aa3a6" },
];
const machine: World = {
  view: { pos: [5, 5, 12.5], at: [-1.2, 2.1, 0.4] }, floor: 3,
  groups: [STILL, ...GEARS.map((g, n) => ({ pivot: [g.c[0], g.c[1], 0] as [number, number, number], axis: 2 as const, speed: (n % 2 ? -1 : 1) * 0.75 / g.pr }))],
  floorColor: (x, z) => (Math.abs(stripes(z, 0.9) - 0.45) < 0.05 && Math.sin(x * 0.7 + Math.floor(z / 0.9) * 2.3) > -0.2 ? "#c9a24a" : "#1f5236"),
  cells: () => voxelize({ x: [-3.3, 3.3], z: [-0.4, 2.6], top: 4.8 }, (x, y, z) => {
    for (const [n, g] of GEARS.entries()) {
      if (Math.abs(z) > 0.22) continue;
      const dx = x - g.c[0], dy = y - g.c[1], r = hyp(dx, dy), a = Math.atan2(dy, dx);
      const edge = Math.cos(a * g.teeth) > 0 ? g.pr + 0.13 : g.pr - 0.1;
      if (r > edge || r < 0.18) continue;
      if (r > 0.45 && r < g.pr - 0.35 && Math.cos(a * 5) > 0.45) continue;
      return [r < 0.35 ? "#3a3530" : g.color, n + 1];
    }
    if (z > 1 && z < 2.4 && Math.abs(x) < 0.8 && y < 0.32) return Math.abs(x) < 0.38 && z > 1.32 && z < 2.08 && y > 0.2 ? "#d9a441" : "#20272a";
    if (z > 0.86 && z < 2.54 && Math.abs(x) < 0.95 && y < 0.12 && stripes(x + z, 0.26) < 0.1) return "#e2b765";
    return null;
  }),
};

const TOWERS = (() => {
  const r = seeded(9), list: { x: number; z: number; w: number; d: number; h: number; c: string }[] = [];
  for (let i = 0; i < 17; i++) list.push({ x: -5.4 + i * 0.62 + (r() - 0.5) * 0.2, z: -1.3 + r() * 1.3, w: 0.45 + r() * 0.3, d: 0.45 + r() * 0.35, h: 1 + r() * r() * 4 + (i > 6 && i < 11 ? 1.2 : 0), c: ["#efe3c8", "#c98a5a", "#a9a39a", "#3f6f78", "#d9b98c"][Math.floor(r() * 5)] });
  return list;
})();
const skyline: World = {
  view: { pos: [3.2, 4.6, 12.8], at: [-1.2, 1.9, 0.4] }, floor: 0,
  floorColor: (_x, _z, r) => (r() > 0.9 ? "#566f6c" : "#3d5a5c"),
  cells: () => voxelize({ x: [-6.4, 6.4], z: [-1.8, 2.5], top: 6.6 }, (x, y, z) => {
    const smog = (c: string) => (y > 2.4 ? new THREE.Color(c).lerp(new THREE.Color("#b9a68c"), clamp((y - 2.4) / 2.6, 0, 0.75)).getStyle() : c);
    for (const t of TOWERS)
      if (Math.abs(x - t.x) < t.w / 2 && Math.abs(z - t.z) < t.d / 2 && y < t.h)
        return smog(stripes(y, 0.33) < 0.11 && stripes(x, 0.26) < 0.13 ? "#2a2e33" : t.c);
    // The Bandra-Worli Sea Link: a deck, two pylons and fans of cables.
    if (Math.abs(z - 1.9) < 0.22 && y > 0.5 && y < 0.72 && Math.abs(x) < 6.2) return "#d8d2c4";
    for (const px of [-1.6, 1.9]) {
      if (Math.abs(z - 1.9) < 0.3 && y < 3.5 && Math.abs(x - px) < 0.12 + 0.18 * (1 - y / 3.5)) return smog("#e8e2d4");
      for (const s of [-1, 1]) for (let c = 1; c <= 4; c++) if (seg([x, y, z], [px, 3.3 - c * 0.18, 1.9], [px + s * c * 0.85, 0.72, 1.9]) < 0.05) return "#cfc8b8";
    }
    return null;
  }),
};

const lighthouse: World = {
  view: { pos: [5.4, 6, 13.5], at: [-1.6, 3, 0] }, floor: 0,
  floorColor: (x, z, r) => (hyp(x, z) < 2.6 && r() > 0.55 ? "#e6efe9" : r() > 0.85 ? "#2c5660" : "#1f444d"),
  cells: () => voxelize({ x: [-2.2, 2.2], z: [-2.2, 2.2], top: 7.2 }, (x, y, z) => {
    const r = hyp(x, z);
    if (y < 1 && hyp(x * 0.8, (y + 0.3) * 1.2, z * 0.9) < 1.6 + Math.sin(x * 3 + z * 2) * 0.12) return y < 0.5 ? "#5b5650" : "#7a7268";
    if (y >= 0.8 && y < 5.2 && r < 0.95 - (y - 0.8) * 0.07) return Math.floor((y - 0.8) / 0.66) % 2 ? "#f4ecd8" : "#c23b22";
    if (y >= 5.2 && y < 5.42 && r < 1.25) return "#2b2b2b";
    if (y >= 5.42 && y < 6.2 && r < 0.66) return stripes(Math.atan2(z, x), 0.8) < 0.12 ? "#2b2b2b" : "#ffd75a";
    if (y >= 6.2 && y < 6.95 && r < 0.78 * (1 - (y - 6.2) / 0.75)) return "#c23b22";
    return null;
  }),
};

const microphone: World = {
  view: TALL, floor: 2,
  floorColor: (x, z) => (stripes(hyp(x, z), 0.9) < 0.45 ? "#4a2a3a" : "#5c3346"),
  cells: () => voxelize({ x: [-1.7, 1.7], z: [-1.4, 1.4], top: 4.95 }, (x, y, z) => {
    const r = hyp(x, z), head = Math.max(0, Math.abs(y - 3.85) - 0.55);
    if (hyp(r, head) < 1) return Math.abs(y - 3.5) < 0.1 ? "#d9a441" : stripes(y, 0.34) < 0.08 ? "#77746c" : "#bdb9b0";
    if (y > 1.8 && y < 3.3 && r < 0.56) return Math.abs(y - 2.5) < 0.12 ? "#c8402a" : "#2a2522";
    if (Math.abs(hyp(x, y - 3.4) - 1.38) < 0.12 && Math.abs(z) < 0.12 && y < 3.4) return "#4c4a46";
    if (y < 2 && r < 0.15) return "#4c4a46";
    if (y < 0.24 && r < 1.25) return "#2e2c2a";
    return null;
  }),
};

const record: World = {
  view: { pos: [4.6, 6.8, 10.2], at: [-1.3, 0.4, 0.2] }, floor: 1,
  groups: [STILL, { pivot: [0, 0, 0], axis: 1, speed: 0.9 }],
  floorColor: (x) => ["#c8402a", "#e0a33a", "#d9b98c", "#2f7a6b", "#2d4a78"][Math.floor(stripes(x + 12, 3) / 0.6)],
  cells: () => voxelize({ x: [-3.4, 3.4], z: [-3.1, 3.1], top: 1.4 }, (x, y, z) => {
    const r = hyp(x, z);
    if (y < 0.5 && Math.abs(x) < 3.3 && Math.abs(z) < 3) return "#7a4524";
    if (y >= 0.5 && y < 0.72 && r < 2.6) {
      if (r < 0.08) return null;
      return [r < 0.85 ? (r < 0.25 ? "#efe3c8" : "#c8402a") : stripes(r, 0.17) < 0.04 ? "#3a3430" : "#151210", 1];
    }
    if (hyp(x - 2.6, z + 2.3) < 0.22 && y < 1.05) return "#bdb9b0";
    if (seg([x, y, z], [2.6, 1.0, -2.3], [1.0, 0.86, 0.7]) < 0.08) return "#bdb9b0";
    if (seg([x, y, z], [1.0, 0.82, 0.7], [0.8, 0.8, 1.05]) < 0.13) return "#2a2522";
    return null;
  }),
};

const globe: World = {
  view: TALL, floor: 3,
  groups: [STILL, { pivot: [0, 0, 0], axis: 1, speed: 0.3 }],
  floorColor: (_x, _z, r) => (r() > 0.92 ? "#26402f" : "#20382d"),
  cells: function* () {
    const r = seeded(4);
    return yield* voxelize({ x: [-2.8, 2.8], z: [-2.6, 2.6], top: 5.35 }, (x, y, z) => {
      const dy = y - 2.75, d = hyp(x, dy, z);
      if (d < 2.25) {
        // Turn the point into a longitude and latitude, with India facing the viewer at the start.
        const lon = (Math.atan2(x, z) * 180) / Math.PI + 78, lat = (Math.asin(clamp(dy / d, -1, 1)) * 180) / Math.PI;
        if (!isLand(((lon + 540) % 360) - 180, lat)) return ["#1f5d73", 1];
        // Climate bands, like the map: ice at the poles, dry belts near 25°, green elsewhere.
        const dry = Math.exp(-(((Math.abs(lat) - 24) / 9) ** 2)), pick = r();
        return [Math.abs(lat) > 62 ? "#f1ece0" : dry > 0.45 ? (pick > 0.5 ? "#d9a85c" : "#c98a3f") : pick > 0.5 ? "#6b7d3a" : "#5a7034", 1];
      }
      if (Math.abs(hyp(x, dy) - 2.5) < 0.09 && Math.abs(z) < 0.1 && dy < 1.9) return "#c99445";
      if (y < 0.28 && hyp(x, z) < 1.05) return "#c99445";
      if (y < 0.55 && hyp(x, z) < 0.16) return "#c99445";
      return null;
    });
  },
};

const education: World = {
  view: TALL, floor: 3,
  floorColor: (_x, _z, r) => (r() > 0.94 ? "#d8c8a6" : "#e6d8b8"),
  cells: () => voxelize({ x: [-2.8, 2.8], z: [-2.8, 2.8], top: 3.1 }, (x, y, z) => {
    const book = (y0: number, y1: number, a: number, w: number, d: number, cover: string) => {
      if (y < y0 || y >= y1) return null;
      const u = x * Math.cos(a) - z * Math.sin(a), v = x * Math.sin(a) + z * Math.cos(a);
      if (Math.abs(u) > w || Math.abs(v) > d) return null;
      return Math.abs(u) < w - 0.12 && v > -d + 0.12 && y > y0 + 0.08 && y < y1 - 0.06 ? "#f3ead6" : cover;
    };
    const b = book(0, 0.5, 0, 2.1, 1.5, "#2d4a78") ?? book(0.5, 0.95, 0.16, 1.9, 1.35, "#8f2f24") ?? book(0.95, 1.36, -0.1, 1.75, 1.25, "#2f6c5a");
    if (b) return b;
    if (y >= 1.36 && y < 2.06 && hyp(x, z) < 1.05) return "#1c2433";
    const u = (x + z) / Math.SQRT2, v = (x - z) / Math.SQRT2;
    if (y >= 2.06 && y < 2.27 && Math.abs(u) < 1.9 && Math.abs(v) < 1.9) return "#141a26";
    if (y >= 2.27 && y < 2.4 && hyp(x, z) < 0.17) return "#e0a33a";
    if (y >= 2.27 && y < 2.36 && seg([x, 0, z], [0, 0, 0], [0, 0, 2.6]) < 0.05) return "#e0a33a";
    if (y > 1.2 && y < 2.27 && hyp(x, z - 2.6) < 0.13) return "#e0a33a";
    return null;
  }),
};

const REELS = [-1.2, 0.65];
const camera: World = {
  view: TALL, floor: 3,
  groups: [STILL, ...REELS.map((x) => ({ pivot: [x, 4.1, 0] as [number, number, number], axis: 2 as const, speed: -1.1 }))],
  floorColor: (x, z) => (x > 3 && x < 7.5 && z > -2.4 && z < 0.8 ? "#efe4c8" : "#1f1f24"),
  cells: () => voxelize({ x: [-2.4, 3], z: [-1.6, 1.4], top: 5.2 }, (x, y, z) => {
    for (const [n, cx] of REELS.entries()) {
      const r = hyp(x - cx, y - 4.1), a = Math.atan2(y - 4.1, x - cx);
      if (Math.abs(z) < 0.17 && r < 0.92 && !(r > 0.3 && r < 0.7 && Math.cos(a * 3) > 0.55)) return [r < 0.16 ? "#3a3530" : "#bdb9b0", n + 1];
    }
    if (x > -1.9 && x < 1.5 && y > 1.45 && y < 3.15 && Math.abs(z) < 0.72) return stripes(y, 0.3) < 0.06 ? "#3a3632" : "#2a2725";
    if (x >= 1.5 && x < 2.7 && hyp(y - 2.3, z) < 0.5) return x > 2.6 && hyp(y - 2.3, z) < 0.38 ? "#3c6e8c" : x < 1.65 || x > 2.5 ? "#bdb9b0" : "#1c1a19";
    if (Math.abs(x + 0.9) < 0.08 && y > 3.15 && y < 4.1 && Math.abs(z) < 0.08) return "#bdb9b0";
    if (Math.abs(x - 0.6) < 0.08 && y > 3.15 && y < 4.1 && Math.abs(z) < 0.08) return "#bdb9b0";
    for (const foot of [[-1.4, 0, 1.1], [1.1, 0, 1.1], [-0.2, 0, -1.4]]) if (seg([x, y, z], [-0.2, 1.45, 0], foot) < 0.08) return "#6b4a2e";
    return null;
  }),
};

export const worlds: Partial<Record<WorkId, World>> = {
  food: ship, laundering: coin, mlx: machine, air: skyline, tweets: lighthouse,
  podcast: microphone, music: record, geopolitics: globe, education, docs: camera,
};

const cache = new Map<WorkId, { targets: Target[]; floor: FloorMode; view: View }>();

/** Every tile's place in a world. Land tiles become the sculpture first, as they visibly lift. */
export function buildWorld(id: WorkId) {
  const job = worldJob(id);
  let r = job.next();
  while (!r.done) r = job.next();
  return r.value;
}

/** Prepares every world a slice at a time: call `step` once a frame with a time budget. */
export function prepareWorlds() {
  const jobs = (Object.keys(worlds) as WorkId[]).map(worldJob);
  return {
    step(budgetMs: number) {
      const end = performance.now() + budgetMs;
      while (jobs.length && performance.now() < end) if (jobs[0].next().done) jobs.shift();
      return jobs.length === 0;
    },
  };
}

function* worldJob(id: WorkId): Generator<void, { targets: Target[]; floor: FloorMode; view: View }> {
  const hit = cache.get(id);
  if (hit) return hit;
  const w = worlds[id];
  if (!w) throw new Error(`No world for ${id}`);
  const rnd = seeded(5);
  const cells = yield* w.cells();
  yield;
  const groups = w.groups ?? [STILL];
  const order = tiles.map((_, i) => i).sort((a, b) => Number(tiles[b].land) - Number(tiles[a].land) || rnd() - 0.5);
  const out = new Array<Target>(tiles.length);
  cells.forEach((c, n) => {
    out[order[n]] = {
      pos: new THREE.Vector3(c.x, (c.k + 1) * LAYER - 0.05, c.z), len: LAYER * 1.02, solid: true,
      color: new THREE.Color(c.color).offsetHSL(0, 0, (rnd() - 0.5) * 0.04), group: groups[c.group] ?? STILL,
    };
  });
  // The floor fills the free grid spots closest to the middle. Spots are paired
  // with tiles by position, so most floor tiles barely move.
  const spare = order.slice(cells.length);
  const oval = (t: { x: number; z: number }) => (t.x / 6.4) ** 2 + (t.z / 3.9) ** 2;
  const spots = [...tiles].sort((a, b) => oval(a) - oval(b)).slice(0, spare.length);
  const key = (t: { x: number; z: number }) => Math.round(t.z / 0.6) * 1000 + t.x;
  spare.sort((a, b) => key(tiles[a]) - key(tiles[b]));
  spots.sort((a, b) => key(a) - key(b));
  spare.forEach((id, n) => {
    const s = spots[n];
    out[id] = { pos: new THREE.Vector3(s.x, 0.12, s.z), len: 0.2, solid: false, color: new THREE.Color(w.floorColor(s.x, s.z, rnd)).offsetHSL(0, 0, (rnd() - 0.5) * 0.04), group: STILL };
  });
  const result = { targets: out, floor: w.floor, view: w.view };
  cache.set(id, result);
  return result;
}
