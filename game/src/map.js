// The full paper map (M): all 12 districts labelled with their three
// landmarks, every crease line, the planned route and a legend. Drawn over
// the whole canvas with no HUD underneath or on top.
import { DISTRICTS, WORLD_W, WORLD_H } from './districts.js';
import { LANDMARKS } from './landmarks.js';
import { FOLD_PAIRS, GATES, sealedEdges } from './folds.js';
import { INK, roundedRect } from './render-paper.js';
import { VIEW_W, VIEW_H } from './hud.js';

export function drawFullMap(ctx, state) {
  ctx.fillStyle = '#f3e5c3';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Paper grain ruling.
  ctx.strokeStyle = 'rgba(120,90,50,0.14)';
  ctx.lineWidth = 1;
  for (let x = 0; x < VIEW_W; x += 34) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, VIEW_H); ctx.stroke(); }
  for (let y = 0; y < VIEW_H; y += 34) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW_W, y); ctx.stroke(); }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = INK;
  ctx.font = '900 34px Georgia, serif';
  ctx.fillText('CREASEBOUND — THE PAPER CONTINENT', VIEW_W / 2, 36);
  ctx.fillStyle = '#c0392b';
  ctx.font = 'italic 700 18px Georgia, serif';
  ctx.fillText('12 districts · 36 landmarks · 24 crease gates · red dashed lines fold far cities together', VIEW_W / 2, 68);

  const mx = 56, my = 92, mw = VIEW_W - 112, mh = 578;
  const sx = mw / WORLD_W, sy = mh / WORLD_H;
  const mapLabels = [];
  const districtTabs = [];
  const sealedLabels = [];
  // District sheets.
  for (const d of DISTRICTS) {
    const cx = mx + (d.id % 4) * (mw / 4);
    const cy = my + Math.floor(d.id / 4) * (mh / 3);
    const cw = mw / 4, ch = mh / 3;
    ctx.fillStyle = 'rgba(43,33,24,0.25)';
    ctx.fillRect(cx + 5, cy + 7, cw - 6, ch - 6);
    ctx.fillStyle = d.paper;
    ctx.fillRect(cx + 2, cy + 2, cw - 5, ch - 5);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
    ctx.strokeRect(cx + 2, cy + 2, cw - 5, ch - 5);
    // District tabs are drawn after every crease and route line, so no
    // red dashed line ever strikes through a district name.
    ctx.font = '900 17px Georgia, serif';
    const tw = ctx.measureText(d.name.toUpperCase()).width + 20;
    districtTabs.push({ text: d.name.toUpperCase(), x: cx + 10, y: cy + 9, w: tw, ink: d.ink });
    // Landmark dots and names, labels alternating above/below the dot and
    // clamped inside the district cell so nothing is clipped or overlapped.
    ctx.font = '700 13px Georgia, serif';
    LANDMARKS.filter((x) => x.district === d.id).forEach((l, slot) => {
      const lx = mx + l.x * sx, ly = my + l.y * sy;
      ctx.fillStyle = '#fffdf4';
      ctx.beginPath(); ctx.arc(lx, ly, 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
      const labelW = ctx.measureText(l.name).width;
      let labelX = lx - labelW / 2;
      if (lx - cx < 76) labelX = lx + 11;
      else if (cx + cw - lx < 76) labelX = lx - labelW - 11;
      labelX = Math.min(Math.max(labelX, cx + 7), cx + cw - labelW - 7);
      let labelY = ly + (slot % 2 === 0 ? 19 : -19);
      labelY = Math.min(Math.max(labelY, cy + 48), cy + ch - 14);
      mapLabels.push({ name: l.name, x: labelX, y: labelY, w: labelW });
    });
  }
  // Sealed trade-off edges, drawn on the shared district border itself.
  for (const key of sealedEdges(state.folded)) {
    const [a, b] = key.split('-').map(Number);
    const cw = mw / 4, ch = mh / 3;
    const sameRow = Math.floor(a / 4) === Math.floor(b / 4);
    let x0, y0, x1, y1;
    if (sameRow) {
      x0 = x1 = mx + Math.max(a % 4, b % 4) * cw;
      y0 = my + Math.floor(a / 4) * ch + 6;
      y1 = y0 + ch - 12;
    } else {
      y0 = y1 = my + Math.max(Math.floor(a / 4), Math.floor(b / 4)) * ch;
      x0 = mx + (a % 4) * cw + 6;
      x1 = x0 + cw - 12;
    }
    ctx.strokeStyle = '#7e241a'; ctx.lineWidth = 7; ctx.setLineDash([12, 8]);
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = '900 14px Georgia, serif';
    const label = '✕ SEALED';
    const lw = ctx.measureText(label).width + 14;
    const lx = Math.min(Math.max((x0 + x1) / 2 - lw / 2, mx + 4), mx + mw - lw - 4);
    const ly = Math.min(Math.max(y0 + (y1 - y0) * 0.8 - 12, my + 4), my + mh - 28);
    sealedLabels.push({ label, x: lx, y: ly, w: lw });
  }
  // Crease lines for all 12 fold pairs.
  for (const pair of FOLD_PAIRS) {
    const ga = GATES.find((g) => g.pair === pair.id && g.district === pair.a);
    const gb = GATES.find((g) => g.pair === pair.id && g.district === pair.b);
    const folded = state.folded.has(pair.id);
    ctx.strokeStyle = folded ? '#c0392b' : 'rgba(192,57,43,0.4)';
    ctx.lineWidth = folded ? 4.5 : 2.2;
    ctx.setLineDash([11, 8]);
    ctx.beginPath();
    ctx.moveTo(mx + ga.x * sx, my + ga.y * sy);
    ctx.lineTo(mx + gb.x * sx, my + gb.y * sy);
    ctx.stroke();
    ctx.setLineDash([]);
    for (const g of [ga, gb]) {
      ctx.fillStyle = folded ? '#c0392b' : '#fff6e0';
      ctx.beginPath(); ctx.arc(mx + g.x * sx, my + g.y * sy, 7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
    }
  }
  // Planned route.
  const pts = [{ x: state.player.x, y: state.player.y }, ...state.route.points];
  ctx.strokeStyle = '#1d4e89'; ctx.lineWidth = 5; ctx.setLineDash([1, 11]); ctx.lineCap = 'round';
  ctx.beginPath();
  pts.forEach((p, i) => {
    const px = mx + p.x * sx, py = my + p.y * sy;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.stroke();
  ctx.setLineDash([]);
  // Landmark labels last, above creases and route, so none is covered.
  // Nudge overlapping labels apart vertically before drawing.
  for (let pass = 0; pass < 24; pass++) {
    let moved = false;
    for (let i = 0; i < mapLabels.length; i++) {
      for (let j = i + 1; j < mapLabels.length; j++) {
        const a = mapLabels[i], b = mapLabels[j];
        const overlapX = a.x < b.x + b.w && b.x < a.x + a.w;
        if (overlapX && Math.abs(a.y - b.y) < 21) {
          (a.y <= b.y ? b : a).y += 21 - Math.abs(a.y - b.y);
          moved = true;
        }
      }
    }
    if (!moved) break;
  }
  // Delivery star under the labels, so it never covers a landmark name.
  ctx.fillStyle = '#c0392b'; ctx.font = '900 30px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('★', mx + state.objective.x * sx, my + state.objective.y * sy);
  // District tabs on top of all lines, opaque.
  ctx.font = '900 17px Georgia, serif';
  ctx.textAlign = 'left';
  for (const tab of districtTabs) {
    ctx.fillStyle = '#fff8e4';
    roundedRect(ctx, tab.x, tab.y, tab.w, 28, 7); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = tab.ink;
    ctx.fillText(tab.text, tab.x + 10, tab.y + 15);
  }
  ctx.font = '700 13px Georgia, serif';
  ctx.textAlign = 'left';
  for (const label of mapLabels) {
    // Fully opaque backing: crease lines and gate dots stop at the label
    // edge instead of showing through the words.
    ctx.fillStyle = '#fff8e4';
    ctx.fillRect(label.x - 4, label.y - 11, label.w + 8, 22);
    ctx.strokeStyle = 'rgba(43,33,24,0.45)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(label.x - 4, label.y - 11, label.w + 8, 22);
    ctx.fillStyle = INK;
    ctx.fillText(label.name, label.x, label.y + 1);
  }
  ctx.font = '900 14px Georgia, serif';
  ctx.textAlign = 'center';
  for (const s of sealedLabels) {
    ctx.fillStyle = '#7e241a';
    roundedRect(ctx, s.x, s.y, s.w, 24, 7); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff6e0';
    ctx.fillText(s.label, s.x + s.w / 2, s.y + 13);
  }
  // Player marker (the target star was drawn under the labels above).
  ctx.fillStyle = '#fffdf4';
  ctx.beginPath(); ctx.arc(mx + state.player.x * sx, my + state.player.y * sy, 11, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#c0392b';
  ctx.beginPath(); ctx.arc(mx + state.player.x * sx, my + state.player.y * sy, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.font = '900 15px Georgia, serif';
  ctx.fillStyle = 'rgba(255,248,228,0.95)';
  ctx.fillRect(mx + state.player.x * sx - 52, my + state.player.y * sy - 34, 42, 22);
  ctx.fillStyle = INK;
  ctx.fillText('YOU', mx + state.player.x * sx - 31, my + state.player.y * sy - 22);

  // Legend strip.
  const ly = my + mh + 18;
  ctx.fillStyle = 'rgba(255,248,228,0.97)';
  roundedRect(ctx, mx, ly, mw, 74, 12); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.textAlign = 'left'; ctx.fillStyle = INK;
  ctx.font = '800 16.5px Georgia, serif';
  ctx.fillText('● crease gate — press F there to fold its two districts together', mx + 22, ly + 24);
  ctx.fillText('✕ sealed crease — the trade-off road a fold closes      ★ delivery target      blue dots — planned route', mx + 22, ly + 52);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#c0392b';
  ctx.fillText('M / Esc to close', mx + mw - 22, ly + 24);
}
