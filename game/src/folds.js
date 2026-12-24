// The crease system: 12 fold pairs, each with two crease gates (24 gates).
// Folding a pair makes its two far districts touch: the route graph gains a
// short fold edge, and as the trade-off one ordinary grid edge is sealed shut
// (drawn as a red stitched wall and blocked for ground travel). Unfolding
// restores the sheet. This graph change is the heart of CREASEBOUND.
import { districtCenter, districtOrigin, gridNeighbours, edgeKey, DISTRICT_W, DISTRICT_H } from './districts.js';

// [districtA, districtB, sealedEdgeA, sealedEdgeB]
export const FOLD_PAIRS = [
  { a: 0, b: 11, seals: [5, 6] },
  { a: 3, b: 8, seals: [6, 7] },
  { a: 1, b: 10, seals: [4, 5] },
  { a: 2, b: 9, seals: [9, 10] },
  { a: 0, b: 7, seals: [2, 6] },
  { a: 3, b: 4, seals: [1, 5] },
  { a: 4, b: 11, seals: [10, 11] },
  { a: 7, b: 8, seals: [8, 9] },
  { a: 1, b: 8, seals: [0, 4] },
  { a: 2, b: 8, seals: [3, 7] },
  { a: 5, b: 10, seals: [0, 1] },
  { a: 6, b: 9, seals: [2, 3] },
].map((p, i) => ({ id: i, ...p }));

function gateSpot(district, toward) {
  const c = districtCenter(district);
  const t = districtCenter(toward);
  const dx = t.x - c.x, dy = t.y - c.y;
  const len = Math.hypot(dx, dy) || 1;
  const o = districtOrigin(district);
  const x = Math.max(o.x + 86, Math.min(o.x + DISTRICT_W - 86, c.x + (dx / len) * 235));
  const y = Math.max(o.y + 82, Math.min(o.y + DISTRICT_H - 82, c.y + (dy / len) * 185));
  return { x, y };
}

// 24 crease gates: one in each district of every fold pair.
export const GATES = FOLD_PAIRS.flatMap((pair) => [
  { id: pair.id * 2, pair: pair.id, district: pair.a, partner: pair.b, ...gateSpot(pair.a, pair.b) },
  { id: pair.id * 2 + 1, pair: pair.id, district: pair.b, partner: pair.a, ...gateSpot(pair.b, pair.a) },
]);

export function partnerGate(gate) {
  return GATES.find((g) => g.pair === gate.pair && g.id !== gate.id);
}

// folded: Set of pair ids currently folded.
export function sealedEdges(folded) {
  const out = new Set();
  for (const id of folded) {
    const p = FOLD_PAIRS[id];
    out.add(edgeKey(p.seals[0], p.seals[1]));
  }
  return out;
}
export function isEdgeSealed(folded, a, b) {
  return sealedEdges(folded).has(edgeKey(a, b));
}

// Adjacency of the district route graph given the folded pairs.
// Fold edges cost 0.35 (the districts touch); grid edges cost their centre
// distance in district units; sealed grid edges are gone entirely.
export function buildGraph(folded) {
  const sealed = sealedEdges(folded);
  const graph = new Map();
  for (let d = 0; d < 12; d++) {
    const edges = [];
    for (const n of gridNeighbours(d)) {
      if (!sealed.has(edgeKey(d, n))) edges.push({ to: n, cost: 1, kind: 'sheet' });
    }
    graph.set(d, edges);
  }
  for (const id of folded) {
    const p = FOLD_PAIRS[id];
    graph.get(p.a).push({ to: p.b, cost: 0.35, kind: 'fold', pair: id });
    graph.get(p.b).push({ to: p.a, cost: 0.35, kind: 'fold', pair: id });
  }
  return graph;
}
export function neighboursOf(folded, district) {
  return buildGraph(folded).get(district).map((e) => e.to);
}
