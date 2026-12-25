// 28 hand-bridges. Two giants can clasp hands only when both hold the stride
// pose that bridge was built for, so a wake can open some bridges while
// breaking others, and some wakes only close roads: either way the route
// planner must re-solve the graph after every wake.
//
// Layout: 14 ring bridges (town i to i+1) plus 14 chord bridges (i to i+2).
// Ring bridges alternate their required pose, so half stand open at the start
// and waking a giant flips its two ring bridges in opposite directions.

export function makeBridges() {
  const bridges = [];
  for (let i = 0; i < 14; i += 1) {
    const a = i;
    const b = (i + 1) % 14;
    // Even ring bridges need both standing (open at start). Odd ones need the
    // left giant mid-stride, so waking it opens this bridge and breaks the
    // previous one, which needed it standing.
    const need = i % 2 === 0 ? [1, 1] : [2, 1];
    bridges.push({ id: bridges.length, a, b, kind: 'ring', needA: need[0], needB: need[1], cost: 12 });
  }
  for (let i = 0; i < 14; i += 1) {
    const a = i;
    const b = (i + 2) % 14;
    // Chord bridges are the long clasps: both giants must lean into a stride.
    // A few need a kneel instead, rewarding a full wake cycle.
    const kneel = i % 5 === 4;
    bridges.push({
      id: bridges.length, a, b, kind: 'chord',
      needA: kneel ? 0 : 2, needB: kneel ? 0 : 2, cost: 16,
    });
  }
  return bridges;
}

export const BRIDGES = makeBridges();

export function bridgeOpen(bridge, giants) {
  return giants[bridge.a].stride === bridge.needA
    && giants[bridge.b].stride === bridge.needB;
}

export function openBridges(giants, bridges = BRIDGES) {
  return bridges.filter((b) => bridgeOpen(b, giants));
}

// Adjacency of the town graph right now: open hand-bridges (cheap, high above
// the plain) plus ground roads between chart neighbours (slow, always there).
export function buildGraph(giants, bridges = BRIDGES) {
  const adj = giants.map(() => []);
  const link = (a, b, cost, via, bridgeId = -1) => {
    adj[a].push({ to: b, cost, via, bridgeId });
    adj[b].push({ to: a, cost, via, bridgeId });
  };
  for (const b of bridges) {
    if (bridgeOpen(b, giants)) link(b.a, b.b, b.cost, 'hand-bridge', b.id);
  }
  // Ground roads only join ring neighbours: walking the plain is slow, so a
  // clasped hand-bridge always beats the road, and a chord clasp beats both.
  for (let i = 0; i < giants.length; i += 1) {
    const j = (i + 1) % giants.length;
    const dx = giants[i].mapX - giants[j].mapX;
    const dy = giants[i].mapY - giants[j].mapY;
    link(i, j, Math.round(Math.hypot(dx, dy) / 3), 'ground road');
  }
  return adj;
}
