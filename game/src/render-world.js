// The 2.5D side-perspective world: saturated sky, layered mountains, a misty
// plain, and stone giants whose backs carry whole towns. Everything is drawn
// with canvas paths; there are no image assets.
import { drawTownsperson, drawBird } from './render-sprites.js';
import { landmarksOfTown } from './landmarks.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const GROUND_Y = 692;

// Camera: world x along the plain, world y = height above the ground.
export function makeView(camX, zoom) {
  return {
    camX, zoom,
    sx: (wx) => (wx - camX) * zoom + VIEW_W / 2,
    sy: (wy) => GROUND_Y - wy * zoom,
  };
}

// Small deterministic hash so houses, cracks and stars never flicker.
export function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

const SKIES = {
  dusk: ['#1c2a5e', '#2e6f8e', '#e8843c', '#f7c873'],
  dawn: ['#2a3568', '#5e7fa8', '#e8a05c', '#f9d976'],
  day: ['#2e6fb8', '#6fb3d9', '#cfe8dd', '#f7e8b0'],
  night: ['#0b1030', '#1c2a5e', '#33477e', '#7a6a9e'],
};

export function drawSky(ctx, phase, t, camX) {
  const stops = SKIES[phase] ?? SKIES.dusk;
  const grad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  grad.addColorStop(0, stops[0]);
  grad.addColorStop(0.45, stops[1]);
  grad.addColorStop(0.82, stops[2]);
  grad.addColorStop(1, stops[3]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y + 2);
  // Stars in the upper sky
  if (phase !== 'day') {
    ctx.fillStyle = 'rgba(255,250,230,0.85)';
    for (let i = 0; i < 90; i += 1) {
      const x = hash(i * 3 + 1) * VIEW_W;
      const y = hash(i * 7 + 2) * 300;
      const r = 0.8 + hash(i * 11) * 1.6;
      ctx.globalAlpha = 0.25 + 0.75 * (1 - y / 320);
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // Great sun (or moon) disc low over the plain
  const sunX = 900 - (camX * 0.02 % 60);
  const sunY = phase === 'day' ? 170 : 388;
  const sunR = phase === 'night' ? 52 : 80;
  const glow = ctx.createRadialGradient(sunX, sunY, sunR * 0.4, sunX, sunY, sunR * 3.1);
  glow.addColorStop(0, phase === 'night' ? 'rgba(220,228,255,0.5)' : 'rgba(255,190,90,0.75)');
  glow.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - sunR * 3.2, sunY - sunR * 3.2, sunR * 6.4, sunR * 6.4);
  ctx.fillStyle = phase === 'night' ? '#e8ecf7' : '#ffd98a';
  ctx.beginPath(); ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = phase === 'night' ? '#c9d2e8' : '#ffb85c';
  ctx.beginPath(); ctx.arc(sunX, sunY, sunR * 0.82, 0, Math.PI * 2); ctx.fill();
  // Cloud bands drifting slowly
  ctx.fillStyle = phase === 'day' ? 'rgba(255,255,255,0.75)' : 'rgba(70,60,110,0.55)';
  for (let i = 0; i < 7; i += 1) {
    const cx = ((hash(i * 17) * 1600 - camX * 0.05 - t * 4) % 1600 + 1600) % 1600 - 160;
    const cy = 70 + hash(i * 23) * 210;
    const w = 130 + hash(i * 29) * 190;
    ctx.beginPath();
    ctx.ellipse(cx, cy, w, 17 + hash(i * 31) * 13, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + w * 0.4, cy + 8, w * 0.6, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function mountainLayer(ctx, camX, baseY, amp, color, seed) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-20, GROUND_Y);
  for (let x = -20; x <= VIEW_W + 20; x += 40) {
    const wx = x + camX * (seed === 1 ? 0.12 : 0.24);
    const y = baseY - Math.abs(Math.sin(wx * 0.004 + seed * 9)) * amp
      - Math.sin(wx * 0.013 + seed) * amp * 0.3;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW_W + 20, GROUND_Y);
  ctx.closePath();
  ctx.fill();
}

// Far giants as hazy silhouettes with pinprick town lights: depth for the plain.
function farGiant(ctx, x, h, color, seed, t) {
  ctx.save();
  ctx.translate(x, GROUND_Y);
  ctx.fillStyle = color;
  const w = h * 0.42;
  ctx.beginPath();
  ctx.moveTo(-w * 0.32, 0);
  ctx.lineTo(-w * 0.2, -h * 0.46);
  ctx.lineTo(-w * 0.52, -h * 0.78);
  ctx.lineTo(-w * 0.3, -h * 0.84);
  ctx.lineTo(-w * 0.12, -h * 0.8);
  ctx.lineTo(-w * 0.1, -h * 0.98);
  ctx.lineTo(w * 0.14, -h * 0.98);
  ctx.lineTo(w * 0.2, -h * 0.82);
  ctx.lineTo(w * 0.55, -h * 0.62);
  ctx.lineTo(w * 0.62, -h * 0.56);
  ctx.lineTo(w * 0.3, -h * 0.44);
  ctx.lineTo(w * 0.24, 0);
  ctx.lineTo(w * 0.05, 0);
  ctx.lineTo(0, -h * 0.4);
  ctx.lineTo(-w * 0.08, 0);
  ctx.closePath();
  ctx.fill();
  // Town lights on its back
  ctx.fillStyle = 'rgba(255,205,110,0.9)';
  for (let i = 0; i < 9; i += 1) {
    const lx = -w * 0.42 + hash(seed * 40 + i) * w * 0.55;
    const ly = -h * (0.8 + hash(seed * 41 + i) * 0.07);
    ctx.fillRect(lx, ly, 3.4, 4.2);
  }
  // One glowing eye
  ctx.fillStyle = 'rgba(255,190,90,0.95)';
  ctx.beginPath(); ctx.arc(w * 0.08, -h * 0.9, Math.max(2, h * 0.008), 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawBackdrop(ctx, view, phase, t) {
  const far = phase === 'day' ? '#7fa8c4' : '#3c4a7e';
  const near = phase === 'day' ? '#4e7d94' : '#2a3464';
  mountainLayer(ctx, view.camX, 560, 210, far, 1);
  farGiant(ctx, 120 - (view.camX * 0.08 % 900), 330, 'rgba(52,64,110,0.75)', 3, t);
  farGiant(ctx, 1180 - (view.camX * 0.06 % 1100), 270, 'rgba(52,64,110,0.6)', 5, t);
  mountainLayer(ctx, view.camX, 640, 130, near, 2);
}

export function drawPlain(ctx, view, phase, t) {
  const grad = ctx.createLinearGradient(0, GROUND_Y - 40, 0, VIEW_H);
  grad.addColorStop(0, phase === 'day' ? '#5e8f5a' : '#2e5a52');
  grad.addColorStop(1, phase === 'day' ? '#3c6b42' : '#173b3a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, GROUND_Y - 6, VIEW_W, VIEW_H - GROUND_Y + 6);
  // Worn courier road along the plain
  ctx.fillStyle = 'rgba(232,217,176,0.28)';
  ctx.beginPath();
  ctx.ellipse(VIEW_W / 2, GROUND_Y + 26, VIEW_W * 0.62, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  // Grass tufts, stones, flowers scrolling with the camera
  const start = Math.floor((view.camX - 800) / 90) * 90;
  for (let wx = start; wx < view.camX + 900; wx += 90) {
    const x = view.sx(wx + hash(wx) * 60);
    const y = GROUND_Y + 8 + hash(wx * 3) * 58;
    const s = view.zoom * (0.7 + hash(wx * 5) * 0.7);
    ctx.strokeStyle = phase === 'day' ? '#7ab56a' : '#3f8a72';
    ctx.lineWidth = 2.2 * s;
    ctx.beginPath();
    for (let b = -2; b <= 2; b += 1) {
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + b * 4 * s, y - 12 * s, x + b * 7 * s + Math.sin(t * 2 + wx) * 2, y - 19 * s);
    }
    ctx.stroke();
    if (hash(wx * 7) > 0.72) {
      ctx.fillStyle = '#f2b544';
      ctx.beginPath(); ctx.arc(x + 9 * s, y - 8 * s, 3.2 * s, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Mist band at the giants' feet
  const mist = ctx.createLinearGradient(0, GROUND_Y - 64, 0, GROUND_Y + 14);
  mist.addColorStop(0, 'rgba(230,235,250,0)');
  mist.addColorStop(0.75, 'rgba(230,235,250,0.34)');
  mist.addColorStop(1, 'rgba(230,235,250,0)');
  ctx.fillStyle = mist;
  ctx.fillRect(0, GROUND_Y - 64, VIEW_W, 80);
}

// Pose geometry shared by drawing and gameplay anchors.
export function giantPose(g) {
  const H = g.height;
  const target = g.stride === 0 ? -0.21 * H : g.stride === 2 ? -0.035 * H : 0;
  // liftCur eases toward the pose after a wake, so the town visibly rides.
  const lift = g.liftCur ?? target;
  const lean = g.stride === 2 ? 0.05 * H * g.facing : g.stride === 0 ? -0.02 * H * g.facing : 0;
  return { H, lift, lean };
}

// World position of a reaching hand (bridge deck anchor) in direction dir,
// or of the resting hand when dir is 0.
export function handPos(g, dir) {
  const { H, lift } = giantPose(g);
  if (dir) return { x: g.worldX + dir * 0.54 * H, y: 0.60 * H + lift };
  return { x: g.worldX + g.facing * 0.32 * H, y: 0.34 * H + lift };
}

export function shoulderPos(g) {
  const { H, lift } = giantPose(g);
  return { x: g.worldX - g.facing * 0.05 * H, y: 0.815 * H + lift };
}

function stonePath(ctx, pts, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fill();
}

function limb(ctx, x1, y1, x2, y2, w1, w2, fill) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  stonePath(ctx, [
    [x1 + nx * w1, y1 + ny * w1], [x2 + nx * w2, y2 + ny * w2],
    [x2 - nx * w2, y2 - ny * w2], [x1 - nx * w1, y1 - ny * w1],
  ], fill);
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.arc(x1, y1, w1, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x2, y2, w2, 0, Math.PI * 2); ctx.fill();
  // Carved facet: a lit edge and a dark seam so limbs read as cut stone
  ctx.strokeStyle = 'rgba(255,196,120,0.4)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x1 + nx * w1 * 0.82, y1 + ny * w1 * 0.82);
  ctx.lineTo(x2 + nx * w2 * 0.82, y2 + ny * w2 * 0.82);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(10,14,26,0.45)';
  ctx.lineWidth = 2.4;
  for (const u of [0.34, 0.62]) {
    const cx = x1 + dx * u;
    const cy = y1 + dy * u;
    const cw = w1 + (w2 - w1) * u;
    ctx.beginPath();
    ctx.moveTo(cx + nx * cw * 0.9, cy + ny * cw * 0.9);
    ctx.lineTo(cx - nx * cw * 0.55, cy - ny * cw * 0.55 + cw * 0.3);
    ctx.stroke();
  }
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amt));
  const b = Math.max(0, Math.min(255, (n & 0xff) + amt));
  return `rgb(${r},${g},${b})`;
}

// One landmark with a silhouette readable at a glance: bell tower, dome,
// windmill sails, forge chimney, kiln arch and so on. x is its centre.
function drawLandmark(ctx, kind, x, baseY, w, h, g, t, lit) {
  const wall = '#e9dcbc';
  const roof = g.roof;
  ctx.save();
  ctx.translate(x, baseY);
  const win = (wx, wy, ww = 8, wh = 11) => {
    ctx.fillStyle = lit ? '#ffcf7a' : '#7a94a8';
    ctx.fillRect(wx, wy, ww, wh);
  };
  if (kind === 'tower') {
    ctx.fillStyle = wall;
    ctx.beginPath();
    ctx.moveTo(-w * 0.3, 0); ctx.lineTo(-w * 0.22, -h); ctx.lineTo(w * 0.22, -h); ctx.lineTo(w * 0.3, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = roof;
    ctx.beginPath();
    ctx.moveTo(-w * 0.36, -h); ctx.lineTo(0, -h - w * 0.62); ctx.lineTo(w * 0.36, -h);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3a2c20';
    ctx.beginPath(); ctx.arc(0, -h + h * 0.2, w * 0.17, Math.PI, 0); ctx.fill();
    ctx.fillRect(-w * 0.17, -h + h * 0.2, w * 0.34, h * 0.14);
    ctx.fillStyle = '#f2b544';
    ctx.beginPath(); ctx.arc(0, -h + h * 0.27, w * 0.11, 0, Math.PI * 2); ctx.fill();
    win(-4, -h * 0.52); win(-4, -h * 0.3);
  } else if (kind === 'windmill') {
    ctx.fillStyle = wall;
    ctx.beginPath();
    ctx.moveTo(-w * 0.34, 0); ctx.lineTo(-w * 0.18, -h * 0.82); ctx.lineTo(w * 0.18, -h * 0.82); ctx.lineTo(w * 0.34, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = roof;
    ctx.beginPath();
    ctx.moveTo(-w * 0.26, -h * 0.82); ctx.lineTo(0, -h); ctx.lineTo(w * 0.26, -h * 0.82);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#f3e5c3';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    for (let k = 0; k < 4; k += 1) {
      const a = t * 0.5 + k * Math.PI / 2 + 0.4;
      ctx.beginPath();
      ctx.moveTo(0, -h * 0.86);
      ctx.lineTo(Math.cos(a) * w * 0.62, -h * 0.86 + Math.sin(a) * w * 0.62);
      ctx.stroke();
    }
    ctx.fillStyle = '#6b4429';
    ctx.beginPath(); ctx.arc(0, -h * 0.86, 6, 0, Math.PI * 2); ctx.fill();
    win(-4, -h * 0.45);
  } else if (kind === 'dome' || kind === 'bath') {
    ctx.fillStyle = wall;
    ctx.fillRect(-w * 0.46, -h * 0.42, w * 0.92, h * 0.42);
    ctx.fillStyle = kind === 'dome' ? '#2e7d8c' : roof;
    ctx.beginPath(); ctx.arc(0, -h * 0.42, w * 0.44, Math.PI, 0); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(-w * 0.16, -h * 0.62, w * 0.13, Math.PI, 0); ctx.fill();
    if (kind === 'dome') {
      ctx.strokeStyle = '#c8d2e0';
      ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(w * 0.1, -h * 0.72); ctx.lineTo(w * 0.52, -h * 1.02); ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(240,240,248,0.55)';
      for (let p = 0; p < 3; p += 1) {
        ctx.beginPath();
        ctx.arc(-w * 0.2 + p * w * 0.2, -h * 0.95 - p * 7, 7 + p * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    win(-w * 0.3, -h * 0.3); win(w * 0.16, -h * 0.3);
  } else if (kind === 'forge' || kind === 'kiln') {
    ctx.fillStyle = '#cbb693';
    ctx.beginPath();
    ctx.moveTo(-w * 0.46, 0); ctx.lineTo(-w * 0.4, -h * 0.55);
    ctx.quadraticCurveTo(0, -h * 0.95, w * 0.4, -h * 0.55);
    ctx.lineTo(w * 0.46, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8a6a4a';
    ctx.fillRect(w * 0.16, -h * 1.05, w * 0.2, h * 0.55);
    ctx.fillStyle = 'rgba(240,240,248,0.5)';
    for (let p = 0; p < 3; p += 1) {
      ctx.beginPath();
      ctx.arc(w * 0.26 + p * 6, -h * 1.12 - p * 15, 6 + p * 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
    const glow = 0.75 + Math.sin(t * 7 + g.id) * 0.25;
    ctx.fillStyle = `rgba(255,${Math.round(130 + glow * 60)},50,0.95)`;
    ctx.beginPath(); ctx.arc(-w * 0.08, -h * 0.2, w * 0.2, Math.PI, 0); ctx.fill();
    ctx.fillRect(-w * 0.28, -h * 0.2, w * 0.4, h * 0.2);
  } else if (kind === 'market') {
    ctx.fillStyle = '#d8cdb2';
    ctx.fillRect(-5, -h * 0.78, 10, h * 0.78);
    ctx.fillRect(-w * 0.2, -h * 0.86, w * 0.4, 8);
    ctx.fillStyle = '#f2b544';
    ctx.beginPath(); ctx.arc(0, -h * 0.94, 8, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 5; i += 1) {
      ctx.fillStyle = i % 2 ? '#f3e5c3' : roof;
      ctx.beginPath();
      ctx.moveTo(-w * 0.52 + i * w * 0.21, -h * 0.42);
      ctx.lineTo(-w * 0.42 + i * w * 0.21, -h * 0.62);
      ctx.lineTo(-w * 0.31 + i * w * 0.21, -h * 0.42);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#8a5a33';
    ctx.fillRect(-w * 0.44, -h * 0.3, w * 0.88, h * 0.3);
    ctx.fillStyle = '#f2b544';
    for (let i = 0; i < 4; i += 1) ctx.fillRect(-w * 0.36 + i * w * 0.2, -h * 0.42, 12, 10);
  } else if (kind === 'granary' || kind === 'herb') {
    for (let i = 0; i < 4; i += 1) {
      const tw = w * (1 - i * 0.19);
      ctx.fillStyle = kind === 'herb' ? ['#3f7d4a', '#4a8f52', '#57a05c', '#68b06a'][i] : ['#cbb693', '#d8c49c', '#e5d2a8', '#eedcb4'][i];
      ctx.fillRect(-tw / 2, -h * (0.28 + i * 0.2), tw, h * 0.2);
    }
    if (kind === 'herb') {
      ctx.strokeStyle = '#2e6b4a';
      ctx.lineWidth = 3;
      for (let i = 0; i < 7; i += 1) {
        const px = -w * 0.4 + i * w * 0.13;
        const py = -h * (0.5 + (i % 3) * 0.18);
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - 5, py - 13); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 5, py - 13); ctx.stroke();
      }
    } else win(-4, -h * 0.62);
  } else if (kind === 'apiary') {
    for (let i = 0; i < 4; i += 1) {
      ctx.fillStyle = ['#e8c96a', '#dcb84f', '#e8c96a', '#d4a93e'][i];
      const bw = w * (0.78 - i * 0.07);
      ctx.beginPath(); ctx.roundRect(-bw / 2, -h * (0.26 + i * 0.2), bw, h * 0.19, 6); ctx.fill();
      ctx.fillStyle = '#6b4429';
      ctx.fillRect(-9, -h * (0.26 + i * 0.2) + h * 0.09, 18, 5);
    }
    ctx.fillStyle = '#3a2c20';
    for (let i = 0; i < 6; i += 1) {
      const bx = Math.sin(t * 3 + i * 2.1) * w * 0.42;
      const by = -h * (0.5 + 0.3 * Math.cos(t * 2.3 + i * 1.7));
      ctx.beginPath(); ctx.arc(bx, by, 3.2, 0, Math.PI * 2); ctx.fill();
    }
  } else if (kind === 'library') {
    ctx.fillStyle = wall;
    ctx.fillRect(-w * 0.46, -h * 0.62, w * 0.92, h * 0.62);
    ctx.fillStyle = roof;
    ctx.beginPath();
    ctx.moveTo(-w * 0.54, -h * 0.62); ctx.lineTo(0, -h); ctx.lineTo(w * 0.54, -h * 0.62);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f4ead2';
    for (let i = 0; i < 4; i += 1) ctx.fillRect(-w * 0.38 + i * w * 0.23, -h * 0.58, 9, h * 0.52);
    ctx.fillStyle = '#4a3a28';
    ctx.fillRect(-w * 0.1, -h * 0.4, w * 0.2, h * 0.4);
    win(-w * 0.3, -h * 0.48, 7, 9); win(w * 0.24, -h * 0.48, 7, 9);
  } else if (kind === 'loft') {
    ctx.fillStyle = wall;
    ctx.fillRect(-w * 0.4, -h * 0.58, w * 0.8, h * 0.58);
    ctx.fillStyle = roof;
    ctx.beginPath();
    ctx.moveTo(-w * 0.48, -h * 0.58); ctx.lineTo(0, -h * 0.88); ctx.lineTo(w * 0.48, -h * 0.58);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#6b4429';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(w * 0.3, 0); ctx.lineTo(w * 0.3, -h * 1.08); ctx.stroke();
    ctx.fillStyle = '#f3e5c3';
    ctx.beginPath();
    ctx.moveTo(w * 0.3, -h * 1.08); ctx.lineTo(w * 0.3, -h * 0.55); ctx.lineTo(w * 0.72, -h * 0.55);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#c94f38';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(w * 0.3, -h * 0.82); ctx.lineTo(w * 0.52, -h * 0.55); ctx.stroke();
    win(-w * 0.24, -h * 0.42);
  } else { // stable
    ctx.fillStyle = '#dcc49a';
    ctx.fillRect(-w * 0.5, -h * 0.5, w, h * 0.5);
    ctx.fillStyle = roof;
    ctx.beginPath();
    ctx.moveTo(-w * 0.58, -h * 0.5); ctx.lineTo(-w * 0.2, -h * 0.82);
    ctx.lineTo(w * 0.2, -h * 0.82); ctx.lineTo(w * 0.58, -h * 0.5);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#4a3a28';
    for (const dx of [-w * 0.32, 0, w * 0.32]) {
      ctx.beginPath(); ctx.arc(dx, -h * 0.26, w * 0.11, Math.PI, 0); ctx.fill();
      ctx.fillRect(dx - w * 0.11, -h * 0.26, w * 0.22, h * 0.26);
    }
    ctx.fillStyle = '#e8c96a';
    ctx.fillRect(-w * 0.44, -h * 0.12, w * 0.2, h * 0.12);
  }
  ctx.restore();
}

// One back-town on the platform across the giant's back: houses with lit
// windows, three big landmark silhouettes, string lights, tiny townsfolk.
function drawTown(ctx, g, baseY, s, t, phase) {
  const H = g.height;
  const f = g.facing;
  const lit = phase !== 'day';
  // Timber platform spanning the whole back, braced to the shoulders below
  ctx.strokeStyle = '#4a3424';
  ctx.lineWidth = 9;
  for (const bx of [-0.25, -0.09, 0.07, 0.22]) {
    ctx.beginPath();
    ctx.moveTo(bx * H, baseY + 4);
    ctx.lineTo(bx * H * 0.55, baseY + 0.11 * H);
    ctx.stroke();
  }
  ctx.fillStyle = '#5a4030';
  ctx.fillRect(-0.3 * H, baseY - 5, 0.58 * H, 11);
  ctx.fillStyle = '#7a5a3c';
  ctx.fillRect(-0.3 * H, baseY - 5, 0.58 * H, 3.5);
  ctx.fillStyle = '#6f5138';
  for (let i = 0; i < 11; i += 1) ctx.fillRect(-0.3 * H + i * 0.055 * H, baseY - 5, 3, 11);
  // Stone back mound rising behind the houses, so the town sits IN the back
  ctx.fillStyle = 'rgba(30,36,54,0.55)';
  ctx.beginPath();
  ctx.moveTo(-0.31 * H, baseY - 2);
  ctx.quadraticCurveTo(-0.16 * H, baseY - 0.2 * H, 0.02 * H, baseY - 0.19 * H);
  ctx.quadraticCurveTo(0.2 * H, baseY - 0.18 * H, 0.29 * H, baseY - 2);
  ctx.closePath();
  ctx.fill();
  const houses = 8;
  for (let i = 0; i < houses; i += 1) {
    const hx = (-0.29 + i * 0.07) * H + hash(g.id * 31 + i) * 5;
    const hw = (0.05 + hash(g.id * 37 + i) * 0.016) * H;
    const hh = (0.075 + hash(g.id * 41 + i) * 0.045) * H;
    const isTower = false;
    const isMill = false;
    const bodyH = hh;
    ctx.fillStyle = ['#e8d9b0', '#dcc49a', '#e5cfc0', '#d9c8a8'][i % 4];
    ctx.fillRect(hx, baseY - bodyH, hw, bodyH);
    ctx.fillStyle = 'rgba(90,64,48,0.35)';
    ctx.fillRect(hx + hw - 5, baseY - bodyH, 5, bodyH);
    // Roof
    ctx.fillStyle = i % 2 ? g.roof : shade(g.roof, -26);
    ctx.beginPath();
    ctx.moveTo(hx - 5, baseY - bodyH);
    ctx.lineTo(hx + hw / 2, baseY - bodyH - hw * 0.62);
    ctx.lineTo(hx + hw + 5, baseY - bodyH);
    ctx.closePath();
    ctx.fill();
    // Windows, warm at dusk
    const rows = isTower ? 4 : 2;
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < 2; c += 1) {
        const wx = hx + 7 + c * (hw / 2);
        const wy = baseY - bodyH + 12 + r * (bodyH / (rows + 0.4));
        ctx.fillStyle = lit ? (hash(g.id * 53 + i * 7 + r * 3 + c) > 0.25 ? '#ffcf7a' : '#8a6a4a') : '#7a94a8';
        ctx.fillRect(wx, wy, 8, 11);
      }
    }
    if (isTower) {
      // Clock face
      ctx.fillStyle = '#f4ead2';
      ctx.beginPath(); ctx.arc(hx + hw / 2, baseY - bodyH + 26, 11, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#4a3a28';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(hx + hw / 2, baseY - bodyH + 26);
      ctx.lineTo(hx + hw / 2 + Math.cos(t * 0.2) * 7, baseY - bodyH + 26 + Math.sin(t * 0.2) * 7);
      ctx.stroke();
    }
    if (isMill) {
      // Windmill sails turning slowly
      const mx = hx + hw / 2;
      const my = baseY - bodyH - 6;
      ctx.strokeStyle = '#e8d9b0';
      ctx.lineWidth = 5;
      for (let k = 0; k < 4; k += 1) {
        const a = t * 0.55 + k * Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.lineTo(mx + Math.cos(a) * 34, my + Math.sin(a) * 34);
        ctx.stroke();
      }
      ctx.fillStyle = '#6b4429';
      ctx.beginPath(); ctx.arc(mx, my, 5, 0, Math.PI * 2); ctx.fill();
    }
    // Chimney smoke
    if (i % 3 === 0) {
      ctx.fillStyle = 'rgba(240,240,248,0.5)';
      for (let p = 0; p < 3; p += 1) {
        const py = baseY - bodyH - hw * 0.5 - p * 16 - ((t * 14 + i * 9) % 16);
        ctx.beginPath();
        ctx.arc(hx + hw * 0.72 + p * 5 * f, py, 5 + p * 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // The town's three landmarks, big distinct silhouettes over the houses
  const slotX = [-0.21, -0.01, 0.17];
  landmarksOfTown(g.id).forEach((lm, slot) => {
    drawLandmark(ctx, lm.kind, slotX[slot] * H, baseY - 4, 0.14 * H, (0.17 + hash(g.id * 7 + slot) * 0.05) * H, g, t, lit);
  });
  // String lights sagging between rooftops
  ctx.strokeStyle = 'rgba(40,36,50,0.8)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-0.29 * H, baseY - 0.16 * H);
  ctx.quadraticCurveTo(-0.01 * H, baseY - 0.09 * H, 0.27 * H, baseY - 0.155 * H);
  ctx.stroke();
  for (let i = 0; i <= 16; i += 1) {
    const u = i / 16;
    const lx = (-0.29 + u * 0.56) * H;
    const ly = baseY - (0.16 - Math.sin(u * Math.PI) * 0.06) * H + 5;
    ctx.fillStyle = i % 3 === 0 ? '#ff9a5c' : '#ffd98a';
    ctx.beginPath(); ctx.arc(lx, ly, 3.6, 0, Math.PI * 2); ctx.fill();
    if (lit) {
      ctx.fillStyle = 'rgba(255,205,110,0.22)';
      ctx.beginPath(); ctx.arc(lx, ly, 9, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Tiny townsfolk strolling the platform: people are specks on a giant
  const folk = ['#b83a4a', '#2e7d8c', '#d98a3d', '#7a4a8c', '#3f7d4a'];
  for (let i = 0; i < 5; i += 1) {
    const fx = (-0.27 + ((t * 0.012 + hash(g.id * 61 + i) * 0.52) % 0.52)) * H;
    drawTownsperson(ctx, fx, baseY - 5, 0.52, folk[i], t, g.id + i);
  }
}

// The hero giant. reachNear/reachFar: -1, 0 or 1, the direction each arm
// stretches to clasp a neighbour's hand and hold a bridge deck.
export function drawGiant(ctx, view, g, opts = {}) {
  const { reachNear = 0, reachFar = 0, t = 0, phase = 'dusk' } = opts;
  const { H, lift, lean } = giantPose(g);
  const f = g.facing;
  const s = view.zoom;
  ctx.save();
  ctx.translate(view.sx(g.worldX), GROUND_Y);
  ctx.scale(s, s);
  const stone = g.stone;
  const dark = shade(stone, -26);
  const darker = shade(stone, -48);
  const light = shade(stone, 30);
  // Contact shadow: dark pool the feet and knee press into the plain
  ctx.fillStyle = 'rgba(6,10,22,0.5)';
  ctx.beginPath(); ctx.ellipse(0, 6, 0.34 * H, 17, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(6,10,22,0.55)';
  ctx.beginPath(); ctx.ellipse(f * 0.16 * H, 5, 0.14 * H, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-f * 0.16 * H, 5, 0.14 * H, 10, 0, 0, Math.PI * 2); ctx.fill();

  const hip = { x: lean * 0.4, y: -(0.47 * H) - lift };
  // Legs by pose
  let frontFoot; let backFoot; let frontKnee; let backKnee;
  if (g.stride === 0) {
    // Kneeling lunge: front foot planted, back knee pressed into the ground
    // with its shin flat behind it, whole body and town sunk low.
    frontKnee = { x: f * 0.23 * H, y: -0.19 * H };
    frontFoot = { x: f * 0.31 * H, y: 0 };
    backKnee = { x: -f * 0.04 * H, y: -0.018 * H };
    backFoot = { x: -f * 0.31 * H, y: -0.012 * H };
  } else if (g.stride === 2) {
    frontKnee = { x: f * 0.2 * H, y: -0.26 * H };
    frontFoot = { x: f * 0.33 * H, y: 0 };
    backKnee = { x: -f * 0.16 * H, y: -0.3 * H };
    backFoot = { x: -f * 0.3 * H, y: -0.05 * H };
  } else {
    frontKnee = { x: f * 0.13 * H, y: -0.25 * H };
    frontFoot = { x: f * 0.16 * H, y: 0 };
    backKnee = { x: -f * 0.13 * H, y: -0.25 * H };
    backFoot = { x: -f * 0.17 * H, y: 0 };
  }
  // Far leg darker, near leg lit; kneeling brings the grounded knee leg
  // forward in lit stone so the kneel reads at a glance.
  const kneel = g.stride === 0;
  limb(ctx, hip.x - f * 0.05 * H, hip.y, backKnee.x, backKnee.y, 0.075 * H, 0.058 * H, kneel ? stone : darker);
  limb(ctx, backKnee.x, backKnee.y, backFoot.x, backFoot.y, 0.056 * H, 0.042 * H, kneel ? light : darker);
  limb(ctx, hip.x + f * 0.04 * H, hip.y, frontKnee.x, frontKnee.y, 0.082 * H, 0.062 * H, kneel ? dark : stone);
  limb(ctx, frontKnee.x, frontKnee.y, frontFoot.x, frontFoot.y, 0.06 * H, 0.045 * H, kneel ? dark : stone);
  if (g.stride === 0) {
    // Knee stone pressed into cracked earth, dust ring around it
    ctx.strokeStyle = 'rgba(20,16,10,0.75)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI - 0.2;
      ctx.beginPath();
      ctx.moveTo(backKnee.x, 2);
      ctx.lineTo(backKnee.x + Math.cos(a) * (0.1 + hash(g.id * 3 + i) * 0.09) * H, 2 + Math.sin(a) * 9);
      ctx.stroke();
    }
    ctx.fillStyle = shade(stone, -34);
    ctx.beginPath(); ctx.ellipse(backKnee.x, -0.02 * H, 0.075 * H, 0.045 * H, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,196,120,0.55)';
    ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.ellipse(backKnee.x, -0.028 * H, 0.07 * H, 0.04 * H, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  }
  // Feet: broad dark stone slabs with toes, never pale
  for (const [foot, col] of [[backFoot, shade(stone, -40)], [frontFoot, shade(stone, -24)]]) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.roundRect(foot.x - 0.045 * H, foot.y - 0.026 * H, 0.135 * H, 0.03 * H, 8);
    ctx.fill();
    for (let toe = 0; toe < 3; toe += 1) {
      ctx.beginPath();
      ctx.arc(foot.x + f * (0.075 + toe * 0.02) * H, foot.y - 0.01 * H, 0.011 * H, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Far arm behind the torso: reaching to clasp, or hanging
  const shoulderY = -(0.76 * H) - lift;
  if (reachFar) {
    const fe = { x: reachFar * 0.36 * H, y: -(0.66 * H) - lift };
    const fh = { x: reachFar * 0.54 * H, y: -(0.60 * H) - lift };
    limb(ctx, lean + reachFar * 0.14 * H, shoulderY + 0.02 * H, fe.x, fe.y, 0.052 * H, 0.044 * H, darker);
    limb(ctx, fe.x, fe.y, fh.x, fh.y, 0.042 * H, 0.034 * H, dark);
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.roundRect(fh.x - 0.05 * H, fh.y - 0.018 * H, 0.12 * H, 0.042 * H, 9);
    ctx.fill();
  } else {
    limb(ctx, lean - f * 0.15 * H, shoulderY + 0.02 * H, lean - f * 0.26 * H, shoulderY + 0.2 * H, 0.055 * H, 0.045 * H, darker);
    limb(ctx, lean - f * 0.26 * H, shoulderY + 0.2 * H, lean - f * 0.3 * H, shoulderY + 0.4 * H, 0.043 * H, 0.034 * H, darker);
  }
  // Torso: massive tapered trunk with a lit rim on the sun side
  const torsoGrad = ctx.createLinearGradient(-0.22 * H, 0, 0.24 * H, 0);
  torsoGrad.addColorStop(0, dark);
  torsoGrad.addColorStop(0.55, stone);
  torsoGrad.addColorStop(1, light);
  ctx.fillStyle = torsoGrad;
  ctx.beginPath();
  ctx.moveTo(hip.x - 0.17 * H, hip.y + 0.03 * H);
  ctx.quadraticCurveTo(lean - 0.23 * H, -(0.62 * H) - lift, lean - 0.2 * H, shoulderY - 0.02 * H);
  ctx.quadraticCurveTo(lean, shoulderY - 0.07 * H, lean + 0.21 * H, shoulderY - 0.02 * H);
  ctx.quadraticCurveTo(lean + 0.24 * H, -(0.6 * H) - lift, hip.x + 0.18 * H, hip.y + 0.03 * H);
  ctx.quadraticCurveTo(hip.x, hip.y + 0.09 * H, hip.x - 0.17 * H, hip.y + 0.03 * H);
  ctx.closePath();
  ctx.fill();
  // Carved facets: flat chisel planes catching light at different angles
  const facetCols = ['rgba(255,255,255,0.10)', 'rgba(0,0,0,0.16)', 'rgba(255,214,150,0.10)', 'rgba(0,0,0,0.10)'];
  for (let i = 0; i < 7; i += 1) {
    const fx = lean + (hash(g.id * 131 + i) - 0.5) * 0.3 * H;
    const fy = hip.y - hash(g.id * 137 + i) * 0.27 * H;
    const fw = (0.07 + hash(g.id * 139 + i) * 0.09) * H;
    const fh = (0.05 + hash(g.id * 149 + i) * 0.07) * H;
    stonePath(ctx, [
      [fx - fw / 2, fy], [fx + fw * 0.2, fy - fh], [fx + fw / 2, fy - fh * 0.3], [fx + fw * 0.1, fy + fh * 0.4],
    ], facetCols[i % 4]);
  }
  // Warm rim light down the sun side of the torso and shoulder
  ctx.strokeStyle = 'rgba(255,178,92,0.85)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(lean + 0.205 * H, shoulderY - 0.01 * H);
  ctx.quadraticCurveTo(lean + 0.24 * H, -(0.6 * H) - lift, hip.x + 0.175 * H, hip.y + 0.02 * H);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,214,150,0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(lean - 0.19 * H, shoulderY - 0.015 * H);
  ctx.quadraticCurveTo(lean, shoulderY - 0.075 * H, lean + 0.2 * H, shoulderY - 0.015 * H);
  ctx.stroke();
  // Stone plate seams and cracks
  ctx.strokeStyle = 'rgba(12,16,28,0.5)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 5; i += 1) {
    const cy = hip.y - i * 0.062 * H;
    ctx.beginPath();
    ctx.moveTo(lean - 0.18 * H + hash(g.id * 71 + i) * 30, cy);
    ctx.quadraticCurveTo(lean, cy + 14, lean + 0.18 * H - hash(g.id * 73 + i) * 30, cy - 4);
    ctx.stroke();
  }
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i += 1) {
    const cx = lean + (hash(g.id * 79 + i) - 0.5) * 0.3 * H;
    const cy = hip.y - hash(g.id * 83 + i) * 0.26 * H;
    const mx = cx + (hash(g.id * 89 + i) - 0.5) * 30;
    const my = cy + 20 + hash(g.id * 97 + i) * 22;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(mx, my);
    ctx.lineTo(mx + (hash(g.id * 151 + i) - 0.5) * 40, my + 26 + hash(g.id * 157 + i) * 30);
    ctx.moveTo(mx, my);
    ctx.lineTo(mx + (hash(g.id * 163 + i) - 0.5) * 52, my + 12);
    ctx.stroke();
  }
  // Moss patches
  ctx.fillStyle = 'rgba(74,140,90,0.34)';
  for (let i = 0; i < 7; i += 1) {
    const mx = lean + (hash(g.id * 101 + i) - 0.5) * 0.34 * H;
    const my = hip.y - hash(g.id * 103 + i) * 0.3 * H;
    ctx.beginPath();
    ctx.ellipse(mx, my, 10 + hash(g.id * 107 + i) * 17, 6 + hash(g.id * 109 + i) * 8, hash(i) * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Glowing rune ring on the chest: the wake-point heart of the giant
  const runeX = lean + f * 0.02 * H;
  const runeY = -(0.66 * H) - lift;
  const pulse = 0.75 + Math.sin(t * 2.2 + g.id) * 0.25;
  ctx.strokeStyle = `rgba(255,190,90,${0.85 * pulse})`;
  ctx.lineWidth = 4.5;
  ctx.beginPath(); ctx.arc(runeX, runeY, 0.045 * H, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 3;
  for (let k = 0; k < 6; k += 1) {
    const a = t * 0.25 + k * Math.PI / 3;
    ctx.beginPath();
    ctx.moveTo(runeX + Math.cos(a) * 0.045 * H, runeY + Math.sin(a) * 0.045 * H);
    ctx.lineTo(runeX + Math.cos(a) * 0.062 * H, runeY + Math.sin(a) * 0.062 * H);
    ctx.stroke();
  }
  ctx.fillStyle = `rgba(255,214,130,${pulse})`;
  ctx.beginPath(); ctx.arc(runeX, runeY, 0.016 * H, 0, Math.PI * 2); ctx.fill();

  // Town riding the back shoulder, behind the head
  ctx.save();
  ctx.translate(lean, 0);
  ctx.scale(f, 1);
  drawTown(ctx, g, -(0.815 * H) - lift, s, t, phase);
  ctx.restore();
  // Head forward and below the town platform, so the town plainly rides the
  // back behind it. Silhouette varies by giant: horns, crest or pines.
  const headX = lean + f * 0.17 * H;
  const headY = -(0.795 * H) - lift;
  const hw = (0.095 + (g.id % 3) * 0.008) * H;
  const hh = 0.105 * H;
  if (g.id % 3 === 0) {
    ctx.fillStyle = dark;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(headX + side * hw * 0.85, headY - hh * 0.55);
      ctx.quadraticCurveTo(headX + side * hw * 1.55, headY - hh * 0.95, headX + side * hw * 1.5, headY - hh * 0.25);
      ctx.quadraticCurveTo(headX + side * hw * 1.15, headY - hh * 0.45, headX + side * hw * 0.85, headY - hh * 0.1);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.fillStyle = stone;
  ctx.beginPath();
  ctx.roundRect(headX - hw, headY - hh, hw * 2, hh * 2, 0.035 * H);
  ctx.fill();
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.roundRect(headX + f * hw * 0.35, headY - hh, hw * 0.65, hh * 2, 0.03 * H);
  ctx.fill();
  // Brow ridge and nose
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.roundRect(headX - hw * 0.95, headY - hh * 0.58, hw * 1.9, hh * 0.26, 8);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(headX + f * hw * 0.5, headY - hh * 0.05);
  ctx.lineTo(headX + f * hw * 0.86, headY + hh * 0.3);
  ctx.lineTo(headX + f * hw * 0.44, headY + hh * 0.36);
  ctx.closePath();
  ctx.fill();
  // Jaw with stone teeth hint
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.roundRect(headX - hw * 0.55, headY + hh * 0.66, hw * 1.25, hh * 0.28, 7);
  ctx.fill();
  // Glowing eyes under the brow
  for (const [ex, er] of [[f * 0.42, 0.0145], [-f * 0.38, 0.0105]]) {
    const eyeX = headX + ex * hw * 1.6;
    const eyeY = headY - hh * 0.02;
    const eg = ctx.createRadialGradient(eyeX, eyeY, 1, eyeX, eyeY, er * H * 2.4);
    eg.addColorStop(0, 'rgba(255,214,130,0.95)');
    eg.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = eg;
    ctx.beginPath(); ctx.arc(eyeX, eyeY, er * H * 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.arc(eyeX, eyeY, er * H, 0, Math.PI * 2); ctx.fill();
  }
  // Rim light on the head's sun edge
  ctx.strokeStyle = 'rgba(255,178,92,0.8)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(headX + hw * 0.96, headY - hh * 0.8);
  ctx.lineTo(headX + hw * 0.96, headY + hh * 0.75);
  ctx.stroke();
  // Crown of standing stones and tiny pines, count varies by giant
  const stones = 3 + (g.id % 4);
  for (let i = 0; i < stones; i += 1) {
    const cx = headX - hw * 0.8 + i * (hw * 1.6 / Math.max(1, stones - 1));
    ctx.fillStyle = dark;
    ctx.fillRect(cx - 6, headY - hh - 14 - hash(g.id * 113 + i) * 16, 12, 20 + hash(g.id * 127 + i) * 14);
  }
  for (let i = 0; i < 2 + (g.id % 3); i += 1) {
    const px = headX - hw * 0.6 + i * hw * 0.62;
    const py = headY - hh - 4;
    ctx.fillStyle = '#2e6b4a';
    ctx.beginPath();
    ctx.moveTo(px, py - 34);
    ctx.lineTo(px - 13, py);
    ctx.lineTo(px + 13, py);
    ctx.closePath();
    ctx.fill();
  }
  // Near arm: reaching out to clasp a neighbour, or resting
  const dir = reachNear || f;
  const shX = lean + dir * 0.18 * H;
  const shY = shoulderY + 0.03 * H;
  let elbow; let hand;
  if (reachNear) {
    elbow = { x: dir * 0.36 * H, y: -(0.66 * H) - lift };
    hand = { x: dir * 0.54 * H, y: -(0.60 * H) - lift };
  } else {
    elbow = { x: f * 0.3 * H, y: shoulderY + 0.22 * H };
    hand = { x: f * 0.32 * H, y: -(0.34 * H) - lift };
  }
  limb(ctx, shX, shY, elbow.x, elbow.y, 0.054 * H, 0.044 * H, stone);
  limb(ctx, elbow.x, elbow.y, hand.x, hand.y, 0.042 * H, 0.034 * H, light);
  // The great flat hand: palm platform with fingers, the bridge deck anchor
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.roundRect(hand.x - 0.07 * H, hand.y - 0.022 * H, 0.16 * H, 0.05 * H, 10);
  ctx.fill();
  ctx.fillStyle = stone;
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.roundRect(hand.x + dir * 0.07 * H - 4, hand.y - 0.018 * H + i * 0.016 * H, dir * 0.045 * H, 0.013 * H, 5);
    ctx.fill();
  }
  ctx.restore();
}

// Plank deck with rope rails slung between two clasped hands.
export function drawBridge(ctx, view, a, b, t, opts = {}) {
  const ax = view.sx(a.x); const ay = view.sy(a.y);
  const bx = view.sx(b.x); const by = view.sy(b.y);
  const sag = Math.min(46, Math.abs(bx - ax) * 0.09);
  const point = (u) => ({
    x: ax + (bx - ax) * u,
    y: ay + (by - ay) * u + Math.sin(u * Math.PI) * sag,
  });
  // Hanging glow bulbs under the deck
  for (let i = 1; i < 10; i += 1) {
    const p = point(i / 10);
    ctx.strokeStyle = 'rgba(40,36,50,0.8)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(p.x, p.y + 6); ctx.lineTo(p.x, p.y + 20); ctx.stroke();
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.arc(p.x, p.y + 25, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,205,110,0.2)';
    ctx.beginPath(); ctx.arc(p.x, p.y + 25, 11, 0, Math.PI * 2); ctx.fill();
  }
  // Planks
  const planks = 22;
  for (let i = 0; i < planks; i += 1) {
    const p = point(i / planks);
    const q = point((i + 1) / planks);
    ctx.strokeStyle = i % 2 ? '#7a5636' : '#8a653f';
    ctx.lineWidth = 9 * view.zoom;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
  }
  // Arm rail: the steel line the cart runs on
  ctx.strokeStyle = '#c8d2e0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i <= 24; i += 1) {
    const p = point(i / 24);
    if (i === 0) ctx.moveTo(p.x, p.y - 7); else ctx.lineTo(p.x, p.y - 7);
  }
  ctx.stroke();
  // Rope rails with posts
  for (const liftPx of [34, 58]) {
    ctx.strokeStyle = 'rgba(232,217,176,0.9)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i <= 24; i += 1) {
      const p = point(i / 24);
      const y = p.y - liftPx * view.zoom - Math.sin((i / 24) * Math.PI) * 6;
      if (i === 0) ctx.moveTo(p.x, y); else ctx.lineTo(p.x, y);
    }
    ctx.stroke();
  }
  ctx.strokeStyle = '#5a4030';
  ctx.lineWidth = 4;
  for (let i = 0; i <= 6; i += 1) {
    const p = point(i / 6);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x, p.y - 60 * view.zoom);
    ctx.stroke();
  }
  // The clasp itself at each end: interlocked stone fingers and a gold ring
  // binding hand to deck, so the bridge plainly hangs from clasped hands.
  for (const [p, dir] of [[point(0), 1], [point(1), -1]]) {
    ctx.strokeStyle = '#f2b544';
    ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.arc(p.x, p.y - 4, 17 * view.zoom + 5, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(196,186,168,0.95)';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(p.x - dir * 5, p.y - 12 + i * 8);
      ctx.quadraticCurveTo(p.x + dir * 16, p.y - 10 + i * 8, p.x + dir * 21, p.y - 1 + i * 7);
      ctx.stroke();
    }
  }
  return point;
}

// A bridge whose poses do not match: two dangling plank stubs reaching from
// each hand toward a gap, ropes cut, red cross over the empty middle.
export function drawBrokenBridge(ctx, view, a, b, t) {
  const ax = view.sx(a.x); const ay = view.sy(a.y);
  const bx = view.sx(b.x); const by = view.sy(b.y);
  const stub = (x0, y0, x1, y1) => {
    ctx.strokeStyle = '#7a5636';
    ctx.lineWidth = 9 * view.zoom;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + 16, x1, y1 + 26);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(232,217,176,0.85)';
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(x0, y0 - 34 * view.zoom);
    ctx.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 - 6, x1, y1 + 8);
    ctx.stroke();
    ctx.strokeStyle = '#5a4030';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x1, y1 + 26); ctx.lineTo(x1, y1 - 18); ctx.stroke();
  };
  stub(ax, ay, ax + (bx - ax) * 0.3, ay + (by - ay) * 0.3);
  stub(bx, by, bx + (ax - bx) * 0.3, by + (ay - by) * 0.3);
  const mx = (ax + bx) / 2;
  const my = (ay + by) / 2 + 18;
  ctx.strokeStyle = 'rgba(255,92,92,0.95)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(mx - 13, my - 13); ctx.lineTo(mx + 13, my + 13);
  ctx.moveTo(mx + 13, my - 13); ctx.lineTo(mx - 13, my + 13);
  ctx.stroke();
}

// Glowing dotted route from the courier toward the destination town.
export function drawRouteDots(ctx, pts, t) {
  ctx.save();
  for (let i = 0; i < pts.length; i += 1) {
    const p = pts[i];
    const pulse = 0.65 + 0.35 * Math.sin(t * 5 - i * 0.7);
    ctx.fillStyle = `rgba(255,205,110,${pulse})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, 5.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(255,180,80,${pulse * 0.3})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, 11, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function drawBirds(ctx, t, camX) {
  for (let i = 0; i < 9; i += 1) {
    const x = ((hash(i * 131) * 1500 + t * (14 + i * 2) - camX * 0.1) % 1500 + 1500) % 1500 - 110;
    const y = 120 + hash(i * 137) * 220 + Math.sin(t * 1.3 + i * 2) * 9;
    drawBird(ctx, x, y, 0.8 + hash(i * 139) * 0.7, t, i);
  }
}
