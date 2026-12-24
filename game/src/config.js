// Beaconfall Atlas tuning: canvas size, world size, speeds, colours and the
// one-sentence mechanic every screen repeats. No other file hard-codes these.

export const VIEW = { width: 1280, height: 800 };
export const WORLD = { width: 144, height: 144, districtTiles: 48 };
export const TILE = { width: 64, height: 32, rise: 13 };

export const TITLE = 'BEACONFALL ATLAS';
export const MECHANIC = 'Every beacon relit raises a sunken road';
export const COUNTS = '9 districts · 27 landmarks · 18 beacons · 54 errands · 4 ways to travel';

export const TILE_KIND = {
  LAND: 0,
  WATER: 1,
  ROAD: 2,
  SUNKEN_ROAD: 3,
  RAISED_ROAD: 4,
  SHORE: 5,
  BRIDGE: 6,
  PLAZA: 7,
};

export const SPEEDS = {
  foot: 4.4,
  run: 6.8,
  bicycleRoad: 8.6,
  bicycleLand: 5.6,
  boat: 7.4,
  sailCartRoad: 10.4,
  sailCartLand: 6.4,
};

export const FONT = 'system-ui, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
export const SAVE_KEY = 'beaconfall-atlas.save.v1';

export const PALETTE = {
  ink: '#17222e',
  paper: '#fff7e3',
  panel: 'rgba(16,27,39,0.94)',
  panelEdge: 'rgba(255,214,140,0.55)',
  gold: '#ffc857',
  ember: '#ff8a3d',
  teal: '#2ec4b6',
  route: '#ffe45e',
  danger: '#ff6b6b',
};

export function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function distance(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

export function formatDistance(tiles) {
  return `${Math.max(0, Math.round(tiles * 12))} m`;
}
