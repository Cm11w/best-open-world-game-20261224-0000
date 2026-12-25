// TITANSTEP — wake the stone giants and ride their stride so the towns on
// their backs meet. 14 giant towns, 42 landmarks, 28 hand-bridges, 84
// errands, 4 ways to travel. Waking a giant re-deals which hand-bridges
// clasp: a wake can open one road while breaking another.
import { makeGiants, wakeGiant, STRIDE_NAMES } from './giants.js';
import { LANDMARKS } from './landmarks.js';
import { BRIDGES, bridgeOpen, openBridges } from './bridges.js';
import { planRoute } from './route.js';
import { ERRANDS } from './errands.js';
import { TRAVEL, canUse, travelByKey } from './travel.js';
import {
  makeView, drawSky, drawBackdrop, drawPlain, drawGiant, drawBridge, drawBrokenBridge,
  drawRouteDots, drawBirds, handPos, shoulderPos, giantPose, GROUND_Y,
} from './render-world.js';
import { drawCourier, drawGlider, drawCart, drawBalloon, drawBoots } from './render-sprites.js';
import { Labels } from './labels.js';
import { drawQuestCard, drawMinimap, drawTravelPills, drawTitleStrip, drawBanner, drawToast } from './hud.js';
import { drawMap, mapTownAt } from './map.js';
import { startAudio, tickAudio, cueWake, cuePickup, cueDeliver, cueDenied, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');

const HINT = 'WASD move · E interact · F wake giant · 1-4 travel · M chart · wheel zoom · click chart to route';

function freshState() {
  return {
    giants: makeGiants(),
    bridges: BRIDGES,
    player: { x: -60, y: 0, facing: 1, zone: 'town', townId: 0, walkPhase: 0, vy: 0 },
    mode: 'foot',
    errand: ERRANDS[0],
    carrying: false,
    purse: 120,
    delivered: 0,
    destTown: ERRANDS[0].fromTown,
    route: null,
    camX: 0,
    zoom: 0.9,
    t: 0,
    phase: 'dusk',
    mapOpen: false,
    toast: '',
    toastUntil: 0,
    banner: null,
    crossing: null,
    dust: [],
    shake: 0,
    keys: new Set(),
    shot: null,
  };
}

let S = freshState();

function errandView(e) {
  return {
    ...e,
    fromName: `${LANDMARKS[e.fromId].name}, ${LANDMARKS[e.fromId].town}`,
    toName: `${LANDMARKS[e.toId].name}, ${LANDMARKS[e.toId].town}`,
  };
}

function nearestTownId(x) {
  let best = 0;
  let bestDist = Infinity;
  S.giants.forEach((g, i) => {
    const d = Math.abs(g.worldX - x);
    if (d < bestDist) { bestDist = d; best = i; }
  });
  return best;
}

function refreshRoute() {
  const from = S.player.zone === 'town' ? S.player.townId : nearestTownId(S.player.x);
  S.route = planRoute(S.giants, from, S.destTown, S.bridges);
  S.routeFrom = from;
}

function toast(text, seconds = 3.2) {
  S.toast = text;
  S.toastUntil = S.t + seconds;
}

function save() {
  if (SHOT) return;
  try {
    localStorage.setItem('titanstep', JSON.stringify({
      purse: S.purse, delivered: S.delivered,
      strides: S.giants.map((g) => g.stride),
      errandId: S.errand.id, carrying: S.carrying,
    }));
  } catch { /* storage may be unavailable; the game still runs */ }
}

function load() {
  if (SHOT) return;
  try {
    const raw = localStorage.getItem('titanstep');
    if (!raw) return;
    const data = JSON.parse(raw);
    S.purse = data.purse ?? S.purse;
    S.delivered = data.delivered ?? 0;
    (data.strides ?? []).forEach((stride, i) => { if (S.giants[i]) S.giants[i].stride = stride; });
    if (ERRANDS[data.errandId]) {
      S.errand = ERRANDS[data.errandId];
      S.carrying = !!data.carrying;
      S.destTown = S.carrying ? S.errand.toTown : S.errand.fromTown;
    }
  } catch { /* a fresh start is fine */ }
}

// Which way each arm of a giant reaches, from the bridges clasped right now.
function reachDirs(g) {
  const dirs = [];
  for (const b of S.bridges) {
    if (!bridgeOpen(b, S.giants)) continue;
    if (b.a === g.id) dirs.push(Math.sign(S.giants[b.b].worldX - g.worldX) || 1);
    if (b.b === g.id) dirs.push(Math.sign(S.giants[b.a].worldX - g.worldX) || -1);
  }
  const near = dirs.includes(g.facing) ? g.facing : (dirs[0] ?? 0);
  const far = dirs.find((d) => d !== near) ?? 0;
  return { near, far };
}

function openBridgeToward(townId, dir) {
  return S.bridges.find((b) => bridgeOpen(b, S.giants)
    && ((b.a === townId && Math.sign(S.giants[b.b].worldX - S.giants[townId].worldX) === dir)
      || (b.b === townId && Math.sign(S.giants[b.a].worldX - S.giants[townId].worldX) === dir))) ?? null;
}

function deckPoint(bridge, u) {
  const a = S.giants[bridge.a];
  const b = S.giants[bridge.b];
  const ha = handPos(a, Math.sign(b.worldX - a.worldX) || 1);
  const hb = handPos(b, Math.sign(a.worldX - b.worldX) || -1);
  const sag = Math.min(46, Math.abs(hb.x - ha.x) * S.zoom * 0.09) / S.zoom;
  return {
    x: ha.x + (hb.x - ha.x) * u,
    y: ha.y + (hb.y - ha.y) * u - Math.sin(u * Math.PI) * sag,
  };
}

function landmarkSpot(landmarkId) {
  const lm = LANDMARKS[landmarkId];
  const g = S.giants[lm.townId];
  const offsets = [-0.21, -0.01, 0.17];
  return { x: g.worldX + g.facing * offsets[lm.slot] * g.height, y: shoulderPos(g).y, townId: lm.townId };
}

function doWake(giantId) {
  const before = new Set(openBridges(S.giants, S.bridges).map((b) => b.id));
  const g = wakeGiant(S.giants, giantId);
  const after = new Set(openBridges(S.giants, S.bridges).map((b) => b.id));
  const opened = [...after].filter((id) => !before.has(id)).length;
  const broken = [...before].filter((id) => !after.has(id)).length;
  cueWake();
  S.shake = 7;
  for (let i = 0; i < 42; i += 1) {
    S.dust.push({
      x: g.worldX + (Math.random() - 0.5) * g.height * 0.8,
      y: Math.random() * 60,
      vx: (Math.random() - 0.5) * 90,
      vy: 40 + Math.random() * 90,
      life: 1,
    });
  }
  refreshRoute();
  toast(`${g.name} is now ${STRIDE_NAMES[g.stride]}: ${opened} hand-bridge${opened === 1 ? '' : 's'} clasped, ${broken} broken. Route re-planned.`, 4.2);
  save();
}

function nextErrand(fromTown) {
  const pool = ERRANDS.filter((e) => e.fromTown === fromTown);
  S.errand = pool[S.delivered % pool.length];
  S.carrying = false;
  S.destTown = S.errand.fromTown;
  refreshRoute();
}

function interact() {
  const p = S.player;
  if (p.zone === 'ground') {
    const townId = nearestTownId(p.x);
    if (Math.abs(S.giants[townId].worldX - p.x) < 190) {
      p.zone = 'town';
      p.townId = townId;
      p.x = S.giants[townId].worldX - 60;
      p.y = shoulderPos(S.giants[townId]).y;
      toast(`You climb to ${S.giants[townId].town}, on the back of ${S.giants[townId].name}.`);
      refreshRoute();
    }
    return;
  }
  if (p.zone !== 'town') return;
  const g = S.giants[p.townId];
  // Collect or deliver at the target landmark
  const targetId = S.carrying ? S.errand.toId : S.errand.fromId;
  const spot = landmarkSpot(targetId);
  if (spot.townId === p.townId && Math.abs(p.x - spot.x) < 85) {
    if (!S.carrying) {
      S.carrying = true;
      S.destTown = S.errand.toTown;
      cuePickup();
      toast(`Collected ${S.errand.parcel}. Carry them to ${LANDMARKS[S.errand.toId].name}, ${LANDMARKS[S.errand.toId].town}.`, 4);
    } else {
      const usedBridge = S.route && S.route.bridgeLegs > 0;
      const total = S.errand.reward + (usedBridge ? S.errand.bridgeBonus : 0);
      S.purse += total;
      S.delivered += 1;
      cueDeliver();
      S.banner = {
        title: `ERRAND COMPLETE  +${total} coins`,
        sub: `reward ${S.errand.reward}${usedBridge ? ` + hand-bridge bonus ${S.errand.bridgeBonus}` : ''} · purse now ${S.purse} coins`,
        until: S.t + 4.5,
      };
      nextErrand(p.townId);
    }
    refreshRoute();
    save();
    return;
  }
  // Cross a clasped hand-bridge from the platform edge facing the neighbour
  const rel = p.x - g.worldX;
  let dir = 0;
  for (const d of [1, -1]) {
    const edge = g.worldX + (d === g.facing ? 0.28 : -0.32) * g.height * g.facing;
    if (Math.abs(p.x - edge) < 0.1 * g.height) dir = d;
  }
  if (dir) {
    const bridge = openBridgeToward(p.townId, dir);
    if (bridge) {
      const toTown = bridge.a === p.townId ? bridge.b : bridge.a;
      S.crossing = {
        bridge, fromTown: p.townId, toTown,
        u: bridge.a === p.townId ? 0 : 1,
        dir: bridge.a === p.townId ? 1 : -1,
      };
      p.zone = 'bridge';
      if (S.mode !== 'cart') S.mode = 'foot';
      toast(S.mode === 'cart' ? 'The arm-rail cart rattles across the clasped hands.' : 'You cross the hand-bridge, high over the plain.');
      return;
    }
    toast(`No hand-bridge clasps that way. Wake a giant with F to change the poses.`, 3.6);
    cueDenied();
    return;
  }
  // Otherwise climb down to the plain
  p.zone = 'ground';
  p.x = g.worldX + (rel >= 0 ? 150 : -150);
  p.y = 0;
  refreshRoute();
}

function setMode(modeId) {
  const p = S.player;
  const place = {
    zone: p.zone === 'town' ? 'shoulder' : p.zone,
    height: p.y,
  };
  if (!canUse(modeId, place)) {
    const mode = TRAVEL.find((m) => m.id === modeId);
    toast(`${mode.name}: ${mode.rule}`, 3.8);
    cueDenied();
    return;
  }
  S.mode = modeId;
  if (modeId === 'balloon' && p.zone !== 'bridge') p.zone = 'air';
  if (modeId === 'glider' && p.zone === 'town') p.zone = 'air';
  if (modeId === 'foot' && p.zone === 'air' && p.y <= 2) p.zone = 'ground';
  toast(TRAVEL.find((m) => m.id === modeId).name);
}

function update(dt) {
  S.t += dt;
  tickAudio(dt, Math.random);
  // Day cycle: dawn, day, dusk, night over four minutes
  if (!SHOT) {
    const cycle = (S.t % 240) / 240;
    S.phase = cycle < 0.2 ? 'dawn' : cycle < 0.55 ? 'day' : cycle < 0.8 ? 'dusk' : 'night';
  }
  // Giants ease into their stride pose after a wake
  for (const g of S.giants) {
    const target = g.stride === 0 ? -0.21 * g.height : g.stride === 2 ? -0.035 * g.height : 0;
    g.liftCur = (g.liftCur ?? target) + (target - (g.liftCur ?? target)) * Math.min(1, dt * 2.6);
  }
  S.dust = S.dust.filter((d) => (d.life -= dt * 0.7) > 0);
  for (const d of S.dust) { d.x += d.vx * dt; d.y += d.vy * dt; }
  S.shake = Math.max(0, S.shake - dt * 14);
  if (SHOT) return;

  const p = S.player;
  const left = S.keys.has('a') || S.keys.has('arrowleft');
  const right = S.keys.has('d') || S.keys.has('arrowright');
  const up = S.keys.has('w') || S.keys.has('arrowup');
  const down = S.keys.has('s') || S.keys.has('arrowdown');
  const speed = TRAVEL.find((m) => m.id === S.mode).speed;

  if (p.zone === 'bridge' && S.crossing) {
    const c = S.crossing;
    const span = Math.abs(S.giants[c.bridge.b].worldX - S.giants[c.bridge.a].worldX);
    c.u += c.dir * (speed / span) * dt;
    const pos = deckPoint(c.bridge, Math.max(0, Math.min(1, c.u)));
    p.x = pos.x;
    p.y = pos.y + 8;
    p.facing = c.dir * Math.sign(S.giants[c.bridge.b].worldX - S.giants[c.bridge.a].worldX);
    p.walkPhase += dt * 9;
    if (c.u >= 1 || c.u <= 0) {
      p.zone = 'town';
      p.townId = c.toTown;
      const g = S.giants[c.toTown];
      p.x = g.worldX - g.facing * 0.18 * g.height;
      p.y = shoulderPos(g).y;
      S.crossing = null;
      if (S.mode === 'cart') S.mode = 'foot';
      toast(`You arrive in ${g.town}.`);
      refreshRoute();
    }
  } else if (p.zone === 'air') {
    if (left) { p.x -= speed * dt; p.facing = -1; }
    if (right) { p.x += speed * dt; p.facing = 1; }
    if (S.mode === 'glider') {
      p.y -= 62 * dt;
      if (up) p.y += 46 * dt;
      if (down) p.y -= 90 * dt;
    } else {
      if (up) p.y += 150 * dt;
      if (down) p.y -= 150 * dt;
    }
    p.y = Math.min(p.y, 780);
    const townId = nearestTownId(p.x);
    const g = S.giants[townId];
    const deckY = shoulderPos(g).y;
    if (p.y <= deckY && Math.abs(p.x - g.worldX) < 0.3 * g.height && p.y > deckY - 130) {
      p.zone = 'town';
      p.townId = townId;
      p.y = deckY;
      S.mode = 'foot';
      toast(`You land in ${g.town}.`);
      refreshRoute();
    } else if (p.y <= 0) {
      p.y = 0;
      p.zone = 'ground';
      S.mode = 'foot';
      refreshRoute();
    }
  } else {
    const move = (right ? 1 : 0) - (left ? 1 : 0);
    if (move) {
      p.facing = move;
      p.x += move * speed * dt;
      p.walkPhase += dt * 10;
    }
    if (p.zone === 'town') {
      const g = S.giants[p.townId];
      const lo = Math.min(g.worldX - 0.32 * g.height * g.facing, g.worldX + 0.28 * g.height * g.facing);
      const hi = Math.max(g.worldX - 0.32 * g.height * g.facing, g.worldX + 0.28 * g.height * g.facing);
      p.x = Math.max(lo, Math.min(hi, p.x));
      p.y = shoulderPos(g).y;
    } else {
      p.y = 0;
      p.x = Math.max(-700, Math.min(13700, p.x));
    }
  }
  // Camera follows the courier
  const targetCam = p.x;
  S.camX += (targetCam - S.camX) * Math.min(1, dt * 3.2);
}

function routeDotsWorld() {
  // Dots from the courier toward the next town on the planned route.
  if (!S.route || S.route.towns.length < 2) return [];
  const nextTown = S.route.towns[1];
  const g = S.giants[nextTown];
  const target = { x: g.worldX, y: shoulderPos(g).y + 30 };
  const from = { x: S.player.x, y: S.player.y + 40 };
  const dots = [];
  const steps = 14;
  for (let i = 1; i <= steps; i += 1) {
    const u = i / steps;
    dots.push({
      x: from.x + (target.x - from.x) * u,
      y: from.y + (target.y - from.y) * u + Math.sin(u * Math.PI) * 46,
    });
  }
  return dots;
}

function render() {
  const view = makeView(S.camX + (S.shake ? (Math.random() - 0.5) * S.shake : 0), S.zoom);
  const zones = [{ x: 0, y: 800 - 68, w: 1280, h: 68 }, { x: 360, y: 0, w: 560, h: 54 }];
  if (!S.shot?.hideQuest && !S.mapOpen) zones.push({ x: 0, y: 0, w: 328, h: 158 });
  if (!S.shot?.hideMinimap && !S.mapOpen) zones.push({ x: 1280 - 242, y: 0, w: 242, h: 158 });
  const labels = new Labels(ctx, zones);
  drawSky(ctx, S.phase, S.t, S.camX);
  drawBackdrop(ctx, view, S.phase, S.t);
  drawPlain(ctx, view, S.phase, S.t);

  const visible = S.giants.filter((g) => Math.abs(view.sx(g.worldX) - 640) < 1050);
  for (const g of visible) {
    const reach = reachDirs(g);
    drawGiant(ctx, view, g, { reachNear: reach.near, reachFar: reach.far, t: S.t, phase: S.phase });
  }
  // Clasped hand-bridge decks between visible giants
  for (const b of S.bridges) {
    if (!bridgeOpen(b, S.giants)) continue;
    const a = S.giants[b.a];
    const c = S.giants[b.b];
    if (Math.abs(view.sx(a.worldX) - 640) > 1150 && Math.abs(view.sx(c.worldX) - 640) > 1150) continue;
    drawBridge(ctx, view,
      handPos(a, Math.sign(c.worldX - a.worldX) || 1),
      handPos(c, Math.sign(a.worldX - c.worldX) || -1),
      S.t);
  }
  // Dust from a wake
  ctx.save();
  for (const d of S.dust) {
    ctx.fillStyle = `rgba(232,217,176,${d.life * 0.5})`;
    ctx.beginPath();
    ctx.arc(view.sx(d.x), view.sy(d.y), 7 + (1 - d.life) * 16, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Target landmark marker in its town
  const targetId = S.carrying ? S.errand.toId : S.errand.fromId;
  const spot = landmarkSpot(targetId);
  if (!S.shot?.hideMarker && !S.mapOpen && Math.abs(view.sx(spot.x) - 640) < 900) {
    const sx = view.sx(spot.x);
    const sy = view.sy(spot.y);
    ctx.save();
    ctx.strokeStyle = 'rgba(255,205,110,0.95)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(sx, sy - 4, 34 + Math.sin(S.t * 4) * 5, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath();
    ctx.moveTo(sx, sy - 96 + Math.sin(S.t * 3) * 6);
    ctx.lineTo(sx - 13, sy - 122 + Math.sin(S.t * 3) * 6);
    ctx.lineTo(sx + 13, sy - 122 + Math.sin(S.t * 3) * 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    labels.add(sx, sy - 148, LANDMARKS[targetId].name, 6, 17, true);
  }

  // Route dots toward the next town
  const dots = S.shot?.hideDots ? [] : routeDotsWorld().map((d) => ({ x: view.sx(d.x), y: view.sy(d.y) }));
  drawRouteDots(ctx, dots, S.t);

  // Shot-only staged vehicles and figures
  if (S.shot) S.shot.stage?.(view, labels);

  // The courier
  const p = S.player;
  const px = view.sx(p.x);
  const py = view.sy(p.y);
  const playerScale = S.zoom * (S.shot?.playerBoost ?? 1.12);
  if (S.mode === 'glider' && p.zone === 'air') {
    drawGlider(ctx, px, py - 118 * playerScale, playerScale, S.t, true);
  } else if (S.mode === 'balloon' && p.zone === 'air') {
    drawBalloon(ctx, px, py - 128 * playerScale, playerScale, S.t);
  } else if (S.mode === 'cart' && p.zone === 'bridge') {
    drawCart(ctx, px, py, playerScale, S.t);
  } else if (!S.shot?.hidePlayer) {
    drawCourier(ctx, px, py, playerScale, {
      facing: p.facing, walkPhase: p.walkPhase, airborne: p.zone === 'air', t: S.t,
    });
  }
  drawBirds(ctx, S.t, S.camX);

  // Town name pills for giants in frame, nearest first
  const byDist = [...visible].sort((a, b) => Math.abs(a.worldX - p.x) - Math.abs(b.worldX - p.x));
  byDist.slice(0, S.shot?.townLabels === false || S.mapOpen ? 0 : 3).forEach((g, i) => {
    const sx = view.sx(g.worldX);
    const sy = GROUND_Y - 0.42 * g.height * S.zoom;
    labels.add(sx, sy, `${g.town} · on ${g.name}`, 8 - i, 19, i === 0);
  });
  if (S.shot) S.shot.labels?.(view, labels);
  labels.draw();

  // HUD
  if (!S.shot?.hideQuest && !S.mapOpen) {
    drawQuestCard(ctx, {
      errand: errandView(S.errand), carrying: S.carrying,
      purse: S.purse, delivered: S.delivered,
    });
  }
  if (!S.shot?.hideMinimap && !S.mapOpen) {
    drawMinimap(ctx, {
      giants: S.giants, bridges: S.bridges, route: S.route,
      playerTown: S.routeFrom ?? nearestTownId(p.x), destTown: S.destTown,
    });
  }
  if (!S.mapOpen) drawTravelPills(ctx, S.mode);
  if (S.banner && S.t < S.banner.until) drawBanner(ctx, S.banner.title, S.banner.sub, !!S.banner.small);
  if (S.toast && S.t < S.toastUntil && !S.mapOpen) drawToast(ctx, S.toast);
  if (S.mapOpen) {
    drawMap(ctx, {
      giants: S.giants, bridges: S.bridges, route: S.route,
      playerTown: S.routeFrom ?? nearestTownId(p.x), destTown: S.destTown,
    });
  }
  drawTitleStrip(ctx, S.shot?.hint ?? HINT);
}

// ---- Deterministic screenshot staging (?shot=cover|map|travel|stride) ----
function setupShot(name) {
  S.t = 12;
  S.phase = 'dusk';
  if (name === 'cover') {
    // Both giant towns whole in frame, courier alone on the clasped bridge,
    // glider and balloon floating empty and labelled as such.
    S.zoom = 0.72;
    S.camX = 490;
    S.carrying = true;
    S.purse = 240;
    S.delivered = 3;
    S.destTown = S.errand.toTown;
    const deck = deckPoint(S.bridges[0], 0.5);
    S.player = { ...S.player, x: deck.x, y: deck.y + 8, zone: 'bridge', facing: 1, walkPhase: 1.2 };
    S.routeFrom = 0;
    S.route = planRoute(S.giants, 0, S.destTown, S.bridges);
    S.shot = {
      playerBoost: 1.25,
      hideDots: true,
      hint: 'Wake a giant with F: its town rides to a new pose and bridges can clasp or break',
      stage(view, labels) {
        drawBalloon(ctx, 470, 128, 0.52, S.t, { passenger: false });
        labels.add(470, 208, 'Balloon · 4 · empty', 5, 16);
        drawGlider(ctx, 820, 150, 0.5, S.t, false);
        labels.add(820, 104, 'Sail-glider · 2 · empty', 5, 16);
        labels.add(640, 560, 'hands clasped · bridge open', 6, 17, true);
        labels.add(view.sx(S.giants[0].worldX - 0.26 * S.giants[0].height), 196, 'Kettle Bell Tower', 5, 16);
      },
    };
  } else if (name === 'map') {
    S.giants[1].stride = 2; // Ossuma mid-stride: bridge 1-2 clasped, 0-1 broken
    S.giants[3].stride = 2;
    S.giants[5].stride = 2; // chord clasp 3-5 open
    S.giants[9].stride = 0;
    S.giants[11].stride = 0; // kneeling chord clasp 9-11 open
    S.mapOpen = true;
    S.destTown = 2;
    S.routeFrom = 0;
    S.route = planRoute(S.giants, 0, 2, S.bridges);
    S.shot = { hideQuest: true, hideMinimap: true, hidePlayer: true, hideDots: true, hideMarker: true, hint: 'Gold clasps stand open; dashed bridges wait for matching stride poses; teal is your route' };
  } else if (name === 'travel') {
    // One courier, flying the glider. Cart, balloon and boots stand empty
    // and labelled; the cart sits mid-rail on the clasped hand-bridge.
    S.zoom = 0.72;
    S.camX = 490;
    S.mode = 'glider';
    S.player = { ...S.player, x: 5000, y: 0, zone: 'ground' };
    S.routeFrom = 0;
    S.destTown = 2;
    S.route = planRoute(S.giants, 0, 2, S.bridges);
    S.shot = {
      hideQuest: true, hideMinimap: true, hidePlayer: true, hideDots: true, hideMarker: true,
      hint: 'Four ways to travel: foot, sail-glider, arm-rail cart and balloon',
      stage(view, labels) {
        const deck = deckPoint(S.bridges[0], 0.5);
        const cartX = view.sx(deck.x);
        const cartY = view.sy(deck.y) - 16;
        drawCart(ctx, cartX, cartY, 0.92, S.t, { driver: false });
        labels.add(cartX, cartY + 64, 'Arm-rail cart · 3 · empty', 6, 17, true);
        drawGlider(ctx, 838, 196, 0.95, S.t, true);
        labels.add(838, 118, 'Sail-glider · 2 · you', 6, 17, true);
        drawBalloon(ctx, 116, 140, 0.62, S.t, { passenger: false });
        labels.add(116, 62, 'Balloon · 4 · empty', 6, 17, true);
        drawBoots(ctx, 520, GROUND_Y + 4, 1.12);
        labels.add(520, GROUND_Y - 104, 'On foot · 1 · empty', 6, 17, true);
      },
    };
  } else if (name === 'stride') {
    // Mechanic proof: Umbrath and Morvain both kneel, bodies and towns sunk,
    // knees on the ground. Their chord hand-bridge clasps open while the
    // ring bridge to standing Skeldra between them hangs broken.
    S.giants[4].stride = 0; // Umbrath kneels
    S.giants[6].stride = 0; // Morvain kneels: their chord hand-bridge clasps
    for (const g of S.giants) g.liftCur = g.stride === 0 ? -0.21 * g.height : 0;
    S.zoom = 0.52;
    S.camX = 4990;
    S.purse = 240;
    S.delivered = 3;
    S.errand = ERRANDS[36]; // collect in Vainmere, on Morvain
    S.carrying = false;
    S.destTown = S.errand.fromTown;
    S.routeFrom = 4;
    S.route = planRoute(S.giants, 4, S.destTown, S.bridges);
    const deck = deckPoint(S.bridges[18], 0.5); // chord bridge 4-6
    S.player = { ...S.player, x: deck.x, y: deck.y + 8, zone: 'bridge', facing: 1, walkPhase: 2.1 };
    S.banner = {
      title: 'STRIDE WAKE · BOTH KNEEL',
      sub: 'towns sink with their giants · chord bridge clasps · ring bridge breaks',
      until: 999,
      small: true,
    };
    S.shot = {
      playerBoost: 1.9,
      townLabels: false,
      hideDots: true,
      hint: 'Two giants kneel and their towns meet: the chord hand-bridge clasps',
      stage(view, labels) {
        // Broken ring bridge Umbrath-Skeldra: dangling stubs and a red gap,
        // lifted clear of the chord deck below so the two never confuse.
        const a = S.giants[4];
        const b = S.giants[5];
        const ha = handPos(a, 1);
        const hb = handPos(b, -1);
        drawBrokenBridge(ctx, view,
          { x: ha.x, y: ha.y + 48 }, { x: hb.x, y: hb.y + 48 }, S.t);
        const midX = (view.sx(a.worldX) + view.sx(b.worldX)) / 2;
        labels.add(midX, 448, 'ring bridge broken', 7, 16, false, 'red');
        labels.add(640, 652, 'chord hand-bridge clasped open', 7, 17, true);
      },
      labels(view, labels) {
        labels.add(view.sx(S.giants[4].worldX), 402, 'Umberford · Umbrath kneeling', 6, 16, true);
        labels.add(view.sx(S.giants[6].worldX), 428, 'Vainmere · Morvain kneeling', 6, 16, true);
        labels.add(view.sx(S.giants[5].worldX), 368, 'Rookhaven · Skeldra standing', 6, 16);
      },
    };
  }
  for (const g of S.giants) {
    if (g.liftCur === undefined) {
      g.liftCur = g.stride === 0 ? -0.21 * g.height : g.stride === 2 ? -0.035 * g.height : 0;
    }
  }
}

// ---- Input ----
window.addEventListener('keydown', (event) => {
  startAudio();
  const key = event.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
  S.keys.add(key);
  if (key === 'm') S.mapOpen = !S.mapOpen;
  if (key === 'escape') S.mapOpen = false;
  if (key === 'n') toast(toggleMute() ? 'Sound off' : 'Sound on');
  if (key === 'e') interact();
  if (key === 'f') {
    const townId = S.player.zone === 'town' ? S.player.townId : nearestTownId(S.player.x);
    if (Math.abs(S.giants[townId].worldX - S.player.x) < 420) doWake(townId);
    else { toast('Stand near a giant to wake it with F.'); cueDenied(); }
  }
  const mode = travelByKey(key);
  if (mode) setMode(mode.id);
});
window.addEventListener('keyup', (event) => S.keys.delete(event.key.toLowerCase()));
canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  S.zoom = Math.max(0.5, Math.min(1.5, S.zoom * (event.deltaY < 0 ? 1.09 : 0.92)));
}, { passive: false });
canvas.addEventListener('click', (event) => {
  startAudio();
  const rect = canvas.getBoundingClientRect();
  const mx = (event.clientX - rect.left) * (1280 / rect.width);
  const my = (event.clientY - rect.top) * (800 / rect.height);
  if (S.mapOpen) {
    const townId = mapTownAt(S, mx, my);
    if (townId >= 0) {
      S.destTown = townId;
      refreshRoute();
      toast(`Route planned to ${S.giants[townId].town}: cost ${S.route.cost}, ${S.route.bridgeLegs} hand-bridge legs.`, 4);
    }
    return;
  }
  // Clicking the minimap plans a route to the nearest chart town
  if (mx > 1280 - 230 && my < 146) {
    let best = -1;
    let bestDist = Infinity;
    S.giants.forEach((g, i) => {
      const px = 1280 - 230 + 12 + (g.mapX / 1000) * 192;
      const py = 14 + 28 + ((g.mapY - 270) / 420) * 90;
      const d = Math.hypot(px - mx, py - my);
      if (d < bestDist) { bestDist = d; best = i; }
    });
    if (best >= 0) {
      S.destTown = best;
      refreshRoute();
      toast(`Route planned to ${S.giants[best].town}: cost ${S.route.cost}, ${S.route.bridgeLegs} hand-bridge legs.`, 4);
    }
  }
});

load();
if (SHOT) setupShot(SHOT);
else {
  S.player.y = shoulderPos(S.giants[0]).y;
  S.camX = S.player.x + 240;
  refreshRoute();
  toast('Collect the parcel in Kettlebrow, then wake giants to open your road east.', 5);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
