// Deterministic screenshot setups (?shot=cover|map|vehicle|beacon): fixed
// seed, fixed time of day, prepared beacons, routes and errands, so each
// screenshot proves a different part of the game at a glance.

import { LANDMARKS } from './landmarks.js';
import { findRoute } from './pathfind.js';
import { setRoute } from './player.js';
import { raiseSunkenRoad } from './world.js';

function lightBeacon(state, id, raising = null) {
  state.lit.add(id);
  raiseSunkenRoad(state.world, id);
  if (raising !== null) state.raiseAnim.set(id, raising);
}

function foamAlongRoad(state, beaconId, count = 46) {
  const line = state.world.sunkenTiles[beaconId] || [];
  for (let i = 0; i < count; i++) {
    const tile = line[i % line.length];
    state.particles.push({
      x: tile.x + 0.5 + Math.sin(i * 2.7) * 0.45,
      y: tile.y + 0.5 + Math.cos(i * 1.9) * 0.45,
      h: 0.35 + (i % 5) * 0.09,
      life: 2.6,
      maxLife: 2.6,
      size: 3.4 + (i % 4),
      colour: i % 3 ? '#ffffff' : '#bfe8f5',
    });
  }
}

function activateErrandTo(state, landmarkId, doneBefore = 5, purse = { coins: 38, stamps: 6 }) {
  let marked = 0;
  for (const errand of state.errands) {
    if (marked < doneBefore && errand.toId !== landmarkId) {
      errand.done = true;
      marked++;
    }
  }
  // The purse must show the finished errands as paid: marking them done
  // without paying froze every screenshot at the starting 24 coins / 0
  // stamps. Each shot stages a purse that grows with its done count, and
  // the beacon shot's purse already includes its +14 coins / +2 stamps
  // completion banner.
  state.player.coins = purse.coins;
  state.player.stamps = purse.stamps;
  const active = state.errands.find((e) => e.toId === landmarkId && !e.done)
    || state.errands.find((e) => !e.done);
  state.errand = active;
  return active;
}

function routeTo(state, x, y, mode = 'foot') {
  const route = findRoute(state.world, state.player, { x, y }, mode);
  if (route) setRoute(state.player, route);
  return route;
}

function discoverNear(state, ids) {
  for (const id of ids) state.player.discovered.add(id);
}

export function applyShot(state, name) {
  state.shotMode = name;
  state.cameraLock = true;
  state.weather = 'clear';
  state.weatherLabel = 'Clear skies';
  state.overlay = null;
  state.paused = false;

  if (name === 'cover') {
    // Morning on Bellflower Lake: both meadow roads raised, the courier and
    // bicycle in the foreground, route dashed across the water to the
    // Giant Storytree, toast naming the mechanic.
    state.dayT = 0.10;
    lightBeacon(state, 8);
    lightBeacon(state, 9, 0.88);
    foamAlongRoad(state, 9);
    state.player.x = 69.5;
    state.player.y = 98.5;
    state.player.facing = -Math.PI / 2;
    state.player.walkPhase = 0.7;
    // Camera framed so the Giant Storytree itself (not just its label)
    // stands clear of the minimap/progress panels on the right, and the
    // Storytree Beacon's flame and SUNKEN ROAD RISING pill sit below the
    // toast instead of underneath it.
    state.camera = { x: 72.5, y: 82.15, zoom: 0.78 };
    state.districtName = 'Bellflower Meadow';
    state.travelHint = 'Shift to run · F mounts a vehicle';
    activateErrandTo(state, 14, 5, { coins: 38, stamps: 6 });
    discoverNear(state, [12, 13, 14, 21]);
    routeTo(state, LANDMARKS[14].x + 0.5, LANDMARKS[14].y + 0.5);
    state.npcs[8].x = 65.5; state.npcs[8].y = 95.5;
    state.npcs[9].x = 76.5; state.npcs[9].y = 96.5;
    state.toast = { text: '🔥 Storytree Beacon relit — a sunken road rises from the lake!', until: state.time + 999 };
    return true;
  }

  if (name === 'map') {
    state.dayT = 0.11;
    for (const id of [8, 4, 16]) lightBeacon(state, id);
    state.player.x = 69.5;
    state.player.y = 98.5;
    state.player.facing = -Math.PI / 2;
    state.camera = { x: 70, y: 88, zoom: 0.78 };
    activateErrandTo(state, 14, 5, { coins: 38, stamps: 6 });
    discoverNear(state, [12, 13, 14, 21, 4, 24]);
    routeTo(state, LANDMARKS[14].x + 0.5, LANDMARKS[14].y + 0.5);
    state.districtName = 'Bellflower Meadow';
    state.overlay = 'map';
    return true;
  }

  if (name === 'vehicle') {
    // Sailing the harbour bay toward the lighthouse.
    state.dayT = 0.26;
    state.player.x = 68.5;
    state.player.y = 130.5;
    state.player.facing = -Math.PI / 2;
    state.player.mode = 'boat';
    const boat = state.vehicles.find((v) => v.kind === 'boat');
    boat.ridden = true;
    boat.x = state.player.x;
    boat.y = state.player.y;
    state.player.vehicleId = boat.id;
    // Framed down and right so the lighthouse peak clears the compass
    // and the Tidegate Beacon label sits fully inside the left edge.
    state.camera = { x: 63.85, y: 120.06, zoom: 0.85 };
    state.districtName = 'Gullwing Harbor';
    state.travelHint = 'Water only · F steps ashore';
    activateErrandTo(state, 21, 8, { coins: 55, stamps: 10 });
    discoverNear(state, [21, 22, 23, 12, 13, 14]);
    routeTo(state, 63.5, 126.5, 'boat');
    for (let i = 0; i < 30; i++) {
      state.particles.push({
        x: state.player.x + Math.sin(i * 2.1) * 0.8,
        y: state.player.y + 0.6 + i * 0.14,
        h: 0.05,
        life: 2.4,
        maxLife: 2.4,
        size: 3 + (i % 4),
        colour: '#ffffff',
      });
    }
    return true;
  }

  if (name === 'beacon') {
    // Dusk at the Ember Dunes oasis: a beacon just relit, its road rising,
    // an errand just completed.
    state.dayT = 0.52;
    lightBeacon(state, 8);
    lightBeacon(state, 16, 0.55);
    foamAlongRoad(state, 16, 54);
    state.player.x = 116.5;
    state.player.y = 112.5;
    state.player.facing = 0.3;
    state.player.walkPhase = 0.4;
    // Framed left and down so the Sailcart Depot label ends before the
    // completion banner starts and the Oasis Beacon label clears the
    // banner's bottom edge, instead of sliding underneath it.
    state.camera = { x: 119.73, y: 105.89, zoom: 0.8 };
    state.districtName = 'Ember Dunes';
    state.travelHint = 'Shift to run · F mounts a vehicle';
    activateErrandTo(state, 25, 11, { coins: 78, stamps: 15 });
    discoverNear(state, [24, 25, 26, 12, 13, 14, 21]);
    routeTo(state, LANDMARKS[25].x + 0.5, LANDMARKS[25].y + 0.5);
    state.banner = {
      title: '✉ ERRAND COMPLETE  +14 coins · +2 stamps',
      body: 'Oasis Beacon relit — the sunken road to Mirage Well is rising!',
      until: state.time + 999,
    };
    return true;
  }

  return false;
}
