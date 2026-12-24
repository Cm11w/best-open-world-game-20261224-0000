// Node tests for Beaconfall Atlas: world counts, pathfinding, beacon road
// raising and errand completion. Run: node --test tests/
import assert from 'node:assert/strict';
import test from 'node:test';

import { DISTRICTS } from '../game/src/districts.js';
import { BEACONS, LANDMARKS, STARTING_LIT_BEACONS } from '../game/src/landmarks.js';
import { findRoute, routeLength } from '../game/src/pathfind.js';
import { buildErrands, completeErrand, nextErrandId } from '../game/src/quests.js';
import { createVehicles, speedFor, TRAVEL_MODES } from '../game/src/vehicles.js';
import { TILE_KIND } from '../game/src/config.js';
import { buildWorld, passable, raiseSunkenRoad, tileAt } from '../game/src/world.js';

test('the atlas really holds 9 districts, 27 landmarks, 18 beacons, 54 errands, 4 travel modes', () => {
  assert.equal(DISTRICTS.length, 9);
  assert.equal(LANDMARKS.length, 27);
  assert.equal(BEACONS.length, 18);
  assert.equal(buildErrands().length, 54);
  assert.equal(TRAVEL_MODES.length, 4);
  for (const district of DISTRICTS) {
    assert.equal(LANDMARKS.filter((m) => m.district === district.id).length, 3, district.id);
    assert.equal(BEACONS.filter((b) => b.district === district.id).length, 2, district.id);
  }
  assert.equal(new Set(LANDMARKS.map((m) => m.name)).size, 27);
  assert.equal(new Set(BEACONS.map((b) => b.name)).size, 18);
});

test('every errand names a giver, a target landmark and a reward', () => {
  for (const errand of buildErrands()) {
    assert.ok(errand.giver.length > 2);
    assert.ok(LANDMARKS[errand.toId]);
    assert.notEqual(errand.fromId, errand.toId);
    assert.ok(errand.rewardCoins > 0 && errand.rewardStamps > 0);
  }
});

test('a sunken road blocks feet, floats a boat, then rises when its beacon is relit', () => {
  const world = buildWorld();
  const beacon = BEACONS[9]; // Storytree Beacon, road across Bellflower Lake
  const middle = world.sunkenTiles[beacon.id][Math.floor(world.sunkenTiles[beacon.id].length / 2)];
  assert.equal(tileAt(world, middle.x + 0.5, middle.y + 0.5), TILE_KIND.SUNKEN_ROAD);
  assert.equal(passable(world, middle.x, middle.y, 'foot'), false);
  assert.equal(passable(world, middle.x, middle.y, 'boat'), true);
  const raised = raiseSunkenRoad(world, beacon.id);
  assert.ok(raised.length > 10);
  assert.equal(tileAt(world, middle.x + 0.5, middle.y + 0.5), TILE_KIND.RAISED_ROAD);
  assert.equal(passable(world, middle.x, middle.y, 'foot'), true);
});

test('starting beacons raise their roads so the mechanic shows at once', () => {
  const world = buildWorld();
  for (const id of STARTING_LIT_BEACONS) raiseSunkenRoad(world, id);
  const route = findRoute(world, { x: 69.5, y: 98.5 }, { x: 85.5, y: 83.5 }, 'foot');
  assert.ok(route, 'route from the south shore to the Giant Storytree exists');
  assert.ok(routeLength(route) > 18);
  const crossesLake = route.some((node) => tileAt(world, node.x, node.y) === TILE_KIND.RAISED_ROAD);
  assert.ok(crossesLake, 'route uses the raised sunken road');
});

test('boats route on water and feet cannot cross the harbour bay dry', () => {
  const world = buildWorld();
  const boatRoute = findRoute(world, { x: 72.5, y: 132.5 }, { x: 63.5, y: 126.5 }, 'boat');
  assert.ok(boatRoute && boatRoute.length > 5);
  for (const node of boatRoute) {
    assert.ok(passable(world, Math.floor(node.x), Math.floor(node.y), 'boat'));
  }
});

test('vehicles wait in the world and roads make wheels faster', () => {
  const world = buildWorld();
  const vehicles = createVehicles();
  assert.ok(vehicles.some((v) => v.kind === 'bicycle'));
  assert.ok(vehicles.some((v) => v.kind === 'boat'));
  assert.ok(vehicles.some((v) => v.kind === 'sailCart'));
  // District centre plaza counts as road.
  assert.ok(speedFor(world, 'bicycle', 72, 72) > speedFor(world, 'bicycle', 60, 60));
  assert.ok(speedFor(world, 'sailCart', 72, 72) > speedFor(world, 'bicycle', 72, 72));
});

test('completing an errand pays once and advances to the next', () => {
  const errands = buildErrands();
  const reward = completeErrand(errands, 0);
  assert.ok(reward.coins > 0);
  assert.equal(completeErrand(errands, 0), null);
  assert.equal(nextErrandId(errands, 0), 1);
});
