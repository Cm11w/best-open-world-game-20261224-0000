// Four ways to travel the plain of giants. Each has a real rule, checked by
// canUse against where the courier currently stands.
export const TRAVEL = [
  {
    id: 'foot', name: 'On foot', key: '1', speed: 260, flies: false,
    rule: 'Walk the plain, the back-town streets and any open hand-bridge.',
  },
  {
    id: 'glider', name: 'Sail-glider', key: '2', speed: 430, flies: true,
    rule: 'Launch from a giant shoulder or back-town roof; you sink as you fly.',
  },
  {
    id: 'cart', name: 'Arm-rail cart', key: '3', speed: 560, flies: false,
    rule: 'Runs the rail along a clasped arm: only on an open hand-bridge.',
  },
  {
    id: 'balloon', name: 'Balloon', key: '4', speed: 330, flies: true,
    rule: 'A small hot-air balloon: slow, steady, climbs anywhere.',
  },
];

// place: { zone: 'ground'|'town'|'shoulder'|'bridge', height: number }
export function canUse(modeId, place) {
  switch (modeId) {
    case 'foot': return true;
    case 'glider': return place.zone === 'shoulder' || place.zone === 'town' || place.height > 220;
    case 'cart': return place.zone === 'bridge';
    case 'balloon': return true;
    default: return false;
  }
}

export function travelByKey(key) {
  return TRAVEL.find((t) => t.key === key) ?? null;
}
