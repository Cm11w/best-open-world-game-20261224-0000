// CREASEBOUND — fold the paper continent so far cities touch.
// 12 paper districts, 36 landmarks, 24 crease gates, 72 deliveries,
// 4 ways to travel. State, input, game loop, interactions, saving and the
// deterministic screenshot setups (?shot=cover|map|travel|fold).
import { DISTRICTS, WORLD_W, WORLD_H, districtAt, districtOrigin, DISTRICT_W, DISTRICT_H } from './districts.js';
import { LANDMARKS } from './landmarks.js';
import { FOLD_PAIRS, GATES, partnerGate, sealedEdges } from './folds.js';
import { planRoute, routeUsesFold } from './route.js';
import { DELIVERIES, deliveryReward } from './deliveries.js';
import { TRAVEL_MODES, travelMode } from './travel.js';
import { drawSheet, drawCreaseLines, drawSealedWalls, drawRouteLine, drawFoldFlap, flapGeometry, seeded } from './render-paper.js';
import { drawLandmark, drawGate, drawCourier, drawCraneShape, drawInkCart, drawCompassWheel, drawPigeon, drawTargetPin } from './render-sprites.js';
import { drawHud, hudOccluders, VIEW_W, VIEW_H } from './hud.js';
import { createLabelLayer } from './labels.js';
import { drawFullMap } from './map.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const state = {
  time: 0,
  clock: 0.3, // paper day cycle: 0 dawn, 0.5 noon, 0.75 dusk, 1 night
  dayLabel: 'Morning',
  player: { x: 960, y: 800, facing: 1, walkPhase: 0, moving: false },
  cam: { x: 960, y: 800, zoom: 1 },
  mode: 'foot',
  folded: new Set(),
  foldAnim: null,
  foldCount: 0,
  purse: 40,
  done: 0,
  deliveryIndex: 0,
  delivery: DELIVERIES[0],
  stage: 'pickup',
  foldsUsedThisDelivery: 0,
  objective: LANDMARKS[DELIVERIES[0].from],
  route: { points: [], cost: 0, legs: [] },
  routeCost: 0,
  routeUsesFold: false,
  routeTarget: null,
  walkQueue: [],
  mapOpen: false,
  banner: '',
  bannerUntil: 0,
  prompt: '',
  frozen: false,
  vehicles: {
    crane: { x: 820, y: 690 },
    cart: { x: 1080, y: 910 },
    wheel: { x: 760, y: 930 },
  },
  npcs: [],
  pigeons: [],
  stepTimer: 0,
  sealedTimer: 0,
};

// NPC couriers stroll landmark to landmark; pigeons circle with tiny letters.
{
  const rand = seeded(4242);
  const coats = ['#7a3b6e', '#b85a33', '#3c5a78', '#677538', '#8a4a2b', '#41528f', '#a63d5a', '#2e6f6a'];
  for (let i = 0; i < 8; i++) {
    const home = LANDMARKS[Math.floor(rand() * 36)];
    state.npcs.push({
      x: home.x + 60, y: home.y + 70, target: LANDMARKS[Math.floor(rand() * 36)],
      speed: 85 + rand() * 55, walkPhase: rand() * 6, facing: 1, coat: coats[i],
    });
  }
  for (let i = 0; i < 14; i++) {
    state.pigeons.push({ phase: rand() * Math.PI * 2, radius: 90 + rand() * 190, speed: 0.25 + rand() * 0.2, s: 0.8 + rand() * 0.5 });
  }
}

function showBanner(text, seconds = 4.5) {
  state.banner = text;
  state.bannerUntil = state.time + seconds;
}
function recomputeRoute() {
  const target = state.routeTarget || state.objective;
  state.route = planRoute(state.folded, state.player, target);
  state.routeCost = state.route.cost;
  state.routeUsesFold = routeUsesFold(state.route);
}
function setDelivery(index, stage) {
  state.deliveryIndex = ((index % 72) + 72) % 72;
  state.delivery = DELIVERIES[state.deliveryIndex];
  state.stage = stage;
  state.objective = LANDMARKS[stage === 'pickup' ? state.delivery.from : state.delivery.to];
  state.routeTarget = null;
  state.walkQueue = [];
  recomputeRoute();
}
function save() {
  if (shot) return;
  try {
    localStorage.setItem('creasebound-save-v1', JSON.stringify({
      purse: state.purse, done: state.done, deliveryIndex: state.deliveryIndex,
      stage: state.stage, folded: [...state.folded], foldCount: state.foldCount,
      player: { x: state.player.x, y: state.player.y }, mode: state.mode,
    }));
  } catch { /* private mode: play on without saving */ }
}
function load() {
  if (shot) return;
  try {
    const raw = localStorage.getItem('creasebound-save-v1');
    if (!raw) return;
    const data = JSON.parse(raw);
    state.purse = data.purse ?? state.purse;
    state.done = data.done ?? 0;
    state.folded = new Set(data.folded || []);
    state.foldCount = data.foldCount ?? 0;
    if (data.player) { state.player.x = data.player.x; state.player.y = data.player.y; }
    state.mode = data.mode || 'foot';
    setDelivery(data.deliveryIndex ?? 0, data.stage || 'pickup');
    state.cam.x = state.player.x; state.cam.y = state.player.y;
  } catch { /* corrupted save: start fresh */ }
}

// ---- folding -------------------------------------------------------------
function toggleFold(gate) {
  const pair = FOLD_PAIRS[gate.pair];
  const a = DISTRICTS[pair.a].name, b = DISTRICTS[pair.b].name;
  const sealA = DISTRICTS[pair.seals[0]].name, sealB = DISTRICTS[pair.seals[1]].name;
  if (state.folded.has(pair.id)) {
    state.folded.delete(pair.id);
    state.foldAnim = { pair: pair.id, t: 0.85, dir: -1 };
    showBanner('Unfolded: ' + a + ' and ' + b + ' drift apart — ' + sealA + '–' + sealB + ' road reopens');
    sfx.unfold();
  } else {
    state.folded.add(pair.id);
    state.foldCount++;
    state.foldAnim = { pair: pair.id, t: 0, dir: 1 };
    showBanner('FOLDED! ' + a + ' now touches ' + b + ' — but ' + sealA + '–' + sealB + ' seals shut');
    sfx.fold();
  }
  recomputeRoute();
  save();
}
function stepThroughGate(gate) {
  const partner = partnerGate(gate);
  state.player.x = partner.x + 70;
  state.player.y = partner.y + 86;
  state.cam.x = state.player.x;
  state.cam.y = state.player.y;
  state.foldsUsedThisDelivery++;
  state.walkQueue = [];
  state.routeTarget = null;
  showBanner('Through the crease: ' + DISTRICTS[gate.district].name + ' → ' + DISTRICTS[partner.district].name + ' in one step!');
  sfx.gate();
  recomputeRoute();
  save();
}

// ---- sealed trade-off walls ----------------------------------------------
function crossesSealedWall(from, to) {
  for (const key of sealedEdges(state.folded)) {
    const [a, b] = key.split('-').map(Number);
    const oa = districtOrigin(a), ob = districtOrigin(b);
    if (oa.y === ob.y) { // vertical border between side-by-side districts
      const bx = Math.max(oa.x, ob.x);
      if ((from.x - bx) * (to.x - bx) < 0) {
        const f = (bx - from.x) / (to.x - from.x);
        const y = from.y + (to.y - from.y) * f;
        if (y > oa.y && y < oa.y + DISTRICT_H) return true;
      }
    } else { // horizontal border
      const by = Math.max(oa.y, ob.y);
      if ((from.y - by) * (to.y - by) < 0) {
        const f = (by - from.y) / (to.y - from.y);
        const x = from.x + (to.x - from.x) * f;
        if (x > oa.x && x < oa.x + DISTRICT_W) return true;
      }
    }
  }
  return false;
}

// ---- interaction ----------------------------------------------------------
function nearestGate() {
  let best = null, bestD = 120;
  for (const g of GATES) {
    const d = Math.hypot(g.x - state.player.x, g.y - state.player.y);
    if (d < bestD) { bestD = d; best = g; }
  }
  return best;
}
function interact() {
  sfx.unlock();
  const gate = nearestGate();
  if (gate && state.folded.has(gate.pair) && Math.hypot(gate.x - state.player.x, gate.y - state.player.y) < 105) {
    stepThroughGate(gate);
    return;
  }
  const obj = state.objective;
  if (Math.hypot(obj.x - state.player.x, obj.y - state.player.y) < 125) {
    if (state.stage === 'pickup') {
      state.stage = 'deliver';
      state.objective = LANDMARKS[state.delivery.to];
      state.foldsUsedThisDelivery = 0;
      showBanner('Collected the ' + state.delivery.parcel + ' — now to ' + state.objective.name + '!');
      sfx.pickup();
    } else {
      const reward = deliveryReward(state.delivery, state.foldsUsedThisDelivery);
      state.purse += reward;
      state.done++;
      showBanner('Delivery complete! +' + reward + ' stamps' +
        (state.foldsUsedThisDelivery ? ' (fold bonus included!)' : '') +
        ' — ' + state.done + ' of 72 delivered');
      sfx.delivered();
      setDelivery(state.deliveryIndex + 1, 'pickup');
    }
    recomputeRoute();
    save();
    return;
  }
  // Inspecting any nearby landmark.
  const near = LANDMARKS.find((l) => Math.hypot(l.x - state.player.x, l.y - state.player.y) < 125);
  if (near) showBanner(near.name + ', ' + DISTRICTS[near.district].name + ' — pop-up landmark ' + (near.id + 1) + ' of 36');
}
function switchTravel(id) {
  if (state.mode === id) return;
  if (state.mode !== 'foot') {
    state.vehicles[state.mode] = { x: state.player.x - 90, y: state.player.y + 40 };
  }
  state.mode = id;
  const mode = travelMode(id);
  showBanner(mode.name + ' — ' + mode.blurb, 2.6);
  sfx.unlock();
  if (id === 'crane') sfx.wing();
  save();
}

// ---- input ----------------------------------------------------------------
const keys = new Set();
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  keys.add(k);
  sfx.unlock();
  if (k === 'm') state.mapOpen = !state.mapOpen;
  if (k === 'escape') state.mapOpen = false;
  if (k === 'e') interact();
  if (k === 'f') {
    const gate = nearestGate();
    if (gate) toggleFold(gate);
    else showBanner('Find a crease gate (red dashed arch) and press F to fold', 2.8);
  }
  const mode = TRAVEL_MODES.find((m) => m.key === k);
  if (mode) switchTravel(mode.id);
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  state.cam.zoom = Math.max(0.68, Math.min(1.35, state.cam.zoom * (e.deltaY < 0 ? 1.08 : 0.93)));
}, { passive: false });
canvas.addEventListener('click', (e) => {
  sfx.unlock();
  if (state.mapOpen) { state.mapOpen = false; return; }
  const rect = canvas.getBoundingClientRect();
  const sx = (e.clientX - rect.left) * (VIEW_W / rect.width);
  const sy = (e.clientY - rect.top) * (VIEW_H / rect.height);
  const wx = state.cam.x + (sx - VIEW_W / 2) / state.cam.zoom;
  const wy = state.cam.y + (sy - 407) / state.cam.zoom;
  const target = { x: Math.max(30, Math.min(WORLD_W - 30, wx)), y: Math.max(30, Math.min(WORLD_H - 30, wy)) };
  const landmark = LANDMARKS.find((l) => Math.hypot(l.x - target.x, l.y - target.y) < 90);
  if (landmark) { target.x = landmark.x; target.y = landmark.y + 70; }
  state.routeTarget = target;
  const plan = planRoute(state.folded, state.player, target);
  state.walkQueue = plan.points.slice();
  recomputeRoute();
});

// ---- update ---------------------------------------------------------------
function update(dt) {
  state.time += dt;
  state.clock = (state.clock + dt / 240) % 1;
  state.dayLabel = state.clock < 0.18 ? 'Dawn' : state.clock < 0.55 ? 'Morning' : state.clock < 0.72 ? 'Afternoon' : state.clock < 0.86 ? 'Dusk' : 'Night';
  if (state.foldAnim) {
    state.foldAnim.t += dt * 0.55 * state.foldAnim.dir;
    if (state.foldAnim.t >= 1 || state.foldAnim.t <= 0) state.foldAnim = null;
  }
  // Movement: keys first, else follow the clicked route.
  let mx = 0, my = 0;
  if (keys.has('a') || keys.has('arrowleft')) mx -= 1;
  if (keys.has('d') || keys.has('arrowright')) mx += 1;
  if (keys.has('w') || keys.has('arrowup')) my -= 1;
  if (keys.has('s') || keys.has('arrowdown')) my += 1;
  const mode = travelMode(state.mode);
  if (mx || my) {
    state.walkQueue = [];
    state.routeTarget = null;
    const len = Math.hypot(mx, my);
    mx /= len; my /= len;
  } else if (state.walkQueue.length) {
    const next = state.walkQueue[0];
    const dx = next.x - state.player.x, dy = next.y - state.player.y;
    const d = Math.hypot(dx, dy);
    if (d < 26) {
      state.walkQueue.shift();
      if (next.viaFold) {
        state.foldsUsedThisDelivery++;
        showBanner('Through the crease — far cities, one step!', 2.6);
        sfx.gate();
      }
      if (!state.walkQueue.length) { state.routeTarget = null; recomputeRoute(); }
    } else { mx = dx / d; my = dy / d; }
  }
  state.player.moving = Boolean(mx || my);
  if (state.player.moving) {
    const step = mode.speed * dt;
    const from = { x: state.player.x, y: state.player.y };
    const to = {
      x: Math.max(26, Math.min(WORLD_W - 26, from.x + mx * step)),
      y: Math.max(40, Math.min(WORLD_H - 20, from.y + my * step)),
    };
    if (!mode.flies && crossesSealedWall(from, to)) {
      if (state.time > state.sealedTimer) {
        state.sealedTimer = state.time + 2.4;
        showBanner('Sealed crease! This road closed when you folded — unfold, detour, or fly the crane (2)', 3);
        sfx.sealed();
      }
      state.walkQueue = [];
    } else {
      state.player.x = to.x;
      state.player.y = to.y;
    }
    if (mx) state.player.facing = mx > 0 ? 1 : -1;
    state.player.walkPhase += dt * (state.mode === 'foot' ? 11 : 7);
    state.stepTimer -= dt;
    if (state.stepTimer <= 0) {
      state.stepTimer = state.mode === 'crane' ? 0.55 : 0.34;
      if (state.mode === 'crane') sfx.wing(); else sfx.step();
    }
    if (!state.routeTarget) recomputeRoute();
  }
  // Camera glides after the courier.
  const look = 0.06;
  state.cam.x += (state.player.x - state.cam.x) * Math.min(1, dt * 4 + look * 0);
  state.cam.y += (state.player.y - state.cam.y) * Math.min(1, dt * 4);
  state.cam.x = Math.max(430, Math.min(WORLD_W - 430, state.cam.x));
  state.cam.y = Math.max(300, Math.min(WORLD_H - 300, state.cam.y));
  // NPC couriers.
  for (const npc of state.npcs) {
    const dx = npc.target.x - npc.x, dy = npc.target.y + 80 - npc.y;
    const d = Math.hypot(dx, dy);
    if (d < 30) {
      npc.target = LANDMARKS[Math.floor(Math.random() * 36)];
    } else {
      npc.x += (dx / d) * npc.speed * dt;
      npc.y += (dy / d) * npc.speed * dt;
      npc.facing = dx > 0 ? 1 : -1;
      npc.walkPhase += dt * 9;
    }
  }
  // Context prompt.
  const gate = nearestGate();
  const obj = state.objective;
  if (gate && Math.hypot(gate.x - state.player.x, gate.y - state.player.y) < 120) {
    const pair = FOLD_PAIRS[gate.pair];
    state.prompt = state.folded.has(pair.id)
      ? 'E step through to ' + DISTRICTS[gate.partner].name + '   ·   F unfold'
      : 'F fold ' + DISTRICTS[pair.a].name + ' onto ' + DISTRICTS[pair.b].name +
        ' (seals ' + DISTRICTS[pair.seals[0]].name + '–' + DISTRICTS[pair.seals[1]].name + ')';
  } else if (Math.hypot(obj.x - state.player.x, obj.y - state.player.y) < 125) {
    state.prompt = state.stage === 'pickup'
      ? 'E collect the ' + state.delivery.parcel + ' at ' + obj.name
      : 'E deliver the ' + state.delivery.parcel + ' at ' + obj.name;
  } else {
    state.prompt = '';
  }
}

// ---- drawing --------------------------------------------------------------
function draw() {
  ctx.fillStyle = '#4a3626';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (state.mapOpen) {
    drawFullMap(ctx, state);
    return;
  }
  const zoom = state.cam.zoom;
  const view = {
    x0: state.cam.x - (VIEW_W / 2) / zoom,
    x1: state.cam.x + (VIEW_W / 2) / zoom,
    y0: state.cam.y - 407 / zoom,
    y1: state.cam.y + (VIEW_H - 407) / zoom,
  };
  // Label layer: name pills are culled against the HUD and the lifted
  // flap in screen space, then drawn above the world sprites.
  const flap = flapGeometry(state);
  const toScreen = (pt) => ({
    x: (pt.x - state.cam.x) * zoom + VIEW_W / 2,
    y: (pt.y - state.cam.y) * zoom + 407,
  });
  const flapPolygon = flap
    ? [flap.b1, flap.at(0.5, flap.halfBase + 32), flap.t1, flap.tip, flap.t2, flap.at(0.5, -flap.halfBase - 32), flap.b2].map(toScreen)
    : null;
  // The courier and the ridden vehicle are occluders too: a name pill
  // moves aside instead of hiding behind the hero.
  const hero = state.mode === 'crane'
    ? { x: state.player.x - 185, y: state.player.y - 258, w: 370, h: 298 }
    : state.mode === 'foot'
      ? { x: state.player.x - 58, y: state.player.y - 198, w: 116, h: 202 }
      : { x: state.player.x - 125, y: state.player.y - 215, w: 250, h: 220 };
  const heroScreen = {
    x: (hero.x - state.cam.x) * zoom + VIEW_W / 2,
    y: (hero.y - state.cam.y) * zoom + 407,
    w: hero.w * zoom, h: hero.h * zoom,
  };
  const labels = createLabelLayer(state.cam, [...hudOccluders(ctx, state), heroScreen], flapPolygon);
  ctx.save();
  ctx.translate(VIEW_W / 2, 407);
  ctx.scale(zoom, zoom);
  ctx.translate(-state.cam.x, -state.cam.y);
  drawSheet(ctx, state, view, labels);
  drawCreaseLines(ctx, state);
  drawSealedWalls(ctx, state, labels);
  drawRouteLine(ctx, state);
  const inView = (x, y, m = 190) => x > view.x0 - m && x < view.x1 + m && y > view.y0 - m && y < view.y1 + m;
  const entities = [];
  for (const g of GATES) if (inView(g.x, g.y)) entities.push({ y: g.y, draw: () => drawGate(ctx, g, state.folded.has(g.pair), nearestGate() === g, state.time, labels) });
  for (const l of LANDMARKS) if (inView(l.x, l.y)) entities.push({ y: l.y + 30, draw: () => drawLandmark(ctx, l, state.time, l === state.objective, labels) });
  for (const npc of state.npcs) if (inView(npc.x, npc.y)) {
    entities.push({ y: npc.y, draw: () => drawCourier(ctx, npc.x, npc.y, 0.92, npc.walkPhase, npc.facing, npc.coat, '#f2c230') });
  }
  // The three vehicles, each with its own name pill, parked or ridden.
  const vehicleLabel = (text, x, y, priority = 86) => labels.add({
    text, size: 16, priority,
    fill: 'rgba(255,248,228,0.96)', color: '#2b2118',
    anchors: [{ x, y }, { x, y: y - 190 }],
  });
  if (state.mode !== 'crane' && inView(state.vehicles.crane.x, state.vehicles.crane.y, 280)) {
    entities.push({ y: state.vehicles.crane.y + 40, draw: () => drawCraneShape(ctx, state.vehicles.crane.x, state.vehicles.crane.y, 1.3, state.time, false) });
    vehicleLabel('Paper crane', state.vehicles.crane.x, state.vehicles.crane.y + 108);
  }
  if (state.mode !== 'cart' && inView(state.vehicles.cart.x, state.vehicles.cart.y, 260)) {
    entities.push({ y: state.vehicles.cart.y, draw: () => drawInkCart(ctx, state.vehicles.cart.x, state.vehicles.cart.y, 1.28, state.time, false) });
    vehicleLabel('Ink cart', state.vehicles.cart.x, state.vehicles.cart.y + 42);
  }
  if (state.mode !== 'wheel' && inView(state.vehicles.wheel.x, state.vehicles.wheel.y, 260)) {
    entities.push({ y: state.vehicles.wheel.y, draw: () => drawCompassWheel(ctx, state.vehicles.wheel.x, state.vehicles.wheel.y, 1.28, state.time, false) });
    vehicleLabel('Compass wheel', state.vehicles.wheel.x, state.vehicles.wheel.y + 42);
  }
  entities.sort((a, b) => a.y - b.y);
  for (const e of entities) e.draw();
  // The lifted flap rides above the sheet; the courier stays in front.
  drawFoldFlap(ctx, state, labels);
  drawTargetPin(ctx, state.objective.x, state.objective.y, state.time);
  const p = state.player;
  // Pigeons overhead, letters under their wings, below the label layer.
  for (const bird of state.pigeons) {
    const a = state.time * bird.speed + bird.phase;
    const bx = p.x + Math.cos(a) * bird.radius * 2.6;
    const by = p.y - 270 + Math.sin(a * 1.3) * 60;
    if (inView(bx, by, 90)) drawPigeon(ctx, bx, by, bird.s * 0.8, state.time, bird.phase);
  }
  if (state.mode === 'crane') vehicleLabel('Paper crane', p.x, p.y + 62, 88);
  if (state.mode === 'cart') vehicleLabel('Ink cart', p.x, p.y + 42, 88);
  if (state.mode === 'wheel') vehicleLabel('Compass wheel', p.x, p.y + 42, 88);
  labels.draw(ctx);
  if (state.mode === 'crane') {
    drawCraneShape(ctx, p.x, p.y - 72, 1.38, state.time, true, p.walkPhase, p.facing);
  } else if (state.mode === 'cart') {
    drawInkCart(ctx, p.x, p.y, 1.3, state.time, true, p.walkPhase, p.facing);
  } else if (state.mode === 'wheel') {
    drawCompassWheel(ctx, p.x, p.y, 1.3, state.time, true, p.walkPhase, p.facing);
  } else {
    drawCourier(ctx, p.x, p.y, 1.45, p.walkPhase, p.facing, '#2e6f6a', '#c0392b');
  }
  ctx.restore();
  // Paper day cycle tint: dawn gold, dusk amber, night indigo.
  const c = state.clock;
  let tint = null;
  if (c > 0.68 && c < 0.88) tint = 'rgba(232,120,50,' + (0.2 * Math.sin((c - 0.68) / 0.2 * Math.PI)) + ')';
  else if (c >= 0.88 || c < 0.1) tint = 'rgba(29,39,80,0.24)';
  else if (c < 0.2) tint = 'rgba(242,194,48,0.1)';
  if (tint) { ctx.fillStyle = tint; ctx.fillRect(0, 73, VIEW_W, VIEW_H - 127); }
  drawHud(ctx, state);
}

// ---- deterministic screenshot setups --------------------------------------
function deliveryToDistrict(district) {
  const idx = DELIVERIES.findIndex((d) => LANDMARKS[d.to].district === district);
  return idx === -1 ? 0 : idx;
}
function applyShot(name) {
  state.frozen = true;
  state.time = 12.35;
  // Park NPC couriers in far districts so screenshot labels stay readable;
  // two remain visible at the frame edges as living-world proof.
  state.npcs.forEach((npc, i) => {
    npc.x = 2050 + (i % 4) * 130;
    npc.y = 180 + Math.floor(i / 4) * 150;
  });
  const gateIn = (pair, district) => GATES.find((g) => g.pair === pair && g.district === district);
  if (name === 'cover') {
    // Cream Envelope (5) folded onto Indigo Stamp (10), flap well lifted,
    // courier and paper crane large and clear of filler props.
    state.folded = new Set([10]);
    state.foldAnim = { pair: 10, t: 0.72, dir: 1 };
    const gate = gateIn(10, 5);
    state.player.x = gate.x - 300;
    state.player.y = gate.y + 62;
    state.player.walkPhase = 2.1;
    state.vehicles.crane = { x: gate.x - 485, y: gate.y + 175 };
    state.vehicles.cart = { x: 320, y: 1300 };
    state.vehicles.wheel = { x: 2240, y: 260 };
    state.pigeons = state.pigeons.slice(0, 6);
    state.purse = 148; state.done = 9; state.foldCount = 3;
    setDelivery(deliveryToDistrict(10), 'deliver');
    state.cam = { x: gate.x - 40, y: gate.y + 55, zoom: 0.97 };
    state.clock = 0.34; state.dayLabel = 'Morning';
    showBanner('FOLDED! Far cities now touch', 999);
    state.prompt = 'E step through the crease   ·   F unfold';
  } else if (name === 'map') {
    state.folded = new Set([10, 0]);
    state.player.x = 835; state.player.y = 925;
    state.purse = 148; state.done = 9; state.foldCount = 3;
    setDelivery(deliveryToDistrict(11), 'deliver');
    state.mapOpen = true;
  } else if (name === 'travel') {
    // Riding the paper crane over Coral Origami; ink cart and compass
    // wheel wait far apart below, each with its own name pill, so the
    // three vehicles never merge into one shape.
    state.folded = new Set([11]);
    const roost = LANDMARKS.find((l) => l.name === 'Paper Crane Roost');
    state.player.x = roost.x + 215;
    state.player.y = roost.y + 272;
    state.player.walkPhase = 1.4;
    state.mode = 'crane';
    state.vehicles.cart = { x: roost.x - 450, y: roost.y + 365 };
    state.vehicles.wheel = { x: roost.x + 475, y: roost.y + 420 };
    state.pigeons = state.pigeons.slice(0, 5);
    state.purse = 132; state.done = 8; state.foldCount = 2;
    setDelivery(deliveryToDistrict(9), 'deliver');
    state.cam = { x: roost.x + 5, y: roost.y + 175, zoom: 0.94 };
    state.clock = 0.46; state.dayLabel = 'Morning';
    state.prompt = '2 Paper crane glider — sealed creases pass far below';
  } else if (name === 'fold') {
    // Mustard Fields (0) folding onto Amber Ledger (11) at dusk, just paid.
    state.folded = new Set([0, 10]);
    state.foldAnim = { pair: 0, t: 0.68, dir: 1 };
    const gate = gateIn(0, 0);
    state.player.x = gate.x - 235;
    state.player.y = gate.y + 72;
    state.player.walkPhase = 3.4;
    // Vehicles parked far away: this shot is the flap and the courier.
    state.vehicles.crane = { x: 2240, y: 1240 };
    state.vehicles.cart = { x: 2240, y: 260 };
    state.vehicles.wheel = { x: 320, y: 1300 };
    state.pigeons = state.pigeons.slice(0, 6);
    state.purse = 176; state.done = 10; state.foldCount = 4;
    setDelivery(deliveryToDistrict(11), 'pickup');
    state.cam = { x: gate.x + 115, y: gate.y + 95, zoom: 0.9 };
    state.clock = 0.78; state.dayLabel = 'Dusk';
    showBanner('Delivery complete! +24 stamps — the fold paid its bonus', 999);
    state.prompt = 'F unfold   ·   E step through to Amber Ledger';
  }
  recomputeRoute();
}

load();
if (shot) applyShot(shot);
else {
  setDelivery(state.deliveryIndex, state.stage);
  showBanner('Welcome to CREASEBOUND — collect the ' + state.delivery.parcel + ' at ' + state.objective.name, 6);
}
window.__creasebound = state;

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.frozen && !state.mapOpen) update(dt);
  else if (!state.frozen) state.time += dt;
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
