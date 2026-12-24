// Sprite renderer: everything that stands on the land — props, houses, the
// 27 landmarks, the 18 beacons, vehicles, villagers, animals and the
// player — drawn back to front so the isometric world overlaps correctly.

import { FONT, VIEW, clamp } from './config.js';
import { BEACONS, LANDMARKS } from './landmarks.js';
import { project, skyPalette } from './render-terrain.js';
import { heightAt } from './world.js';

export function drawEntities(ctx, state) {
  const drawables = [];
  const add = (x, y, draw) => {
    const point = project(state, x, y);
    if (point.x < -170 || point.x > VIEW.width + 170 || point.y < 60 || point.y > VIEW.height + 130) return;
    drawables.push({ depth: x + y, draw });
  };
  for (const prop of state.world.props) add(prop.x + 0.5, prop.y + 0.5, () => drawProp(ctx, state, prop));
  for (const mark of LANDMARKS) add(mark.x + 0.5, mark.y + 0.5, () => drawLandmark(ctx, state, mark));
  for (const beacon of BEACONS) add(beacon.x + 0.5, beacon.y + 0.5, () => drawBeacon(ctx, state, beacon));
  for (const vehicle of state.vehicles) {
    if (!vehicle.ridden) add(vehicle.x, vehicle.y, () => drawVehicle(ctx, state, vehicle, false));
  }
  for (const npc of state.npcs) add(npc.x, npc.y, () => drawNpc(ctx, state, npc));
  for (const animal of state.animals) add(animal.x, animal.y, () => drawAnimal(ctx, state, animal));
  add(state.player.x, state.player.y, () => drawPlayer(ctx, state));
  drawables.sort((a, b) => a.depth - b.depth);
  for (const drawable of drawables) drawable.draw();
  drawLabels(ctx, state);
}

function shadow(ctx, x, y, rx, ry) {
  ctx.fillStyle = 'rgba(20,40,30,0.28)';
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

// Screen rectangles a world label must never slide under: the title
// strip, task card, compass, minimap + progress column, the bottom
// travel/stamina/prompt panels and the bottom bar, plus the toast and
// completion banner while they are up. A label whose pill would touch
// any of them, or hang off a screen edge, is hidden instead of clipped.
function labelBlockers(ctx, state) {
  const rects = [
    [0, 0, VIEW.width, 60],
    [14, 66, 352, 128],
    [510, 66, 260, 34],
    [1036, 60, 236, 378],
    [14, 688, 250, 52],
    [272, 688, 150, 52],
    [0, VIEW.height - 54, VIEW.width, 54],
  ];
  if (state.prompt) rects.push([470, 680, 340, 50]);
  if (state.toast && state.time < state.toast.until) {
    ctx.font = `800 18px ${FONT}`;
    const w = Math.min(700, ctx.measureText(state.toast.text).width + 48);
    rects.push([692 - w / 2, 110, w, 46]);
  }
  if (state.banner && state.time < state.banner.until) {
    rects.push([VIEW.width / 2 - 320, 146, 640, 92]);
  }
  return rects;
}

function pillRect(ctx, text, x, y, size) {
  ctx.font = `700 ${size}px ${FONT}`;
  const width = ctx.measureText(text).width + 16;
  return { x: x - width / 2, y: y - size - 7, w: width, h: size + 12 };
}

function rectsTouch(a, b, pad = 2) {
  return a.x < b.x + b.w + pad && a.x + a.w + pad > b.x
    && a.y < b.y + b.h + pad && a.y + a.h + pad > b.y;
}

// Draws one label pill unless it would be clipped by a screen edge,
// covered by HUD, or overlapped by an already placed (higher priority)
// label. Returns true when drawn.
function label(ctx, text, x, y, size = 14, colour = '#fff7e3', blockers = null, placed = null) {
  const rect = pillRect(ctx, text, x, y, size);
  if (rect.x < 4 || rect.x + rect.w > VIEW.width - 4
    || rect.y < 62 || rect.y + rect.h > VIEW.height - 56) return false;
  if (blockers && blockers.some(([bx, by, bw, bh]) => rectsTouch(rect, { x: bx, y: by, w: bw, h: bh }))) return false;
  if (placed && placed.some((other) => rectsTouch(rect, other))) return false;
  ctx.fillStyle = 'rgba(18,30,42,0.78)';
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 7);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,140,0.5)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = colour;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y - size / 2 + 1);
  if (placed) placed.push(rect);
  return true;
}

function drawLabels(ctx, state) {
  const z = state.camera.zoom;
  const blockers = labelBlockers(ctx, state);
  const placed = [];
  // Priority order: errand target first, then lit beacons (with the
  // SUNKEN ROAD RISING pill beside the flame, clear of toast/banner),
  // then the remaining landmarks, then dark beacons. Lower priority
  // labels that would collide are hidden, never half-covered.
  const target = state.errand ? LANDMARKS[state.errand.toId] : null;
  if (target) {
    const point = project(state, target.x + 0.5, target.y + 0.5);
    label(ctx, `◆ ${target.name}`, point.x, point.y - 118 * z, 16, '#ffe45e', blockers, placed);
    const bounce = Math.sin(state.time * 3.2) * 6;
    ctx.fillStyle = '#ffe45e';
    ctx.strokeStyle = 'rgba(90,60,10,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(point.x, point.y - 166 * z + bounce);
    ctx.lineTo(point.x + 13, point.y - 150 * z + bounce);
    ctx.lineTo(point.x, point.y - 134 * z + bounce);
    ctx.lineTo(point.x - 13, point.y - 150 * z + bounce);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  for (const beacon of BEACONS) {
    if (!state.lit.has(beacon.id)) continue;
    const point = project(state, beacon.x + 0.5, beacon.y + 0.5);
    // Label sits above the enlarged flame so the fire stays readable.
    label(ctx, `🔥 ${beacon.name}`, point.x, point.y - 168 * z, 13, '#ffd28a', blockers, placed);
    const raising = state.raiseAnim.get(beacon.id);
    if (raising !== undefined && raising < 1) {
      const side = point.x < VIEW.width / 2 ? 1 : -1;
      label(ctx, 'SUNKEN ROAD RISING', point.x + side * 160, point.y - 150 * z + 18, 14, '#ffe45e', blockers, placed);
    }
  }
  for (const mark of LANDMARKS) {
    if (target && mark.id === target.id) continue;
    const point = project(state, mark.x + 0.5, mark.y + 0.5);
    label(ctx, mark.name, point.x, point.y - 118 * z, 13.5, '#fff7e3', blockers, placed);
  }
  for (const beacon of BEACONS) {
    if (state.lit.has(beacon.id)) continue;
    const point = project(state, beacon.x + 0.5, beacon.y + 0.5);
    label(ctx, `○ ${beacon.name}`, point.x, point.y - 92 * z, 13, '#cfd8e2', blockers, placed);
  }
}

export function drawProp(ctx, state, prop) {
  const z = state.camera.zoom;
  const point = project(state, prop.x + 0.5, prop.y + 0.5);
  const s = z * (0.85 + prop.seed * 0.4);
  const { x, y } = point;
  if (prop.kind === 'house') {
    shadow(ctx, x, y + 4 * s, 30 * s, 10 * s);
    ctx.fillStyle = '#f2e3c2';
    ctx.fillRect(x - 24 * s, y - 34 * s, 48 * s, 36 * s);
    ctx.fillStyle = prop.district === 'snowcap' ? '#7a4a3a' : prop.district === 'harbor' ? '#3d7ea6' : '#b0552f';
    ctx.beginPath();
    ctx.moveTo(x - 30 * s, y - 32 * s); ctx.lineTo(x, y - 58 * s); ctx.lineTo(x + 30 * s, y - 32 * s);
    ctx.closePath(); ctx.fill();
    if (prop.district === 'snowcap') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(x - 18 * s, y - 44 * s); ctx.lineTo(x, y - 58 * s); ctx.lineTo(x + 18 * s, y - 44 * s);
      ctx.lineTo(x + 8 * s, y - 42 * s); ctx.lineTo(x - 8 * s, y - 42 * s);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#5a4030';
    ctx.fillRect(x - 6 * s, y - 20 * s, 12 * s, 22 * s);
    ctx.fillStyle = '#ffd98a';
    ctx.fillRect(x - 19 * s, y - 26 * s, 9 * s, 9 * s);
    ctx.fillRect(x + 11 * s, y - 26 * s, 9 * s, 9 * s);
    return;
  }
  if (prop.kind === 'pine' || prop.kind === 'tree' || prop.kind === 'blossom') {
    shadow(ctx, x, y + 3 * s, 20 * s, 7 * s);
    ctx.fillStyle = '#6e4f33';
    ctx.fillRect(x - 3.4 * s, y - 26 * s, 6.8 * s, 27 * s);
    if (prop.kind === 'pine') {
      ctx.fillStyle = prop.district === 'snowcap' ? '#3d6b57' : '#2f6b3a';
      for (let tier = 0; tier < 3; tier++) {
        const w = (30 - tier * 7) * s;
        const baseY = y - (20 + tier * 17) * s;
        ctx.beginPath();
        ctx.moveTo(x - w, baseY); ctx.lineTo(x, baseY - 30 * s); ctx.lineTo(x + w, baseY);
        ctx.closePath(); ctx.fill();
      }
      if (prop.district === 'snowcap') {
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath(); ctx.arc(x, y - 76 * s, 7 * s, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      const canopy = prop.kind === 'blossom' ? '#f2a9c4' : '#4e9440';
      const light = prop.kind === 'blossom' ? '#f9c8da' : '#63b04e';
      ctx.fillStyle = canopy;
      ctx.beginPath(); ctx.arc(x, y - 48 * s, 25 * s, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x - 18 * s, y - 36 * s, 17 * s, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 18 * s, y - 36 * s, 17 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = light;
      ctx.beginPath(); ctx.arc(x - 8 * s, y - 56 * s, 13 * s, 0, Math.PI * 2); ctx.fill();
      if (prop.kind === 'blossom') {
        ctx.fillStyle = '#fff0f5';
        for (let i = 0; i < 5; i++) {
          ctx.beginPath();
          ctx.arc(x + Math.sin(prop.seed * 40 + i * 2.4) * 20 * s, y - (38 + (i % 3) * 10) * s, 2.6 * s, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    return;
  }
  if (prop.kind === 'rock') {
    shadow(ctx, x, y + 3 * s, 22 * s, 8 * s);
    ctx.fillStyle = '#5d554d';
    ctx.beginPath();
    ctx.moveTo(x - 22 * s, y); ctx.lineTo(x - 12 * s, y - 30 * s); ctx.lineTo(x + 4 * s, y - 42 * s);
    ctx.lineTo(x + 20 * s, y - 18 * s); ctx.lineTo(x + 22 * s, y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7a7066';
    ctx.beginPath();
    ctx.moveTo(x - 12 * s, y - 30 * s); ctx.lineTo(x + 4 * s, y - 42 * s); ctx.lineTo(x + 8 * s, y - 12 * s); ctx.lineTo(x - 4 * s, y - 8 * s);
    ctx.closePath(); ctx.fill();
    return;
  }
  if (prop.kind === 'cactus') {
    shadow(ctx, x, y + 3 * s, 13 * s, 5 * s);
    ctx.fillStyle = '#4e8a4a';
    ctx.beginPath(); ctx.roundRect(x - 6 * s, y - 44 * s, 12 * s, 45 * s, 6 * s); ctx.fill();
    ctx.beginPath(); ctx.roundRect(x - 17 * s, y - 34 * s, 8 * s, 20 * s, 4 * s); ctx.fill();
    ctx.beginPath(); ctx.roundRect(x + 9 * s, y - 28 * s, 8 * s, 16 * s, 4 * s); ctx.fill();
    ctx.fillStyle = '#f28bb4';
    ctx.beginPath(); ctx.arc(x, y - 46 * s, 4.4 * s, 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (prop.kind === 'reed') {
    ctx.strokeStyle = '#5a8a4a';
    ctx.lineWidth = 2.6 * s;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 5 * s, y);
      ctx.quadraticCurveTo(x + i * 7 * s, y - 20 * s, x + i * 9 * s + Math.sin(state.time + prop.seed * 9 + i) * 2, y - 34 * s);
      ctx.stroke();
    }
    ctx.fillStyle = '#8a6a3d';
    ctx.beginPath(); ctx.ellipse(x, y - 32 * s, 3.4 * s, 7 * s, 0, 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (prop.kind === 'crate') {
    shadow(ctx, x, y + 3 * s, 18 * s, 6 * s);
    ctx.fillStyle = '#a87c4c';
    ctx.fillRect(x - 15 * s, y - 24 * s, 30 * s, 25 * s);
    ctx.strokeStyle = '#7c5a34';
    ctx.lineWidth = 2.4 * s;
    ctx.strokeRect(x - 15 * s, y - 24 * s, 30 * s, 25 * s);
    ctx.beginPath();
    ctx.moveTo(x - 15 * s, y - 24 * s); ctx.lineTo(x + 15 * s, y + 1 * s);
    ctx.moveTo(x + 15 * s, y - 24 * s); ctx.lineTo(x - 15 * s, y + 1 * s);
    ctx.stroke();
    ctx.fillStyle = '#c94f4f';
    ctx.beginPath(); ctx.arc(x + 8 * s, y - 28 * s, 6 * s, 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (prop.kind === 'crop') {
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 2.2 * s;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 7 * s, y + 2 * s);
      ctx.lineTo(x + i * 7 * s + 3 * s, y - 17 * s);
      ctx.stroke();
      ctx.fillStyle = '#f2c94c';
      ctx.beginPath(); ctx.ellipse(x + i * 7 * s + 3 * s, y - 19 * s, 3 * s, 5.4 * s, 0.4, 0, Math.PI * 2); ctx.fill();
    }
    return;
  }
  // Flowers.
  const colours = ['#f28bb4', '#ffd94d', '#ffffff', '#b48ae0'];
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = colours[i % colours.length];
    const fx = x + Math.sin(prop.seed * 30 + i * 2.1) * 16 * s;
    const fy = y + Math.cos(prop.seed * 30 + i * 1.7) * 5 * s;
    ctx.beginPath(); ctx.arc(fx, fy - 4 * s, 3 * s, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawLandmark(ctx, state, mark) {
  const z = state.camera.zoom;
  const point = project(state, mark.x + 0.5, mark.y + 0.5);
  const { x, y } = point;
  const s = z;
  shadow(ctx, x, y + 6 * s, 44 * s, 14 * s);
  // Stone plinth every landmark stands on.
  ctx.fillStyle = '#9a8a72';
  ctx.beginPath();
  ctx.moveTo(x, y - 16 * s); ctx.lineTo(x + 40 * s, y + 4 * s); ctx.lineTo(x, y + 18 * s); ctx.lineTo(x - 40 * s, y + 4 * s);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b3a284';
  ctx.beginPath();
  ctx.moveTo(x, y - 20 * s); ctx.lineTo(x + 40 * s, y); ctx.lineTo(x, y + 14 * s); ctx.lineTo(x - 40 * s, y);
  ctx.closePath(); ctx.fill();

  const tower = (w, h, body, roof) => {
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(x - w * s, y); ctx.lineTo(x - w * 0.72 * s, y - h * s); ctx.lineTo(x + w * 0.72 * s, y - h * s); ctx.lineTo(x + w * s, y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = roof;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.95 * s, y - h * s); ctx.lineTo(x, y - (h + 30) * s); ctx.lineTo(x + w * 0.95 * s, y - h * s);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd98a';
    ctx.fillRect(x - 5 * s, y - (h - 18) * s, 10 * s, 14 * s);
    ctx.fillStyle = '#4a3826';
    ctx.beginPath(); ctx.roundRect(x - 7 * s, y - 24 * s, 14 * s, 24 * s, 6 * s); ctx.fill();
  };

  switch (mark.kind) {
    case 'windmill': {
      tower(26, 88, '#f2e3c2', '#b0552f');
      ctx.strokeStyle = '#6e4f33';
      ctx.lineWidth = 5 * s;
      for (let blade = 0; blade < 4; blade++) {
        const angle = state.time * 0.55 + blade * Math.PI / 2 + 0.5;
        const bx = x + Math.cos(angle) * 52 * s;
        const by = y - 96 * s + Math.sin(angle) * 52 * s;
        ctx.beginPath(); ctx.moveTo(x, y - 96 * s); ctx.lineTo(bx, by); ctx.stroke();
        ctx.fillStyle = '#fff7e3';
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(angle + Math.PI / 2);
        ctx.fillRect(-4 * s, -20 * s, 15 * s, 34 * s);
        ctx.restore();
      }
      ctx.fillStyle = '#8a5a34';
      ctx.beginPath(); ctx.arc(x, y - 96 * s, 7 * s, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'lighthouse': {
      for (let band = 0; band < 5; band++) {
        const wTop = (17 - band * 1.6) * s;
        const wBottom = (18.6 - band * 1.6) * s;
        const yTop = y - (band + 1) * 22 * s;
        const yBottom = y - band * 22 * s;
        ctx.fillStyle = band % 2 ? '#f4f0e6' : '#d94f4f';
        ctx.beginPath();
        ctx.moveTo(x - wBottom, yBottom); ctx.lineTo(x - wTop, yTop); ctx.lineTo(x + wTop, yTop); ctx.lineTo(x + wBottom, yBottom);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#33414f';
      ctx.fillRect(x - 13 * s, y - 126 * s, 26 * s, 17 * s);
      ctx.beginPath();
      ctx.moveTo(x - 16 * s, y - 126 * s); ctx.lineTo(x, y - 146 * s); ctx.lineTo(x + 16 * s, y - 126 * s);
      ctx.closePath(); ctx.fill();
      const dark = skyPalette(state.dayT).dark;
      ctx.fillStyle = '#ffe9a3';
      ctx.beginPath(); ctx.arc(x, y - 117 * s, 7 * s, 0, Math.PI * 2); ctx.fill();
      if (dark > 0.06) {
        const angle = state.time * 0.45;
        const beam = ctx.createLinearGradient(x, y - 117 * s, x + Math.cos(angle) * 260 * s, y - 117 * s + Math.sin(angle) * 60 * s);
        beam.addColorStop(0, 'rgba(255,233,163,0.55)');
        beam.addColorStop(1, 'rgba(255,233,163,0)');
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(x, y - 124 * s);
        ctx.lineTo(x + Math.cos(angle) * 270 * s, y - 140 * s + Math.sin(angle) * 70 * s);
        ctx.lineTo(x + Math.cos(angle) * 270 * s, y - 92 * s + Math.sin(angle) * 70 * s);
        ctx.lineTo(x, y - 110 * s);
        ctx.closePath(); ctx.fill();
      }
      break;
    }
    case 'giantTree': {
      ctx.fillStyle = '#6e4f33';
      ctx.beginPath();
      ctx.moveTo(x - 15 * s, y); ctx.quadraticCurveTo(x - 9 * s, y - 62 * s, x - 20 * s, y - 92 * s);
      ctx.lineTo(x + 20 * s, y - 92 * s); ctx.quadraticCurveTo(x + 9 * s, y - 62 * s, x + 15 * s, y);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#4a3826';
      ctx.beginPath(); ctx.roundRect(x - 8 * s, y - 30 * s, 16 * s, 30 * s, 7 * s); ctx.fill();
      ctx.fillStyle = '#ffd98a';
      ctx.beginPath(); ctx.arc(x + 10 * s, y - 52 * s, 5 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3f7d36';
      ctx.beginPath(); ctx.arc(x, y - 128 * s, 52 * s, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x - 44 * s, y - 100 * s, 36 * s, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 44 * s, y - 100 * s, 36 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#57a047';
      ctx.beginPath(); ctx.arc(x - 16 * s, y - 144 * s, 30 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f2c94c';
      for (let i = 0; i < 7; i++) {
        ctx.beginPath();
        ctx.arc(x + Math.sin(i * 2.3) * 46 * s, y - (96 + (i % 4) * 16) * s, 3.6 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'dome': {
      ctx.fillStyle = '#dfe6ee';
      ctx.fillRect(x - 30 * s, y - 52 * s, 60 * s, 52 * s);
      ctx.fillStyle = '#7fb3d5';
      ctx.beginPath(); ctx.arc(x, y - 52 * s, 32 * s, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = '#33414f';
      ctx.lineWidth = 7 * s;
      ctx.beginPath(); ctx.moveTo(x + 6 * s, y - 74 * s); ctx.lineTo(x + 42 * s, y - 104 * s); ctx.stroke();
      ctx.fillStyle = '#ffd98a';
      ctx.fillRect(x - 20 * s, y - 34 * s, 10 * s, 12 * s);
      ctx.fillRect(x + 12 * s, y - 34 * s, 10 * s, 12 * s);
      break;
    }
    case 'arch':
    case 'gate': {
      const stone = mark.kind === 'gate' ? '#4a443e' : '#9a8a72';
      ctx.fillStyle = stone;
      ctx.fillRect(x - 38 * s, y - 84 * s, 16 * s, 84 * s);
      ctx.fillRect(x + 22 * s, y - 84 * s, 16 * s, 84 * s);
      ctx.fillRect(x - 44 * s, y - 102 * s, 88 * s, 20 * s);
      ctx.fillStyle = mark.kind === 'gate' ? '#ff8a3d' : '#c9b18a';
      ctx.beginPath(); ctx.arc(x, y - 92 * s, 8 * s, 0, Math.PI * 2); ctx.fill();
      if (mark.kind === 'gate') {
        ctx.fillStyle = '#2e2a26';
        for (let i = 0; i < 5; i++) ctx.fillRect(x - 36 * s + i * 16 * s, y - 116 * s, 9 * s, 15 * s);
      }
      break;
    }
    case 'spire': {
      ctx.fillStyle = '#3a3632';
      ctx.beginPath();
      ctx.moveTo(x - 24 * s, y); ctx.lineTo(x - 5 * s, y - 138 * s); ctx.lineTo(x + 7 * s, y - 138 * s); ctx.lineTo(x + 24 * s, y);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ff8a3d';
      ctx.beginPath(); ctx.arc(x + 1 * s, y - 142 * s, 6 * s, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,138,61,0.7)';
      ctx.lineWidth = 2.4 * s;
      ctx.beginPath(); ctx.moveTo(x - 8 * s, y - 20 * s); ctx.lineTo(x + 2 * s, y - 70 * s); ctx.lineTo(x - 3 * s, y - 116 * s); ctx.stroke();
      break;
    }
    case 'forge': {
      ctx.fillStyle = '#7a6a5c';
      ctx.fillRect(x - 34 * s, y - 48 * s, 68 * s, 48 * s);
      ctx.fillStyle = '#4a4038';
      ctx.beginPath();
      ctx.moveTo(x - 40 * s, y - 46 * s); ctx.lineTo(x, y - 74 * s); ctx.lineTo(x + 40 * s, y - 46 * s);
      ctx.closePath(); ctx.fill();
      ctx.fillRect(x + 16 * s, y - 104 * s, 13 * s, 44 * s);
      ctx.fillStyle = 'rgba(240,240,240,0.75)';
      for (let i = 0; i < 3; i++) {
        const puff = (state.time * 0.35 + i / 3) % 1;
        ctx.beginPath();
        ctx.arc(x + 22 * s + puff * 16 * s, y - (110 + puff * 34) * s, (6 + puff * 9) * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ff9a3d';
      ctx.beginPath(); ctx.roundRect(x - 13 * s, y - 30 * s, 26 * s, 30 * s, 9 * s); ctx.fill();
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath(); ctx.arc(x, y - 14 * s, 7 * s, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'terraces': {
      for (let step = 0; step < 4; step++) {
        const w = (46 - step * 9) * s;
        const topY = y - step * 19 * s;
        ctx.fillStyle = step % 2 ? '#b8c46e' : '#a8b45c';
        ctx.beginPath();
        ctx.moveTo(x, topY - 20 * s); ctx.lineTo(x + w, topY); ctx.lineTo(x, topY + 16 * s); ctx.lineTo(x - w, topY);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(122,90,52,0.8)';
        ctx.fillRect(x - w, topY, w * 2, 4 * s);
      }
      ctx.fillStyle = '#d9a441';
      ctx.beginPath(); ctx.arc(x, y - 88 * s, 9 * s, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'aqueduct': {
      ctx.fillStyle = '#c9b18a';
      for (let i = -1; i <= 1; i++) {
        ctx.fillRect(x + i * 30 * s - 6 * s, y - 66 * s, 12 * s, 66 * s);
      }
      ctx.fillRect(x - 52 * s, y - 82 * s, 104 * s, 17 * s);
      ctx.fillStyle = '#3d8fc4';
      ctx.fillRect(x - 52 * s, y - 86 * s, 104 * s, 6 * s);
      ctx.fillStyle = '#8a6a3d';
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath(); ctx.arc(x + i * 30 * s, y - 58 * s, 5 * s, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }
    case 'statue': {
      ctx.fillStyle = '#8a9a7c';
      ctx.fillRect(x - 26 * s, y - 18 * s, 52 * s, 18 * s);
      ctx.beginPath(); ctx.ellipse(x, y - 42 * s, 30 * s, 24 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x - 14 * s, y - 66 * s, 11 * s, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 14 * s, y - 66 * s, 11 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(x - 14 * s, y - 68 * s, 6 * s, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 14 * s, y - 68 * s, 6 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#22303c';
      ctx.beginPath(); ctx.arc(x - 14 * s, y - 68 * s, 3 * s, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 14 * s, y - 68 * s, 3 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f2c94c';
      ctx.beginPath();
      ctx.moveTo(x - 13 * s, y - 80 * s); ctx.lineTo(x - 13 * s, y - 94 * s); ctx.lineTo(x - 4 * s, y - 84 * s);
      ctx.lineTo(x + 4 * s, y - 96 * s); ctx.lineTo(x + 13 * s, y - 84 * s); ctx.lineTo(x + 13 * s, y - 80 * s);
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'bell': {
      ctx.fillStyle = '#6e5638';
      ctx.fillRect(x - 34 * s, y - 92 * s, 9 * s, 92 * s);
      ctx.fillRect(x + 25 * s, y - 92 * s, 9 * s, 92 * s);
      ctx.fillRect(x - 42 * s, y - 104 * s, 84 * s, 13 * s);
      const swing = Math.sin(state.time * 1.1) * 0.14;
      ctx.save();
      ctx.translate(x, y - 92 * s);
      ctx.rotate(swing);
      ctx.fillStyle = '#c9a44f';
      ctx.beginPath();
      ctx.moveTo(-17 * s, 42 * s); ctx.quadraticCurveTo(-15 * s, 4 * s, 0, 0);
      ctx.quadraticCurveTo(15 * s, 4 * s, 17 * s, 42 * s);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8a6a2d';
      ctx.beginPath(); ctx.arc(0, 46 * s, 6 * s, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      break;
    }
    case 'market': {
      for (let stall = -1; stall <= 1; stall++) {
        const sx = x + stall * 36 * s;
        ctx.fillStyle = '#a87c4c';
        ctx.fillRect(sx - 16 * s, y - 26 * s, 32 * s, 26 * s);
        ctx.fillStyle = ['#d94f4f', '#3d7ea6', '#53a05a'][stall + 1];
        ctx.beginPath();
        ctx.moveTo(sx - 21 * s, y - 40 * s); ctx.lineTo(sx, y - 58 * s); ctx.lineTo(sx + 21 * s, y - 40 * s);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fff7e3';
        ctx.beginPath();
        ctx.moveTo(sx - 8 * s, y - 47 * s); ctx.lineTo(sx, y - 58 * s); ctx.lineTo(sx + 8 * s, y - 47 * s);
        ctx.closePath(); ctx.fill();
      }
      break;
    }
    case 'pier': {
      ctx.fillStyle = '#8a6a48';
      ctx.beginPath();
      ctx.moveTo(x - 14 * s, y - 8 * s); ctx.lineTo(x + 58 * s, y + 22 * s); ctx.lineTo(x + 44 * s, y + 34 * s); ctx.lineTo(x - 26 * s, y + 4 * s);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#6e5638';
      ctx.lineWidth = 3 * s;
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(x - 8 * s + i * 14 * s, y - 2 * s + i * 7 * s);
        ctx.lineTo(x - 20 * s + i * 14 * s, y + 8 * s + i * 7 * s);
        ctx.stroke();
      }
      ctx.fillStyle = '#5a4630';
      ctx.fillRect(x + 48 * s, y + 2 * s, 6 * s, 26 * s);
      ctx.fillStyle = '#ffc857';
      ctx.beginPath(); ctx.arc(x + 51 * s, y, 5 * s, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'depot': {
      ctx.fillStyle = '#c9a06a';
      ctx.fillRect(x - 38 * s, y - 44 * s, 76 * s, 44 * s);
      ctx.fillStyle = '#8a5a34';
      ctx.beginPath();
      ctx.moveTo(x - 46 * s, y - 42 * s); ctx.lineTo(x, y - 76 * s); ctx.lineTo(x + 46 * s, y - 42 * s);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff7e3';
      ctx.beginPath();
      ctx.moveTo(x + 6 * s, y - 44 * s); ctx.lineTo(x + 6 * s, y - 96 * s); ctx.lineTo(x + 40 * s, y - 46 * s);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#6e4f33';
      ctx.lineWidth = 4 * s;
      ctx.beginPath(); ctx.moveTo(x + 6 * s, y - 44 * s); ctx.lineTo(x + 6 * s, y - 98 * s); ctx.stroke();
      break;
    }
    case 'well': {
      ctx.fillStyle = '#9a8a72';
      ctx.beginPath(); ctx.ellipse(x, y - 14 * s, 30 * s, 15 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3d8fc4';
      ctx.beginPath(); ctx.ellipse(x, y - 18 * s, 22 * s, 10 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#6e5638';
      ctx.fillRect(x - 30 * s, y - 72 * s, 7 * s, 58 * s);
      ctx.fillRect(x + 23 * s, y - 72 * s, 7 * s, 58 * s);
      ctx.fillStyle = '#b0552f';
      ctx.beginPath();
      ctx.moveTo(x - 40 * s, y - 68 * s); ctx.lineTo(x, y - 94 * s); ctx.lineTo(x + 40 * s, y - 68 * s);
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'sundial': {
      ctx.fillStyle = '#d9c49a';
      ctx.beginPath(); ctx.ellipse(x, y - 8 * s, 40 * s, 17 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#8a6a3d';
      ctx.lineWidth = 2.4 * s;
      for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(angle) * 28 * s, y - 8 * s + Math.sin(angle) * 11 * s);
        ctx.lineTo(x + Math.cos(angle) * 37 * s, y - 8 * s + Math.sin(angle) * 15 * s);
        ctx.stroke();
      }
      ctx.fillStyle = '#c97b3d';
      ctx.beginPath();
      ctx.moveTo(x, y - 10 * s); ctx.lineTo(x + 6 * s, y - 66 * s); ctx.lineTo(x + 22 * s, y - 10 * s);
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'shrine': {
      ctx.fillStyle = '#a87c5c';
      ctx.fillRect(x - 30 * s, y - 62 * s, 10 * s, 62 * s);
      ctx.fillRect(x + 20 * s, y - 62 * s, 10 * s, 62 * s);
      ctx.fillRect(x - 40 * s, y - 76 * s, 80 * s, 12 * s);
      ctx.fillRect(x - 30 * s, y - 54 * s, 60 * s, 8 * s);
      ctx.fillStyle = '#f2a9c4';
      ctx.beginPath(); ctx.arc(x, y - 34 * s, 13 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff0f5';
      ctx.beginPath(); ctx.arc(x - 4 * s, y - 40 * s, 6 * s, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'chapel': {
      tower(24, 62, '#e8e0cc', '#5a7d8a');
      ctx.fillStyle = '#f2c94c';
      ctx.fillRect(x - 2 * s, y - 112 * s, 4 * s, 20 * s);
      ctx.fillRect(x - 8 * s, y - 104 * s, 16 * s, 4 * s);
      break;
    }
    case 'lodge': {
      ctx.fillStyle = '#a87c5c';
      ctx.fillRect(x - 36 * s, y - 46 * s, 72 * s, 46 * s);
      ctx.fillStyle = '#6e4f33';
      ctx.beginPath();
      ctx.moveTo(x - 44 * s, y - 44 * s); ctx.lineTo(x, y - 82 * s); ctx.lineTo(x + 44 * s, y - 44 * s);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd98a';
      ctx.fillRect(x - 26 * s, y - 34 * s, 11 * s, 12 * s);
      ctx.fillRect(x + 15 * s, y - 34 * s, 11 * s, 12 * s);
      ctx.fillStyle = '#4a3826';
      ctx.beginPath(); ctx.roundRect(x - 8 * s, y - 28 * s, 16 * s, 28 * s, 7 * s); ctx.fill();
      break;
    }
    default:
      tower(22, 92, '#e8dcc0', '#8a5fc0');
  }
}

export function drawBeacon(ctx, state, beacon) {
  const z = state.camera.zoom;
  const point = project(state, beacon.x + 0.5, beacon.y + 0.5);
  const { x, y } = point;
  const s = z;
  const lit = state.lit.has(beacon.id);
  const raising = state.raiseAnim.get(beacon.id);
  shadow(ctx, x, y + 5 * s, 30 * s, 10 * s);
  // Stone tower with a brazier crown.
  ctx.fillStyle = '#8d8272';
  ctx.beginPath();
  ctx.moveTo(x - 19 * s, y); ctx.lineTo(x - 12 * s, y - 62 * s); ctx.lineTo(x + 12 * s, y - 62 * s); ctx.lineTo(x + 19 * s, y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a29884';
  ctx.beginPath();
  ctx.moveTo(x - 12 * s, y - 62 * s); ctx.lineTo(x, y - 62 * s); ctx.lineTo(x, y); ctx.lineTo(x - 19 * s, y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(60,52,40,0.4)';
  ctx.lineWidth = 2 * s;
  for (let row = 1; row <= 3; row++) {
    ctx.beginPath();
    ctx.moveTo(x - (19 - row * 2.3) * s, y - row * 16 * s);
    ctx.lineTo(x + (19 - row * 2.3) * s, y - row * 16 * s);
    ctx.stroke();
  }
  ctx.fillStyle = '#4a4038';
  ctx.beginPath();
  ctx.moveTo(x - 17 * s, y - 62 * s); ctx.lineTo(x + 17 * s, y - 62 * s); ctx.lineTo(x + 10 * s, y - 76 * s); ctx.lineTo(x - 10 * s, y - 76 * s);
  ctx.closePath(); ctx.fill();
  if (lit) {
    const flicker = 1 + Math.sin(state.time * 9 + beacon.id) * 0.12;
    const glow = ctx.createRadialGradient(x, y - 88 * s, 2, x, y - 88 * s, 74 * s);
    glow.addColorStop(0, 'rgba(255,190,90,0.75)');
    glow.addColorStop(1, 'rgba(255,150,60,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 76 * s, y - 164 * s, 152 * s, 152 * s);
    // Light column so a lit beacon reads across the whole district.
    const column = ctx.createLinearGradient(0, y - 230 * s, 0, y - 76 * s);
    column.addColorStop(0, 'rgba(255,200,110,0)');
    column.addColorStop(1, 'rgba(255,200,110,0.4)');
    ctx.fillStyle = column;
    ctx.beginPath();
    ctx.moveTo(x - 7 * s, y - 80 * s); ctx.lineTo(x - 20 * s, y - 235 * s); ctx.lineTo(x + 20 * s, y - 235 * s); ctx.lineTo(x + 7 * s, y - 80 * s);
    ctx.closePath(); ctx.fill();
    // Tall, wide flame: the relit mechanic must read at cover size
    // (768x480) from the fire itself, not only from its label.
    ctx.fillStyle = '#ff8a3d';
    ctx.beginPath();
    ctx.moveTo(x - 16 * s, y - 74 * s);
    ctx.quadraticCurveTo(x - 19 * s, y - 108 * s * flicker, x, y - 142 * s * flicker);
    ctx.quadraticCurveTo(x + 19 * s, y - 108 * s * flicker, x + 16 * s, y - 74 * s);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.moveTo(x - 9 * s, y - 74 * s);
    ctx.quadraticCurveTo(x, y - 112 * s * flicker, x + 9 * s, y - 74 * s);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.moveTo(x - 4 * s, y - 74 * s);
    ctx.quadraticCurveTo(x, y - 94 * s * flicker, x + 4 * s, y - 74 * s);
    ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = '#5a5348';
    ctx.beginPath(); ctx.ellipse(x, y - 76 * s, 10 * s, 4.5 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,138,61,0.85)';
    ctx.beginPath(); ctx.arc(x, y - 78 * s, 3 * s, 0, Math.PI * 2); ctx.fill();
  }
  // The SUNKEN ROAD RISING pill is drawn in drawLabels, offset beside
  // the flame so toast/banner and the flame itself never cover it.
  void raising;
}

export function drawVehicle(ctx, state, vehicle, ridden) {
  const z = state.camera.zoom;
  const bob = vehicle.kind === 'boat' ? Math.sin(state.time * 1.8 + vehicle.bob) * 2.4 : 0;
  const point = project(state, vehicle.x, vehicle.y, heightAt(state.world, vehicle.x, vehicle.y));
  const x = point.x;
  const y = point.y + bob * z;
  const s = z;
  const flip = Math.cos(vehicle.facing) - Math.sin(vehicle.facing) < 0 ? -1 : 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  if (vehicle.kind === 'bicycle') {
    shadow(ctx, 0, 4 * s, 34 * s, 8 * s);
    ctx.strokeStyle = '#22303c';
    ctx.lineWidth = 4 * s;
    for (const wx of [-24, 24]) {
      ctx.beginPath(); ctx.arc(wx * s, -13 * s, 13 * s, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(wx * s, -13 * s, 2.6 * s, 0, Math.PI * 2); ctx.fillStyle = '#22303c'; ctx.fill();
    }
    ctx.strokeStyle = '#d94f4f';
    ctx.lineWidth = 4.6 * s;
    ctx.beginPath();
    ctx.moveTo(-24 * s, -13 * s); ctx.lineTo(-6 * s, -34 * s); ctx.lineTo(16 * s, -34 * s); ctx.lineTo(24 * s, -13 * s);
    ctx.moveTo(-6 * s, -34 * s); ctx.lineTo(2 * s, -13 * s); ctx.lineTo(16 * s, -34 * s);
    ctx.stroke();
    ctx.strokeStyle = '#22303c';
    ctx.lineWidth = 3.6 * s;
    ctx.beginPath(); ctx.moveTo(16 * s, -34 * s); ctx.lineTo(20 * s, -44 * s); ctx.lineTo(27 * s, -44 * s); ctx.stroke();
    ctx.fillStyle = '#5a4030';
    ctx.fillRect(-13 * s, -39 * s, 13 * s, 5 * s);
    ctx.fillStyle = '#c9a44f';
    ctx.beginPath(); ctx.arc(21 * s, -46 * s, 3.6 * s, 0, Math.PI * 2); ctx.fill();
    // Parcel crate on the back rack: this is a courier's bicycle.
    ctx.fillStyle = '#a87c4c';
    ctx.fillRect(-30 * s, -32 * s, 15 * s, 13 * s);
    ctx.strokeStyle = '#7c5a34';
    ctx.lineWidth = 2 * s;
    ctx.strokeRect(-30 * s, -32 * s, 15 * s, 13 * s);
  } else if (vehicle.kind === 'boat') {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.ellipse(0, 8 * s, 46 * s, 10 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a5a34';
    ctx.beginPath();
    ctx.moveTo(-44 * s, -8 * s); ctx.lineTo(46 * s, -12 * s); ctx.lineTo(34 * s, 8 * s); ctx.lineTo(-30 * s, 10 * s);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a87c4c';
    ctx.beginPath();
    ctx.moveTo(-44 * s, -8 * s); ctx.lineTo(46 * s, -12 * s); ctx.lineTo(42 * s, -4 * s); ctx.lineTo(-38 * s, -1 * s);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#6e4f33';
    ctx.lineWidth = 4 * s;
    ctx.beginPath(); ctx.moveTo(2 * s, -10 * s); ctx.lineTo(2 * s, -78 * s); ctx.stroke();
    ctx.fillStyle = '#fff7e3';
    ctx.beginPath();
    ctx.moveTo(5 * s, -76 * s); ctx.quadraticCurveTo(38 * s, -52 * s, 6 * s, -22 * s);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f2a65a';
    ctx.beginPath();
    ctx.moveTo(5 * s, -76 * s); ctx.lineTo(28 * s, -68 * s); ctx.lineTo(5 * s, -60 * s);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d94f4f';
    ctx.beginPath();
    ctx.moveTo(2 * s, -78 * s); ctx.lineTo(20 * s, -72 * s); ctx.lineTo(2 * s, -66 * s);
    ctx.closePath(); ctx.fill();
  } else {
    shadow(ctx, 0, 5 * s, 44 * s, 10 * s);
    ctx.fillStyle = '#7c5a34';
    ctx.beginPath(); ctx.roundRect(-38 * s, -24 * s, 76 * s, 18 * s, 5 * s); ctx.fill();
    ctx.fillStyle = '#a87c4c';
    ctx.fillRect(-38 * s, -30 * s, 76 * s, 9 * s);
    ctx.strokeStyle = '#33414f';
    ctx.lineWidth = 4.4 * s;
    for (const wx of [-26, 26]) {
      ctx.beginPath(); ctx.arc(wx * s, -8 * s, 12 * s, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo((wx - 11) * s, -8 * s); ctx.lineTo((wx + 11) * s, -8 * s);
      ctx.moveTo(wx * s, -19 * s); ctx.lineTo(wx * s, 3 * s);
      ctx.stroke();
    }
    ctx.strokeStyle = '#6e4f33';
    ctx.lineWidth = 4.4 * s;
    ctx.beginPath(); ctx.moveTo(-4 * s, -28 * s); ctx.lineTo(-4 * s, -104 * s); ctx.stroke();
    const billow = Math.sin(state.time * 2.2 + vehicle.bob) * 5;
    ctx.fillStyle = '#fff3d9';
    ctx.beginPath();
    ctx.moveTo(-1 * s, -102 * s);
    ctx.quadraticCurveTo((40 + billow) * s, -76 * s, 0, -34 * s);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f2a65a';
    ctx.beginPath();
    ctx.moveTo(-1 * s, -102 * s); ctx.lineTo(30 * s, -92 * s); ctx.lineTo(-1 * s, -80 * s);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d94f4f';
    ctx.beginPath();
    ctx.moveTo(-4 * s, -104 * s); ctx.lineTo(18 * s, -98 * s); ctx.lineTo(-4 * s, -92 * s);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  if (ridden) drawRider(ctx, state, x, y, vehicle.kind);
}

function drawRider(ctx, state, x, y, kind) {
  const s = state.camera.zoom;
  const seatY = kind === 'bicycle' ? y - 38 * s : kind === 'boat' ? y - 14 * s : y - 30 * s;
  drawFigure(ctx, state, x - (kind === 'boat' ? 14 * s : 2 * s), seatY, s, {
    coat: '#1f8a80', scarf: '#ff8a3d', hat: '#f2c94c', seated: true, phase: state.player.walkPhase,
  });
}

export function drawFigure(ctx, state, x, y, s, options) {
  const { coat, scarf, hat, seated, phase } = options;
  const bob = seated ? 0 : Math.abs(Math.sin(phase)) * 3.4 * s;
  const legSwing = seated ? 0 : Math.sin(phase) * 11 * s;
  ctx.save();
  ctx.translate(x, y - bob);
  // Legs and boots.
  ctx.strokeStyle = '#3a4656';
  ctx.lineWidth = 7 * s;
  ctx.lineCap = 'round';
  if (seated) {
    ctx.beginPath(); ctx.moveTo(0, -16 * s); ctx.lineTo(13 * s, -8 * s); ctx.lineTo(13 * s, 4 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-2 * s, -16 * s); ctx.lineTo(8 * s, -4 * s); ctx.lineTo(9 * s, 6 * s); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(0, -24 * s); ctx.lineTo(legSwing, -2 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -24 * s); ctx.lineTo(-legSwing, -2 * s); ctx.stroke();
    ctx.fillStyle = '#5a4030';
    ctx.beginPath(); ctx.ellipse(legSwing + 3 * s, -1 * s, 6 * s, 3.4 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-legSwing + 3 * s, -1 * s, 6 * s, 3.4 * s, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Backpack.
  ctx.fillStyle = '#b0552f';
  ctx.beginPath(); ctx.roundRect(-17 * s, -52 * s, 13 * s, 24 * s, 5 * s); ctx.fill();
  ctx.fillStyle = '#f2c94c';
  ctx.fillRect(-17 * s, -46 * s, 13 * s, 5 * s);
  // Coat body.
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-11 * s, -24 * s);
  ctx.quadraticCurveTo(-13 * s, -54 * s, -6 * s, -58 * s);
  ctx.lineTo(9 * s, -58 * s);
  ctx.quadraticCurveTo(14 * s, -40 * s, 11 * s, -24 * s);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(-2 * s, -58 * s, 4 * s, 34 * s);
  ctx.fillStyle = '#6e4f33';
  ctx.fillRect(-11 * s, -30 * s, 22 * s, 5 * s);
  ctx.fillStyle = '#f2c94c';
  ctx.fillRect(-2.4 * s, -30 * s, 5 * s, 5 * s);
  // Arms.
  ctx.strokeStyle = coat;
  ctx.lineWidth = 6.4 * s;
  const armSwing = seated ? 8 * s : -legSwing * 0.8;
  ctx.beginPath(); ctx.moveTo(6 * s, -52 * s); ctx.lineTo(12 * s + armSwing * 0.4, -34 * s); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.moveTo(-6 * s, -52 * s); ctx.lineTo(-11 * s - armSwing * 0.4, -34 * s); ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(12 * s + armSwing * 0.4, -33 * s, 3.6 * s, 0, Math.PI * 2); ctx.fill();
  // Scarf flowing behind.
  const flutter = Math.sin(state.time * 6 + phase) * 3 * s;
  ctx.fillStyle = scarf;
  ctx.beginPath();
  ctx.moveTo(-4 * s, -60 * s);
  ctx.quadraticCurveTo(-24 * s, -58 * s + flutter, -30 * s, -46 * s + flutter);
  ctx.quadraticCurveTo(-18 * s, -46 * s, -5 * s, -50 * s);
  ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.ellipse(1 * s, -59 * s, 10 * s, 5 * s, 0, 0, Math.PI * 2); ctx.fill();
  // Head, hair, hat.
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(1 * s, -70 * s, 11 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4a3226';
  ctx.beginPath(); ctx.arc(-3 * s, -74 * s, 9.4 * s, Math.PI * 0.7, Math.PI * 1.75); ctx.fill();
  ctx.fillStyle = '#22303c';
  ctx.beginPath(); ctx.arc(7 * s, -70 * s, 1.9 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = hat;
  ctx.beginPath(); ctx.ellipse(1 * s, -79 * s, 16 * s, 4.6 * s, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-9 * s, -79 * s);
  ctx.quadraticCurveTo(-6 * s, -93 * s, 3 * s, -93 * s);
  ctx.quadraticCurveTo(12 * s, -93 * s, 11 * s, -79 * s);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = scarf;
  ctx.fillRect(-9 * s, -83 * s, 20 * s, 4.4 * s);
  ctx.restore();
}

export function drawPlayer(ctx, state) {
  const player = state.player;
  const point = project(state, player.x, player.y);
  const s = state.camera.zoom;
  shadow(ctx, point.x, point.y + 4 * s, 22 * s, 8 * s);
  // Gold ring so the player is unmistakable at cover size.
  ctx.strokeStyle = 'rgba(255,200,87,0.95)';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.ellipse(point.x, point.y + 3 * s, 25 * s, 10 * s, 0, 0, Math.PI * 2);
  ctx.stroke();
  const vehicle = state.vehicles.find((v) => v.id === player.vehicleId);
  if (vehicle && player.mode !== 'foot') {
    drawVehicle(ctx, state, { ...vehicle, x: player.x, y: player.y, facing: player.facing }, true);
    return;
  }
  const flip = Math.cos(player.facing) - Math.sin(player.facing) < 0 ? -1 : 1;
  ctx.save();
  ctx.translate(point.x, point.y);
  ctx.scale(flip, 1);
  ctx.translate(-point.x, -point.y);
  drawFigure(ctx, state, point.x, point.y, s * 1.08, {
    coat: '#1f8a80', scarf: '#ff8a3d', hat: '#f2c94c', seated: false, phase: player.walkPhase,
  });
  ctx.restore();
}

export function drawNpc(ctx, state, npc) {
  const point = project(state, npc.x, npc.y);
  const s = state.camera.zoom * 0.92;
  shadow(ctx, point.x, point.y + 3 * s, 17 * s, 6.4 * s);
  const flip = Math.cos(npc.facing) - Math.sin(npc.facing) < 0 ? -1 : 1;
  ctx.save();
  ctx.translate(point.x, point.y);
  ctx.scale(flip, 1);
  ctx.translate(-point.x, -point.y);
  drawFigure(ctx, state, point.x, point.y, s, {
    coat: npc.coat, scarf: '#f2e3c2', hat: '#8a6a48', seated: false, phase: npc.phase,
  });
  ctx.restore();
  const nearPlayer = Math.hypot(npc.x - state.player.x, npc.y - state.player.y) < 9;
  if (nearPlayer) label(ctx, npc.name, point.x, point.y - 92 * s, 12.5, '#fff7e3', labelBlockers(ctx, state));
}

export function drawAnimal(ctx, state, animal) {
  const s = state.camera.zoom;
  const lift = animal.kind === 'gull' ? 46 + Math.sin(animal.phase) * 7 : 0;
  const point = project(state, animal.x, animal.y, heightAt(state.world, animal.x, animal.y) + lift / 13);
  const { x, y } = point;
  if (animal.kind === 'sheep') {
    shadow(ctx, x, y + 3 * s, 17 * s, 6 * s);
    ctx.fillStyle = '#f4efe2';
    ctx.beginPath(); ctx.ellipse(x, y - 14 * s, 19 * s, 13 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x - 10 * s, y - 22 * s, 10 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 8 * s, y - 23 * s, 10 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4a4038';
    ctx.beginPath(); ctx.ellipse(x + 19 * s, y - 16 * s, 7 * s, 6 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#4a4038';
    ctx.lineWidth = 3.4 * s;
    ctx.beginPath();
    ctx.moveTo(x - 10 * s, y - 6 * s); ctx.lineTo(x - 10 * s, y + 2 * s);
    ctx.moveTo(x + 9 * s, y - 6 * s); ctx.lineTo(x + 9 * s, y + 2 * s);
    ctx.stroke();
  } else if (animal.kind === 'deer') {
    shadow(ctx, x, y + 3 * s, 18 * s, 6 * s);
    ctx.fillStyle = '#a87c5c';
    ctx.beginPath(); ctx.ellipse(x, y - 24 * s, 20 * s, 11 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#a87c5c';
    ctx.lineWidth = 7 * s;
    ctx.beginPath(); ctx.moveTo(x + 15 * s, y - 28 * s); ctx.lineTo(x + 24 * s, y - 44 * s); ctx.stroke();
    ctx.fillStyle = '#b98a66';
    ctx.beginPath(); ctx.ellipse(x + 27 * s, y - 46 * s, 8 * s, 6 * s, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#6e5638';
    ctx.lineWidth = 2.6 * s;
    ctx.beginPath();
    ctx.moveTo(x + 24 * s, y - 50 * s); ctx.lineTo(x + 20 * s, y - 64 * s);
    ctx.moveTo(x + 21 * s, y - 58 * s); ctx.lineTo(x + 14 * s, y - 62 * s);
    ctx.moveTo(x + 28 * s, y - 51 * s); ctx.lineTo(x + 28 * s, y - 66 * s);
    ctx.stroke();
    ctx.strokeStyle = '#8a6a48';
    ctx.lineWidth = 3.6 * s;
    ctx.beginPath();
    ctx.moveTo(x - 13 * s, y - 16 * s); ctx.lineTo(x - 13 * s, y);
    ctx.moveTo(x + 12 * s, y - 16 * s); ctx.lineTo(x + 12 * s, y);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(x - 4 * s, y - 28 * s, 3 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 5 * s, y - 22 * s, 2.6 * s, 0, Math.PI * 2); ctx.fill();
  } else {
    const flap = Math.sin(animal.phase * 2.2) * 9 * s;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3.6 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 17 * s, y - flap);
    ctx.quadraticCurveTo(x - 6 * s, y + 3 * s, x, y);
    ctx.quadraticCurveTo(x + 6 * s, y + 3 * s, x + 17 * s, y - flap);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(x, y, 8 * s, 4.4 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2a65a';
    ctx.beginPath();
    ctx.moveTo(x + 8 * s, y - 1 * s); ctx.lineTo(x + 15 * s, y + 1 * s); ctx.lineTo(x + 8 * s, y + 3 * s);
    ctx.closePath(); ctx.fill();
  }
}

export function drawDarkness(ctx, state) {
  const dark = skyPalette(state.dayT).dark;
  if (dark <= 0.01) return;
  ctx.fillStyle = `rgba(16,24,52,${clamp(dark, 0, 0.55)})`;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}
