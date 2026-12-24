// Heads-up display: title strip with the mechanic and counts, the active
// errand card, minimap with route and markers, compass, progress panel,
// travel mode, stamina, context prompt, toasts and the pause overlay.

import { COUNTS, FONT, MECHANIC, PALETTE, TILE_KIND, TITLE, VIEW, clamp, formatDistance } from './config.js';
import { DISTRICTS } from './districts.js';
import { BEACONS, LANDMARKS } from './landmarks.js';
import { modeLabel } from './vehicles.js';

export function panel(ctx, x, y, w, h, radius = 12) {
  ctx.fillStyle = PALETTE.panel;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

export function text(ctx, value, x, y, size, colour = PALETTE.paper, weight = 700, align = 'left') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

export function drawHud(ctx, state) {
  drawTitleStrip(ctx, state);
  drawTaskCard(ctx, state);
  drawMinimap(ctx, state, VIEW.width - 238, 66, 222, 222);
  drawProgress(ctx, state);
  drawCompass(ctx, state);
  drawBottomBar(ctx, state);
  if (state.toast && state.time < state.toast.until) drawToast(ctx, state);
  if (state.banner && state.time < state.banner.until) drawBanner(ctx, state);
  if (state.paused) drawPause(ctx);
}

export function coinsLabel(count) {
  return `${count} coin${count === 1 ? '' : 's'}`;
}

export function stampsLabel(count) {
  return `${count} stamp${count === 1 ? '' : 's'}`;
}

export function drawTitleStrip(ctx, state) {
  ctx.fillStyle = 'rgba(14,24,36,0.92)';
  ctx.fillRect(0, 0, VIEW.width, 56);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(0, 56, VIEW.width, 3);
  text(ctx, `🔥 ${TITLE}`, 16, 29, 25, '#ffd98a', 900);
  const titleWidth = ctx.measureText(`🔥 ${TITLE}`).width;
  text(ctx, MECHANIC, titleWidth + 38, 29, 16.5, PALETTE.paper, 700);
  text(ctx, COUNTS, VIEW.width - 14, 29, 15, '#a8e6dd', 800, 'right');
  void state;
}

function drawTaskCard(ctx, state) {
  const x = 14;
  const y = 66;
  const w = 352;
  const h = 128;
  panel(ctx, x, y, w, h);
  const errand = state.errand;
  const done = state.errands.filter((e) => e.done).length;
  text(ctx, `✉ ERRAND ${done + (errand ? 1 : 0)} / 54`, x + 16, y + 24, 15, PALETTE.gold, 900);
  text(ctx, state.districtName.toUpperCase(), x + w - 16, y + 24, 13, '#9fd0e8', 800, 'right');
  if (!errand) {
    text(ctx, 'All 54 errands complete!', x + 16, y + 58, 20, PALETTE.paper, 800);
    text(ctx, 'The atlas is whole again.', x + 16, y + 88, 15, '#cfd8e2', 600);
    return;
  }
  const titleText = `${errand.icon} ${errand.title}`;
  ctx.font = `850 19.5px ${FONT}`;
  const titleSize = Math.min(19.5, 19.5 * (w - 64) / Math.max(1, ctx.measureText(titleText).width));
  text(ctx, titleText, x + 16, y + 56, titleSize, PALETTE.paper, 850);
  const dx = errand.targetX - state.player.x;
  const dy = errand.targetY - state.player.y;
  const dist = Math.hypot(dx, dy);
  const bearing = bearingLabel(dx, dy);
  text(ctx, `→ ${errand.toName} · ${formatDistance(dist)} ${bearing}`, x + 16, y + 84, 15.5, '#a8e6dd', 750);
  text(ctx, `Reward ${coinsLabel(errand.rewardCoins)} · ${stampsLabel(errand.rewardStamps)}   [Tab] journal`, x + 16, y + 110, 14, '#cfd8e2', 600);
  // Direction arrow, pointing along the isometric screen vector to the
  // target so it agrees with where the target sits on screen.
  const ax = x + w - 26;
  const ay = y + 84;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(Math.atan2((dx + dy) / 2, dx - dy) + Math.PI / 2);
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.moveTo(0, -15); ctx.lineTo(10, 10); ctx.lineTo(0, 4); ctx.lineTo(-10, 10);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function bearingLabel(dx, dy) {
  // Bearing from the isometric screen vector (right = dx - dy, down =
  // (dx + dy) / 2), not the raw world vector: on screen the lighthouse
  // up and to the right of the boat must read NE, not NW.
  const names = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
  const screenAngle = Math.atan2((dx + dy) / 2, dx - dy);
  const index = Math.round(((screenAngle * 180 / Math.PI) + 360) / 45) % 8;
  return names[index];
}

export function drawMinimap(ctx, state, x, y, w, h) {
  panel(ctx, x - 6, y - 6, w + 12, h + 34);
  text(ctx, 'ATLAS MAP  [M]', x + 4, y + h + 15, 14, PALETTE.gold, 900);
  text(ctx, `${state.lit.size}/18 lit`, x + w - 2, y + h + 15, 13.5, '#a8e6dd', 750, 'right');
  drawMapTiles(ctx, state, x, y, w, h, false);
}

export function drawMapTiles(ctx, state, x, y, w, h, labelled) {
  const scaleX = w / state.world.width;
  const scaleY = h / state.world.height;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.clip();
  // District ground.
  for (const district of DISTRICTS) {
    ctx.fillStyle = district.map;
    ctx.fillRect(x + district.col * 48 * scaleX, y + district.row * 48 * scaleY, 48 * scaleX, 48 * scaleY);
  }
  // Water, roads and raised roads from the real tiles, 2x2 sampled.
  for (let ty = 0; ty < state.world.height; ty += 2) {
    for (let tx = 0; tx < state.world.width; tx += 2) {
      const kind = state.world.tiles[ty * state.world.width + tx];
      if (kind === TILE_KIND.WATER) ctx.fillStyle = '#3d8fc4';
      else if (kind === TILE_KIND.SUNKEN_ROAD) ctx.fillStyle = '#7fb3d5';
      else if (kind === TILE_KIND.RAISED_ROAD) ctx.fillStyle = '#ffe45e';
      else if (kind === TILE_KIND.ROAD || kind === TILE_KIND.PLAZA) ctx.fillStyle = 'rgba(217,189,138,0.9)';
      else continue;
      ctx.fillRect(x + tx * scaleX, y + ty * scaleY, scaleX * 2 + 0.6, scaleY * 2 + 0.6);
    }
  }
  ctx.strokeStyle = 'rgba(18,30,42,0.35)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 3; i++) {
    ctx.beginPath(); ctx.moveTo(x + i * 48 * scaleX, y); ctx.lineTo(x + i * 48 * scaleX, y + h); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, y + i * 48 * scaleY); ctx.lineTo(x + w, y + i * 48 * scaleY); ctx.stroke();
  }
  // Route.
  if (state.player.route && state.player.route.length > 1) {
    ctx.strokeStyle = '#ff8a3d';
    ctx.lineWidth = labelled ? 3.4 : 2.6;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    state.player.route.forEach((node, i) => {
      const px = x + node.x * scaleX;
      const py = y + node.y * scaleY;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Landmarks and beacons.
  for (const mark of LANDMARKS) {
    const px = x + (mark.x + 0.5) * scaleX;
    const py = y + (mark.y + 0.5) * scaleY;
    const isTarget = state.errand && state.errand.toId === mark.id;
    ctx.fillStyle = isTarget ? '#ffe45e' : state.player.discovered.has(mark.id) ? '#ffffff' : 'rgba(255,255,255,0.55)';
    ctx.strokeStyle = 'rgba(18,30,42,0.8)';
    ctx.lineWidth = 1;
    const r = isTarget ? 5.5 : labelled ? 3.6 : 2.6;
    ctx.beginPath();
    ctx.moveTo(px, py - r); ctx.lineTo(px + r, py); ctx.lineTo(px, py + r); ctx.lineTo(px - r, py);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  for (const beacon of BEACONS) {
    const px = x + (beacon.x + 0.5) * scaleX;
    const py = y + (beacon.y + 0.5) * scaleY;
    ctx.fillStyle = state.lit.has(beacon.id) ? '#ff8a3d' : '#5a6a7a';
    ctx.strokeStyle = '#fff7e3';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(px, py, labelled ? 4.6 : 3.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  // Player arrow.
  const px = x + state.player.x * scaleX;
  const py = y + state.player.y * scaleY;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#17222e';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(px, py, labelled ? 6 : 4.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#d94f4f';
  ctx.beginPath(); ctx.arc(px, py, labelled ? 3 : 2.3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,214,140,0.65)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.stroke();
}

function drawProgress(ctx, state) {
  const x = VIEW.width - 238;
  const y = 66 + 222 + 44;
  panel(ctx, x, y, 222, 104);
  const done = state.errands.filter((e) => e.done).length;
  text(ctx, `🔥 Beacons ${state.lit.size}/18`, x + 14, y + 22, 16, '#ffd28a', 850);
  text(ctx, `◆ Landmarks ${state.player.discovered.size} / 27`, x + 14, y + 48, 16, PALETTE.paper, 800);
  text(ctx, `✉ Errands ${done} / 54`, x + 14, y + 74, 16, PALETTE.paper, 800);
  text(ctx, `◉ ${coinsLabel(state.player.coins)} · ✦ ${stampsLabel(state.player.stamps)}`, x + 14, y + 96, 13.5, '#a8e6dd', 700);
  // Beacon progress bar.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(x + 146, y + 15, 62, 12, 6); ctx.fill();
  ctx.fillStyle = PALETTE.ember;
  ctx.beginPath(); ctx.roundRect(x + 146, y + 15, 62 * clamp(state.lit.size / 18, 0, 1), 12, 6); ctx.fill();
}

function drawCompass(ctx, state) {
  const cx = VIEW.width / 2;
  const y = 66;
  panel(ctx, cx - 130, y, 260, 34, 17);
  const facing = state.player.facing;
  const points = [['N', -Math.PI / 2], ['E', 0], ['S', Math.PI / 2], ['W', Math.PI]];
  for (const [letter, angle] of points) {
    let diff = angle - facing;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const px = cx + diff * 62;
    if (px < cx - 118 || px > cx + 118) continue;
    text(ctx, letter, px, y + 17, letter === 'N' ? 18 : 15, letter === 'N' ? '#ff8a8a' : PALETTE.paper, 900, 'center');
  }
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.moveTo(cx - 6, y + 4); ctx.lineTo(cx + 6, y + 4); ctx.lineTo(cx, y + 13);
  ctx.closePath(); ctx.fill();
}

function drawBottomBar(ctx, state) {
  const y = VIEW.height - 52;
  ctx.fillStyle = 'rgba(14,24,36,0.92)';
  ctx.fillRect(0, y, VIEW.width, 52);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(0, y, VIEW.width, 3);
  const mode = modeLabel(state.player.mode);
  const modeIcon = { foot: '👣', bicycle: '🚲', boat: '⛵', sailCart: '🛒' }[state.player.mode] || '👣';
  panel(ctx, 14, y - 58, 250, 48, 10);
  text(ctx, `${modeIcon} TRAVEL: ${mode.toUpperCase()}`, 28, y - 40, 17, '#ffd98a', 900);
  text(ctx, state.travelHint, 28, y - 19, 13, '#cfd8e2', 600);
  // Stamina.
  panel(ctx, 272, y - 58, 150, 48, 10);
  text(ctx, 'STAMINA', 282, y - 42, 12.5, '#cfd8e2', 800);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(282, y - 30, 130, 11, 5); ctx.fill();
  ctx.fillStyle = state.player.stamina > 0.25 ? '#7ed957' : '#ff8a3d';
  ctx.beginPath(); ctx.roundRect(282, y - 30, 130 * clamp(state.player.stamina, 0, 1), 11, 5); ctx.fill();
  const clock = clockLabel(state.dayT);
  if (state.prompt) {
    ctx.font = `800 17px ${FONT}`;
    const w = ctx.measureText(state.prompt).width + 36;
    panel(ctx, VIEW.width / 2 - w / 2, y - 64, w, 42, 10);
    text(ctx, state.prompt, VIEW.width / 2, y - 43, 17, '#ffe45e', 850, 'center');
  }
  text(ctx, 'WASD move · Shift run · Click = route · E interact · F mount · M map · Tab journal · Wheel zoom · P pause',
    VIEW.width / 2 - 70, y + 27, 15.5, PALETTE.paper, 650, 'center');
  text(ctx, `${clock} · ${state.weatherLabel}`, VIEW.width - 16, y + 27, 14, '#a8e6dd', 750, 'right');
}

export function clockLabel(dayT) {
  const hours = (dayT * 24 + 6) % 24;
  const hh = Math.floor(hours);
  const mm = Math.floor((hours - hh) * 60);
  const phase = hours < 5 ? 'Night' : hours < 8 ? 'Dawn' : hours < 12 ? 'Morning'
    : hours < 17 ? 'Afternoon' : hours < 20 ? 'Dusk' : 'Night';
  return `${phase} ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

function drawToast(ctx, state) {
  const toast = state.toast;
  ctx.font = `800 18px ${FONT}`;
  const w = Math.min(700, ctx.measureText(toast.text).width + 48);
  const x = 692 - w / 2;
  const y = 110;
  panel(ctx, x, y, w, 46, 12);
  text(ctx, toast.text, 692, y + 24, 17.5, toast.colour || '#ffe45e', 850, 'center');
}

function drawBanner(ctx, state) {
  const banner = state.banner;
  const w = 640;
  const x = VIEW.width / 2 - w / 2;
  const y = 146;
  panel(ctx, x, y, w, 92, 16);
  text(ctx, banner.title, VIEW.width / 2, y + 32, 27, '#ffd98a', 900, 'center');
  text(ctx, banner.body, VIEW.width / 2, y + 66, 17, PALETTE.paper, 700, 'center');
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(10,16,26,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, VIEW.width / 2 - 260, VIEW.height / 2 - 120, 520, 240, 18);
  text(ctx, 'PAUSED', VIEW.width / 2, VIEW.height / 2 - 76, 40, '#ffd98a', 900, 'center');
  text(ctx, 'Every beacon you relight raises a sunken road.', VIEW.width / 2, VIEW.height / 2 - 30, 17, PALETTE.paper, 700, 'center');
  text(ctx, 'WASD move · Click route · E relight / deliver', VIEW.width / 2, VIEW.height / 2 + 8, 16, '#cfd8e2', 650, 'center');
  text(ctx, 'F bicycle · boat · sail-cart · M atlas map', VIEW.width / 2, VIEW.height / 2 + 38, 16, '#cfd8e2', 650, 'center');
  text(ctx, 'Press P or Esc to keep exploring', VIEW.width / 2, VIEW.height / 2 + 82, 16, '#a8e6dd', 800, 'center');
}
