// Dijkstra route planner over the town graph. Recomputed whenever a giant is
// woken, because waking re-deals which hand-bridges stand open.
import { buildGraph } from './bridges.js';

export function planRoute(giants, fromTown, toTown, bridges) {
  const adj = buildGraph(giants, bridges);
  const dist = new Array(giants.length).fill(Infinity);
  const prev = new Array(giants.length).fill(null);
  const done = new Array(giants.length).fill(false);
  dist[fromTown] = 0;
  for (;;) {
    let u = -1;
    let best = Infinity;
    for (let i = 0; i < giants.length; i += 1) {
      if (!done[i] && dist[i] < best) { best = dist[i]; u = i; }
    }
    if (u === -1 || u === toTown) break;
    done[u] = true;
    for (const edge of adj[u]) {
      const nd = dist[u] + edge.cost;
      if (nd < dist[edge.to]) {
        dist[edge.to] = nd;
        prev[edge.to] = { from: u, via: edge.via, bridgeId: edge.bridgeId, cost: edge.cost };
      }
    }
  }
  if (!Number.isFinite(dist[toTown])) return null;
  const towns = [toTown];
  const legs = [];
  let cur = toTown;
  while (cur !== fromTown) {
    const p = prev[cur];
    legs.unshift({ from: p.from, to: cur, via: p.via, bridgeId: p.bridgeId, cost: p.cost });
    cur = p.from;
    towns.unshift(cur);
  }
  return {
    towns,
    legs,
    cost: dist[toTown],
    bridgeLegs: legs.filter((l) => l.via === 'hand-bridge').length,
  };
}
