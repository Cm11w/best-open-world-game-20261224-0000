// World generation: the 144x144 tile atlas. Lakes, rivers and the harbour
// sea cut the 9 districts apart; ordinary roads stop at every shore, so the
// only dry crossings are the 18 sunken roads a relit beacon raises (or a
// boat). Everything is deterministic from the seed.

import { TILE_KIND, WORLD } from './config.js';
import { DISTRICTS, districtAt, districtCenter } from './districts.js';
import { BEACONS, LANDMARKS } from './landmarks.js';
import { hash2, valueNoise } from './random.js';

const W = WORLD.width;
const H = WORLD.height;

// [cx, cy, rx, ry] lakes, ponds, marsh pools, the oasis and the harbour bay.
const WATER_BODIES = [
  [34, 34, 7, 5], [84, 36, 9, 6], [112, 40, 12, 8], [36, 62, 10, 6],
  [72, 88, 16, 9], [16, 112, 8, 5], [36, 128, 9, 5], [72, 134, 20, 8],
  [122, 112, 8, 5], [24, 130, 6, 4], [126, 58, 7, 5], [18, 44, 6, 4],
];

function baseHeightAt(x, y) {
  // Bilinear blend of district base heights so borders slope, not cliff.
  const gx = Math.min(1.999, Math.max(0, (x - 24) / 48));
  const gy = Math.min(1.999, Math.max(0, (y - 24) / 48));
  const x0 = Math.floor(gx);
  const y0 = Math.floor(gy);
  const fx = gx - x0;
  const fy = gy - y0;
  const h = (cx, cy) => DISTRICTS[Math.min(2, cy) * 3 + Math.min(2, cx)].baseHeight;
  return h(x0, y0) * (1 - fx) * (1 - fy) + h(x0 + 1, y0) * fx * (1 - fy)
    + h(x0, y0 + 1) * (1 - fx) * fy + h(x0 + 1, y0 + 1) * fx * fy;
}

export function tileIndex(x, y) {
  return y * W + x;
}

export function inWorld(x, y) {
  return x >= 0 && y >= 0 && x < W && y < H;
}

function carveRoad(world, ax, ay, bx, by) {
  // An L-shaped road with a gentle wobble; it stops at water, leaving the
  // crossing to a raised sunken road or a boat.
  let x = ax;
  let y = ay;
  const step = (nx, ny) => {
    x = nx; y = ny;
    if (!inWorld(x, y)) return;
    const i = tileIndex(x, y);
    if (world.tiles[i] === TILE_KIND.LAND || world.tiles[i] === TILE_KIND.SHORE) {
      world.tiles[i] = TILE_KIND.ROAD;
    }
  };
  while (x !== bx) step(x + Math.sign(bx - x), y + (hash2(x, y, 31) > 0.82 && y !== by ? Math.sign(by - y) : 0));
  while (y !== by) step(x, y + Math.sign(by - y));
}

function clearAround(world, cx, cy, radius, kind) {
  for (let y = cy - radius; y <= cy + radius; y++) {
    for (let x = cx - radius; x <= cx + radius; x++) {
      if (!inWorld(x, y)) continue;
      if (Math.hypot(x - cx, y - cy) > radius + 0.4) continue;
      const i = tileIndex(x, y);
      if (world.tiles[i] === TILE_KIND.WATER || world.tiles[i] === TILE_KIND.SUNKEN_ROAD) {
        world.tiles[i] = kind;
      }
    }
  }
}

export function buildWorld(seed = 20261224) {
  const tiles = new Uint8Array(W * H);
  const heights = new Float32Array(W * H);
  const world = { seed, width: W, height: H, tiles, heights, props: [], blocked: new Set(), sunkenTiles: [] };

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = tileIndex(x, y);
      heights[i] = baseHeightAt(x, y) + (valueNoise(x, y, 11, seed % 997) - 0.5) * 1.5
        + (valueNoise(x, y, 4, 53) - 0.5) * 0.35;
      tiles[i] = TILE_KIND.LAND;
    }
  }

  // Water: lakes and pools, two wavy rivers, and the southern sea.
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = tileIndex(x, y);
      let water = y >= 139 && x > 38 && x < 106;
      for (const [cx, cy, rx, ry] of WATER_BODIES) {
        const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
        if (d < 1 + (valueNoise(x, y, 5, 71) - 0.5) * 0.22) water = true;
      }
      const riverWest = 46 + Math.round(Math.sin(y / 13) * 3);
      const riverEast = 104 + Math.round(Math.sin(y / 15 + 2) * 2);
      if (y > 14 && y < 72 && Math.abs(x - riverWest) <= 1) water = true;
      if (y > 44 && y < 98 && Math.abs(x - riverEast) <= 1) water = true;
      if (water) {
        tiles[i] = TILE_KIND.WATER;
        heights[i] = -0.45;
      }
    }
  }

  // Sunken roads lie under the water until their beacon is relit.
  for (const beacon of BEACONS) {
    const line = lineTiles(beacon.roadFrom, beacon.roadTo);
    world.sunkenTiles[beacon.id] = line;
    for (const t of line) {
      tiles[tileIndex(t.x, t.y)] = TILE_KIND.SUNKEN_ROAD;
      heights[tileIndex(t.x, t.y)] = -0.3;
    }
  }

  // Landmarks, beacons and district centres stand on dry ground; the
  // Gullwing road ends on a small island in the harbour bay.
  for (const mark of LANDMARKS) clearAround(world, mark.x, mark.y, 2, TILE_KIND.LAND);
  for (const beacon of BEACONS) clearAround(world, beacon.x, beacon.y, 1, TILE_KIND.LAND);
  for (const district of DISTRICTS) {
    const c = districtCenter(district);
    clearAround(world, c.x, c.y, 3, TILE_KIND.LAND);
    for (let y = c.y - 2; y <= c.y + 2; y++) {
      for (let x = c.x - 2; x <= c.x + 2; x++) {
        if (Math.abs(x - c.x) + Math.abs(y - c.y) <= 3) tiles[tileIndex(x, y)] = TILE_KIND.PLAZA;
      }
    }
  }
  clearAround(world, 72, 140, 2, TILE_KIND.LAND);
  clearAround(world, 69, 98, 2, TILE_KIND.LAND);

  // Roads join district centres and reach every landmark, stopping at shores.
  const centres = DISTRICTS.map(districtCenter);
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      const c = centres[row * 3 + col];
      if (col < 2) carveRoad(world, c.x, c.y, centres[row * 3 + col + 1].x, centres[row * 3 + col + 1].y);
      if (row < 2) carveRoad(world, c.x, c.y, centres[(row + 1) * 3 + col].x, centres[(row + 1) * 3 + col].y);
    }
  }
  for (const mark of LANDMARKS) {
    const c = centres[Math.floor(mark.id / 3)];
    carveRoad(world, c.x, c.y, mark.x, mark.y);
  }
  for (const beacon of BEACONS) {
    carveRoad(world, beacon.x, beacon.y, beacon.roadFrom.x, beacon.roadFrom.y);
    const i = tileIndex(beacon.roadFrom.x, beacon.roadFrom.y);
    const j = tileIndex(beacon.roadTo.x, beacon.roadTo.y);
    if (tiles[i] === TILE_KIND.SUNKEN_ROAD) tiles[i] = TILE_KIND.ROAD;
    if (tiles[j] === TILE_KIND.SUNKEN_ROAD) tiles[j] = TILE_KIND.ROAD;
  }
  carveRoad(world, 72, 99, 69, 98);

  // Shores: land beside water turns to sand or reed-bank.
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = tileIndex(x, y);
      if (tiles[i] !== TILE_KIND.LAND) continue;
      const nearWater = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) =>
        inWorld(x + dx, y + dy) && (tiles[tileIndex(x + dx, y + dy)] === TILE_KIND.WATER
          || tiles[tileIndex(x + dx, y + dy)] === TILE_KIND.SUNKEN_ROAD));
      if (nearWater) tiles[i] = TILE_KIND.SHORE;
    }
  }

  scatterProps(world);
  return world;
}

export function lineTiles(from, to) {
  const steps = Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y));
  const tiles = [];
  for (let s = 0; s <= steps; s++) {
    tiles.push({
      x: Math.round(from.x + ((to.x - from.x) * s) / steps),
      y: Math.round(from.y + ((to.y - from.y) * s) / steps),
    });
  }
  return tiles;
}

/** Raise one beacon's sunken road out of the water. Returns its tiles. */
export function raiseSunkenRoad(world, beaconId) {
  const line = world.sunkenTiles[beaconId] || [];
  for (const t of line) {
    const i = tileIndex(t.x, t.y);
    if (world.tiles[i] === TILE_KIND.SUNKEN_ROAD || world.tiles[i] === TILE_KIND.WATER) {
      world.tiles[i] = TILE_KIND.RAISED_ROAD;
      world.heights[i] = 0.18;
    }
  }
  return line;
}

function scatterProps(world) {
  const keepClear = (x, y) => {
    for (const mark of LANDMARKS) if (Math.hypot(x - mark.x, y - mark.y) < 3.4) return true;
    for (const beacon of BEACONS) if (Math.hypot(x - beacon.x, y - beacon.y) < 2.4) return true;
    if (Math.hypot(x - 69, y - 98) < 3.5) return true;
    return false;
  };
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const i = tileIndex(x, y);
      const kind = world.tiles[i];
      const district = districtAt(x, y);
      const roll = hash2(x, y, 97);
      const centre = districtCenter(district);
      const nearCentre = Math.hypot(x - centre.x, y - centre.y);
      if (kind === TILE_KIND.LAND && !keepClear(x, y)) {
        if (nearCentre > 3.2 && nearCentre < 8.5 && roll > 0.905) {
          world.props.push({ kind: 'house', x, y, seed: roll, district: district.id, blocking: true });
          world.blocked.add(i);
        } else if (roll > 0.915) {
          world.props.push({ kind: district.prop, x, y, seed: roll, district: district.id, blocking: district.prop === 'rock' });
          if (district.prop === 'rock') world.blocked.add(i);
        } else if (roll > 0.865) {
          world.props.push({ kind: 'flowers', x, y, seed: roll, district: district.id, blocking: false });
        }
      } else if (kind === TILE_KIND.SHORE && roll > 0.935 && !keepClear(x, y)) {
        world.props.push({ kind: district.id === 'harbor' ? 'crate' : 'reed', x, y, seed: roll, district: district.id, blocking: false });
      }
    }
  }
  world.props.sort((a, b) => (a.x + a.y) - (b.x + b.y));
}

export function tileAt(world, x, y) {
  const tx = Math.floor(x);
  const ty = Math.floor(y);
  if (!inWorld(tx, ty)) return TILE_KIND.WATER;
  return world.tiles[tileIndex(tx, ty)];
}

export function heightAt(world, x, y) {
  const tx = Math.min(W - 1, Math.max(0, Math.floor(x)));
  const ty = Math.min(H - 1, Math.max(0, Math.floor(y)));
  return world.heights[tileIndex(tx, ty)];
}

export function isWaterKind(kind) {
  return kind === TILE_KIND.WATER || kind === TILE_KIND.SUNKEN_ROAD;
}

export function isRoadKind(kind) {
  return kind === TILE_KIND.ROAD || kind === TILE_KIND.RAISED_ROAD || kind === TILE_KIND.PLAZA || kind === TILE_KIND.BRIDGE;
}

/** Can a traveller in this mode stand on tile (x, y)? Boats float on water
 *  and over sunken roads; everyone else needs dry ground and no house. */
export function passable(world, x, y, mode = 'foot') {
  if (!inWorld(x, y)) return false;
  const i = tileIndex(x, y);
  const kind = world.tiles[i];
  if (mode === 'boat') return isWaterKind(kind);
  if (isWaterKind(kind)) return false;
  if (world.blocked.has(i) && !isRoadKind(kind)) return false;
  return true;
}

export function travelCost(world, x, y, mode = 'foot') {
  const kind = world.tiles[tileIndex(x, y)];
  if (mode === 'boat') return 1;
  if (kind === TILE_KIND.ROAD || kind === TILE_KIND.PLAZA) return 0.55;
  if (kind === TILE_KIND.RAISED_ROAD) return 0.7;
  if (kind === TILE_KIND.SHORE) return 1.25;
  return 1.15 + Math.max(0, heightAt(world, x, y) - 1.6) * 0.22;
}
