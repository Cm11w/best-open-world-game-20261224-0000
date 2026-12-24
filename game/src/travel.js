// Four ways to travel the paper continent, keys 1-4. Each mode trades speed,
// altitude and whether sealed crease walls can stop it.
export const TRAVEL_MODES = [
  { id: 'foot',   key: '1', name: 'On foot',          speed: 235, flies: false, blurb: 'Steady boots, red scarf flying' },
  { id: 'crane',  key: '2', name: 'Paper crane glider', speed: 430, flies: true,  blurb: 'Soars over sealed creases' },
  { id: 'cart',   key: '3', name: 'Ink cart',          speed: 350, flies: false, blurb: 'Fast wheels, splashes of ink' },
  { id: 'wheel',  key: '4', name: 'Compass wheel',     speed: 315, flies: false, blurb: 'Rolls true north, needle spinning' },
];
export function travelMode(id) {
  return TRAVEL_MODES.find((m) => m.id === id) || TRAVEL_MODES[0];
}
