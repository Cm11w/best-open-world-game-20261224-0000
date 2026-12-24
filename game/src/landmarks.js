// 36 named paper landmarks, exactly three pop-ups per district. Each has a
// kind the sprite renderer draws as folded card: pencil, stamp, inkwell...
import { districtOrigin, DISTRICT_W, DISTRICT_H } from './districts.js';

// [district, name, kind] — three per district, in district order.
const TABLE = [
  [0, 'Giant Pencil', 'pencil'], [0, 'Wheat Sheaf Press', 'press'], [0, 'Sun Dial Card', 'compass'],
  [1, 'Chimney Row Hall', 'hall'], [1, 'Rust Roof Arcade', 'arcade'], [1, 'Brick Fold Tower', 'tower'],
  [2, 'Inkwell Dome', 'inkwell'], [2, 'Teal Blot Gardens', 'garden'], [2, 'Fountain Pen Pier', 'pen'],
  [3, 'Plum Printing Press', 'press'], [3, 'Violet Type Case', 'typecase'], [3, 'Chapter House', 'hall'],
  [4, 'Postcard Pergola', 'arcade'], [4, 'Sage Stamp Garden', 'garden'], [4, 'Wish You Were Here Arch', 'arch'],
  [5, 'Envelope Hall', 'envelope'], [5, 'Cream Letter Library', 'hall'], [5, 'Wax Seal Fountain', 'fountain'],
  [6, 'Paper Crane Roost', 'crane'], [6, 'Coral Fold Theatre', 'theatre'], [6, 'Origami Kite Yard', 'kite'],
  [7, 'Graph Paper Observatory', 'observatory'], [7, 'Ruler Bridge', 'ruler'], [7, 'Compass Rose Plaza', 'compass'],
  [8, 'Margin Note Chapel', 'chapel'], [8, 'Olive Quill Tower', 'tower'], [8, 'Footnote Steps', 'steps'],
  [9, 'Rose Carbon Copy Shop', 'shop'], [9, 'Duplicate Rose Arch', 'arch'], [9, 'Blush Blotter Hall', 'hall'],
  [10, 'Stamp Arch', 'stamp'], [10, 'Indigo Post Office', 'postoffice'], [10, 'Scissor Gate', 'scissors'],
  [11, 'Ledger Vault', 'vault'], [11, 'Amber Abacus Hall', 'hall'], [11, 'Thread Spool Tower', 'spool'],
];
const SPOTS = [
  { fx: 0.27, fy: 0.38 }, { fx: 0.74, fy: 0.35 }, { fx: 0.50, fy: 0.74 },
];

export const LANDMARKS = TABLE.slice(0, 36).map(([district, name, kind], i) => {
  const slot = i % 3;
  const o = districtOrigin(district);
  // Slight per-district rotation of the three spots so no two districts match.
  const spot = SPOTS[(slot + district) % 3];
  return {
    id: i,
    district,
    name,
    kind,
    x: o.x + spot.fx * DISTRICT_W,
    y: o.y + spot.fy * DISTRICT_H,
  };
});

export function landmarksIn(district) {
  return LANDMARKS.filter((l) => l.district === district);
}
export function landmarkByName(name) {
  return LANDMARKS.find((l) => l.name === name);
}
