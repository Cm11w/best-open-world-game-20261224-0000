// Full chart of the plain: all 14 giant towns as little giant-and-town
// icons over tinted regions, every hand-bridge (gold when clasped, dashed
// when the stride poses do not match, long chords dimmer), the planned
// route in thick teal and a legend. Clicking a town plans a route to it.
import { townMapPos, STRIDE_NAMES } from './giants.js';
import { bridgeOpen } from './bridges.js';

export const MAP_BOX = { x: 46, y: 36, w: 1188, h: 656 };

export function mapProject(mx, my) {
  return {
    x: MAP_BOX.x + 56 + (mx / 1000) * (MAP_BOX.w - 112),
    y: MAP_BOX.y + 118 + ((my - 270) / 420) * (MAP_BOX.h - 232),
  };
}

// Hand-placed label offsets so neighbouring names never collide, above all
// the crowded north-east: Khorstead, Gravholt, Ruvaholt, Ysoldby.
// [dx, dy, align] for the town name; the giant-and-pose line sits under it.
const LABELS = [
  [0, 52, 'center'],    // Kettlebrow
  [0, -64, 'center'],   // Mossgate
  [0, 52, 'center'],    // Fenwick
  [0, -64, 'center'],   // Copperhollow
  [0, 52, 'center'],    // Umberford
  [0, -64, 'center'],   // Rookhaven
  [0, 52, 'center'],    // Vainmere
  [-8, -66, 'center'],  // Khorstead
  [0, 52, 'center'],    // Lundgate
  [18, -62, 'center'],  // Gravholt, nudged east clear of Khorstead
  [0, 52, 'center'],    // Thistledown
  [-12, -66, 'center'], // Ruvaholt, nudged west clear of Ysoldby
  [4, 52, 'center'],    // Zulmarket
  [-18, -68, 'center'], // Ysoldby, pulled in from the chart edge
];

// Tinted regions behind the towns, with soft borders and a few contour
// rings, so the chart reads as country rather than empty dark.
function drawRegions(ctx) {
  const { x, y, w, h } = MAP_BOX;
  const regions = [
    ['rgba(64,110,84,0.17)', 0.16, 0.58, 0.2, 0.28],
    ['rgba(120,96,52,0.15)', 0.42, 0.42, 0.21, 0.29],
    ['rgba(52,84,120,0.17)', 0.68, 0.62, 0.21, 0.28],
    ['rgba(96,64,104,0.15)', 0.88, 0.38, 0.18, 0.3],
    ['rgba(52,110,110,0.13)', 0.55, 0.76, 0.24, 0.2],
  ];
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x + 8, y + 92, w - 16, h - 178, 14); ctx.clip();
  for (const [col, cx, cy, rx, ry] of regions) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(x + cx * w, y + cy * h, rx * w, ry * h, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(230,235,250,0.07)';
    ctx.lineWidth = 1.4;
    for (const k of [0.7]) {
      ctx.beginPath();
      ctx.ellipse(x + cx * w, y + cy * h, rx * w * k, ry * h * k, -0.25, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // A winding ground road under the whole ring of towns
  ctx.strokeStyle = 'rgba(232,217,176,0.08)';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 60, y + h - 150);
  ctx.bezierCurveTo(x + w * 0.3, y + h - 230, x + w * 0.55, y + 190, x + w - 70, y + 150);
  ctx.stroke();
  ctx.restore();
}

// Node icon: a stone giant head and shoulders carrying a roofed town.
function drawNode(ctx, g, p, isDest, isPlayer) {
  const ring = isDest ? '#ff9a5c' : isPlayer ? '#2ee6c8' : 'rgba(242,181,84,0.85)';
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.fillStyle = 'rgba(8,12,26,0.55)';
  ctx.beginPath(); ctx.ellipse(0, 20, 24, 6, 0, 0, Math.PI * 2); ctx.fill();
  // Shoulders and head in the giant's own stone colour
  ctx.fillStyle = g.stone;
  ctx.beginPath();
  ctx.moveTo(-19, 20); ctx.quadraticCurveTo(-20, 2, -9, -2);
  ctx.lineTo(9, -2); ctx.quadraticCurveTo(20, 2, 19, 20);
  ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.roundRect(-8.5, -19, 17, 18, 4); ctx.fill();
  ctx.fillStyle = 'rgba(255,190,90,0.95)';
  ctx.beginPath(); ctx.arc(-3.6, -11, 1.9, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(3.6, -11, 1.9, 0, Math.PI * 2); ctx.fill();
  // Town on its back: platform, houses, roof colour of that town
  ctx.fillStyle = '#5a4030';
  ctx.fillRect(-21, -24, 42, 4);
  for (let i = 0; i < 4; i += 1) {
    const hx = -19 + i * 10;
    const hh = 9 + ((g.id + i * 3) % 3) * 4;
    ctx.fillStyle = '#e9dcbc';
    ctx.fillRect(hx, -24 - hh, 8.5, hh);
    ctx.fillStyle = g.roof;
    ctx.beginPath();
    ctx.moveTo(hx - 1.5, -24 - hh); ctx.lineTo(hx + 4.25, -24 - hh - 6); ctx.lineTo(hx + 10, -24 - hh);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffcf7a';
    ctx.fillRect(hx + 2.6, -24 - hh + 4, 3.4, 4.4);
  }
  // Pose tick under the feet: kneel, stand, stride
  ctx.strokeStyle = ring;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (g.stride === 0) { ctx.moveTo(-12, 26); ctx.lineTo(0, 26); ctx.lineTo(12, 20); }
  else if (g.stride === 2) { ctx.moveTo(-12, 28); ctx.lineTo(-2, 20); ctx.lineTo(8, 27); ctx.lineTo(14, 20); }
  else { ctx.moveTo(-8, 20); ctx.lineTo(-8, 28); ctx.moveTo(8, 20); ctx.lineTo(8, 28); }
  ctx.stroke();
  if (isDest || isPlayer) {
    ctx.strokeStyle = ring;
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(0, -6, 30, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

export function drawMap(ctx, state) {
  const { giants, bridges, route, playerTown, destTown } = state;
  ctx.save();
  ctx.fillStyle = 'rgba(10,13,28,0.72)';
  ctx.fillRect(0, 0, 1280, 800);
  const { x, y, w, h } = MAP_BOX;
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, '#1d2a52');
  grad.addColorStop(1, '#14203f');
  ctx.fillStyle = grad;
  ctx.strokeStyle = '#f2b544';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 18); ctx.fill(); ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd98a';
  ctx.font = '900 34px Georgia, serif';
  ctx.fillText('CHART OF THE WALKING TOWNS', x + 34, y + 50);
  ctx.fillStyle = '#d8cdb2';
  ctx.font = '400 18px Georgia, serif';
  ctx.fillText('Wake a giant with F and its town rides to a new pose: bridges can clasp or break, routes re-plan.', x + 34, y + 78);
  drawRegions(ctx);
  // Bridges first, under the towns: chords dimmest, open clasps gold
  for (const b of bridges) {
    const a = mapProject(...Object.values(townMapPos(giants[b.a])));
    const c = mapProject(...Object.values(townMapPos(giants[b.b])));
    const open = bridgeOpen(b, giants);
    if (open) {
      ctx.strokeStyle = 'rgba(242,181,84,0.95)';
      ctx.lineWidth = 3.6;
      ctx.setLineDash([]);
    } else if (b.kind === 'chord') {
      ctx.strokeStyle = 'rgba(150,164,200,0.16)';
      ctx.lineWidth = 1.3;
      ctx.setLineDash([3, 8]);
    } else {
      ctx.strokeStyle = 'rgba(190,200,225,0.42)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([6, 7]);
    }
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(c.x, c.y); ctx.stroke();
  }
  ctx.setLineDash([]);
  // Route: thick teal with a dark casing, unmistakably not a bridge
  if (route && route.towns.length > 1) {
    for (const [col, lw] of [['rgba(6,30,34,0.9)', 10], ['#2ee6c8', 6]]) {
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      route.towns.forEach((townId, i) => {
        const p = mapProject(...Object.values(townMapPos(giants[townId])));
        if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();
    }
  }
  // Towns with hand-placed labels
  giants.forEach((g, i) => {
    const pos = townMapPos(g);
    const p = mapProject(pos.x, pos.y);
    const isDest = i === destTown;
    const isPlayer = i === playerTown;
    drawNode(ctx, g, p, isDest, isPlayer);
    const [dx, dy, align] = LABELS[i];
    ctx.textAlign = align;
    ctx.fillStyle = isDest ? '#ffc79a' : '#f4ead2';
    ctx.font = '700 19px Georgia, serif';
    ctx.fillText(g.town, p.x + dx, p.y + dy);
    ctx.fillStyle = '#aeb9d4';
    ctx.font = '400 13.5px Georgia, serif';
    ctx.fillText(`${g.name} · ${STRIDE_NAMES[g.stride]}`, p.x + dx, p.y + dy + (dy < 0 ? 18 : 19));
  });
  // Legend
  const lx = x + 34;
  const ly = y + h - 58;
  ctx.textAlign = 'left';
  ctx.font = '400 17px Georgia, serif';
  ctx.strokeStyle = '#f2b544'; ctx.lineWidth = 3.6;
  ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + 44, ly); ctx.stroke();
  ctx.fillStyle = '#f4ead2';
  ctx.fillText('hand-bridge clasped', lx + 56, ly + 6);
  ctx.strokeStyle = 'rgba(190,200,225,0.55)'; ctx.lineWidth = 1.8;
  ctx.setLineDash([6, 7]);
  ctx.beginPath(); ctx.moveTo(lx + 300, ly); ctx.lineTo(lx + 344, ly); ctx.stroke();
  ctx.setLineDash([3, 8]);
  ctx.strokeStyle = 'rgba(150,164,200,0.4)';
  ctx.beginPath(); ctx.moveTo(lx + 300, ly + 16); ctx.lineTo(lx + 344, ly + 16); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillText('poses do not match (chords dimmer)', lx + 356, ly + 6);
  ctx.strokeStyle = '#2ee6c8'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(lx + 760, ly); ctx.lineTo(lx + 804, ly); ctx.stroke();
  ctx.fillText(route ? `your route · cost ${route.cost} · ${route.bridgeLegs} bridge leg${route.bridgeLegs === 1 ? '' : 's'}` : 'your route', lx + 816, ly + 6);
  ctx.fillStyle = '#aeb9d4';
  ctx.fillText('Click a town to plan a route · M or Esc closes the chart', lx, ly + 36);
  ctx.restore();
}

export function mapTownAt(state, mx, my) {
  let best = -1;
  let bestDist = 52;
  state.giants.forEach((g, i) => {
    const pos = townMapPos(g);
    const p = mapProject(pos.x, pos.y);
    const d = Math.hypot(p.x - mx, p.y - my);
    if (d < bestDist) { bestDist = d; best = i; }
  });
  return best;
}
