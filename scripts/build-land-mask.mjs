/**
 * Bakes src/data/land-mask.json: the hex grid for the whole-world table map.
 *
 * Run only to change the grid or the map:
 *   npm i --no-save world-atlas topojson-client d3-geo && node scripts/build-land-mask.mjs
 *
 * Projection: Equal Earth centred on 10°E, so the cut runs through the Pacific
 * and every region keeps its true size. Natural Earth LAND only, no borders,
 * so the map takes no side on disputed borders. src/table/grid.ts reads the
 * numbers saved here, so the two cannot drift apart.
 */
import fs from "node:fs";
import { feature } from "topojson-client";
import { geoContains, geoEqualEarth } from "d3-geo";

const R = 0.075;            // tile radius, in table units
const HALF_WIDTH = 11.6;    // half the map's width on the table
const CENTER_LON = 10;
const LAT_TOP = 83.5, LAT_BOTTOM = -57;

const projection = geoEqualEarth().rotate([-CENTER_LON, 0]).scale(1).translate([0, 0]);
const [, yTop] = projection([CENTER_LON, LAT_TOP]);       // d3: y grows downwards
const [, yBottom] = projection([CENTER_LON, LAT_BOTTOM]);
const [xEdge] = projection([CENTER_LON + 179.999, 0]);
const scale = HALF_WIDTH / xEdge;
const halfDepth = ((yBottom - yTop) * scale) / 2;
const zCenter = ((yTop + yBottom) / 2) * scale;

const DX = Math.sqrt(3) * R, DZ = 1.5 * R;
const cols = Math.floor((2 * HALF_WIDTH) / DX), rows = Math.floor((2 * halfDepth) / DZ);
const x0 = -((cols - 1) * DX) / 2 - DX / 4, z0 = -((rows - 1) * DZ) / 2;

const world = JSON.parse(fs.readFileSync("node_modules/world-atlas/land-50m.json", "utf8"));
const land = feature(world, world.objects.land);
const mask = [];
for (let j = 0; j < rows; j++) {
  let row = "";
  for (let i = 0; i < cols; i++) {
    const x = x0 + i * DX + ((j % 2) * DX) / 2, z = z0 + j * DZ;
    const ll = projection.invert([x / scale, (z + zCenter) / scale]);
    const inside = ll && Math.abs(ll[0]) <= 180 && ll[1] > LAT_BOTTOM && ll[1] < LAT_TOP && Math.abs(projection(ll)[0] * scale - x) < 1e-3;
    row += inside && geoContains(land, ll) ? "1" : "0";
  }
  mask.push(row);
}
const meta = { R, cols, rows, x0, z0, scale, zCenter, centerLon: CENTER_LON, halfWidth: HALF_WIDTH, halfDepth };
fs.writeFileSync("src/data/land-mask.json", JSON.stringify({ meta, mask }, null, 1) + "\n");
console.log(meta, "land", mask.join("").split("1").length - 1, "of", cols * rows);
