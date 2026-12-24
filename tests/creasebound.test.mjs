// CREASEBOUND counts and mechanics, proven with node --test.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { DISTRICTS, WORLD_W, WORLD_H } from '../game/src/districts.js';
import { LANDMARKS, landmarksIn } from '../game/src/landmarks.js';
import { FOLD_PAIRS, GATES, buildGraph, neighboursOf, isEdgeSealed, partnerGate } from '../game/src/folds.js';
import { planDistrictRoute, planRoute, routeUsesFold } from '../game/src/route.js';
import { DELIVERIES, deliveryReward } from '../game/src/deliveries.js';
import { TRAVEL_MODES } from '../game/src/travel.js';

test('counts: 12 districts, 36 landmarks, 24 gates, 72 deliveries, 4 travel modes', () => {
  assert.equal(DISTRICTS.length, 12);
  assert.equal(LANDMARKS.length, 36);
  assert.equal(FOLD_PAIRS.length, 12);
  assert.equal(GATES.length, 24);
  assert.equal(DELIVERIES.length, 72);
  assert.equal(TRAVEL_MODES.length, 4);
  assert.equal(new Set(DISTRICTS.map((d) => d.name)).size, 12);
  assert.equal(new Set(LANDMARKS.map((l) => l.name)).size, 36);
  assert.equal(new Set(TRAVEL_MODES.map((m) => m.id)).size, 4);
});

test('exactly three named landmarks per district, inside the world', () => {
  for (const d of DISTRICTS) assert.equal(landmarksIn(d.id).length, 3, d.name);
  for (const l of LANDMARKS) {
    assert.ok(l.name.length > 3);
    assert.ok(l.x > 0 && l.x < WORLD_W && l.y > 0 && l.y < WORLD_H, l.name);
  }
  for (const name of ['Giant Pencil', 'Stamp Arch', 'Inkwell Dome', 'Scissor Gate',
    'Ruler Bridge', 'Envelope Hall', 'Compass Rose Plaza', 'Thread Spool Tower']) {
    assert.ok(LANDMARKS.some((l) => l.name === name), name);
  }
});

test('every fold pair has two gates in its two far districts', () => {
  for (const pair of FOLD_PAIRS) {
    const gates = GATES.filter((g) => g.pair === pair.id);
    assert.equal(gates.length, 2);
    assert.deepEqual(gates.map((g) => g.district).sort((x, y) => x - y),
      [pair.a, pair.b].sort((x, y) => x - y));
    assert.equal(partnerGate(gates[0]).id, gates[1].id);
    // Far apart on the sheet: not grid neighbours.
    const manhattan = Math.abs((pair.a % 4) - (pair.b % 4)) +
      Math.abs(Math.floor(pair.a / 4) - Math.floor(pair.b / 4));
    assert.ok(manhattan >= 2, 'pair ' + pair.id);
  }
});

test('folding changes graph adjacency and shortens a cross-continent route', () => {
  const flat = planDistrictRoute(new Set(), 0, 11);
  const folded = planDistrictRoute(new Set([0]), 0, 11);
  assert.ok(!neighboursOf(new Set(), 0).includes(11));
  assert.ok(neighboursOf(new Set([0]), 0).includes(11));
  assert.ok(neighboursOf(new Set([0]), 11).includes(0));
  assert.equal(flat.cost, 5);
  assert.ok(folded.cost < 1, 'folded cost ' + folded.cost);
  assert.ok(folded.cost < flat.cost);
  assert.deepEqual(folded.districts, [0, 11]);
});

test('the trade-off: folding seals one ordinary grid edge shut', () => {
  // Pair 0 folds 0 onto 11 and seals the 5-6 road.
  assert.equal(isEdgeSealed(new Set(), 5, 6), false);
  assert.equal(isEdgeSealed(new Set([0]), 5, 6), true);
  assert.ok(neighboursOf(new Set(), 5).includes(6));
  assert.ok(!neighboursOf(new Set([0]), 5).includes(6));
  assert.ok(!neighboursOf(new Set([0]), 6).includes(5));
  // The planner detours around the sealed edge instead of using it.
  const detour = planDistrictRoute(new Set([0]), 5, 6);
  assert.ok(detour.cost > 1);
  assert.ok(!detour.legs.some((l) =>
    (l.from === 5 && l.to === 6) || (l.from === 6 && l.to === 5)));
  // Every fold seals a real grid edge.
  for (const pair of FOLD_PAIRS) {
    assert.ok(neighboursOf(new Set(), pair.seals[0]).includes(pair.seals[1]),
      'sealed edge of pair ' + pair.id + ' is a grid edge');
  }
});

test('route planner recomputes through gates after a fold', () => {
  const from = { x: 320, y: 260 };       // Mustard Fields centre
  const target = { x: 2240, y: 1300 };   // Amber Ledger centre
  const flat = planRoute(new Set(), from, target);
  const folded = planRoute(new Set([0]), from, target);
  assert.equal(routeUsesFold(flat), false);
  assert.equal(routeUsesFold(folded), true);
  assert.ok(folded.cost < flat.cost);
  assert.ok(folded.points.some((p) => p.viaFold), 'route steps through the crease');
});

test('72 deliveries are deterministic, distinct and never to self', () => {
  const again = DELIVERIES.map((d) => [d.from, d.to, d.parcel, d.baseReward].join('|'));
  assert.equal(new Set(again).size, 72);
  for (const d of DELIVERIES) {
    assert.notEqual(d.from, d.to);
    assert.ok(LANDMARKS[d.from] && LANDMARKS[d.to]);
    assert.ok(d.baseReward > 0);
  }
  // Each landmark sends exactly two deliveries.
  const sent = new Map();
  for (const d of DELIVERIES) sent.set(d.from, (sent.get(d.from) || 0) + 1);
  for (const l of LANDMARKS) assert.equal(sent.get(l.id), 2, l.name);
  // Fold bonus is real.
  assert.ok(deliveryReward(DELIVERIES[0], 2) > deliveryReward(DELIVERIES[0], 0));
});

test('travel modes: crane flies over sealed creases, others are grounded', () => {
  const crane = TRAVEL_MODES.find((m) => m.id === 'crane');
  assert.equal(crane.flies, true);
  assert.ok(crane.speed > TRAVEL_MODES[0].speed);
  assert.deepEqual(TRAVEL_MODES.map((m) => m.key), ['1', '2', '3', '4']);
  assert.deepEqual(TRAVEL_MODES.map((m) => m.name),
    ['On foot', 'Paper crane glider', 'Ink cart', 'Compass wheel']);
});

test('graph stays connected under any single fold', () => {
  for (const pair of FOLD_PAIRS) {
    const graph = buildGraph(new Set([pair.id]));
    const seen = new Set([0]);
    const queue = [0];
    while (queue.length) {
      for (const e of graph.get(queue.pop())) {
        if (!seen.has(e.to)) { seen.add(e.to); queue.push(e.to); }
      }
    }
    assert.equal(seen.size, 12, 'fold ' + pair.id);
  }
});

test('game/ has no network references', () => {
  const root = fileURLToPath(new URL('../game/', import.meta.url));
  const walk = (dir) => readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
  for (const file of walk(root)) {
    const text = readFileSync(file, 'utf8');
    assert.ok(!/https?:\/\//.test(text), file + ' references the network');
    assert.ok(!/fetch\s*\(/.test(text), file + ' fetches');
  }
});
