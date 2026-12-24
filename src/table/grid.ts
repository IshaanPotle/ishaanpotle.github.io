/**
 * The hex grid under the map, and how it relates to the real world.
 *
 * Units: 1 scene unit is roughly a hand's width on the table. +x is east, +z is
 * south (towards the viewer), +y is up. y = 0 is sea level on the map.
 * The grid comes from src/data/land-mask.json (see scripts/build-land-mask.mjs).
 * Projection: Equal Earth, the same maths as d3's geoEqualEarth.
 */
import data from "@/data/land-mask.json";

const { meta, mask } = data;
export const COLS = meta.cols;
export const ROWS = meta.rows;
export const R = meta.R;
export const DX = Math.sqrt(3) * R;
export const DZ = 1.5 * R;
export const MAP_HALF_X = meta.halfWidth;
export const MAP_HALF_Z = meta.halfDepth;

const A1 = 1.340264, A2 = -0.081106, A3 = 0.000893, A4 = 0.003796, M = Math.sqrt(3) / 2;
const RAD = Math.PI / 180;

/** Longitude and latitude to table x and z. */
export function toTable(lon: number, lat: number): [number, number] {
  const lambda = ((((lon - meta.centerLon + 540) % 360) - 180) * RAD);
  const l = Math.asin(M * Math.sin(lat * RAD)), l2 = l * l, l6 = l2 * l2 * l2;
  const x = (lambda * Math.cos(l)) / (M * (A1 + 3 * A2 * l2 + l6 * (7 * A3 + 9 * A4 * l2)));
  const y = l * (A1 + A2 * l2 + l6 * (A3 + A4 * l2));
  return [x * meta.scale, -y * meta.scale - meta.zCenter];
}

/** Table x and z back to longitude and latitude. */
function toEarth(x: number, z: number): [number, number] {
  const px = x / meta.scale, py = -(z + meta.zCenter) / meta.scale;
  let l = py;
  for (let i = 0; i < 12; i++) {
    const l2 = l * l, l6 = l2 * l2 * l2;
    const d = (l * (A1 + A2 * l2 + l6 * (A3 + A4 * l2)) - py) / (A1 + 3 * A2 * l2 + l6 * (7 * A3 + 9 * A4 * l2));
    l -= d;
    if (Math.abs(d) < 1e-9) break;
  }
  const l2 = l * l, l6 = l2 * l2 * l2;
  const lambda = (M * px * (A1 + 3 * A2 * l2 + l6 * (7 * A3 + 9 * A4 * l2))) / Math.cos(l);
  return [lambda / RAD + meta.centerLon, Math.asin(Math.max(-1, Math.min(1, Math.sin(l) / M))) / RAD];
}

export type Tile = { x: number; z: number; lon: number; lat: number; land: boolean; height: number };

/** Repeatable random numbers, so the table looks the same on every visit. */
export function seeded(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

// Mountains and ice sheets as soft bumps: [lon, lat, lon radius, lat radius, height].
const PEAKS = [
  [79, 32.5, 6, 2, 0.62], [87, 28.8, 8, 1.6, 0.78], [89, 33.5, 10, 3.4, 0.45], [72, 37, 4, 2.5, 0.58], [80, 42.5, 7, 1.8, 0.45],
  [101, 27, 4, 4, 0.3], [94, 48, 5, 2.5, 0.3], [50, 32.5, 5, 3, 0.26], [44, 42.5, 5, 1.2, 0.34], [10, 46.5, 4, 1.3, 0.34],
  [36, 39, 6, 2, 0.2], [0, 32, 6, 1.5, 0.22], [39, 9, 4, 4, 0.28], [37, 0, 3, 4, 0.22], [75.2, 14.5, 1.3, 5.5, 0.12],
  [15, 64, 5, 5, 0.22], [60, 58, 2, 9, 0.12], [138, 37, 2.5, 4, 0.2], [-115, 45, 8, 12, 0.42], [-106, 37, 5, 6, 0.36],
  [-102, 22, 5, 6, 0.28], [-70, -20, 3, 16, 0.6], [-71, -40, 2, 10, 0.32], [-80, 38, 4, 6, 0.14], [-46, -18, 7, 6, 0.14],
  [-40, 74, 16, 8, 0.5], [145, -36, 4, 4, 0.12], [30, -25, 5, 5, 0.12], [-150, 63, 9, 3, 0.3], [170, 64, 10, 4, 0.16],
] as const;

export function heightAt(lon: number, lat: number) {
  let h = 0.1;
  for (const [a, b, c, d, e] of PEAKS) h += e * Math.exp(-(((lon - a) / c) ** 2) - ((lat - b) / d) ** 2);
  return h;
}

export const tiles: Tile[] = (() => {
  const rnd = seeded(11);
  const out: Tile[] = [];
  // Front rows first. The camera looks from the front, so drawing near tiles
  // first lets the graphics card skip the hidden parts of the ones behind.
  for (let j = ROWS - 1; j >= 0; j--)
    for (let i = 0; i < COLS; i++) {
      const x = meta.x0 + i * DX + ((j % 2) * DX) / 2;
      const z = meta.z0 + j * DZ;
      const [lon, lat] = toEarth(x, z);
      const land = mask[j][i] === "1";
      // Land heights snap to steps so the relief reads as stacked pieces, not noise.
      const height = land ? Math.round((heightAt(lon, lat) + (rnd() - 0.4) * 0.04) / 0.04) * 0.04 : 0.02;
      out.push({ x, z, lon, lat, land, height });
    }
  return out;
})();

/** Surface height at a longitude and latitude, for placing things on the map. */
export function surfaceAt(lon: number, lat: number): [number, number, number] {
  const [x, z] = toTable(lon, lat);
  let best = tiles[0], d = Infinity;
  for (const t of tiles) {
    const q = (t.x - x) ** 2 + (t.z - z) ** 2;
    if (q < d) { d = q; best = t; }
  }
  return [x, best.height, z];
}

/** Is this point on land? Used to paint the globe world. */
export function isLand(lon: number, lat: number) {
  const [x, z] = toTable(lon, lat);
  const j = Math.round((z - meta.z0) / DZ);
  const i = Math.round((x - meta.x0 - ((((j % 2) + 2) % 2) * DX) / 2) / DX);
  return mask[j]?.[i] === "1";
}
