// Heads-up display: title strip with the mechanic and the counts, the
// delivery task card, the always-on paper minimap with route and creases,
// travel-mode pills, purse, banner and context prompt.
import { DISTRICTS, WORLD_W, WORLD_H, districtAt } from './districts.js';
import { LANDMARKS } from './landmarks.js';
import { FOLD_PAIRS, GATES } from './folds.js';
import { TRAVEL_MODES } from './travel.js';
import { INK, roundedRect } from './render-paper.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;

function pill(ctx, x, y, w, h, fill, strokeWidth = 2.5) {
  ctx.fillStyle = fill;
  roundedRect(ctx, x, y, w, h, 11);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = strokeWidth;
  ctx.stroke();
}

export function drawTitleStrip(ctx) {
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(0, 0, VIEW_W, 68);
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(0, 68, VIEW_W, 5);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff6e0';
  ctx.font = '900 37px Georgia, serif';
  ctx.fillText('CREASEBOUND', 22, 36);
  ctx.fillStyle = '#f2c230';
  ctx.font = 'italic 700 19px Georgia, serif';
  ctx.fillText('Fold the paper continent so far cities touch', 322, 27);
  ctx.fillStyle = '#e8dcc0';
  ctx.font = '700 15.5px Georgia, serif';
  ctx.fillText('Press F at a crease gate: two far districts fold together, one road seals shut', 322, 52);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fff6e0';
  ctx.font = '800 17px Georgia, serif';
  ctx.fillText('12 districts · 36 landmarks · 24 crease gates', VIEW_W - 20, 26);
  ctx.fillStyle = '#f2c230';
  ctx.fillText('72 deliveries · 4 ways to travel', VIEW_W - 20, 52);
}

export function drawTaskCard(ctx, state) {
  const d = state.delivery;
  const from = LANDMARKS[d.from];
  const to = LANDMARKS[d.to];
  const x = 16, y = 88, w = 322, h = 132;
  pill(ctx, x, y, w, h, 'rgba(255,248,228,0.97)');
  ctx.fillStyle = '#c0392b';
  roundedRect(ctx, x, y, w, 34, 11); ctx.fill();
  ctx.fillRect(x, y + 22, w, 12);
  ctx.fillStyle = '#fff6e0';
  ctx.font = '900 17px Georgia, serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('✉ DELIVERY ' + (state.done + 1) + ' OF 72', x + 14, y + 18);
  ctx.textAlign = 'right';
  ctx.fillText(d.baseReward + ' stamps', x + w - 14, y + 18);
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = '800 18px Georgia, serif';
  const stage = state.stage === 'pickup' ? 'Collect the ' : 'Deliver the ';
  ctx.fillText(stage + d.parcel, x + 14, y + 56);
  ctx.font = '700 15.5px Georgia, serif';
  ctx.fillStyle = '#5a4632';
  ctx.fillText(from.name + '  →  ' + to.name, x + 14, y + 82);
  ctx.fillStyle = state.routeUsesFold ? '#c0392b' : '#2e6f6a';
  ctx.font = '800 15px Georgia, serif';
  const hint = state.routeUsesFold
    ? 'Fold route — bonus stamps! (' + state.routeCost.toFixed(1) + ' steps)'
    : 'Route ' + state.routeCost.toFixed(1) + ' steps · fold to shorten';
  ctx.fillText(hint, x + 14, y + 108);
}

export function drawMinimap(ctx, state) {
  const w = 304, h = 210, x = VIEW_W - w - 16, y = 88;
  pill(ctx, x, y, w, h, 'rgba(255,248,228,0.97)');
  ctx.fillStyle = INK;
  ctx.font = '900 15px Georgia, serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('PAPER MAP', x + 12, y + 17);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#c0392b';
  ctx.fillText('M = full map', x + w - 12, y + 17);
  const mx = x + 12, my = y + 32, mw = w - 24, mh = h - 46;
  const sx = mw / WORLD_W, sy = mh / WORLD_H;
  for (const d of DISTRICTS) {
    const cx = mx + (d.id % 4) * (mw / 4);
    const cy = my + Math.floor(d.id / 4) * (mh / 3);
    ctx.fillStyle = d.paper;
    ctx.fillRect(cx + 1, cy + 1, mw / 4 - 2, mh / 3 - 2);
    ctx.strokeStyle = 'rgba(43,33,24,0.5)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(cx + 1, cy + 1, mw / 4 - 2, mh / 3 - 2);
    ctx.fillStyle = d.ink;
    ctx.font = '800 9.5px Georgia, serif';
    ctx.textAlign = 'center';
    const words = d.name.split(' ');
    ctx.fillText(words[0], cx + mw / 8, cy + 11);
    if (words[1]) ctx.fillText(words.slice(1).join(' '), cx + mw / 8, cy + 22);
  }
  // Crease lines: faint for every pair, bold red where folded.
  for (const pair of FOLD_PAIRS) {
    const ga = GATES.find((g) => g.pair === pair.id && g.district === pair.a);
    const gb = GATES.find((g) => g.pair === pair.id && g.district === pair.b);
    const folded = state.folded.has(pair.id);
    ctx.strokeStyle = folded ? '#c0392b' : 'rgba(192,57,43,0.28)';
    ctx.lineWidth = folded ? 3 : 1.4;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(mx + ga.x * sx, my + ga.y * sy);
    ctx.lineTo(mx + gb.x * sx, my + gb.y * sy);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  // Route dots.
  const pts = [{ x: state.player.x, y: state.player.y }, ...state.route.points];
  ctx.strokeStyle = '#1d4e89';
  ctx.lineWidth = 3.4;
  ctx.setLineDash([1, 7]);
  ctx.lineCap = 'round';
  ctx.beginPath();
  pts.forEach((p, i) => {
    const px = mx + p.x * sx, py = my + p.y * sy;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.stroke();
  ctx.setLineDash([]);
  // Target star and player dot.
  const target = state.objective;
  ctx.fillStyle = '#c0392b';
  ctx.font = '900 19px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('★', mx + target.x * sx, my + target.y * sy);
  ctx.fillStyle = '#fffdf4';
  ctx.beginPath(); ctx.arc(mx + state.player.x * sx, my + state.player.y * sy, 7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = '#c0392b';
  ctx.beginPath(); ctx.arc(mx + state.player.x * sx, my + state.player.y * sy, 3.4, 0, Math.PI * 2); ctx.fill();
}

export function drawBottomBar(ctx, state) {
  const y = VIEW_H - 54;
  ctx.fillStyle = 'rgba(43,33,24,0.94)';
  ctx.fillRect(0, y, VIEW_W, 54);
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(0, y, VIEW_W, 4);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#e8dcc0';
  ctx.font = '700 15px Georgia, serif';
  ctx.fillText('WASD move · click route · E use · F fold · M map', 18, y + 29);
  // Travel pills.
  let px = 468;
  for (const mode of TRAVEL_MODES) {
    const active = state.mode === mode.id;
    const label = mode.key + ' ' + mode.name.replace('Paper crane glider', 'Crane').replace('On foot', 'Foot');
    ctx.font = '800 15px Georgia, serif';
    const w = ctx.measureText(label).width + 24;
    pill(ctx, px, y + 11, w, 33, active ? '#f2c230' : 'rgba(255,248,228,0.16)', 2);
    ctx.fillStyle = active ? INK : '#e8dcc0';
    ctx.textAlign = 'center';
    ctx.fillText(label, px + w / 2, y + 28);
    px += w + 9;
  }
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fff6e0';
  ctx.font = '900 17px Georgia, serif';
  const district = DISTRICTS[districtAt(state.player.x, state.player.y)].name;
  ctx.fillText('✉ ' + state.purse + ' stamps · ' + state.done + ' delivered · ' + state.foldCount + ' folds', VIEW_W - 18, y + 20);
  ctx.fillStyle = '#f2c230';
  ctx.font = '700 14px Georgia, serif';
  ctx.fillText(district + ' · ' + state.dayLabel, VIEW_W - 18, y + 41);
}

export function drawBanner(ctx, state) {
  if (!state.banner || state.time > state.bannerUntil) return;
  let fontSize = 24;
  ctx.font = '900 ' + fontSize + 'px Georgia, serif';
  while (ctx.measureText(state.banner).width > 560 && fontSize > 15) {
    fontSize -= 1;
    ctx.font = '900 ' + fontSize + 'px Georgia, serif';
  }
  const w = Math.min(612, ctx.measureText(state.banner).width + 52);
  const x = (VIEW_W - w) / 2, y = 92;
  pill(ctx, x, y, w, 52, 'rgba(192,57,43,0.97)', 3);
  ctx.fillStyle = '#fff6e0';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(state.banner, VIEW_W / 2, y + 27);
}

export function drawPrompt(ctx, state) {
  if (!state.prompt) return;
  ctx.font = '800 18px Georgia, serif';
  const w = ctx.measureText(state.prompt).width + 44;
  const x = (VIEW_W - w) / 2, y = VIEW_H - 116;
  pill(ctx, x, y, w, 44, 'rgba(255,248,228,0.97)', 3);
  ctx.fillStyle = INK;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(state.prompt, VIEW_W / 2, y + 23);
}

// Screen-space rects the HUD will cover, so world labels can be culled
// instead of sliding underneath the task card, minimap, banner or prompt.
export function hudOccluders(ctx, state) {
  const rects = [
    { x: 0, y: 0, w: VIEW_W, h: 76 },          // title strip
    { x: 10, y: 82, w: 334, h: 144 },          // task card
    { x: VIEW_W - 326, y: 82, w: 316, h: 222 }, // minimap
    { x: 0, y: VIEW_H - 58, w: VIEW_W, h: 58 }, // bottom bar
  ];
  if (state.banner && state.time <= state.bannerUntil) {
    let fontSize = 24;
    ctx.font = '900 ' + fontSize + 'px Georgia, serif';
    while (ctx.measureText(state.banner).width > 560 && fontSize > 15) {
      fontSize -= 1;
      ctx.font = '900 ' + fontSize + 'px Georgia, serif';
    }
    const w = Math.min(612, ctx.measureText(state.banner).width + 52);
    rects.push({ x: (VIEW_W - w) / 2, y: 88, w, h: 60 });
  }
  if (state.prompt) {
    ctx.font = '800 18px Georgia, serif';
    const w = ctx.measureText(state.prompt).width + 44;
    rects.push({ x: (VIEW_W - w) / 2, y: VIEW_H - 120, w, h: 52 });
  }
  return rects;
}

export function drawHud(ctx, state) {
  drawTitleStrip(ctx);
  drawTaskCard(ctx, state);
  drawMinimap(ctx, state);
  drawBanner(ctx, state);
  drawPrompt(ctx, state);
  drawBottomBar(ctx, state);
}
