// Heads-up display: quest card, purse, travel pills, minimap and the title
// strip that carries the counts. Drawn in screen space over the world.
import { TRAVEL } from './travel.js';
import { townMapPos } from './giants.js';
import { bridgeOpen } from './bridges.js';

export const TITLE = 'TITANSTEP';
export const COUNTS_LINE = '14 giant towns · 42 landmarks · 28 hand-bridges · 84 errands · 4 ways to travel';

function panel(ctx, x, y, w, h, fill = 'rgba(16,20,38,0.86)') {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.strokeStyle = 'rgba(242,181,84,0.65)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawQuestCard(ctx, state) {
  const { errand, carrying, purse, delivered } = state;
  panel(ctx, 14, 14, 302, 132);
  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f2b544';
  ctx.font = '700 13.5px Georgia, serif';
  ctx.fillText(carrying ? 'ERRAND · CARRYING' : 'ERRAND · COLLECT', 30, 38);
  ctx.fillStyle = '#f4ead2';
  ctx.font = '700 21px Georgia, serif';
  const head = errand ? `${errand.parcel}` : 'All errands done';
  ctx.fillText(head[0].toUpperCase() + head.slice(1), 30, 64);
  ctx.font = '400 15.5px Georgia, serif';
  ctx.fillStyle = '#d8cdb2';
  if (errand) {
    ctx.fillText(`from ${errand.fromName}`, 30, 88);
    ctx.fillText(`to ${errand.toName}`, 30, 108);
    ctx.fillStyle = '#ffd98a';
    ctx.font = '700 15.5px Georgia, serif';
    ctx.fillText(`reward ${errand.reward} · bridge bonus +${errand.bridgeBonus}`, 30, 130);
  }
  // Purse, top right of the card
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd98a';
  ctx.font = '700 22px Georgia, serif';
  ctx.fillText(`${purse}`, 300, 40);
  ctx.font = '400 12px Georgia, serif';
  ctx.fillStyle = '#d8cdb2';
  ctx.fillText(`coins · ${delivered} delivered`, 300, 58);
  ctx.restore();
}

export function drawMinimap(ctx, state) {
  const { giants, bridges, route, playerTown, destTown } = state;
  const x0 = 1280 - 230;
  const y0 = 14;
  const w = 216;
  const h = 132;
  panel(ctx, x0, y0, w, h);
  const px = (mx) => x0 + 12 + (mx / 1000) * (w - 24);
  const py = (my) => y0 + 28 + ((my - 270) / 420) * (h - 42);
  ctx.save();
  ctx.fillStyle = '#f2b544';
  ctx.font = '700 13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('CHART OF GIANTS · M', x0 + 12, y0 + 20);
  // Bridges: gold when clasped, faint dashes when apart
  for (const b of bridges) {
    const a = townMapPos(giants[b.a]);
    const c = townMapPos(giants[b.b]);
    const open = bridgeOpen(b, giants);
    ctx.strokeStyle = open ? 'rgba(242,181,84,0.9)' : 'rgba(180,190,215,0.28)';
    ctx.lineWidth = open ? 2.4 : 1.2;
    ctx.setLineDash(open ? [] : [4, 5]);
    ctx.beginPath();
    ctx.moveTo(px(a.x), py(a.y));
    ctx.lineTo(px(c.x), py(c.y));
    ctx.stroke();
  }
  ctx.setLineDash([]);
  // Planned route over the top, thick teal so it never reads as a bridge
  if (route && route.towns.length > 1) {
    ctx.strokeStyle = '#2ee6c8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    route.towns.forEach((townId, i) => {
      const p = townMapPos(giants[townId]);
      if (i === 0) ctx.moveTo(px(p.x), py(p.y)); else ctx.lineTo(px(p.x), py(p.y));
    });
    ctx.stroke();
  }
  giants.forEach((g, i) => {
    const p = townMapPos(g);
    ctx.fillStyle = i === destTown ? '#ff9a5c' : i === playerTown ? '#7ae0c3' : '#e8d9b0';
    ctx.beginPath();
    ctx.arc(px(p.x), py(p.y), i === destTown || i === playerTown ? 5.4 : 3.6, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

export function drawTravelPills(ctx, activeMode) {
  // Top-centre row, clear of the giants' feet and the title strip
  ctx.save();
  ctx.font = '700 15px Georgia, serif';
  const widths = TRAVEL.map((mode) => ctx.measureText(`${mode.key} ${mode.name}`).width + 26);
  let x = (1280 - (widths.reduce((a, b) => a + b, 0) + 30)) / 2;
  const y = 14;
  TRAVEL.forEach((mode, i) => {
    const label = `${mode.key} ${mode.name}`;
    const w = widths[i];
    const active = mode.id === activeMode;
    ctx.fillStyle = active ? 'rgba(242,181,84,0.97)' : 'rgba(16,20,38,0.85)';
    ctx.strokeStyle = 'rgba(242,181,84,0.75)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(x, y, w, 32, 16);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = active ? '#2a1e10' : '#f4ead2';
    ctx.textAlign = 'center';
    ctx.fillText(label, x + w / 2, y + 21);
    x += w + 10;
  });
  ctx.restore();
}

export function drawTitleStrip(ctx, hint) {
  ctx.save();
  const grad = ctx.createLinearGradient(0, 800 - 68, 0, 800);
  grad.addColorStop(0, 'rgba(13,16,32,0.92)');
  grad.addColorStop(1, 'rgba(20,16,30,0.97)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 800 - 68, 1280, 68);
  ctx.fillStyle = '#f2b544';
  ctx.fillRect(0, 800 - 68, 1280, 2.5);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd98a';
  ctx.font = '900 42px Georgia, serif';
  ctx.fillText(TITLE, 20, 800 - 18);
  const titleW = ctx.measureText(TITLE).width;
  // Counts big and high-contrast: gold numerals, white words
  let cx = 38 + titleW;
  const parts = [['14', ' giant towns · '], ['42', ' landmarks · '], ['28', ' hand-bridges · '], ['84', ' errands · '], ['4', ' ways to travel']];
  for (const [num, word] of parts) {
    ctx.fillStyle = '#ffc95e';
    ctx.font = '900 27px Georgia, serif';
    ctx.fillText(num, cx, 800 - 36);
    cx += ctx.measureText(num).width;
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 22px Georgia, serif';
    ctx.fillText(word, cx, 800 - 36);
    cx += ctx.measureText(word).width;
  }
  ctx.fillStyle = '#c3cde6';
  ctx.font = '400 16px Georgia, serif';
  ctx.fillText(hint, 38 + titleW, 800 - 12);
  ctx.restore();
}

export function drawBanner(ctx, title, sub, small = false) {
  ctx.save();
  const w = small ? 560 : 584;
  const h = small ? 62 : 104;
  const x = (1280 - w) / 2;
  const y = small ? 56 : 108;
  panel(ctx, x, y, w, h, 'rgba(24,32,24,0.92)');
  ctx.strokeStyle = '#7ae0c3';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#a9f0d4';
  ctx.font = small ? '900 23px Georgia, serif' : '900 34px Georgia, serif';
  ctx.fillText(title, 640, y + (small ? 27 : 46));
  ctx.fillStyle = '#f4ead2';
  ctx.font = small ? '400 16px Georgia, serif' : '400 20px Georgia, serif';
  ctx.fillText(sub, 640, y + (small ? 50 : 80));
  ctx.restore();
}

export function drawToast(ctx, text) {
  ctx.save();
  ctx.font = '700 20px Georgia, serif';
  const w = ctx.measureText(text).width + 44;
  panel(ctx, (1280 - w) / 2, 800 - 68 - 112, w, 44);
  ctx.fillStyle = '#f4ead2';
  ctx.textAlign = 'center';
  ctx.fillText(text, 640, 800 - 68 - 83);
  ctx.restore();
}
