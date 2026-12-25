// 84 errands: every one of the 42 landmarks sends two parcels, each to a
// landmark in a different town. Deterministic offsets (+7 and +19 around the
// landmark ring) make all 84 (from, to) pairs unique with no self-delivery.
import { LANDMARKS } from './landmarks.js';
import { GIANTS } from './giants.js';

const PARCELS = [
  'seed sacks', 'brass gears', 'honey jars', 'wool bolts', 'copper nails',
  'dried plums', 'glass vials', 'oak pegs', 'spice tins', 'linen rolls',
  'iron hinges', 'pearl buttons',
];

function rewardFor(fromTown, toTown) {
  const a = GIANTS[fromTown];
  const b = GIANTS[toTown];
  const dist = Math.hypot(a.mapX - b.mapX, a.mapY - b.mapY);
  return 40 + Math.round(dist / 6);
}

export const ERRANDS = LANDMARKS.flatMap((from) => [7, 19].map((offset, k) => {
  const to = LANDMARKS[(from.id + offset) % LANDMARKS.length];
  return {
    id: from.id * 2 + k,
    fromId: from.id,
    toId: to.id,
    fromTown: from.townId,
    toTown: to.townId,
    parcel: PARCELS[(from.id * 2 + k) % PARCELS.length],
    reward: rewardFor(from.townId, to.townId),
    // Paid on top when the travelled route used at least one hand-bridge.
    bridgeBonus: 30,
  };
}));

export function errandsFrom(landmarkId) {
  return ERRANDS.filter((e) => e.fromId === landmarkId);
}
