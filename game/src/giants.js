// The 14 stone giants of TITANSTEP and the town riding on each one.
// World layout: giants stand along a long plain (world x), each with a map
// position (mapX, mapY in 0..1000 space) used by the chart and route planner.
// stride: 0 = kneeling, 1 = standing, 2 = mid-stride. Waking a giant cycles it.

export const STRIDE_NAMES = ['kneeling', 'standing', 'mid-stride'];

const RAW = [
  // giant,        town,          worldX, mapX, mapY, height, stone,     roof
  ['Bramkar',  'Kettlebrow',    0,    85,  640, 590, '#4a5268', '#c94f38'],
  ['Ossuma',   'Mossgate',      980,  170, 455, 545, '#4f574c', '#d98a3d'],
  ['Huldrin',  'Fenwick',       1960, 250, 655, 610, '#474f61', '#b83a4a'],
  ['Torvane',  'Copperhollow',  2980, 335, 425, 560, '#544c46', '#c9712f'],
  ['Umbrath',  'Umberford',     3980, 420, 625, 625, '#454b5e', '#a83e56'],
  ['Skeldra',  'Rookhaven',     5020, 500, 395, 540, '#4c5a5a', '#d1603a'],
  ['Morvain',  'Vainmere',      6000, 575, 595, 600, '#4d4760', '#c94f38'],
  ['Azkhor',   'Khorstead',     7020, 645, 375, 570, '#554e44', '#d98a3d'],
  ['Pelunda',  'Lundgate',      8000, 710, 565, 550, '#4a5a50', '#b83a4a'],
  ['Gravnok',  'Gravholt',      9020, 772, 360, 615, '#464c5e', '#c9712f'],
  ['Thistram', 'Thistledown',   10000, 830, 535, 535, '#524f46', '#a83e56'],
  ['Ondruva',  'Ruvaholt',      11020, 882, 335, 585, '#495261', '#d1603a'],
  ['Kharzul',  'Zulmarket',     12000, 928, 495, 565, '#514a56', '#c94f38'],
  ['Ysolde',   'Ysoldby',       13020, 968, 300, 605, '#4b5464', '#d98a3d'],
];

export function makeGiants() {
  return RAW.map(([name, town, worldX, mapX, mapY, height, stone, roof], id) => ({
    id, name, town, worldX, mapX, mapY, height, stone, roof,
    stride: 1,          // every giant starts standing
    facing: id % 2 === 0 ? 1 : -1,
    wakeCount: 0,
  }));
}

export const GIANTS = makeGiants();

// Wake a giant: it shifts its weight to the next stride pose. This moves the
// town on its back and re-deals which hand-bridges its hands can hold.
export function wakeGiant(giants, id) {
  const g = giants[id];
  g.stride = (g.stride + 1) % 3;
  g.wakeCount += 1;
  return g;
}

// Where the town sits on the chart depends on the stride pose: a kneeling
// giant's town drops and drifts back, a striding giant's town rides forward.
export function townMapPos(g) {
  const dx = g.stride === 2 ? 26 : g.stride === 0 ? -18 : 0;
  const dy = g.stride === 0 ? 30 : g.stride === 2 ? -12 : 0;
  return { x: g.mapX + dx, y: g.mapY + dy };
}
