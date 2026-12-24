// Isometric terrain renderer: sky and a landmark horizon, height-shaded
// tile diamonds with cliff sides, animated water, roads, the stone slabs
// of sunken roads visible under the surface, and the dashed route line.

import { TILE, TILE_KIND, VIEW, clamp, lerp } from './config.js';
import { districtAt } from './districts.js';
import { hash2, valueNoise } from './random.js';
import { heightAt, tileIndex } from './world.js';

export const HORIZON_Y = 172;

export function project(state, x, y, height = null) {
  const z = state.camera.zoom;
  const h = height === null ? heightAt(state.world, x, y) : height;
  return {
    x: VIEW.width / 2 + ((x - y) - (state.camera.x - state.camera.y)) * (TILE.width / 2) * z,
    y: 438 + ((x + y) - (state.camera.x + state.camera.y)) * (TILE.height / 2) * z - h * TILE.rise * z,
  };
}

export function unproject(state, screenX, screenY) {
  const z = state.camera.zoom;
  const solve = (lift) => {
    const a = (screenX - VIEW.width / 2) / ((TILE.width / 2) * z) + (state.camera.x - state.camera.y);
    const b = (screenY - 438 + lift) / ((TILE.height / 2) * z) + (state.camera.x + state.camera.y);
    return { x: (a + b) / 2, y: (b - a) / 2 };
  };
  const first = solve(0);
  return solve(heightAt(state.world, first.x, first.y) * TILE.rise * z);
}

// dayT 0 is dawn (06:00); a full cycle is one in-game day.
const SKY_KEYS = [
  { t: 0.0, top: '#3a4a72', mid: '#e8a06a', low: '#ffd28a', dark: 0.18 },
  { t: 0.14, top: '#5aa7d6', mid: '#9fd0e8', low: '#ffe3b3', dark: 0 },
  { t: 0.34, top: '#4a9fd8', mid: '#a8dcf0', low: '#fff3cf', dark: 0 },
  { t: 0.54, top: '#5a6fb0', mid: '#e8906a', low: '#ffd28a', dark: 0.14 },
  { t: 0.7, top: '#141e38', mid: '#2a3658', low: '#5a4a72', dark: 0.5 },
  { t: 0.92, top: '#1c2a4a', mid: '#3a4a72', low: '#8a6a72', dark: 0.42 },
  { t: 1.0, top: '#3a4a72', mid: '#e8a06a', low: '#ffd28a', dark: 0.18 },
];

function mixColour(a, b, t) {
  const parse = (hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
  const ca = parse(a);
  const cb = parse(b);
  return `rgb(${ca.map((v, i) => Math.round(lerp(v, cb[i], t))).join(',')})`;
}

export function skyPalette(dayT) {
  for (let i = 1; i < SKY_KEYS.length; i++) {
    if (dayT <= SKY_KEYS[i].t) {
      const a = SKY_KEYS[i - 1];
      const b = SKY_KEYS[i];
      const t = (dayT - a.t) / (b.t - a.t || 1);
      return {
        top: mixColour(a.top, b.top, t),
        mid: mixColour(a.mid, b.mid, t),
        low: mixColour(a.low, b.low, t),
        dark: lerp(a.dark, b.dark, t),
      };
    }
  }
  return SKY_KEYS[0];
}

export function drawSky(ctx, state) {
  const sky = skyPalette(state.dayT);
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  gradient.addColorStop(0, sky.top);
  gradient.addColorStop(0.24, sky.mid);
  gradient.addColorStop(0.42, sky.low);
  gradient.addColorStop(1, sky.mid);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Sun by day, moon by night.
  const sunT = clamp(state.dayT / 0.58, 0, 1);
  const sunX = 120 + sunT * (VIEW.width - 240);
  const sunY = 168 - Math.sin(sunT * Math.PI) * 96;
  if (sky.dark < 0.3) {
    const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 90);
    glow.addColorStop(0, 'rgba(255,236,170,0.95)');
    glow.addColorStop(0.25, 'rgba(255,214,120,0.55)');
    glow.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 95, sunY - 95, 190, 190);
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(sunX, sunY, 24, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#e8ecf4';
    ctx.beginPath(); ctx.arc(1080, 96, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = sky.top;
    ctx.beginPath(); ctx.arc(1092, 88, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 70; i++) {
      const sx = hash2(i, 3, 5) * VIEW.width;
      const sy = hash2(i, 9, 5) * 150;
      ctx.fillRect(sx, sy, 2, 2);
    }
  }

  // Clouds drifting with a slow parallax.
  ctx.fillStyle = sky.dark > 0.3 ? 'rgba(40,52,80,0.8)' : 'rgba(255,255,255,0.88)';
  for (let i = 0; i < 7; i++) {
    const cx = ((hash2(i, 21, 8) * 1500 + state.time * (4 + i)) % 1500) - 110 - state.camera.x * 1.2;
    const cy = 66 + hash2(i, 22, 8) * 78;
    const s = 0.7 + hash2(i, 23, 8) * 0.9;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 58 * s, 17 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 34 * s, cy + 5 * s, 38 * s, 13 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 38 * s, cy + 4 * s, 42 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawHorizon(ctx, state, sky);
}

function drawHorizon(ctx, state, sky) {
  // Far mountains and the silhouettes of great landmarks pull the eye
  // forward; they parallax gently against the camera.
  const shift = -(state.camera.x - state.camera.y) * 3.2;
  const layers = [
    { base: HORIZON_Y + 26, amp: 74, colour: sky.dark > 0.3 ? '#232f4c' : '#7fa8c4', seed: 41 },
    { base: HORIZON_Y + 44, amp: 48, colour: sky.dark > 0.3 ? '#1a2438' : '#5d8a72', seed: 43 },
  ];
  for (const layer of layers) {
    ctx.fillStyle = layer.colour;
    ctx.beginPath();
    ctx.moveTo(0, layer.base);
    for (let sx = 0; sx <= VIEW.width; sx += 32) {
      const peak = valuePeak(sx - shift, layer.seed) * layer.amp;
      ctx.lineTo(sx, layer.base - peak);
    }
    ctx.lineTo(VIEW.width, layer.base);
    ctx.closePath();
    ctx.fill();
  }
  // Snow caps on the far layer.
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (let sx = 16; sx < VIEW.width; sx += 64) {
    const peak = valuePeak(sx - shift, 41) * 74;
    if (peak > 52) {
      ctx.beginPath();
      ctx.moveTo(sx - 13, HORIZON_Y + 26 - peak + 15);
      ctx.lineTo(sx, HORIZON_Y + 26 - peak);
      ctx.lineTo(sx + 13, HORIZON_Y + 26 - peak + 15);
      ctx.lineTo(sx + 4, HORIZON_Y + 26 - peak + 10);
      ctx.lineTo(sx - 4, HORIZON_Y + 26 - peak + 12);
      ctx.closePath();
      ctx.fill();
    }
  }
  drawHorizonLandmarks(ctx, state, shift, sky);
}

function valuePeak(x, seed) {
  const gx = x / 130;
  const x0 = Math.floor(gx);
  const f = gx - x0;
  const a = hash2(x0, seed, 3);
  const b = hash2(x0 + 1, seed, 3);
  return 0.35 + (a + (b - a) * f) * 0.85;
}

function drawHorizonLandmarks(ctx, state, shift, sky) {
  const colour = sky.dark > 0.3 ? '#141d30' : '#46685c';
  const base = HORIZON_Y + 40;
  const spots = [
    { x: 150, kind: 'windmill' }, { x: 430, kind: 'tower' }, { x: 700, kind: 'giantTree' },
    { x: 940, kind: 'lighthouse' }, { x: 1160, kind: 'spire' },
  ];
  ctx.fillStyle = colour;
  ctx.strokeStyle = colour;
  for (const spot of spots) {
    const x = spot.x + (shift % 1400) * 0.35;
    if (x < -80 || x > VIEW.width + 80) continue;
    if (spot.kind === 'tower' || spot.kind === 'lighthouse' || spot.kind === 'spire') {
      ctx.beginPath();
      ctx.moveTo(x - 13, base); ctx.lineTo(x - 7, base - 92); ctx.lineTo(x + 7, base - 92); ctx.lineTo(x + 13, base);
      ctx.closePath(); ctx.fill();
      ctx.fillRect(x - 10, base - 104, 20, 13);
      if (spot.kind === 'spire') {
        ctx.beginPath(); ctx.moveTo(x - 8, base - 104); ctx.lineTo(x, base - 138); ctx.lineTo(x + 8, base - 104); ctx.closePath(); ctx.fill();
      }
      if (spot.kind === 'lighthouse' && sky.dark > 0.08) {
        const beam = ctx.createLinearGradient(x, base - 98, x + 190, base - 70);
        beam.addColorStop(0, 'rgba(255,230,150,0.5)');
        beam.addColorStop(1, 'rgba(255,230,150,0)');
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(x, base - 104); ctx.lineTo(x + 200, base - 92); ctx.lineTo(x + 200, base - 48); ctx.lineTo(x, base - 90);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = colour;
      }
    } else if (spot.kind === 'windmill') {
      ctx.beginPath();
      ctx.moveTo(x - 16, base); ctx.lineTo(x - 8, base - 76); ctx.lineTo(x + 8, base - 76); ctx.lineTo(x + 16, base);
      ctx.closePath(); ctx.fill();
      ctx.lineWidth = 5;
      for (let blade = 0; blade < 4; blade++) {
        const angle = state.time * 0.35 + blade * Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(x, base - 72);
        ctx.lineTo(x + Math.cos(angle) * 44, base - 72 + Math.sin(angle) * 44);
        ctx.stroke();
      }
    } else {
      ctx.fillRect(x - 6, base - 62, 12, 62);
      ctx.beginPath(); ctx.arc(x, base - 92, 42, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x - 34, base - 70, 28, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 34, base - 70, 28, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function shade(hex, factor) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgb(${Math.round(clamp(r * factor, 0, 255))},${Math.round(clamp(g * factor, 0, 255))},${Math.round(clamp(b * factor, 0, 255))})`;
}

function tileColour(state, x, y, kind) {
  const district = districtAt(x, y);
  const variant = Math.min(2, Math.floor(valueNoise(x, y, 6, 13) * 3));
  if (kind === TILE_KIND.WATER) return hash2(x, y, 17) > 0.5 ? '#3d8fc4' : '#3585ba';
  if (kind === TILE_KIND.SUNKEN_ROAD) return '#2f76a8';
  if (kind === TILE_KIND.RAISED_ROAD) return variant === 0 ? '#d3ba92' : '#c9b18a';
  if (kind === TILE_KIND.ROAD) return variant === 0 ? '#d9bd8a' : '#cfb07c';
  if (kind === TILE_KIND.PLAZA) return variant === 0 ? '#b8a888' : '#aa9a7c';
  if (kind === TILE_KIND.SHORE) return district.id === 'marsh' ? '#8aa873' : '#e6d29c';
  return district.ground[variant];
}

export function drawTerrain(ctx, state) {
  const { world } = state;
  const z = state.camera.zoom;
  const halfW = (TILE.width / 2) * z;
  const halfH = (TILE.height / 2) * z;
  const maxSum = world.width + world.height;
  for (let sum = 0; sum <= maxSum; sum++) {
    for (let x = Math.max(0, sum - world.height + 1); x <= Math.min(world.width - 1, sum); x++) {
      const y = sum - x;
      const centre = project(state, x + 0.5, y + 0.5);
      if (centre.x < -90 || centre.x > VIEW.width + 90 || centre.y < HORIZON_Y - 46 || centre.y > VIEW.height + 70) continue;
      drawTile(ctx, state, x, y, centre, halfW, halfH);
    }
  }
  // Haze where the world meets the horizon.
  const haze = ctx.createLinearGradient(0, HORIZON_Y - 30, 0, HORIZON_Y + 130);
  const sky = skyPalette(state.dayT);
  haze.addColorStop(0, sky.low);
  haze.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = haze;
  ctx.fillRect(0, HORIZON_Y - 30, VIEW.width, 160);
  ctx.globalAlpha = 1;
}

function drawTile(ctx, state, x, y, centre, halfW, halfH) {
  const { world } = state;
  const i = tileIndex(x, y);
  const kind = world.tiles[i];
  const height = world.heights[i];
  const z = state.camera.zoom;
  const top = { x: centre.x, y: centre.y - halfH };
  const right = { x: centre.x + halfW, y: centre.y };
  const bottom = { x: centre.x, y: centre.y + halfH };
  const left = { x: centre.x - halfW, y: centre.y };

  // Cliff sides toward lower southern neighbours give the land its height.
  const southEast = y + 1 < world.height ? world.heights[tileIndex(x, y + 1)] : height;
  const southWest = x + 1 < world.width ? world.heights[tileIndex(x + 1, y)] : height;
  const drop = Math.max(0, height - Math.min(southEast, southWest)) * TILE.rise * z;
  const colour = tileColour(state, x, y, kind);
  if (drop > 2 && kind !== TILE_KIND.WATER && kind !== TILE_KIND.SUNKEN_ROAD) {
    ctx.fillStyle = shade(colour.startsWith('#') ? colour : '#8a9a6a', 0.62);
    ctx.beginPath();
    ctx.moveTo(left.x, left.y); ctx.lineTo(bottom.x, bottom.y); ctx.lineTo(right.x, right.y);
    ctx.lineTo(right.x, right.y + drop); ctx.lineTo(bottom.x, bottom.y + drop); ctx.lineTo(left.x, left.y + drop);
    ctx.closePath(); ctx.fill();
  }

  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(top.x, top.y); ctx.lineTo(right.x, right.y); ctx.lineTo(bottom.x, bottom.y); ctx.lineTo(left.x, left.y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(30,50,40,0.10)';
  ctx.lineWidth = 1;
  ctx.stroke();

  const roll = hash2(x, y, 29);
  if (kind === TILE_KIND.WATER || kind === TILE_KIND.SUNKEN_ROAD) {
    // Animated wave glints.
    const wave = Math.sin(state.time * 1.7 + x * 0.9 + y * 1.3);
    if (roll > 0.45) {
      ctx.strokeStyle = `rgba(255,255,255,${0.16 + wave * 0.08})`;
      ctx.lineWidth = 2;
      const wx = centre.x + (roll - 0.7) * halfW;
      const wy = centre.y + wave * 2.2 * z;
      ctx.beginPath();
      ctx.moveTo(wx - 9 * z, wy);
      ctx.quadraticCurveTo(wx, wy - 3.4 * z, wx + 9 * z, wy);
      ctx.stroke();
    }
    if (kind === TILE_KIND.SUNKEN_ROAD) {
      // The drowned slabs show through the water: this road can rise.
      ctx.fillStyle = 'rgba(214,196,158,0.5)';
      ctx.beginPath();
      ctx.moveTo(centre.x, centre.y - halfH * 0.62);
      ctx.lineTo(centre.x + halfW * 0.62, centre.y);
      ctx.lineTo(centre.x, centre.y + halfH * 0.62);
      ctx.lineTo(centre.x - halfW * 0.62, centre.y);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(90,76,52,0.45)';
      ctx.stroke();
    }
  } else if (kind === TILE_KIND.RAISED_ROAD) {
    // Fresh stone slabs with posts, still wet from the lake.
    ctx.fillStyle = 'rgba(120,104,76,0.35)';
    ctx.beginPath();
    ctx.moveTo(centre.x, centre.y - halfH * 0.55);
    ctx.lineTo(centre.x + halfW * 0.55, centre.y);
    ctx.lineTo(centre.x, centre.y + halfH * 0.55);
    ctx.lineTo(centre.x - halfW * 0.55, centre.y);
    ctx.closePath(); ctx.fill();
    if ((x + y) % 3 === 0) {
      ctx.fillStyle = '#6e5638';
      ctx.fillRect(left.x + halfW * 0.16, left.y - 13 * z, 4 * z, 14 * z);
      ctx.fillRect(right.x - halfW * 0.16 - 4 * z, right.y - 13 * z, 4 * z, 14 * z);
      ctx.fillStyle = '#ffc857';
      ctx.beginPath(); ctx.arc(left.x + halfW * 0.16 + 2 * z, left.y - 15 * z, 3.4 * z, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(right.x - halfW * 0.16 - 2 * z, right.y - 15 * z, 3.4 * z, 0, Math.PI * 2); ctx.fill();
    }
  } else if (kind === TILE_KIND.ROAD) {
    ctx.fillStyle = 'rgba(150,118,74,0.4)';
    ctx.beginPath(); ctx.arc(centre.x + (roll - 0.5) * halfW, centre.y, 2.4 * z, 0, Math.PI * 2); ctx.fill();
  } else if (districtAt(x, y).id === 'terraces' && kind === TILE_KIND.LAND) {
    ctx.strokeStyle = 'rgba(120,110,40,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(left.x + halfW * 0.2, left.y);
    ctx.lineTo(right.x - halfW * 0.2, right.y);
    ctx.stroke();
  } else if (kind === TILE_KIND.LAND && roll > 0.93) {
    ctx.fillStyle = districtAt(x, y).accent;
    ctx.beginPath(); ctx.arc(centre.x, centre.y, 2.6 * z, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawRoute(ctx, state) {
  const route = state.player.route;
  if (!route || route.length < 2) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(90,60,10,0.55)';
  ctx.lineWidth = 7;
  ctx.setLineDash([13, 11]);
  ctx.lineDashOffset = -state.time * 34;
  ctx.lineJoin = 'round';
  traceRoute(ctx, state, route);
  ctx.stroke();
  ctx.strokeStyle = '#ffe45e';
  ctx.lineWidth = 4.4;
  traceRoute(ctx, state, route);
  ctx.stroke();
  ctx.restore();
  const end = route[route.length - 1];
  const point = project(state, end.x, end.y);
  drawFlag(ctx, point.x, point.y, state.camera.zoom, '#ff8a3d');
}

function traceRoute(ctx, state, route) {
  ctx.beginPath();
  route.forEach((node, i) => {
    const point = project(state, node.x, node.y, heightAt(state.world, node.x, node.y) + 0.22);
    if (i === 0) ctx.moveTo(point.x, point.y);
    else ctx.lineTo(point.x, point.y);
  });
}

export function drawFlag(ctx, x, y, scale, colour) {
  ctx.strokeStyle = '#4a3826';
  ctx.lineWidth = 3 * scale;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 34 * scale); ctx.stroke();
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(x, y - 34 * scale);
  ctx.lineTo(x + 22 * scale, y - 27 * scale);
  ctx.lineTo(x, y - 19 * scale);
  ctx.closePath(); ctx.fill();
}

export function drawParticles(ctx, state) {
  for (const particle of state.particles) {
    const point = project(state, particle.x, particle.y, particle.h);
    const alpha = clamp(particle.life / particle.maxLife, 0, 1);
    ctx.globalAlpha = alpha * 0.9;
    ctx.fillStyle = particle.colour;
    ctx.beginPath();
    ctx.arc(point.x, point.y, particle.size * state.camera.zoom, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawWeather(ctx, state) {
  if (state.weather === 'rain') {
    ctx.strokeStyle = 'rgba(200,225,245,0.5)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const rx = (hash2(i, 61, 2) * VIEW.width + state.time * 130) % VIEW.width;
      const ry = (hash2(i, 67, 2) * VIEW.height + state.time * 560) % VIEW.height;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 5, ry + 15);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(70,90,110,0.14)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  } else if (state.weather === 'fog') {
    const fog = ctx.createLinearGradient(0, 120, 0, VIEW.height);
    fog.addColorStop(0, 'rgba(235,242,245,0.5)');
    fog.addColorStop(0.55, 'rgba(235,242,245,0.22)');
    fog.addColorStop(1, 'rgba(235,242,245,0.05)');
    ctx.fillStyle = fog;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
}
