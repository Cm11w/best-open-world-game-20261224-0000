// Drawing the paper continent: coloured district sheets on a desk, ink
// contours, cream roads, pop-up houses, red crease lines, sealed trade-off
// walls, the dotted route, and the great flap of a district mid-fold.
import { DISTRICTS, DISTRICT_W, DISTRICT_H, WORLD_W, WORLD_H, districtOrigin, districtCenter, districtCol, districtRow } from './districts.js';
import { LANDMARKS } from './landmarks.js';
import { FOLD_PAIRS, GATES, sealedEdges } from './folds.js';

export const INK = '#2b2118';

export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Deterministic pop-up houses and paper trees per district. Deliberately
// sparse filler, kept well clear of landmarks and gates, so the signature
// landmark of each district and the courier read first.
export const PROPS = DISTRICTS.flatMap((d) => {
  const rand = seeded(9000 + d.id * 137);
  const o = districtOrigin(d.id);
  const props = [];
  const clear = (x, y) =>
    LANDMARKS.every((l) => Math.hypot(l.x - x, l.y - y) > 140) &&
    GATES.every((g) => Math.hypot(g.x - x, g.y - y) > 118) &&
    props.every((p) => Math.hypot(p.x - x, p.y - y) > 92);
  let guard = 0;
  while (props.filter((p) => p.kind === 'house').length < 8 && guard++ < 400) {
    const x = o.x + 55 + rand() * (DISTRICT_W - 110);
    const y = o.y + 70 + rand() * (DISTRICT_H - 130);
    if (clear(x, y)) props.push({ kind: 'house', x, y, s: 0.72 + rand() * 0.42, roof: d.roof, wall: ['#fff6e0', '#f7e8c8', '#efe3f2', '#e2f0e6'][Math.floor(rand() * 4)], district: d.id });
  }
  guard = 0;
  while (props.filter((p) => p.kind === 'tree').length < 9 && guard++ < 400) {
    const x = o.x + 40 + rand() * (DISTRICT_W - 80);
    const y = o.y + 55 + rand() * (DISTRICT_H - 100);
    if (clear(x, y)) props.push({ kind: 'tree', x, y, s: 0.68 + rand() * 0.55, district: d.id });
  }
  return props;
});

// One oversized signature prop per district, planted in the clearest spot
// of the sheet, so no two districts read as the same houses in a new colour.
export const MOTIF_SPOTS = DISTRICTS.map((d) => {
  const o = districtOrigin(d.id);
  let best = null, bestScore = -1;
  for (let gx = 0.16; gx <= 0.85; gx += 0.115) {
    for (let gy = 0.22; gy <= 0.85; gy += 0.105) {
      const x = o.x + gx * DISTRICT_W, y = o.y + gy * DISTRICT_H;
      const score = Math.min(
        ...LANDMARKS.filter((l) => l.district === d.id).map((l) => Math.hypot(l.x - x, l.y - y)),
        ...GATES.filter((g) => g.district === d.id).map((g) => Math.hypot(g.x - x, g.y - y)),
        260,
      );
      if (score > bestScore) { bestScore = score; best = { x, y }; }
    }
  }
  return best;
});

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export { roundedRect };

function drawDistrictSheet(ctx, d, view) {
  const o = districtOrigin(d.id);
  if (o.x + DISTRICT_W < view.x0 || o.x > view.x1 || o.y + DISTRICT_H < view.y0 || o.y > view.y1) return;
  // Sheet shadow on the desk, then the coloured paper.
  ctx.fillStyle = 'rgba(43,33,24,0.35)';
  ctx.fillRect(o.x + 10, o.y + 14, DISTRICT_W - 8, DISTRICT_H - 8);
  ctx.fillStyle = d.paper;
  ctx.fillRect(o.x + 3, o.y + 3, DISTRICT_W - 6, DISTRICT_H - 6);
  // Folded corner triangle, lighter underside.
  ctx.fillStyle = 'rgba(255,252,240,0.85)';
  ctx.beginPath();
  ctx.moveTo(o.x + DISTRICT_W - 64, o.y + 3);
  ctx.lineTo(o.x + DISTRICT_W - 3, o.y + 64);
  ctx.lineTo(o.x + DISTRICT_W - 3, o.y + 3);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(43,33,24,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(o.x + DISTRICT_W - 64, o.y + 3);
  ctx.lineTo(o.x + DISTRICT_W - 3, o.y + 64);
  ctx.stroke();
  // Ink contour waves.
  ctx.strokeStyle = d.deep;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    const baseY = o.y + 90 + i * 118;
    for (let x = 0; x <= DISTRICT_W - 30; x += 32) {
      const y = baseY + Math.sin((x + d.id * 90 + i * 70) / 85) * 17;
      if (x === 0) ctx.moveTo(o.x + 18 + x, y); else ctx.lineTo(o.x + 18 + x, y);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Faint graph ruling on every sheet, stronger on Slate Graph.
  ctx.strokeStyle = d.id === 7 ? 'rgba(255,255,255,0.4)' : 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1;
  for (let x = o.x + 40; x < o.x + DISTRICT_W - 10; x += 40) {
    ctx.beginPath(); ctx.moveTo(x, o.y + 8); ctx.lineTo(x, o.y + DISTRICT_H - 8); ctx.stroke();
  }
  for (let y = o.y + 40; y < o.y + DISTRICT_H - 10; y += 40) {
    ctx.beginPath(); ctx.moveTo(o.x + 8, y); ctx.lineTo(o.x + DISTRICT_W - 8, y); ctx.stroke();
  }
}

function queueDistrictTab(ctx, d, view, labels) {
  const o = districtOrigin(d.id);
  if (o.x + DISTRICT_W < view.x0 || o.x > view.x1 || o.y + DISTRICT_H < view.y0 || o.y > view.y1) return;
  // District name tab, like a label stuck on the sheet corner. Queued in
  // the label layer so it hides under HUD, flap or a gate pill instead of
  // being sliced by them.
  ctx.font = '800 21px Georgia, serif';
  const label = d.name.toUpperCase();
  const w = ctx.measureText(label).width + 22;
  labels.add({
    text: label, size: 21, priority: 62,
    fill: 'rgba(255,248,228,0.96)', color: d.ink,
    anchors: [{ x: o.x + 16 + w / 2, y: o.y + 31 }],
  });
}

function drawRoads(ctx, view) {
  ctx.lineCap = 'round';
  // Cream roads: district centre to each landmark, and centre to centre
  // across sheet edges, so the whole continent reads as crossable.
  for (const d of DISTRICTS) {
    const c = districtCenter(d.id);
    if (c.x < view.x0 - 700 || c.x > view.x1 + 700 || c.y < view.y0 - 600 || c.y > view.y1 + 600) continue;
    for (const l of LANDMARKS.filter((x) => x.district === d.id)) {
      ctx.strokeStyle = 'rgba(255,246,220,0.9)';
      ctx.lineWidth = 17;
      ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.quadraticCurveTo((c.x + l.x) / 2 + 26, (c.y + l.y) / 2 - 20, l.x, l.y + 16); ctx.stroke();
      ctx.strokeStyle = 'rgba(43,33,24,0.35)';
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 12]);
      ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.quadraticCurveTo((c.x + l.x) / 2 + 26, (c.y + l.y) / 2 - 20, l.x, l.y + 16); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
}

function drawHouse(ctx, p) {
  const s = p.s;
  ctx.fillStyle = 'rgba(43,33,24,0.28)';
  ctx.beginPath(); ctx.ellipse(p.x + 6, p.y + 20 * s, 30 * s, 9 * s, 0, 0, Math.PI * 2); ctx.fill();
  // Pop-up card walls with a darker folded side.
  ctx.fillStyle = p.wall;
  ctx.fillRect(p.x - 24 * s, p.y - 22 * s, 48 * s, 42 * s);
  ctx.fillStyle = 'rgba(43,33,24,0.18)';
  ctx.fillRect(p.x + 8 * s, p.y - 22 * s, 16 * s, 42 * s);
  ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
  ctx.strokeRect(p.x - 24 * s, p.y - 22 * s, 48 * s, 42 * s);
  ctx.fillStyle = p.roof;
  ctx.beginPath();
  ctx.moveTo(p.x - 31 * s, p.y - 20 * s);
  ctx.lineTo(p.x, p.y - 50 * s);
  ctx.lineTo(p.x + 31 * s, p.y - 20 * s);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffd873';
  ctx.fillRect(p.x - 15 * s, p.y - 12 * s, 11 * s, 13 * s);
  ctx.fillRect(p.x + 5 * s, p.y - 12 * s, 11 * s, 13 * s);
  ctx.fillStyle = '#7a4a2b';
  ctx.fillRect(p.x - 5 * s, p.y + 2 * s, 11 * s, 18 * s);
}
function drawTree(ctx, p) {
  const s = p.s;
  ctx.fillStyle = 'rgba(43,33,24,0.25)';
  ctx.beginPath(); ctx.ellipse(p.x + 5, p.y + 16 * s, 22 * s, 7 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a4a2b';
  ctx.fillRect(p.x - 3.5 * s, p.y - 6 * s, 7 * s, 24 * s);
  ctx.fillStyle = '#3f7a4d';
  ctx.strokeStyle = INK; ctx.lineWidth = 2;
  for (const [dy, w] of [[-46, 30], [-30, 38], [-13, 46]]) {
    ctx.beginPath();
    ctx.moveTo(p.x - w * s, p.y + dy * s + 22 * s);
    ctx.lineTo(p.x, p.y + dy * s - 12 * s);
    ctx.lineTo(p.x + w * s, p.y + dy * s + 22 * s);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - 58 * s); ctx.lineTo(p.x + 12 * s, p.y - 30 * s); ctx.lineTo(p.x, p.y - 30 * s);
  ctx.closePath(); ctx.fill();
}

// The oversized signature prop of a district: giant scissors-and-stamp
// scale objects, one per motif, drawn bigger than any filler house.
function drawDistrictMotif(ctx, d) {
  const { x, y } = MOTIF_SPOTS[d.id];
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(43,33,24,0.28)';
  ctx.beginPath(); ctx.ellipse(6, 34, 74, 15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
  const card = (cx, cy, w, h, fill) => {
    ctx.fillStyle = fill; ctx.fillRect(cx - w / 2, cy - h / 2, w, h);
    ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.strokeRect(cx - w / 2, cy - h / 2, w, h);
  };
  switch (d.motif) {
    case 'wheat': // bound sheaf of wheat, taller than the houses
      for (let i = -4; i <= 4; i++) {
        const topX = i * 19, topY = -96 + Math.abs(i) * 8;
        ctx.strokeStyle = '#a8741a'; ctx.lineWidth = 4.5;
        ctx.beginPath(); ctx.moveTo(i * 6, 34);
        ctx.quadraticCurveTo(i * 12, -28, topX, topY + 34); ctx.stroke();
        // Grain pairs climbing each stalk head.
        for (let k = 0; k < 4; k++) {
          const gy = topY + 30 - k * 15;
          const gx = topX + (i * 12 - topX) * (k / 6);
          for (const side of [-1, 1]) {
            ctx.fillStyle = k % 2 ? '#e8b64c' : '#f2c230';
            ctx.beginPath();
            ctx.ellipse(gx + side * 8, gy, 6.5, 13, side * 0.55, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(107,74,18,0.8)'; ctx.lineWidth = 1.8; ctx.stroke();
          }
        }
        ctx.strokeStyle = 'rgba(168,116,26,0.75)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(topX, topY + 6); ctx.lineTo(topX + i * 3, topY - 22); ctx.stroke();
      }
      card(0, 14, 62, 26, '#c0392b');
      break;
    case 'chimney': // three brick chimneys with paper smoke curls
      for (const [cx, h] of [[-46, 96], [0, 132], [46, 82]]) {
        card(cx, 34 - h / 2, 40, h, '#b85a33');
        ctx.strokeStyle = 'rgba(255,246,224,0.7)'; ctx.lineWidth = 3;
        for (let ly = 34 - h + 18; ly < 30; ly += 20) {
          ctx.beginPath(); ctx.moveTo(cx - 20, ly); ctx.lineTo(cx + 20, ly); ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(255,252,240,0.95)'; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.arc(cx + 12, 18 - h, 15, Math.PI * 0.9, Math.PI * 2.1); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx + 30, -2 - h, 11, Math.PI * 0.9, Math.PI * 2.1); ctx.stroke();
      }
      break;
    case 'inkpool': // a glossy ink pool with a giant quill resting in it
      ctx.fillStyle = '#22335e';
      ctx.beginPath(); ctx.ellipse(0, 18, 82, 34, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.stroke();
      ctx.fillStyle = '#7fb2e8';
      ctx.beginPath(); ctx.ellipse(-26, 8, 30, 10, -0.25, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.rotate(0.62);
      ctx.fillStyle = '#fffdf4';
      ctx.beginPath(); ctx.moveTo(0, 26); ctx.quadraticCurveTo(38, -46, 8, -118);
      ctx.quadraticCurveTo(-26, -50, 0, 26); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 26); ctx.lineTo(6, -110); ctx.stroke();
      ctx.restore();
      break;
    case 'press': // type blocks spelling the district trade
      card(0, -18, 148, 108, '#5a4632');
      ctx.font = '900 34px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      'PRESS'.split('').forEach((ch, i) => {
        const cx = -56 + i * 28;
        ctx.fillStyle = '#fff6e0'; ctx.fillRect(cx - 13, -52, 26, 44);
        ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.strokeRect(cx - 13, -52, 26, 44);
        ctx.fillStyle = INK; ctx.fillText(ch, cx, -29);
      });
      ctx.fillStyle = '#fffdf4'; ctx.fillRect(-62, 2, 124, 30);
      ctx.strokeStyle = INK; ctx.strokeRect(-62, 2, 124, 30);
      ctx.fillStyle = '#c0392b'; ctx.font = '900 19px Georgia, serif';
      ctx.fillText('EXTRA! EXTRA!', 0, 18);
      break;
    case 'postcard': // a fanned stack of giant postcards
      for (const [rot, fill] of [[-0.3, '#fff6e0'], [0, '#ffe9b8'], [0.3, '#fffdf4']]) {
        ctx.save(); ctx.rotate(rot); card(0, -26, 132, 92, fill);
        ctx.fillStyle = '#5b6fb8'; ctx.fillRect(38, -62, 20, 25);
        ctx.strokeStyle = 'rgba(43,33,24,0.55)'; ctx.lineWidth = 2.5;
        for (let i = 0; i < 3; i++) {
          ctx.beginPath(); ctx.moveTo(-54, -34 + i * 17); ctx.lineTo(22, -34 + i * 17); ctx.stroke();
        }
        ctx.restore();
      }
      break;
    case 'envelope': // a giant red pillar mailbox, letters poking out
      ctx.fillStyle = '#c0392b';
      ctx.beginPath();
      ctx.moveTo(-42, 38); ctx.lineTo(-42, -52);
      ctx.arc(0, -52, 42, Math.PI, 0);
      ctx.lineTo(42, 38); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.stroke();
      ctx.fillStyle = 'rgba(43,33,24,0.2)';
      ctx.fillRect(14, -88, 28, 126);
      ctx.fillStyle = '#7e241a';
      ctx.fillRect(-42, -34, 84, 13);
      ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(-42, -34, 84, 13);
      ctx.save(); ctx.translate(-8, -48); ctx.rotate(-0.22);
      card(0, 0, 62, 40, '#fffaf0');
      ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-31, -20); ctx.lineTo(0, 4); ctx.lineTo(31, -20); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#fff6e0'; ctx.font = '900 21px Georgia, serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('POST', 0, 8);
      ctx.fillStyle = '#5a3620'; ctx.fillRect(-50, 38, 100, 12);
      ctx.strokeStyle = INK; ctx.strokeRect(-50, 38, 100, 12);
      break;
    case 'crane': // an origami boat, Coral Origami's other fold
      ctx.fillStyle = '#fffdf4';
      ctx.beginPath(); ctx.moveTo(-86, 22); ctx.lineTo(86, 22); ctx.lineTo(48, 52); ctx.lineTo(-48, 52);
      ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.stroke();
      ctx.fillStyle = '#f2ead8';
      ctx.beginPath(); ctx.moveTo(0, 22); ctx.lineTo(0, -88); ctx.lineTo(58, 22); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff6e0';
      ctx.beginPath(); ctx.moveTo(0, 22); ctx.lineTo(0, -64); ctx.lineTo(-52, 22); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(192,57,43,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([8, 7]);
      ctx.beginPath(); ctx.moveTo(0, -88); ctx.lineTo(0, 22); ctx.stroke(); ctx.setLineDash([]);
      break;
    case 'graph': // a giant ruler leaning on a compass ring
      ctx.strokeStyle = '#41528f'; ctx.lineWidth = 12;
      ctx.beginPath(); ctx.arc(-26, -8, 52, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(-26, -8, 59, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(-26, -8, 45, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#c0392b';
      ctx.beginPath(); ctx.moveTo(-26, -56); ctx.lineTo(-14, -8); ctx.lineTo(-38, -8); ctx.closePath(); ctx.fill();
      ctx.save(); ctx.translate(42, 2); ctx.rotate(0.5);
      card(0, 0, 34, 168, '#e8c877');
      ctx.strokeStyle = INK; ctx.lineWidth = 3;
      for (let i = -7; i <= 7; i++) {
        ctx.beginPath(); ctx.moveTo(-17, i * 11); ctx.lineTo(i % 5 === 0 ? 4 : -4, i * 11); ctx.stroke();
      }
      ctx.restore();
      break;
    case 'margin': // ruled margin bracket with a quill in the margin
      card(6, -20, 128, 118, '#fffaf0');
      ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-34, -79); ctx.lineTo(-34, 39); ctx.stroke();
      ctx.strokeStyle = 'rgba(91,111,184,0.8)'; ctx.lineWidth = 3;
      for (let i = 0; i < 5; i++) {
        ctx.beginPath(); ctx.moveTo(-24, -56 + i * 21); ctx.lineTo(58, -56 + i * 21); ctx.stroke();
      }
      ctx.fillStyle = INK; ctx.font = 'italic 800 21px Georgia, serif';
      ctx.textAlign = 'center'; ctx.fillText('note!', 16, -64);
      ctx.save(); ctx.translate(-56, -30); ctx.rotate(-0.5);
      ctx.fillStyle = '#e8e3d3';
      ctx.beginPath(); ctx.moveTo(0, 44); ctx.quadraticCurveTo(30, -22, 4, -76);
      ctx.quadraticCurveTo(-24, -24, 0, 44); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
      ctx.restore();
      break;
    case 'carbon': // layered carbon copies, pink over blue over white
      for (const [dx, dy, fill] of [[16, 10, '#bcd2ea'], [0, -4, '#f3c3d4'], [-16, -18, '#fffdf4']]) {
        card(dx, dy, 126, 104, fill);
        ctx.strokeStyle = 'rgba(43,33,24,0.6)'; ctx.lineWidth = 3;
        for (let i = 0; i < 4; i++) {
          ctx.beginPath(); ctx.moveTo(dx - 46, dy - 30 + i * 20); ctx.lineTo(dx + 42, dy - 30 + i * 20); ctx.stroke();
        }
      }
      ctx.fillStyle = '#5e2a3f'; ctx.font = '900 20px Georgia, serif';
      ctx.textAlign = 'center'; ctx.fillText('COPY', -16, -58);
      break;
    case 'stamp': // a giant postmark ring over a perforated stamp corner
      card(-18, -8, 116, 128, '#fffdf4');
      ctx.fillStyle = '#5b6fb8'; ctx.fillRect(-62, -58, 88, 92);
      ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(-62, -58, 88, 92);
      ctx.fillStyle = '#fff6e0';
      ctx.beginPath(); ctx.arc(-18, -26, 21, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(-18, 20, 30, 19, 0, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = 'rgba(43,33,24,0.85)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(38, -34, 40, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(38, -34, 30, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = INK; ctx.font = '900 15px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText('POST', 38, -40); ctx.fillText('PAID', 38, -22);
      break;
    default: // 'ledger': an open account book with ruled columns
      card(0, -14, 156, 106, '#fff6e0');
      ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(0, -67); ctx.lineTo(0, 39); ctx.stroke();
      ctx.strokeStyle = 'rgba(91,111,184,0.85)'; ctx.lineWidth = 3;
      for (const sx of [-62, -34, 14, 42]) {
        ctx.beginPath(); ctx.moveTo(sx, -56); ctx.lineTo(sx, 28); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(192,57,43,0.8)';
      for (let i = 0; i < 4; i++) {
        ctx.beginPath(); ctx.moveTo(-70, -40 + i * 20); ctx.lineTo(70, -40 + i * 20); ctx.stroke();
      }
      ctx.fillStyle = '#5c3d14'; ctx.font = '900 19px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText('Dr', -38, -60); ctx.fillText('Cr', 38, -60);
      break;
  }
  ctx.restore();
}

export function drawSheet(ctx, state, view, labels) {
  // The desk under the continent.
  ctx.fillStyle = '#4a3626';
  ctx.fillRect(view.x0 - 80, view.y0 - 80, view.x1 - view.x0 + 160, view.y1 - view.y0 + 160);
  ctx.strokeStyle = 'rgba(255,230,190,0.12)';
  ctx.lineWidth = 3;
  for (let x = Math.floor(view.x0 / 180) * 180; x < view.x1; x += 180) {
    ctx.beginPath(); ctx.moveTo(x, view.y0 - 80); ctx.lineTo(x + 60, view.y1 + 80); ctx.stroke();
  }
  for (const d of DISTRICTS) drawDistrictSheet(ctx, d, view);
  drawRoads(ctx, view);
  const props = PROPS.filter((p) => p.x > view.x0 - 70 && p.x < view.x1 + 70 && p.y > view.y0 - 90 && p.y < view.y1 + 70)
    .sort((a, b) => a.y - b.y);
  for (const p of props) (p.kind === 'house' ? drawHouse : drawTree)(ctx, p);
  for (const d of DISTRICTS) {
    const spot = MOTIF_SPOTS[d.id];
    if (spot.x > view.x0 - 130 && spot.x < view.x1 + 130 && spot.y > view.y0 - 160 && spot.y < view.y1 + 90) {
      drawDistrictMotif(ctx, d);
    }
  }
  for (const d of DISTRICTS) queueDistrictTab(ctx, d, view, labels);
}

// Red dashed crease lines joining folded pairs, gate to gate.
export function drawCreaseLines(ctx, state) {
  for (const pair of FOLD_PAIRS) {
    if (!state.folded.has(pair.id)) continue;
    const ga = GATES.find((g) => g.pair === pair.id && g.district === pair.a);
    const gb = GATES.find((g) => g.pair === pair.id && g.district === pair.b);
    ctx.strokeStyle = 'rgba(192,57,43,0.9)';
    ctx.lineWidth = 5;
    ctx.setLineDash([16, 11]);
    ctx.beginPath(); ctx.moveTo(ga.x, ga.y); ctx.lineTo(gb.x, gb.y); ctx.stroke();
    ctx.setLineDash([]);
    // Scissor ticks along the crease.
    ctx.strokeStyle = '#c0392b';
    ctx.lineWidth = 3;
    const n = 7;
    for (let i = 1; i < n; i++) {
      const x = ga.x + (gb.x - ga.x) * (i / n);
      const y = ga.y + (gb.y - ga.y) * (i / n);
      ctx.beginPath();
      ctx.moveTo(x - 8, y - 8); ctx.lineTo(x + 8, y + 8);
      ctx.moveTo(x + 8, y - 8); ctx.lineTo(x - 8, y + 8);
      ctx.stroke();
    }
  }
}

// The trade-off made visible: a red stitched wall sealing a sheet edge.
export function drawSealedWalls(ctx, state, labels) {
  for (const key of sealedEdges(state.folded)) {
    const [a, b] = key.split('-').map(Number);
    const oa = districtOrigin(a), ob = districtOrigin(b);
    const horizontal = districtRow(a) === districtRow(b);
    const x0 = horizontal ? Math.max(oa.x, ob.x) : oa.x;
    const y0 = horizontal ? oa.y : Math.max(oa.y, ob.y);
    const x1 = horizontal ? x0 : oa.x + DISTRICT_W;
    const y1 = horizontal ? oa.y + DISTRICT_H : y0;
    ctx.strokeStyle = 'rgba(192,57,43,0.95)';
    ctx.lineWidth = 9;
    ctx.setLineDash([22, 10]);
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.setLineDash([]);
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    labels.add({
      text: 'SEALED CREASE', size: 17, priority: 55,
      fill: '#c0392b', color: '#fff6e0',
      anchors: [{ x: mx, y: my }, { x: mx, y: my - 64 }, { x: mx, y: my + 64 }],
    });
  }
}

export function drawRouteLine(ctx, state) {
  const pts = [{ x: state.player.x, y: state.player.y }, ...state.route.points];
  if (pts.length < 2) return;
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255,248,228,0.95)';
  ctx.lineWidth = 9;
  ctx.setLineDash([2, 20]);
  ctx.lineDashOffset = -state.time * 46;
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.stroke();
  ctx.strokeStyle = '#1d4e89';
  ctx.lineWidth = 5;
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.lineDashOffset = 0;
}

// The signature image: one district's flap lifted on its crease, its little
// pop-up city riding the paper, reaching across to touch the far district.
// Geometry is exported so the label layer can cull name pills that would
// slide underneath the flap.
export function flapGeometry(state) {
  const anim = state.foldAnim;
  if (!anim) return null;
  const pair = FOLD_PAIRS[anim.pair];
  const ga = GATES.find((g) => g.pair === pair.id && g.district === pair.a);
  const gb = GATES.find((g) => g.pair === pair.id && g.district === pair.b);
  const t = anim.t; // 0 flat, 1 fully folded over
  const lift = Math.sin(Math.min(1, t) * Math.PI * 0.62);
  const reach = 0.25 + 0.75 * t;
  const dx = gb.x - ga.x, dy = gb.y - ga.y;
  const fullLen = Math.hypot(dx, dy) || 1;
  // The flap is the far district's lifted corner: cap its reach and width
  // so the city riding it stays in frame and the sheet below stays visible
  // even for cross-continent folds.
  const flapLen = Math.min(fullLen * reach * 0.92, 205 + 265 * t);
  const ux = dx / fullLen, uy = dy / fullLen;
  const tip = { x: ga.x + ux * flapLen, y: ga.y + uy * flapLen - lift * 118 };
  const px = -uy, py = ux;
  const halfBase = 152;
  const halfTip = 120;
  const at = (f, off) => ({
    x: ga.x + (tip.x - ga.x) * f + px * off,
    y: ga.y + (tip.y - ga.y) * f + py * off,
  });
  return {
    pair, ga, gb, t, lift, flapLen, ux, uy, px, py, tip, halfBase, halfTip, at,
    b1: at(0, halfBase), b2: at(0, -halfBase),
    t1: at(1, halfTip), t2: at(1, -halfTip),
  };
}

function flapPath(ctx, g) {
  // Curved paper edges: the sides bow outward and the tip curls, so the
  // flap reads as a bending sheet instead of a flat board.
  const bow = 30;
  const m1 = g.at(0.5, (g.halfBase + g.halfTip) / 2 + bow);
  const m2 = g.at(0.5, -((g.halfBase + g.halfTip) / 2 + bow));
  const tipCurl = { x: g.tip.x + g.ux * 34, y: g.tip.y + g.uy * 34 - 16 };
  ctx.beginPath();
  ctx.moveTo(g.b1.x, g.b1.y);
  ctx.quadraticCurveTo(m1.x, m1.y, g.t1.x, g.t1.y);
  ctx.quadraticCurveTo(tipCurl.x, tipCurl.y, g.t2.x, g.t2.y);
  ctx.quadraticCurveTo(m2.x, m2.y, g.b2.x, g.b2.y);
  ctx.closePath();
}

export function drawFoldFlap(ctx, state, labels) {
  const g = flapGeometry(state);
  if (!g) return;
  const { pair, ga, tip, px, py } = g;
  const far = DISTRICTS[pair.b];
  const near = DISTRICTS[pair.a];
  // Soft layered shadow of the lifted flap on the sheet below.
  for (const [ox, oy, alpha] of [[34, 96, 0.16], [24, 66, 0.2], [14, 40, 0.22]]) {
    ctx.save();
    ctx.translate(ox, oy);
    ctx.fillStyle = 'rgba(43,33,24,' + alpha + ')';
    flapPath(ctx, g);
    ctx.fill();
    ctx.restore();
  }
  // The flap itself, in the far district's paper colour, shaded from the
  // dark hinge crease to the lit curling tip.
  const grad = ctx.createLinearGradient(ga.x, ga.y, tip.x, tip.y);
  grad.addColorStop(0, far.deep);
  grad.addColorStop(0.35, far.paper);
  grad.addColorStop(1, far.paper);
  ctx.fillStyle = grad;
  flapPath(ctx, g);
  ctx.fill();
  ctx.save();
  flapPath(ctx, g);
  ctx.clip();
  // Paper texture clipped to the sheet: ink contours, graph ruling and
  // fine fibres, all following the fold direction.
  ctx.strokeStyle = far.deep;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 2.5;
  for (let i = 1; i <= 4; i++) {
    const f = i / 5;
    const a = g.at(f, g.halfTip + 44), b = g.at(f, -g.halfTip - 44);
    const mid = g.at(f, 0);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo(mid.x, mid.y - 30, b.x, b.y);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.3;
  ctx.strokeStyle = 'rgba(255,252,240,0.9)';
  ctx.lineWidth = 1.4;
  for (let off = -g.halfTip; off <= g.halfTip; off += 30) {
    const a = g.at(-0.05, off), b = g.at(1.05, off * 0.8);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  const fibre = seeded(7700 + pair.id * 31);
  ctx.strokeStyle = 'rgba(255,252,240,0.55)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 90; i++) {
    const p = g.at(fibre(), (fibre() * 2 - 1) * g.halfTip);
    const a = fibre() * Math.PI;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + Math.cos(a) * 13, p.y + Math.sin(a) * 13);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // The pale underside of the paper showing along the curling tip edge.
  ctx.fillStyle = 'rgba(255,250,232,0.92)';
  ctx.beginPath();
  ctx.moveTo(g.t1.x, g.t1.y);
  ctx.quadraticCurveTo(tip.x + g.ux * 34, tip.y + g.uy * 34 - 16, g.t2.x, g.t2.y);
  const inner2 = g.at(0.86, -g.halfTip * 0.92);
  const inner1 = g.at(0.86, g.halfTip * 0.92);
  ctx.lineTo(inner2.x, inner2.y);
  ctx.quadraticCurveTo(tip.x - g.ux * 6, tip.y - g.uy * 6 - 8, inner1.x, inner1.y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(43,33,24,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // A cream road running the length of the flap to the touching tip.
  ctx.strokeStyle = 'rgba(255,246,220,0.92)';
  ctx.lineWidth = 21;
  ctx.lineCap = 'round';
  ctx.beginPath();
  const roadA = g.at(0.04, 0), roadB = g.at(0.97, 0);
  ctx.moveTo(roadA.x, roadA.y);
  ctx.quadraticCurveTo(g.at(0.5, 26).x, g.at(0.5, 26).y, roadB.x, roadB.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(43,33,24,0.4)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([11, 12]);
  ctx.beginPath();
  ctx.moveTo(roadA.x, roadA.y);
  ctx.quadraticCurveTo(g.at(0.5, 26).x, g.at(0.5, 26).y, roadB.x, roadB.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore(); // unclip
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  flapPath(ctx, g);
  ctx.stroke();
  // Crease edge, red dashed, along the hinge, with scissor ticks.
  ctx.strokeStyle = '#c0392b';
  ctx.lineWidth = 6;
  ctx.setLineDash([18, 10]);
  ctx.beginPath(); ctx.moveTo(g.b1.x, g.b1.y); ctx.lineTo(g.b2.x, g.b2.y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.lineWidth = 3;
  for (let i = 1; i < 6; i++) {
    const p = g.at(0, -g.halfBase + (2 * g.halfBase * i) / 6);
    ctx.beginPath();
    ctx.moveTo(p.x - 8, p.y - 8); ctx.lineTo(p.x + 8, p.y + 8);
    ctx.moveTo(p.x + 8, p.y - 8); ctx.lineTo(p.x - 8, p.y + 8);
    ctx.stroke();
  }
  // The far city riding the flap upright: houses, paper trees and a flag
  // tower standing on the sheet, clear of the road and the written name.
  const city = [
    { f: 0.68, off: 0.66, s: 1.12 }, { f: 0.86, off: 0.6, s: 1.42 },
    { f: 0.78, off: -0.66, s: 1.05 }, { f: 0.5, off: -0.78, s: 0.88 },
    { f: 0.92, off: -0.5, s: 0.95 },
  ];
  for (const c of city) {
    const p = g.at(c.f, c.off * g.halfTip);
    drawHouse(ctx, { x: p.x, y: p.y, s: c.s, roof: far.roof, wall: '#fff6e0' });
  }
  for (const c of [{ f: 0.62, off: -0.3, s: 0.95 }, { f: 0.9, off: 0.12, s: 0.8 }]) {
    const p = g.at(c.f, c.off * g.halfTip);
    drawTree(ctx, { x: p.x, y: p.y, s: c.s, district: far.id });
  }
  // Flag tower of the arriving city, upright near the tip.
  const tower = g.at(0.74, 0.16 * g.halfTip);
  ctx.fillStyle = '#fff6e0';
  ctx.fillRect(tower.x - 21, tower.y - 104, 42, 104);
  ctx.fillStyle = 'rgba(43,33,24,0.16)';
  ctx.fillRect(tower.x + 7, tower.y - 104, 14, 104);
  ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.strokeRect(tower.x - 21, tower.y - 104, 42, 104);
  ctx.fillStyle = far.roof;
  ctx.beginPath();
  ctx.moveTo(tower.x - 29, tower.y - 102);
  ctx.lineTo(tower.x, tower.y - 140);
  ctx.lineTo(tower.x + 29, tower.y - 102);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffd873';
  ctx.fillRect(tower.x - 8, tower.y - 86, 16, 20);
  ctx.fillRect(tower.x - 8, tower.y - 52, 16, 20);
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.moveTo(tower.x, tower.y - 140);
  ctx.lineTo(tower.x + 36, tower.y - 130);
  ctx.lineTo(tower.x, tower.y - 119);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // The far district's name written on the flap itself, along the fold,
  // sized to the flap and drawn over its lower lane so neither the name
  // pill nor the flap city ever covers it: the arriving city is identified
  // by the paper it rides in on.
  ctx.save();
  flapPath(ctx, g);
  ctx.clip();
  const nameAt = g.at(0.5, g.halfTip * 0.52);
  ctx.translate(nameAt.x, nameAt.y);
  let angle = Math.atan2(tip.y - ga.y, tip.x - ga.x);
  if (angle > Math.PI / 2 || angle < -Math.PI / 2) angle += Math.PI;
  ctx.rotate(angle);
  let nameSize = 31;
  ctx.font = '900 ' + nameSize + 'px Georgia, serif';
  while (ctx.measureText(far.name.toUpperCase()).width > g.flapLen * 0.6 && nameSize > 17) {
    nameSize -= 1;
    ctx.font = '900 ' + nameSize + 'px Georgia, serif';
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255,250,232,0.92)';
  const nameW = ctx.measureText(far.name.toUpperCase()).width;
  ctx.fillRect(-nameW / 2 - 12, -nameSize * 0.72, nameW + 24, nameSize * 1.44);
  ctx.strokeStyle = 'rgba(43,33,24,0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(-nameW / 2 - 12, -nameSize * 0.72, nameW + 24, nameSize * 1.44);
  ctx.fillStyle = far.ink;
  ctx.fillText(far.name.toUpperCase(), 0, 1);
  ctx.restore();
  // Touching gate arch at the very tip: the two cities meet here.
  const arch = g.at(0.99, 0);
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#fff6e0';
    ctx.fillRect(arch.x + s * 34 - 10, arch.y - 66, 20, 74);
    ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.strokeRect(arch.x + s * 34 - 10, arch.y - 66, 20, 74);
    ctx.fillStyle = '#c0392b';
    ctx.beginPath(); ctx.arc(arch.x + s * 34, arch.y - 74, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.strokeStyle = '#c0392b';
  ctx.lineWidth = 7;
  ctx.setLineDash([13, 8]);
  ctx.beginPath(); ctx.arc(arch.x, arch.y - 58, 36, Math.PI, 0); ctx.stroke();
  ctx.setLineDash([]);
  // Name pill for the touching pair, queued with alternate spots so the
  // minimap or banner can never slice it.
  labels.add({
    text: far.name.toUpperCase() + ' TOUCHES ' + near.name.toUpperCase(),
    size: 20, priority: 100, exemptFlap: true,
    fill: 'rgba(255,248,228,0.97)', color: far.ink,
    anchors: [
      { x: tip.x, y: tip.y - 118 },
      { x: tip.x, y: tip.y + 92 },
      { x: ga.x + (tip.x - ga.x) * 0.5, y: ga.y + (tip.y - ga.y) * 0.5 - 128 },
    ],
  });
}

export { WORLD_W, WORLD_H };
