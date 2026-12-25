// TITANSTEP logic tests: the title counts are real, waking a giant re-deals
// the hand-bridge graph with a genuine trade-off, and the route planner and
// errand book behave. Run: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeGiants, wakeGiant, townMapPos } from '../game/src/giants.js';
import { LANDMARKS, landmarksOfTown } from '../game/src/landmarks.js';
import { BRIDGES, bridgeOpen, openBridges, buildGraph } from '../game/src/bridges.js';
import { planRoute } from '../game/src/route.js';
import { ERRANDS } from '../game/src/errands.js';
import { TRAVEL, canUse } from '../game/src/travel.js';

test('title counts are real: 14 towns, 42 landmarks, 28 bridges, 84 errands, 4 travel ways', () => {
  const giants = makeGiants();
  assert.equal(giants.length, 14);
  assert.equal(new Set(giants.map((g) => g.town)).size, 14);
  assert.equal(LANDMARKS.length, 42);
  assert.equal(new Set(LANDMARKS.map((l) => l.name)).size, 42);
  for (let town = 0; town < 14; town += 1) assert.equal(landmarksOfTown(town).length, 3);
  assert.equal(BRIDGES.length, 28);
  assert.equal(ERRANDS.length, 84);
  assert.equal(TRAVEL.length, 4);
});

test('every errand is unique, crosses towns, and never delivers to itself', () => {
  const pairs = new Set(ERRANDS.map((e) => `${e.fromId}>${e.toId}`));
  assert.equal(pairs.size, 84);
  for (const e of ERRANDS) {
    assert.notEqual(e.fromId, e.toId);
    assert.notEqual(e.fromTown, e.toTown);
    assert.ok(e.reward > 0 && e.bridgeBonus > 0);
  }
  // Each landmark sends exactly two errands.
  for (let id = 0; id < 42; id += 1) {
    assert.equal(ERRANDS.filter((e) => e.fromId === id).length, 2);
  }
});

test('half the ring hand-bridges stand clasped at the start', () => {
  const giants = makeGiants();
  const open = openBridges(giants);
  assert.equal(open.length, 7);
  assert.ok(open.every((b) => b.kind === 'ring'));
});

test('waking Ossuma opens its east bridge, breaks its west bridge, and shortens the route east', () => {
  const giants = makeGiants();
  const west = BRIDGES[0]; // Kettlebrow - Mossgate, needs both standing
  const east = BRIDGES[1]; // Mossgate - Fenwick, needs Ossuma mid-stride
  assert.ok(bridgeOpen(west, giants));
  assert.ok(!bridgeOpen(east, giants));
  const before = planRoute(giants, 1, 2);
  wakeGiant(giants, 1);
  assert.equal(giants[1].stride, 2);
  assert.ok(!bridgeOpen(west, giants), 'trade-off: west bridge breaks');
  assert.ok(bridgeOpen(east, giants), 'east bridge clasps');
  const after = planRoute(giants, 1, 2);
  assert.ok(after.cost < before.cost, `route shortens ${before.cost} -> ${after.cost}`);
  assert.equal(after.bridgeLegs, 1);
});

test('every wake from the starting poses changes the bridge graph', () => {
  for (let id = 0; id < 14; id += 1) {
    const giants = makeGiants();
    const before = new Set(openBridges(giants).map((b) => b.id));
    wakeGiant(giants, id);
    const after = new Set(openBridges(giants).map((b) => b.id));
    const opened = [...after].filter((b) => !before.has(b));
    const broken = [...before].filter((b) => !after.has(b));
    assert.ok(opened.length + broken.length > 0, `waking giant ${id} changes the graph`);
  }
});

test('a kneeling pair clasps its chord bridge and the towns ride to new chart poses', () => {
  const giants = makeGiants();
  const chord = BRIDGES[18]; // Umbrath - Morvain, needs both kneeling
  assert.equal(chord.a, 4);
  assert.equal(chord.b, 6);
  assert.ok(!bridgeOpen(chord, giants));
  const posBefore = townMapPos(giants[4]);
  giants[4].stride = 0;
  giants[6].stride = 0;
  assert.ok(bridgeOpen(chord, giants));
  const posAfter = townMapPos(giants[4]);
  assert.notDeepEqual(posAfter, posBefore);
  const route = planRoute(giants, 4, 6);
  assert.deepEqual(route.towns, [4, 6]);
  assert.equal(route.bridgeLegs, 1);
});

test('route planner always finds a road and prefers clasped bridges', () => {
  const giants = makeGiants();
  for (let a = 0; a < 14; a += 1) {
    for (let b = 0; b < 14; b += 1) {
      if (a === b) continue;
      const route = planRoute(giants, a, b);
      assert.ok(route, `route ${a} -> ${b} exists`);
      assert.equal(route.towns[0], a);
      assert.equal(route.towns[route.towns.length - 1], b);
      assert.equal(route.legs.length, route.towns.length - 1);
      assert.equal(route.cost, route.legs.reduce((sum, leg) => sum + leg.cost, 0));
    }
  }
  const east = planRoute(giants, 0, 2);
  assert.deepEqual(east.towns, [0, 1, 2]);
  assert.equal(east.bridgeLegs, 1);
});

test('graph adjacency matches the clasped bridges plus ring roads', () => {
  const giants = makeGiants();
  const adj = buildGraph(giants);
  const bridgeEdges = adj.flat().filter((e) => e.via === 'hand-bridge').length;
  assert.equal(bridgeEdges, openBridges(giants).length * 2);
  const roadEdges = adj.flat().filter((e) => e.via === 'ground road').length;
  assert.equal(roadEdges, 28);
});

test('travel rules: cart needs a bridge, glider needs height, foot and balloon go anywhere', () => {
  assert.ok(canUse('foot', { zone: 'ground', height: 0 }));
  assert.ok(canUse('balloon', { zone: 'ground', height: 0 }));
  assert.ok(!canUse('cart', { zone: 'ground', height: 0 }));
  assert.ok(canUse('cart', { zone: 'bridge', height: 320 }));
  assert.ok(!canUse('glider', { zone: 'ground', height: 0 }));
  assert.ok(canUse('glider', { zone: 'shoulder', height: 480 }));
});
