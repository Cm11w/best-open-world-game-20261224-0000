// 72 deliveries, generated deterministically from the 36 landmarks: every
// landmark sends two parcels, each to a different far landmark. Same seed,
// same ledger, every run — the tests pin the count and the determinism.
import { LANDMARKS } from './landmarks.js';

export const PARCELS = [
  'wax-sealed letter', 'pop-up birthday card', 'ink bottle', 'thread spool',
  'stamp album', 'paper kite', 'folded map', 'carbon copy',
  'brass compass', 'envelope of seeds', 'ruler set', 'origami crane',
];

function buildDeliveries() {
  const out = [];
  for (let i = 0; i < 72; i++) {
    const from = LANDMARKS[i % 36];
    // Step 7 and 11 are coprime with 36, so destinations spread over the sheet
    // and never equal the sender.
    const to = LANDMARKS[(i * 7 + 11 + Math.floor(i / 36) * 5) % 36];
    const dest = to.id === from.id ? LANDMARKS[(to.id + 1) % 36] : to;
    const span = Math.abs(from.district - dest.district);
    out.push({
      id: i,
      from: from.id,
      to: dest.id,
      parcel: PARCELS[i % PARCELS.length],
      baseReward: 8 + span * 2 + (i % 5),
    });
  }
  return out;
}
export const DELIVERIES = buildDeliveries();

// Reward grows when the courier actually used a fold on the way: folding is
// the skill the continent pays for.
export function deliveryReward(delivery, foldsUsed) {
  return delivery.baseReward + foldsUsed * 6;
}
export function deliveryTitle(delivery) {
  return 'Deliver the ' + delivery.parcel;
}
