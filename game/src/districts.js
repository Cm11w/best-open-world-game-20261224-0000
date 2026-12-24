// The 9 districts of Beaconfall Atlas: a 3x3 atlas of biomes, each with its
// own ground colours, base height, props and map colour. Centres sit on a
// 48-tile grid inside the 144x144 world.

export const DISTRICTS = [
  { id: 'snowcap', name: 'Snowcap', col: 0, row: 0, baseHeight: 3.1, ground: ['#eef4f8', '#dfeaf2', '#cfe0ec'], accent: '#7fb3d5', map: '#d7e8f2', prop: 'pine', houses: '#8a6f5c' },
  { id: 'pinewood', name: 'Pinewood', col: 1, row: 0, baseHeight: 1.7, ground: ['#4e7d4a', '#446f42', '#5a8a52'], accent: '#2d5a34', map: '#5d8a58', prop: 'pine', houses: '#7a5a3e' },
  { id: 'basalt', name: 'Basalt Reach', col: 2, row: 0, baseHeight: 2.6, ground: ['#6b6259', '#5d554d', '#786d61'], accent: '#3f3a36', map: '#7a7066', prop: 'rock', houses: '#54483e' },
  { id: 'terraces', name: 'Sunstep Terraces', col: 0, row: 1, baseHeight: 2.0, ground: ['#a8b45c', '#98a44e', '#b8c46e'], accent: '#d9a441', map: '#b3bd6d', prop: 'crop', houses: '#a4713f' },
  { id: 'meadow', name: 'Bellflower Meadow', col: 1, row: 1, baseHeight: 1.0, ground: ['#79b657', '#6cab4c', '#88c464'], accent: '#f2d16b', map: '#84bd62', prop: 'tree', houses: '#9a6a44' },
  { id: 'orchard', name: 'Pear Orchard', col: 2, row: 1, baseHeight: 1.1, ground: ['#8fbf6a', '#81b25e', '#9fca78'], accent: '#f4a7c3', map: '#97c573', prop: 'blossom', houses: '#8a5f43' },
  { id: 'marsh', name: 'Reedlight Marsh', col: 0, row: 2, baseHeight: 0.35, ground: ['#6f9a72', '#628a66', '#7faa80'], accent: '#cfe08a', map: '#7ba37e', prop: 'reed', houses: '#6e5a42' },
  { id: 'harbor', name: 'Gullwing Harbor', col: 1, row: 2, baseHeight: 0.25, ground: ['#c2b183', '#b7a678', '#cbb98a'], accent: '#3d7ea6', map: '#d3bf92', prop: 'tree', houses: '#7c5a40' },
  { id: 'dunes', name: 'Ember Dunes', col: 2, row: 2, baseHeight: 0.8, ground: ['#e8c37c', '#deb96e', '#f2cf8e'], accent: '#c97b3d', map: '#eac987', prop: 'cactus', houses: '#a87c4c' },
];

export function districtCenter(district) {
  return { x: district.col * 48 + 24, y: district.row * 48 + 24 };
}

export function districtAt(x, y) {
  const col = Math.min(2, Math.max(0, Math.floor(x / 48)));
  const row = Math.min(2, Math.max(0, Math.floor(y / 48)));
  return DISTRICTS[row * 3 + col];
}
