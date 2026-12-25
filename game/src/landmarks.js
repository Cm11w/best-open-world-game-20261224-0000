// 42 named landmarks: exactly three in each of the 14 giant towns.
// Landmark id = townId * 3 + slot. Errands run between these places.
import { GIANTS } from './giants.js';

const KINDS = [
  ['Bell Tower', 'tower'], ['Market Cross', 'market'], ['Windmill', 'windmill'],
  ['Forge Chimney', 'forge'], ['Observatory Dome', 'dome'], ['Granary Steps', 'granary'],
  ['Bathhouse Roof', 'bath'], ['Clock Spire', 'tower'], ['Apiary Yard', 'apiary'],
  ['Kiln Arch', 'kiln'], ['Library Porch', 'library'], ['Sail Loft', 'loft'],
  ['Herb Terraces', 'herb'], ['Stone Stables', 'stable'],
];

// One distinguishing word per town so every landmark name is unique.
const EPITHETS = [
  'Kettle', 'Moss', 'Fen', 'Copper', 'Umber', 'Rook', 'Vain',
  'Khor', 'Lund', 'Grav', 'Thistle', 'Ruva', 'Zul', 'Ysol',
];

export const LANDMARKS = GIANTS.flatMap((g) => [0, 1, 2].map((slot) => {
  const [kindName, kind] = KINDS[(g.id * 3 + slot) % KINDS.length];
  return {
    id: g.id * 3 + slot,
    townId: g.id,
    town: g.town,
    slot,
    kind,
    name: `${EPITHETS[g.id]} ${kindName}`,
  };
}));

export function landmarksOfTown(townId) {
  return LANDMARKS.filter((l) => l.townId === townId);
}
