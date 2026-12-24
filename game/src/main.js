// Beaconfall Atlas — every beacon you relight raises a sunken road:
// 9 districts, 27 landmarks, 18 beacons, 54 errands, 4 ways to travel.
// This file glues the modules together: state, the game loop, movement and
// collision, interactions (relight, deliver, mount), saving and rendering.

import { SAVE_KEY, TILE_KIND, VIEW, clamp, formatDistance } from './config.js';
import { districtAt } from './districts.js';
import { createInput } from './input.js';
import { BEACONS, LANDMARKS, STARTING_LIT_BEACONS } from './landmarks.js';
import { createAnimals, createNpcs, updateAnimals, updateNpcs } from './npcs.js';
import { findRoute, nearestPassable, routeLength } from './pathfind.js';
import { createPlayer, footSpeed, routeVelocity, setRoute, updateStamina } from './player.js';
import { buildErrands, completeErrand, nextErrandId } from './quests.js';
import { drawDarkness, drawEntities } from './render-sprites.js';
import { drawParticles, drawRoute, drawSky, drawTerrain, drawWeather, unproject } from './render-terrain.js';
import { coinsLabel, drawHud, drawTitleStrip, stampsLabel } from './hud.js';
import { drawFullMap, drawJournal, mapClickToWorld } from './map.js';
import { createAudio } from './audio.js';
import { applyShot } from './shots.js';
import { createVehicles, modeLabel, nearestVehicle, speedFor } from './vehicles.js';
import { buildWorld, isRoadKind, passable, raiseSunkenRoad, tileAt } from './world.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const audio = createAudio();
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed')) || 20261224;
const shotName = params.get('shot');

const state = {
  world: buildWorld(seed),
  player: createPlayer(),
  vehicles: createVehicles(),
  npcs: createNpcs(),
  animals: createAnimals(),
  errands: buildErrands(),
  errand: null,
  lit: new Set(),
  raiseAnim: new Map(),
  particles: [],
  camera: { x: 69.5, y: 94, zoom: 0.92 },
  cameraLock: false,
  shotMode: null,
  time: 0,
  dayT: 0.10,
  weather: 'clear',
  weatherLabel: 'Clear skies',
  weatherTimer: 75,
  overlay: null,
  paused: false,
  toast: null,
  banner: null,
  prompt: null,
  travelHint: 'Shift to run',
  districtName: 'Bellflower Meadow',
  stepTimer: 0,
};
state.errand = state.errands[0];
for (const id of STARTING_LIT_BEACONS) {
  state.lit.add(id);
  raiseSunkenRoad(state.world, id);
}
state.player.discovered.add(14);

if (shotName) applyShot(state, shotName);
else loadSave();

function toast(text, seconds = 4.2, colour = '#ffe45e') {
  state.toast = { text, until: state.time + seconds, colour };
}

function banner(title, body, seconds = 5) {
  state.banner = { title, body, until: state.time + seconds };
}

function saveGame() {
  if (state.shotMode) return;
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify({
      lit: [...state.lit],
      done: state.errands.filter((e) => e.done).map((e) => e.id),
      active: state.errand ? state.errand.id : -1,
      coins: state.player.coins,
      stamps: state.player.stamps,
      discovered: [...state.player.discovered],
      x: state.player.x,
      y: state.player.y,
    }));
  } catch {
    // Hosting may block storage; the game plays on without saving.
  }
}

function loadSave() {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const save = JSON.parse(raw);
    for (const id of save.lit || []) {
      if (BEACONS[id] && !state.lit.has(id)) {
        state.lit.add(id);
        raiseSunkenRoad(state.world, id);
      }
    }
    for (const id of save.done || []) if (state.errands[id]) state.errands[id].done = true;
    const active = save.active >= 0 && state.errands[save.active] && !state.errands[save.active].done
      ? save.active
      : nextErrandId(state.errands);
    state.errand = active >= 0 ? state.errands[active] : null;
    state.player.coins = save.coins ?? state.player.coins;
    state.player.stamps = save.stamps ?? 0;
    for (const id of save.discovered || []) state.player.discovered.add(id);
    if (Number.isFinite(save.x) && passable(state.world, Math.floor(save.x), Math.floor(save.y), 'foot')) {
      state.player.x = save.x;
      state.player.y = save.y;
      state.camera.x = save.x;
      state.camera.y = save.y - 4;
    }
  } catch {
    // A blocked or corrupt save never stops the game.
  }
}

const input = createInput(canvas, {
  onFirstInput() {
    audio.unlock();
    if (state.cameraLock && !state.shotMode) state.cameraLock = false;
  },
  onZoom(factor) {
    state.camera.zoom = clamp(state.camera.zoom * factor, 0.55, 1.7);
  },
  onKey(key) {
    if (state.shotMode) state.cameraLock = false;
    if (key === 'm') state.overlay = state.overlay === 'map' ? null : 'map';
    else if (key === 'tab') state.overlay = state.overlay === 'journal' ? null : 'journal';
    else if (key === 'escape') {
      if (state.overlay) state.overlay = null;
      else state.paused = false;
    } else if (key === 'p') state.paused = !state.paused;
    else if (key === 'e') interact();
    else if (key === 'f') toggleVehicle();
    else if (key === 'b' && state.player.mode === 'bicycle') audio.bell();
  },
  onClick(screenX, screenY, button) {
    if (button !== 0) return;
    if (state.overlay === 'map') {
      const target = mapClickToWorld(state, screenX, screenY);
      if (target) {
        setRouteTo(target.x, target.y);
        state.overlay = null;
      }
      return;
    }
    if (state.overlay) {
      state.overlay = null;
      return;
    }
    if (screenY < 62 || screenY > VIEW.height - 56) return;
    const worldPoint = unproject(state, screenX, screenY);
    // Clicking a landmark or beacon targets it exactly.
    let target = worldPoint;
    for (const mark of LANDMARKS) {
      if (Math.hypot(mark.x + 0.5 - worldPoint.x, mark.y + 0.5 - worldPoint.y) < 2.4) {
        target = { x: mark.x + 0.5, y: mark.y + 0.5 };
      }
    }
    for (const beacon of BEACONS) {
      if (Math.hypot(beacon.x + 0.5 - worldPoint.x, beacon.y + 0.5 - worldPoint.y) < 2.2) {
        target = { x: beacon.x + 0.5, y: beacon.y + 0.5 };
      }
    }
    setRouteTo(target.x, target.y);
  },
});

function setRouteTo(x, y) {
  const mode = state.player.mode === 'boat' ? 'boat' : 'foot';
  const route = findRoute(state.world, state.player, { x, y }, mode);
  if (!route) {
    audio.denied();
    toast(mode === 'boat'
      ? '⛵ No water route there — step ashore with F near land'
      : '🌊 No dry route — relight a beacon to raise its sunken road, or take a boat', 5, '#ffb3a3');
    return;
  }
  setRoute(state.player, route);
  audio.routeSet();
  toast(`🧭 Route set · ${formatDistance(routeLength(route))} by ${modeLabel(state.player.mode).toLowerCase()}`, 3);
}

function nearestBeacon(maxDistance = 2.6) {
  let best = null;
  let bestDistance = maxDistance;
  for (const beacon of BEACONS) {
    const d = Math.hypot(beacon.x + 0.5 - state.player.x, beacon.y + 0.5 - state.player.y);
    if (d < bestDistance) {
      best = beacon;
      bestDistance = d;
    }
  }
  return best;
}

function nearestLandmark(maxDistance = 3.2) {
  let best = null;
  let bestDistance = maxDistance;
  for (const mark of LANDMARKS) {
    const d = Math.hypot(mark.x + 0.5 - state.player.x, mark.y + 0.5 - state.player.y);
    if (d < bestDistance) {
      best = mark;
      bestDistance = d;
    }
  }
  return best;
}

function interact() {
  const beacon = nearestBeacon();
  if (beacon && !state.lit.has(beacon.id)) {
    relightBeacon(beacon);
    return;
  }
  const errand = state.errand;
  if (errand && Math.hypot(errand.targetX - state.player.x, errand.targetY - state.player.y) < 3.4) {
    const reward = completeErrand(state.errands, errand.id);
    if (reward) {
      state.player.coins += reward.coins;
      state.player.stamps += reward.stamps;
      state.player.discovered.add(errand.toId);
      audio.errandDone();
      const nextId = nextErrandId(state.errands, errand.id);
      state.errand = nextId >= 0 ? state.errands[nextId] : null;
      banner(`✉ ERRAND COMPLETE  +${coinsLabel(reward.coins)} · +${stampsLabel(reward.stamps)}`,
        state.errand ? `Next: ${state.errand.title}` : 'All 54 errands complete — the atlas is whole!');
      saveGame();
      return;
    }
  }
  const mark = nearestLandmark();
  if (mark) {
    if (!state.player.discovered.has(mark.id)) {
      state.player.discovered.add(mark.id);
      audio.discover();
      toast(`◆ Discovered ${mark.name} · ${mark.districtName} (${state.player.discovered.size}/27)`, 4.5);
      saveGame();
    } else {
      toast(`◆ ${mark.name} · ${mark.districtName}`, 3);
    }
    return;
  }
  const npc = state.npcs.find((n) => Math.hypot(n.x - state.player.x, n.y - state.player.y) < 2.6);
  if (npc) {
    const lines = [
      'Relight a beacon and watch its road rise out of the water!',
      'Bicycles fly on roads. Sail-carts fly even faster.',
      'The boat crosses lakes no road can — until a beacon raises one.',
      'Press M for the atlas. The yellow roads are the raised ones.',
    ];
    toast(`💬 ${npc.name}: “${lines[Math.floor(state.time / 7) % lines.length]}”`, 4.5, '#c8f0e8');
    return;
  }
  if (beacon && state.lit.has(beacon.id)) {
    toast(`🔥 ${beacon.name} burns bright — its sunken road is raised`, 3.4, '#ffd28a');
  }
}

function relightBeacon(beacon) {
  state.lit.add(beacon.id);
  const line = raiseSunkenRoad(state.world, beacon.id);
  state.raiseAnim.set(beacon.id, 0);
  audio.beaconChord();
  for (let i = 0; i < 70; i++) {
    const tile = line[i % line.length];
    state.particles.push({
      x: tile.x + 0.5 + Math.sin(i * 2.7) * 0.5,
      y: tile.y + 0.5 + Math.cos(i * 1.9) * 0.5,
      h: 0.3 + (i % 6) * 0.12,
      life: 2.8,
      maxLife: 2.8,
      size: 3.4 + (i % 4),
      colour: i % 3 ? '#ffffff' : '#ffd98a',
    });
  }
  banner(`🔥 ${beacon.name.toUpperCase()} RELIT  (${state.lit.size}/18)`,
    'Its sunken road is rising from the water — a new dry crossing!');
  saveGame();
}

function toggleVehicle() {
  const player = state.player;
  if (player.mode !== 'foot') {
    const vehicle = state.vehicles.find((v) => v.id === player.vehicleId);
    if (player.mode === 'boat') {
      const shore = nearestPassable(state.world, player.x, player.y, 'foot', 3);
      if (!shore || Math.hypot(shore.x + 0.5 - player.x, shore.y + 0.5 - player.y) > 2.6) {
        audio.denied();
        toast('⛵ Sail closer to shore before stepping off', 3.4, '#ffb3a3');
        return;
      }
      if (vehicle) {
        vehicle.x = player.x;
        vehicle.y = player.y;
        vehicle.ridden = false;
      }
      player.x = shore.x + 0.5;
      player.y = shore.y + 0.5;
    } else if (vehicle) {
      vehicle.x = player.x;
      vehicle.y = player.y;
      vehicle.facing = player.facing;
      vehicle.ridden = false;
      const side = nearestPassable(state.world, player.x + 1, player.y + 1, 'foot', 3);
      if (side) {
        player.x = side.x + 0.5;
        player.y = side.y + 0.5;
      }
    }
    player.mode = 'foot';
    player.vehicleId = null;
    player.route = null;
    audio.mount();
    toast('👣 On foot again', 2.4);
    return;
  }
  const vehicle = nearestVehicle(state.vehicles, player.x, player.y);
  if (!vehicle) {
    toast('No vehicle nearby — bicycles, boats and sail-carts wait at shores and depots', 3.6, '#ffb3a3');
    return;
  }
  vehicle.ridden = true;
  player.mode = vehicle.kind;
  player.vehicleId = vehicle.id;
  player.x = vehicle.x;
  player.y = vehicle.y;
  player.facing = vehicle.facing;
  player.route = null;
  audio.mount();
  const hints = {
    bicycle: '🚲 Bicycle — fast on roads, ring the bell with B',
    boat: '⛵ Boat — water only, F steps ashore',
    sailCart: '🛒 Sail-cart — fastest on roads and open flats',
  };
  toast(hints[vehicle.kind], 3.6);
}

function canStand(x, y, mode) {
  const r = 0.32;
  return passable(state.world, Math.floor(x - r), Math.floor(y - r), mode)
    && passable(state.world, Math.floor(x + r), Math.floor(y - r), mode)
    && passable(state.world, Math.floor(x - r), Math.floor(y + r), mode)
    && passable(state.world, Math.floor(x + r), Math.floor(y + r), mode);
}

function updatePlayer(dt) {
  const player = state.player;
  const axis = state.overlay || state.paused ? null : input.axis();
  let velocity = null;
  if (axis) {
    player.route = null;
    const speed = player.mode === 'foot'
      ? footSpeed(player, input.running())
      : speedFor(state.world, player.mode, player.x, player.y);
    velocity = { vx: axis.x * speed, vy: axis.y * speed };
  } else if (player.route && !state.overlay && !state.paused) {
    const speed = player.mode === 'foot'
      ? footSpeed(player, input.running())
      : speedFor(state.world, player.mode, player.x, player.y);
    velocity = routeVelocity(player, speed);
    if (!velocity && player.route === null) toast('🧭 Arrived', 2);
  }
  player.moving = Boolean(velocity);
  if (velocity) {
    player.facing = Math.atan2(velocity.vy, velocity.vx);
    const mode = player.mode === 'boat' ? 'boat' : 'foot';
    const nextX = player.x + velocity.vx * dt;
    const nextY = player.y + velocity.vy * dt;
    if (canStand(nextX, player.y, mode)) player.x = nextX;
    if (canStand(player.x, nextY, mode)) player.y = nextY;
    player.walkPhase += dt * (player.mode === 'foot' ? 9.5 : 5);
    state.stepTimer -= dt;
    if (state.stepTimer <= 0) {
      state.stepTimer = player.mode === 'boat' ? 0.55 : 0.34;
      if (player.mode === 'boat') audio.splash();
      else if (player.mode === 'foot') audio.step(isRoadKind(tileAt(state.world, player.x, player.y)));
    }
    if (player.mode === 'boat' && Math.random() < 0.5) {
      state.particles.push({
        x: player.x - Math.cos(player.facing) * 0.9,
        y: player.y - Math.sin(player.facing) * 0.9,
        h: 0.05, life: 1.4, maxLife: 1.4, size: 3.2, colour: '#ffffff',
      });
    }
  } else {
    player.running = false;
  }
  updateStamina(player, dt);
  const vehicle = state.vehicles.find((v) => v.id === player.vehicleId);
  if (vehicle && player.mode !== 'foot') {
    vehicle.x = player.x;
    vehicle.y = player.y;
    vehicle.facing = player.facing;
  }
  state.districtName = districtAt(player.x, player.y).name;
  state.travelHint = {
    foot: 'Shift to run · F mounts a vehicle',
    bicycle: isRoadKind(tileAt(state.world, player.x, player.y)) ? 'On a road — flying! B rings the bell' : 'Off-road is slower — find a road',
    boat: 'Water only · F steps ashore',
    sailCart: isRoadKind(tileAt(state.world, player.x, player.y)) ? 'Full sail on the road!' : 'Flats are fine, roads are fastest',
  }[player.mode];
  // Discover landmarks by arriving near them.
  const mark = nearestLandmark(3.6);
  if (mark && !state.player.discovered.has(mark.id)) {
    state.player.discovered.add(mark.id);
    audio.discover();
    toast(`◆ Discovered ${mark.name} · ${mark.districtName} (${state.player.discovered.size}/27)`, 4);
    saveGame();
  }
}

function updatePrompt() {
  const beacon = nearestBeacon();
  if (beacon && !state.lit.has(beacon.id)) {
    state.prompt = `[E] Relight ${beacon.name} — raise its sunken road`;
    return;
  }
  const errand = state.errand;
  if (errand && Math.hypot(errand.targetX - state.player.x, errand.targetY - state.player.y) < 3.4) {
    state.prompt = `[E] Complete errand at ${errand.toName}`;
    return;
  }
  if (state.player.mode !== 'foot') {
    state.prompt = `[F] Leave the ${modeLabel(state.player.mode).toLowerCase()}`;
    return;
  }
  const vehicle = nearestVehicle(state.vehicles, state.player.x, state.player.y);
  if (vehicle) {
    state.prompt = `[F] Ride the ${modeLabel(vehicle.kind).toLowerCase()}`;
    return;
  }
  const mark = nearestLandmark();
  state.prompt = mark ? `[E] ${mark.name}` : null;
}

function update(dt) {
  state.time += dt;
  if (state.cameraLock) {
    // Screenshot setup: hold the prepared scene still (water, flames and
    // windmills still animate) until the player first touches a key.
    updatePrompt();
    return;
  }
  if (!state.paused) {
    state.dayT = (state.dayT + dt / 300) % 1;
    state.weatherTimer -= dt;
    if (state.weatherTimer <= 0 && !state.shotMode) {
      state.weatherTimer = 80;
      const cycle = ['clear', 'clear', 'rain', 'clear', 'fog'];
      state.weather = cycle[Math.floor(state.time / 80) % cycle.length];
      state.weatherLabel = { clear: 'Clear skies', rain: 'Light rain', fog: 'Sea fog' }[state.weather];
    }
    updatePlayer(dt);
    updateNpcs(state.npcs, dt, state.time);
    updateAnimals(state.animals, dt, state.time);
    for (const [id, progress] of state.raiseAnim) {
      const next = progress + dt / 3.2;
      if (next >= 1) state.raiseAnim.delete(id);
      else state.raiseAnim.set(id, next);
    }
    state.particles = state.particles.filter((particle) => {
      particle.life -= dt;
      particle.h += dt * 0.24;
      return particle.life > 0;
    });
    if (!state.cameraLock) {
      const lookX = state.player.x + Math.cos(state.player.facing) * 2.2;
      const lookY = state.player.y + Math.sin(state.player.facing) * 2.2 - 3.4;
      state.camera.x += (lookX - state.camera.x) * Math.min(1, dt * 3.2);
      state.camera.y += (lookY - state.camera.y) * Math.min(1, dt * 3.2);
    }
    updatePrompt();
  }
}

function render() {
  drawSky(ctx, state);
  drawTerrain(ctx, state);
  drawRoute(ctx, state);
  drawEntities(ctx, state);
  drawParticles(ctx, state);
  drawDarkness(ctx, state);
  drawWeather(ctx, state);
  if (state.overlay === 'map' || state.overlay === 'journal') {
    // Overlay open: the world HUD (task card, minimap, progress, compass,
    // bottom panels) stays hidden so no clipped fragments leak around the
    // overlay panels; only the title strip remains as chrome.
    if (state.overlay === 'map') drawFullMap(ctx, state);
    else drawJournal(ctx, state);
    drawTitleStrip(ctx, state);
  } else {
    drawHud(ctx, state);
  }
}

let lastTimestamp = performance.now();
let statusTimer = 0;
function frame(timestamp) {
  const dt = clamp((timestamp - lastTimestamp) / 1000, 0, 0.05);
  lastTimestamp = timestamp;
  update(dt);
  render();
  statusTimer -= dt;
  if (statusTimer <= 0) {
    statusTimer = 1.2;
    const errand = state.errand;
    statusLine.textContent = `Beaconfall Atlas. ${state.districtName}. `
      + `${state.lit.size} of 18 beacons lit. `
      + (errand ? `Errand: ${errand.title}.` : 'All errands complete.');
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A handle for play-testing tools; the game itself never reads it.
window.__beaconfall = state;
void TILE_KIND;
