// The 54 errands: two per landmark, generated deterministically from
// landmark pairs, so every errand sends the player across the atlas and the
// raised roads keep shortening the trip.

import { LANDMARKS } from './landmarks.js';

const GIVERS = [
  'Mara the baker', 'Old Fen', 'Sister Alba', 'Tomas the ferryman', 'Wren',
  'Captain Ilsa', 'Bram the smith', 'Nana Petal', 'Orin the mapmaker',
  'Ludo the beekeeper', 'Sable', 'Master Quill', 'Pippa', 'Haldor',
  'Auntie Rue', 'Cas the shepherd', 'Mina', 'Elder Sorrel',
];

const ERRAND_KINDS = [
  { verb: 'Deliver a parcel', item: 'a parcel of plum jam', icon: '▣' },
  { verb: 'Carry a letter', item: 'a sealed letter', icon: '✉' },
  { verb: 'Gather herbs for', item: 'a bundle of moonherb', icon: '❧' },
  { verb: 'Photograph', item: 'a photograph for the atlas', icon: '◎' },
  { verb: 'Bring tools', item: 'a roll of brass tools', icon: '⚒' },
  { verb: 'Sow seeds at', item: 'a pouch of ember seeds', icon: '✿' },
  { verb: 'Deliver medicine', item: 'a bottle of reed tonic', icon: '✚' },
  { verb: 'Chart the road to', item: 'a fresh atlas page', icon: '✦' },
  { verb: 'Carry a cake', item: 'a honey cake, still warm', icon: '❀' },
];

export function buildErrands() {
  const errands = [];
  for (let i = 0; i < 54; i++) {
    const from = LANDMARKS[i % 27];
    let to = LANDMARKS[(i * 7 + 5 + Math.floor(i / 27) * 11) % 27];
    if (to.id === from.id) to = LANDMARKS[(to.id + 3) % 27];
    const kind = ERRAND_KINDS[i % ERRAND_KINDS.length];
    const giver = GIVERS[(i * 5 + 2) % GIVERS.length];
    errands.push({
      id: i,
      kind: kind.verb,
      icon: kind.icon,
      title: `${kind.verb} — ${to.name}`,
      detail: `${giver} asks you to take ${kind.item} from ${from.name} to ${to.name} in ${to.districtName}.`,
      giver,
      fromId: from.id,
      toId: to.id,
      fromName: from.name,
      toName: to.name,
      districtName: to.districtName,
      targetX: to.x + 0.5,
      targetY: to.y + 0.5,
      rewardCoins: 6 + (i % 9) * 2,
      rewardStamps: 1 + (i % 3),
      done: false,
    });
  }
  return errands;
}

/** Finish an errand when the player interacts at its target landmark. */
export function completeErrand(errands, id) {
  const errand = errands[id];
  if (!errand || errand.done) return null;
  errand.done = true;
  return { coins: errand.rewardCoins, stamps: errand.rewardStamps, title: errand.title };
}

export function nextErrandId(errands, afterId = -1) {
  for (let step = 1; step <= errands.length; step++) {
    const candidate = errands[(afterId + step) % errands.length];
    if (!candidate.done) return candidate.id;
  }
  return -1;
}
