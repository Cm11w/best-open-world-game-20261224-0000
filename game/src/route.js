// Route planner: Dijkstra over the district graph. Because folds rewrite the
// graph, the planner recomputes after every fold — a folded pair turns a
// cross-continent trek into a step through touching districts, while the
// sealed trade-off edge forces detours elsewhere.
import { buildGraph, GATES } from './folds.js';
import { districtAt, districtCenter } from './districts.js';

export function planDistrictRoute(folded, fromDistrict, toDistrict) {
  const graph = buildGraph(folded);
  const dist = new Map([[fromDistrict, 0]]);
  const prev = new Map();
  const queue = [fromDistrict];
  const done = new Set();
  while (queue.length) {
    queue.sort((a, b) => (dist.get(a) ?? 1e9) - (dist.get(b) ?? 1e9));
    const cur = queue.shift();
    if (done.has(cur)) continue;
    done.add(cur);
    if (cur === toDistrict) break;
    for (const edge of graph.get(cur)) {
      const nd = dist.get(cur) + edge.cost;
      if (nd < (dist.get(edge.to) ?? 1e9)) {
        dist.set(edge.to, nd);
        prev.set(edge.to, { from: cur, kind: edge.kind, pair: edge.pair });
        queue.push(edge.to);
      }
    }
  }
  if (!dist.has(toDistrict)) return null;
  const districts = [toDistrict];
  const legs = [];
  let cur = toDistrict;
  while (cur !== fromDistrict) {
    const p = prev.get(cur);
    legs.unshift({ from: p.from, to: cur, kind: p.kind, pair: p.pair });
    cur = p.from;
    districts.unshift(cur);
  }
  return { districts, legs, cost: dist.get(toDistrict) };
}

// World-space waypoints from a point to a target point, threading district
// centres and, on fold legs, the two crease gates that touch.
export function planRoute(folded, from, target) {
  const fromD = districtAt(from.x, from.y);
  const toD = districtAt(target.x, target.y);
  const plan = planDistrictRoute(folded, fromD, toD);
  if (!plan) return { points: [{ ...target }], cost: Infinity, legs: [], districts: [fromD] };
  const points = [];
  for (const leg of plan.legs) {
    if (leg.kind === 'fold') {
      const gateHere = GATES.find((g) => g.pair === leg.pair && g.district === leg.from);
      const gateThere = GATES.find((g) => g.pair === leg.pair && g.district === leg.to);
      points.push({ x: gateHere.x, y: gateHere.y, gate: gateHere.id });
      points.push({ x: gateThere.x, y: gateThere.y, gate: gateThere.id, viaFold: true });
    } else {
      points.push(districtCenter(leg.to));
    }
  }
  points.push({ x: target.x, y: target.y });
  return { points, cost: plan.cost, legs: plan.legs, districts: plan.districts };
}

export function routeUsesFold(route) {
  return route.legs.some((l) => l.kind === 'fold');
}
