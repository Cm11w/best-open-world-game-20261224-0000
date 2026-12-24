// Full atlas map and errand journal overlays. The map is drawn from the
// same tiles as the world, so districts, water, roads, raised sunken roads,
// landmarks, beacons and the route always match what the player sees.

import { FONT, PALETTE, VIEW } from './config.js';
import { DISTRICTS } from './districts.js';
import { coinsLabel, drawMapTiles, panel, stampsLabel, text } from './hud.js';

export function drawFullMap(ctx, state) {
  // Fully opaque backdrop: the world HUD is not drawn under the overlay
  // at all (see render in main.js), so no clipped HUD fragments leak
  // around the map panels.
  ctx.fillStyle = '#0a101a';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const x = 56;
  const y = 76;
  const size = 616;
  panel(ctx, x - 18, y - 18, size + 36, size + 76, 18);
  text(ctx, 'BEACONFALL ATLAS — 9 DISTRICTS', x + size / 2, y - 2, 24, '#ffd98a', 900, 'center');
  drawMapTiles(ctx, state, x, y + 22, size, size - 22, true);
  // District labels over their own ground.
  const scaleX = size / 144;
  const scaleY = (size - 22) / 144;
  for (const district of DISTRICTS) {
    const cx = x + (district.col * 48 + 24) * scaleX;
    const cy = y + 22 + (district.row * 48 + 7) * scaleY;
    ctx.font = `900 17px ${FONT}`;
    const w = ctx.measureText(district.name.toUpperCase()).width + 18;
    ctx.fillStyle = 'rgba(18,30,42,0.72)';
    ctx.beginPath();
    ctx.roundRect(cx - w / 2, cy - 14, w, 28, 8);
    ctx.fill();
    text(ctx, district.name.toUpperCase(), cx, cy + 1, 17, '#fff7e3', 900, 'center');
  }
  // Legend and route summary on the right.
  const lx = x + size + 56;
  const ly = y - 18;
  panel(ctx, lx, ly, 430, 470, 18);
  text(ctx, 'HOW TO READ THE ATLAS', lx + 24, ly + 36, 20, '#ffd98a', 900);
  const rows = [
    ['#ff8a3d', '●', `Lit beacon — its road is raised (${state.lit.size}/18)`],
    ['#8a9aa8', '●', 'Dark beacon — relight it with E beside it'],
    ['#ffe45e', '◆', 'Errand target landmark'],
    ['#ffffff', '◆', `Discovered landmark (${state.player.discovered.size}/27)`],
    ['#ffe45e', '━', 'Raised sunken road — dry crossing'],
    ['#7fb3d5', '━', 'Sunken road — needs its beacon'],
    ['#d9bd8a', '━', 'Road — wheels fly here'],
    ['#3d8fc4', '■', 'Lake, river, sea — take a boat'],
    ['#ff8a3d', '┄', 'Your clicked route'],
    ['#d94f4f', '●', 'You are here'],
  ];
  rows.forEach(([colour, glyph, labelText], i) => {
    const ry = ly + 76 + i * 34;
    text(ctx, glyph, lx + 30, ry, 19, colour, 900, 'center');
    text(ctx, labelText, lx + 56, ry, 16.5, PALETTE.paper, 650);
  });
  const errand = state.errand;
  if (errand) {
    text(ctx, `✉ ${errand.title}`, lx + 24, ly + 428, 17, '#ffe45e', 850);
  }
  text(ctx, 'Click the map to set a route · M or Esc closes', lx + 24, ly + 452, 14.5, '#a8e6dd', 700);
}

export function mapClickToWorld(state, screenX, screenY) {
  const x = 56;
  const y = 76 + 22;
  const size = 616;
  if (screenX < x || screenX > x + size || screenY < y || screenY > y + size - 22) return null;
  return {
    x: ((screenX - x) / size) * 144,
    y: ((screenY - y) / (size - 22)) * 144,
  };
}

export function drawJournal(ctx, state) {
  ctx.fillStyle = '#0a101a';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const x = 190;
  const y = 84;
  const w = 900;
  const h = 620;
  panel(ctx, x, y, w, h, 18);
  const done = state.errands.filter((e) => e.done).length;
  text(ctx, `✉ ERRAND JOURNAL — ${done} / 54 COMPLETE`, x + w / 2, y + 38, 25, '#ffd98a', 900, 'center');
  text(ctx, 'Every errand crosses the atlas. Raised roads keep shortening the trip.', x + w / 2, y + 70, 15.5, '#cfd8e2', 650, 'center');
  // Show a window of errands around the active one.
  const activeId = state.errand ? state.errand.id : 0;
  const start = Math.max(0, Math.min(54 - 11, activeId - 4));
  for (let row = 0; row < 11; row++) {
    const errand = state.errands[start + row];
    if (!errand) break;
    const ry = y + 108 + row * 42;
    const isActive = state.errand && errand.id === state.errand.id;
    if (isActive) {
      ctx.fillStyle = 'rgba(255,200,87,0.18)';
      ctx.beginPath();
      ctx.roundRect(x + 22, ry - 19, w - 44, 38, 9);
      ctx.fill();
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    text(ctx, errand.done ? '✓' : isActive ? '▶' : '·', x + 48, ry, 19, errand.done ? '#7ed957' : '#ffe45e', 900, 'center');
    text(ctx, `${errand.id + 1}. ${errand.icon} ${errand.title}`, x + 76, ry, 17.5,
      errand.done ? '#8a9aa8' : PALETTE.paper, isActive ? 850 : 650);
    text(ctx, `${coinsLabel(errand.rewardCoins)} · ${stampsLabel(errand.rewardStamps)}`, x + w - 36, ry, 15, '#a8e6dd', 700, 'right');
  }
  if (state.errand) {
    text(ctx, state.errand.detail, x + w / 2, y + h - 58, 15.5, '#ffe9b8', 650, 'center');
  }
  text(ctx, 'Tab or Esc closes the journal', x + w / 2, y + h - 28, 14.5, '#a8e6dd', 700, 'center');
}
