// The paper continent: 12 pop-up districts in a 4x3 sheet. Each district is a
// coloured sheet of paper with its own ink, contour style and paper grain.
export const DISTRICT_W = 640;
export const DISTRICT_H = 520;
export const COLS = 4;
export const ROWS = 3;
export const WORLD_W = DISTRICT_W * COLS;
export const WORLD_H = DISTRICT_H * ROWS;

export const DISTRICTS = [
  { id: 0,  name: 'Mustard Fields',  paper: '#e8b64c', deep: '#c98f2b', ink: '#6b4a12', roof: '#a63d2a', motif: 'wheat' },
  { id: 1,  name: 'Rust Roofs',      paper: '#d97b4f', deep: '#b85a33', ink: '#5f2c16', roof: '#5d3a6e', motif: 'chimney' },
  { id: 2,  name: 'Teal Ink Flats',  paper: '#4fa8a0', deep: '#357a74', ink: '#123f3c', roof: '#e8b64c', motif: 'inkpool' },
  { id: 3,  name: 'Plum Press',      paper: '#9a6bb5', deep: '#744a8f', ink: '#3c2350', roof: '#e6d7a8', motif: 'press' },
  { id: 4,  name: 'Sage Postcards',  paper: '#a8bf7a', deep: '#7f9a52', ink: '#3c4c22', roof: '#b85a33', motif: 'postcard' },
  { id: 5,  name: 'Cream Envelope',  paper: '#f0dfb2', deep: '#d3ba7d', ink: '#6e5a26', roof: '#c0392b', motif: 'envelope' },
  { id: 6,  name: 'Coral Origami',   paper: '#ef8f7d', deep: '#cf6a55', ink: '#66291c', roof: '#2e6f6a', motif: 'crane' },
  { id: 7,  name: 'Slate Graph',     paper: '#7d94a8', deep: '#5a7186', ink: '#24384a', roof: '#e8e3d3', motif: 'graph' },
  { id: 8,  name: 'Olive Margin',    paper: '#8a9a4e', deep: '#677538', ink: '#333f16', roof: '#7a3b2e', motif: 'margin' },
  { id: 9,  name: 'Rose Carbon',     paper: '#e39bb4', deep: '#c2718f', ink: '#5e2a3f', roof: '#3c5a78', motif: 'carbon' },
  { id: 10, name: 'Indigo Stamp',    paper: '#5b6fb8', deep: '#41528f', ink: '#1d2750', roof: '#ef8f7d', motif: 'stamp' },
  { id: 11, name: 'Amber Ledger',    paper: '#d9a05b', deep: '#b57e3a', ink: '#5c3d14', roof: '#476b4f', motif: 'ledger' },
];

export function districtCol(id) { return id % COLS; }
export function districtRow(id) { return Math.floor(id / COLS); }
export function districtOrigin(id) {
  return { x: districtCol(id) * DISTRICT_W, y: districtRow(id) * DISTRICT_H };
}
export function districtCenter(id) {
  const o = districtOrigin(id);
  return { x: o.x + DISTRICT_W / 2, y: o.y + DISTRICT_H / 2 };
}
export function districtAt(x, y) {
  const c = Math.max(0, Math.min(COLS - 1, Math.floor(x / DISTRICT_W)));
  const r = Math.max(0, Math.min(ROWS - 1, Math.floor(y / DISTRICT_H)));
  return r * COLS + c;
}
// Grid neighbours on the unfolded sheet (the base route graph).
export function gridNeighbours(id) {
  const c = districtCol(id), r = districtRow(id), out = [];
  if (c > 0) out.push(id - 1);
  if (c < COLS - 1) out.push(id + 1);
  if (r > 0) out.push(id - COLS);
  if (r < ROWS - 1) out.push(id + COLS);
  return out;
}
export function areGridNeighbours(a, b) { return gridNeighbours(a).includes(b); }
export function edgeKey(a, b) { return a < b ? a + '-' + b : b + '-' + a; }
