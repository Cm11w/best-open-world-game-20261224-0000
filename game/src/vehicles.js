// The four ways to travel: on foot, by bicycle (fast on roads), by boat
// (water only, including over sunken roads) and by sail-cart (fastest on
// straight roads and open flats). Vehicles wait in the world where left.

import { SPEEDS } from './config.js';
import { isRoadKind, tileAt } from './world.js';

export const TRAVEL_MODES = [
  { id: 'foot', label: 'On foot', hint: 'Shift to run' },
  { id: 'bicycle', label: 'Bicycle', hint: 'fast on roads, bell with B' },
  { id: 'boat', label: 'Boat', hint: 'water only, step ashore with F' },
  { id: 'sailCart', label: 'Sail-cart', hint: 'fastest on roads and flats' },
];

export function modeLabel(mode) {
  const found = TRAVEL_MODES.find((m) => m.id === mode);
  return found ? found.label : mode;
}

export function createVehicles() {
  const placements = [
    ['bicycle', 67.6, 99.4], ['bicycle', 25.5, 71.5], ['bicycle', 118.5, 73.5],
    ['boat', 72.5, 96.5], ['boat', 70.5, 131.5], ['boat', 84.5, 41.5],
    ['sailCart', 116.5, 116.5], ['sailCart', 73.5, 118.5],
  ];
  return placements.map(([kind, x, y], i) => ({
    id: i, kind, x, y, facing: -Math.PI / 2, ridden: false, bob: i * 1.7,
  }));
}

/** Speed in tiles per second for a mode on the tile under the traveller. */
export function speedFor(world, mode, x, y, wantsRun = false) {
  const onRoad = isRoadKind(tileAt(world, x, y));
  if (mode === 'bicycle') return onRoad ? SPEEDS.bicycleRoad : SPEEDS.bicycleLand;
  if (mode === 'boat') return SPEEDS.boat;
  if (mode === 'sailCart') return onRoad ? SPEEDS.sailCartRoad : SPEEDS.sailCartLand;
  return wantsRun ? SPEEDS.run : SPEEDS.foot;
}

export function nearestVehicle(vehicles, x, y, maxDistance = 2.6) {
  let best = null;
  let bestDistance = maxDistance;
  for (const vehicle of vehicles) {
    if (vehicle.ridden) continue;
    const d = Math.hypot(vehicle.x - x, vehicle.y - y);
    if (d < bestDistance) {
      best = vehicle;
      bestDistance = d;
    }
  }
  return best;
}
