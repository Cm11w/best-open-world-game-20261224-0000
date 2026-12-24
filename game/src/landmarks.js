// The 27 named landmarks (3 per district) and the 18 beacons (2 per
// district). Every beacon owns one sunken road: relight the beacon and that
// road rises out of the water, tile by tile, and stays raised.

import { DISTRICTS, districtCenter } from './districts.js';

// [name, kind, dx, dy] from the district centre. Kind drives the sprite.
const LANDMARK_TABLE = [
  [['Aurora Observatory', 'dome', -11, -9], ['Frostbell Tower', 'tower', 9, -12], ['Icefall Arch', 'arch', -2, 13]],
  [['Giant Elderpine', 'giantTree', -12, -8], ['Owlwatch Lodge', 'lodge', 11, -11], ['Mossgate Ruin', 'arch', 2, 13]],
  [['Basalt Gate', 'gate', -11, -10], ['Ember Forge', 'forge', 11, -9], ['Obsidian Spire', 'spire', 0, 12]],
  [['Sunstep Terraces', 'terraces', -12, -9], ['Aqueduct of Bells', 'aqueduct', 10, -12], ['Terraced Granary', 'lodge', 1, 13]],
  [['Windmill of Low Clouds', 'windmill', -13, -9], ['Bellflower Tower', 'tower', 12, -11], ['Giant Storytree', 'giantTree', 13, 11]],
  [['Cider Press Hall', 'lodge', -12, -10], ['Blossom Shrine', 'shrine', 11, -9], ['Pear Lantern Arch', 'arch', 0, 13]],
  [['Reedlight Chapel', 'chapel', -11, -10], ['Frog King Statue', 'statue', 11, -11], ['Sunken Bell', 'bell', 2, 12]],
  [['Beaconfall Lighthouse', 'lighthouse', -13, -8], ['Tide Market', 'market', 10, -12], ['Gullwing Pier', 'pier', 4, 9]],
  [['Sailcart Depot', 'depot', -12, -10], ['Mirage Well', 'well', 11, -9], ['Sundial of Embers', 'sundial', 0, 13]],
];

export const LANDMARKS = DISTRICTS.flatMap((district, di) => {
  const centre = districtCenter(district);
  return LANDMARK_TABLE[di].map(([name, kind, dx, dy], i) => ({
    id: di * 3 + i,
    name,
    kind,
    district: district.id,
    districtName: district.name,
    x: centre.x + dx,
    y: centre.y + dy,
  }));
});

// [name, roadFrom, roadTo, beaconOffset] in world tiles. The road is the
// straight line of sunken tiles between the two shore points.
const BEACON_TABLE = [
  ['Pondlight Beacon', [27, 34], [41, 34], [25, 32]],
  ['Frostmirror Beacon', [34, 27], [34, 41], [32, 25]],
  ['Pinewater Beacon', [76, 36], [92, 36], [74, 34]],
  ['Owlpond Beacon', [84, 29], [84, 43], [82, 27]],
  ['Basaltmere Beacon', [101, 40], [123, 40], [99, 38]],
  ['Emberfall Beacon', [112, 31], [112, 49], [110, 29]],
  ['Terracepool Beacon', [27, 62], [45, 62], [25, 60]],
  ['Bellwater Beacon', [36, 55], [36, 69], [34, 53]],
  ['Lowcloud Beacon', [57, 88], [87, 88], [55, 86]],
  ['Storytree Beacon', [72, 78], [72, 99], [70, 76]],
  ['Pearriver Beacon', [98, 64], [110, 64], [96, 62]],
  ['Blossomford Beacon', [98, 84], [110, 84], [96, 82]],
  ['Reedpool Beacon', [9, 112], [23, 112], [7, 110]],
  ['Frogwater Beacon', [28, 128], [44, 128], [26, 126]],
  ['Tidegate Beacon', [58, 134], [86, 134], [56, 132]],
  ['Gullwing Beacon', [72, 125], [72, 140], [70, 123]],
  ['Oasis Beacon', [115, 112], [129, 112], [113, 110]],
  ['Mirage Beacon', [122, 106], [122, 118], [120, 104]],
];

export const BEACONS = BEACON_TABLE.map(([name, from, to, at], i) => ({
  id: i,
  name,
  district: DISTRICTS[Math.floor(i / 2)].id,
  districtName: DISTRICTS[Math.floor(i / 2)].name,
  x: at[0],
  y: at[1],
  roadFrom: { x: from[0], y: from[1] },
  roadTo: { x: to[0], y: to[1] },
}));

/** Beacons already burning when a fresh game starts, so the raised-road
 *  mechanic is visible from the first screen. */
export const STARTING_LIT_BEACONS = [9, 2, 12, 15];
