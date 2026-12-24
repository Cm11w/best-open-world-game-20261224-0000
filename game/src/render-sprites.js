// Pop-up card sprites: 36 landmark kinds, the red-scarf courier, NPC
// couriers, pigeons, crease gates and the four ways to travel.
import { DISTRICTS } from './districts.js';
import { INK, roundedRect } from './render-paper.js';

function shadow(ctx, x, y, rx, ry) {
  ctx.fillStyle = 'rgba(43,33,24,0.3)';
  ctx.beginPath(); ctx.ellipse(x + 6, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
}
function card(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(x - w / 2, y - h, w, h);
  ctx.fillStyle = 'rgba(43,33,24,0.16)';
  ctx.fillRect(x + w / 6, y - h, w / 3, h);
  ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.strokeRect(x - w / 2, y - h, w, h);
}
function roof(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 8, y); ctx.lineTo(x, y - h); ctx.lineTo(x + w / 2 + 8, y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
}
function windows(ctx, x, y, cols, rows, lit) {
  ctx.fillStyle = lit ? '#ffd873' : '#bfe0e8';
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    ctx.fillRect(x + (i - (cols - 1) / 2) * 26 - 8, y + j * 30, 16, 20);
  }
}

const KIND_DRAW = {
  pencil(ctx, l, d) {
    card(ctx, l.x, l.y + 26, 92, 52, '#fff6e0'); roof(ctx, l.x, l.y - 26, 92, 30, d.roof);
    ctx.save(); ctx.translate(l.x + 6, l.y - 66); ctx.rotate(-0.62);
    ctx.fillStyle = '#f2c230'; ctx.fillRect(-17, -108, 34, 150);
    ctx.fillStyle = '#f7dfae'; ctx.beginPath(); ctx.moveTo(-17, -108); ctx.lineTo(0, -152); ctx.lineTo(17, -108); ctx.closePath(); ctx.fill();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(-6, -136); ctx.lineTo(0, -152); ctx.lineTo(6, -136); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ef8f7d'; ctx.fillRect(-17, 42, 34, 22);
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(-17, -108, 34, 172);
    ctx.restore();
  },
  inkwell(ctx, l, d) {
    card(ctx, l.x, l.y + 26, 104, 46, '#fff6e0');
    ctx.fillStyle = '#22335e';
    ctx.beginPath(); ctx.ellipse(l.x, l.y - 34, 52, 44, 0, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#101c3a'; ctx.beginPath(); ctx.ellipse(l.x, l.y - 76, 30, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7fb2e8'; ctx.beginPath(); ctx.ellipse(l.x - 10, l.y - 78, 13, 5, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(l.x + 34, l.y - 92); ctx.rotate(0.7);
    ctx.fillStyle = '#e8e3d3'; ctx.fillRect(-5, -62, 10, 74);
    ctx.fillStyle = '#c9a227'; ctx.beginPath(); ctx.moveTo(-9, 12); ctx.lineTo(0, 34); ctx.lineTo(9, 12); ctx.closePath(); ctx.fill();
    ctx.restore();
  },
  stamp(ctx, l, d) {
    // Perforated stamp arch: white card, punched edge, red portrait stamp.
    ctx.fillStyle = '#fffdf4';
    ctx.fillRect(l.x - 58, l.y - 118, 116, 144);
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(l.x - 58, l.y - 118, 116, 144);
    ctx.fillStyle = d.paper;
    for (let x = l.x - 52; x <= l.x + 52; x += 13) {
      ctx.beginPath(); ctx.arc(x, l.y - 118, 5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x, l.y + 26, 5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#c0392b'; ctx.fillRect(l.x - 42, l.y - 102, 84, 96);
    ctx.strokeRect(l.x - 42, l.y - 102, 84, 96);
    ctx.fillStyle = '#fff6e0';
    ctx.beginPath(); ctx.arc(l.x, l.y - 66, 20, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(l.x, l.y - 24, 28, 18, 0, Math.PI, 0); ctx.fill();
    ctx.font = '800 17px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('1st', l.x, l.y + 16);
  },
  scissors(ctx, l, d) {
    card(ctx, l.x, l.y + 26, 96, 54, '#fff6e0'); roof(ctx, l.x, l.y - 28, 96, 28, d.roof);
    ctx.strokeStyle = '#8a97a5'; ctx.lineWidth = 11; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(l.x - 34, l.y - 128); ctx.lineTo(l.x + 26, l.y - 44); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(l.x + 34, l.y - 128); ctx.lineTo(l.x - 26, l.y - 44); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(l.x - 32, l.y - 38, 15, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(l.x + 32, l.y - 38, 15, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.arc(l.x, l.y - 86, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  },
  ruler(ctx, l, d) {
    ctx.strokeStyle = '#e8c877'; ctx.lineWidth = 34; ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.arc(l.x, l.y + 66, 96, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(l.x, l.y + 66, 113, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
    ctx.beginPath(); ctx.arc(l.x, l.y + 66, 79, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
    ctx.lineWidth = 3;
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * (1.14 + i * 0.072);
      ctx.beginPath();
      ctx.moveTo(l.x + Math.cos(a) * 82, l.y + 66 + Math.sin(a) * 82);
      ctx.lineTo(l.x + Math.cos(a) * (i % 5 === 0 ? 108 : 96), l.y + 66 + Math.sin(a) * (i % 5 === 0 ? 108 : 96));
      ctx.stroke();
    }
    card(ctx, l.x - 88, l.y + 30, 34, 62, '#fff6e0');
    card(ctx, l.x + 88, l.y + 30, 34, 62, '#fff6e0');
  },
  envelope(ctx, l, d) {
    card(ctx, l.x, l.y + 26, 118, 86, '#fffaf0');
    ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(l.x - 59, l.y - 60); ctx.lineTo(l.x, l.y - 6); ctx.lineTo(l.x + 59, l.y - 60);
    ctx.moveTo(l.x - 59, l.y + 26); ctx.lineTo(l.x - 8, l.y - 14);
    ctx.moveTo(l.x + 59, l.y + 26); ctx.lineTo(l.x + 8, l.y - 14);
    ctx.stroke();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath(); ctx.arc(l.x, l.y - 8, 17, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7e241a'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#fff6e0'; ctx.font = '800 16px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('C', l.x, l.y - 7);
    ctx.fillStyle = '#5b6fb8'; ctx.fillRect(l.x + 34, l.y - 54, 19, 23);
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(l.x + 34, l.y - 54, 19, 23);
  },
  compass(ctx, l, d) {
    ctx.fillStyle = '#fff6e0';
    ctx.beginPath(); ctx.ellipse(l.x, l.y + 14, 78, 30, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const long = i % 2 === 0;
      ctx.fillStyle = i % 2 === 0 ? '#c0392b' : '#2e6f6a';
      ctx.beginPath();
      ctx.moveTo(l.x + Math.cos(a) * (long ? 72 : 46), l.y + 8 + Math.sin(a) * (long ? 30 : 20));
      ctx.lineTo(l.x + Math.cos(a + 0.32) * 14, l.y + 8 + Math.sin(a + 0.32) * 7);
      ctx.lineTo(l.x + Math.cos(a - 0.32) * 14, l.y + 8 + Math.sin(a - 0.32) * 7);
      ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.fillStyle = '#c9a227'; ctx.beginPath(); ctx.arc(l.x, l.y + 8, 13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = INK; ctx.font = '800 19px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('N', l.x, l.y - 34);
  },
  spool(ctx, l, d) {
    card(ctx, l.x, l.y + 28, 96, 40, '#fff6e0');
    ctx.fillStyle = '#b57e3a'; ctx.fillRect(l.x - 34, l.y - 128, 68, 18);
    ctx.fillRect(l.x - 34, l.y - 30, 68, 18);
    ctx.fillStyle = '#c0392b'; ctx.fillRect(l.x - 26, l.y - 110, 52, 80);
    ctx.strokeStyle = 'rgba(255,246,224,0.75)'; ctx.lineWidth = 3;
    for (let y = l.y - 102; y < l.y - 34; y += 11) {
      ctx.beginPath(); ctx.moveTo(l.x - 26, y); ctx.lineTo(l.x + 26, y + 7); ctx.stroke();
    }
    ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.strokeRect(l.x - 34, l.y - 128, 68, 116);
    ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(l.x + 26, l.y - 44);
    ctx.quadraticCurveTo(l.x + 84, l.y - 70, l.x + 66, l.y + 8); ctx.stroke();
    ctx.strokeStyle = '#8a97a5'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(l.x + 66, l.y + 8); ctx.lineTo(l.x + 82, l.y - 22); ctx.stroke();
  },
  crane(ctx, l, d, t) {
    // A roost, not a second vehicle: perch posts, a twiggy nest and one
    // small folded crane chick, clearly unlike the rideable paper crane.
    card(ctx, l.x, l.y + 28, 104, 40, '#fff6e0'); roof(ctx, l.x, l.y - 12, 104, 24, d.roof);
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(l.x - 40, l.y - 8); ctx.lineTo(l.x - 30, l.y - 66); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(l.x + 40, l.y - 8); ctx.lineTo(l.x + 30, l.y - 66); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(l.x - 52, l.y - 66); ctx.lineTo(l.x + 52, l.y - 66); ctx.stroke();
    ctx.fillStyle = '#a86f3d';
    ctx.beginPath(); ctx.ellipse(l.x, l.y - 66, 46, 17, 0, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = '#7a4a2b'; ctx.lineWidth = 3.5;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath(); ctx.moveTo(l.x + i * 13 - 8, l.y - 58 + Math.abs(i) * 2);
      ctx.lineTo(l.x + i * 13 + 10, l.y - 48 + Math.abs(i) * 2); ctx.stroke();
    }
    drawCraneShape(ctx, l.x, l.y - 92, 0.52, t, false);
    ctx.fillStyle = '#fff6e0';
    for (const ex of [-26, 24]) {
      ctx.beginPath(); ctx.ellipse(l.x + ex, l.y - 70, 11, 14, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
    }
  },
  arch(ctx, l, d) {
    ctx.fillStyle = '#fff6e0';
    ctx.fillRect(l.x - 62, l.y - 92, 30, 118); ctx.fillRect(l.x + 32, l.y - 92, 30, 118);
    ctx.beginPath(); ctx.arc(l.x, l.y - 92, 62, Math.PI, 0); ctx.lineTo(l.x + 62, l.y - 92);
    ctx.lineTo(l.x + 32, l.y - 92); ctx.arc(l.x, l.y - 92, 32, 0, Math.PI, true); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.strokeRect(l.x - 62, l.y - 92, 30, 118); ctx.strokeRect(l.x + 32, l.y - 92, 30, 118);
    ctx.beginPath(); ctx.arc(l.x, l.y - 92, 62, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = d.roof;
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(l.x + i * 26, l.y - 132 + Math.abs(i) * 9, 9, 0, Math.PI * 2); ctx.fill(); }
  },
  tower(ctx, l, d) {
    card(ctx, l.x, l.y + 28, 62, 128, '#fff6e0');
    roof(ctx, l.x, l.y - 100, 70, 44, d.roof);
    windows(ctx, l.x, l.y - 84, 1, 3, true);
    ctx.fillStyle = '#c0392b';
    ctx.beginPath(); ctx.moveTo(l.x, l.y - 144); ctx.lineTo(l.x + 34, l.y - 134); ctx.lineTo(l.x, l.y - 124); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
  },
  hall(ctx, l, d) {
    card(ctx, l.x, l.y + 28, 116, 82, '#fff6e0');
    roof(ctx, l.x, l.y - 54, 122, 42, d.roof);
    windows(ctx, l.x, l.y - 40, 3, 2, true);
    ctx.fillStyle = '#7a4a2b'; ctx.fillRect(l.x - 13, l.y - 8, 26, 36);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.strokeRect(l.x - 13, l.y - 8, 26, 36);
  },
  press(ctx, l, d) {
    card(ctx, l.x, l.y + 28, 112, 62, '#e8dcc0');
    ctx.fillStyle = '#5a4632'; ctx.fillRect(l.x - 48, l.y - 96, 18, 66); ctx.fillRect(l.x + 30, l.y - 96, 18, 66);
    ctx.fillRect(l.x - 56, l.y - 112, 112, 20);
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(l.x - 56, l.y - 112, 112, 20);
    ctx.strokeStyle = '#8a6a45'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(l.x, l.y - 92); ctx.lineTo(l.x, l.y - 52); ctx.stroke();
    ctx.fillStyle = '#fffdf4'; ctx.fillRect(l.x - 34, l.y - 46, 68, 34);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.strokeRect(l.x - 34, l.y - 46, 68, 34);
    ctx.fillStyle = INK; ctx.font = '800 15px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('EXTRA!', l.x, l.y - 24);
    ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(l.x + 62, l.y - 66, 21, 0, Math.PI * 2); ctx.stroke();
  },
  garden(ctx, l, d) {
    ctx.fillStyle = '#4d8a52';
    ctx.beginPath(); ctx.ellipse(l.x, l.y + 16, 84, 34, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    const cols = ['#ef8f7d', '#f2c230', '#e39bb4', '#fff6e0', '#9a6bb5'];
    for (let i = 0; i < 15; i++) {
      const fx = l.x - 66 + (i % 5) * 33 + (i > 9 ? 12 : 0);
      const fy = l.y - 6 + Math.floor(i / 5) * 20;
      ctx.strokeStyle = '#2f5c36'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(fx, fy + 16); ctx.lineTo(fx, fy); ctx.stroke();
      ctx.fillStyle = cols[i % cols.length];
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        ctx.beginPath(); ctx.arc(fx + Math.cos(a) * 8, fy + Math.sin(a) * 8, 7, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#f2c230'; ctx.beginPath(); ctx.arc(fx, fy, 5, 0, Math.PI * 2); ctx.fill();
    }
    card(ctx, l.x, l.y - 34, 54, 52, '#fff6e0'); roof(ctx, l.x, l.y - 86, 58, 26, d.roof);
  },
  fountain(ctx, l, d) {
    ctx.fillStyle = '#bfe0e8';
    ctx.beginPath(); ctx.ellipse(l.x, l.y + 18, 76, 28, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#e8e3d3'; ctx.fillRect(l.x - 11, l.y - 66, 22, 78); ctx.strokeRect(l.x - 11, l.y - 66, 22, 78);
    ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.arc(l.x, l.y - 78, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#5b8fc9'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(l.x, l.y - 88);
      ctx.quadraticCurveTo(l.x + s * 52, l.y - 96, l.x + s * 62, l.y + 8); ctx.stroke();
    }
  },
  observatory(ctx, l, d) {
    card(ctx, l.x, l.y + 28, 100, 70, '#fff6e0');
    ctx.fillStyle = '#41528f';
    ctx.beginPath(); ctx.arc(l.x, l.y - 42, 52, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    ctx.save(); ctx.translate(l.x + 18, l.y - 78); ctx.rotate(-0.65);
    ctx.fillStyle = '#c9a227'; ctx.fillRect(-10, -78, 20, 86);
    ctx.fillStyle = '#22335e'; ctx.fillRect(-13, -88, 26, 16);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.strokeRect(-10, -78, 20, 86);
    ctx.restore();
    windows(ctx, l.x, l.y - 26, 3, 1, true);
  },
  theatre(ctx, l, d) {
    card(ctx, l.x, l.y + 28, 122, 96, '#7e2a3a');
    ctx.fillStyle = '#5e1f2c'; ctx.fillRect(l.x - 61, l.y - 68, 122, 26);
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(l.x - 61, l.y - 68, 122, 96);
    ctx.fillStyle = '#ffd873';
    for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(l.x - 48 + i * 16, l.y - 55, 5, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#fff6e0'; ctx.fillRect(l.x - 38, l.y - 34, 76, 52);
    ctx.strokeRect(l.x - 38, l.y - 34, 76, 52);
    drawCraneShape(ctx, l.x, l.y - 8, 0.55, 1.2, false);
  },
  kite(ctx, l, d, t) {
    card(ctx, l.x, l.y + 28, 88, 48, '#fff6e0'); roof(ctx, l.x, l.y - 20, 88, 26, d.roof);
    const kx = l.x + Math.sin(t * 1.3) * 16, ky = l.y - 128 + Math.cos(t * 1.7) * 8;
    ctx.strokeStyle = 'rgba(43,33,24,0.6)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(l.x, l.y - 40); ctx.quadraticCurveTo(l.x + 30, l.y - 84, kx, ky + 30); ctx.stroke();
    ctx.fillStyle = '#ef8f7d';
    ctx.beginPath(); ctx.moveTo(kx, ky - 44); ctx.lineTo(kx + 34, ky); ctx.lineTo(kx, ky + 52); ctx.lineTo(kx - 34, ky); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(kx, ky - 44); ctx.lineTo(kx, ky + 52); ctx.moveTo(kx - 34, ky); ctx.lineTo(kx + 34, ky); ctx.stroke();
  },
  chapel(ctx, l, d) {
    card(ctx, l.x, l.y + 28, 84, 88, '#fffaf0');
    roof(ctx, l.x, l.y - 60, 92, 52, d.roof);
    ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(l.x, l.y - 138); ctx.lineTo(l.x, l.y - 104);
    ctx.moveTo(l.x - 13, l.y - 126); ctx.lineTo(l.x + 13, l.y - 126); ctx.stroke();
    ctx.fillStyle = '#7fb2e8';
    ctx.beginPath(); ctx.arc(l.x, l.y - 44, 15, Math.PI, 0); ctx.lineTo(l.x + 15, l.y - 8); ctx.lineTo(l.x - 15, l.y - 8); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
  },
  steps(ctx, l, d) {
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? '#f0dfb2' : '#fff6e0';
      ctx.fillRect(l.x - 70 + i * 8, l.y + 22 - i * 24, 140 - i * 16, 24);
      ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
      ctx.strokeRect(l.x - 70 + i * 8, l.y + 22 - i * 24, 140 - i * 16, 24);
    }
    ctx.fillStyle = INK; ctx.font = 'italic 700 17px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('†1', l.x, l.y - 8);
    ctx.fillText('†2', l.x, l.y - 56);
    card(ctx, l.x, l.y - 96, 46, 44, '#fff6e0'); roof(ctx, l.x, l.y - 140, 50, 24, d.roof);
  },
  shop(ctx, l, d) {
    card(ctx, l.x, l.y + 28, 112, 76, '#fff6e0');
    ctx.fillStyle = d.roof;
    ctx.beginPath();
    ctx.moveTo(l.x - 66, l.y - 48); ctx.lineTo(l.x + 66, l.y - 48);
    ctx.lineTo(l.x + 54, l.y - 16); ctx.lineTo(l.x - 54, l.y - 16); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = 'rgba(255,246,224,0.85)';
    for (let i = -2; i <= 2; i++) ctx.fillRect(l.x + i * 26 - 7, l.y - 47, 14, 30);
    windows(ctx, l.x, l.y - 2, 3, 1, false);
  },
  postoffice(ctx, l, d) {
    card(ctx, l.x, l.y + 28, 122, 90, '#fff6e0');
    roof(ctx, l.x, l.y - 62, 128, 40, '#c0392b');
    ctx.fillStyle = '#22335e'; ctx.fillRect(l.x - 52, l.y - 52, 104, 30);
    ctx.fillStyle = '#fff6e0'; ctx.font = '800 19px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('POST OFFICE', l.x, l.y - 36);
    windows(ctx, l.x, l.y - 12, 3, 1, true);
    ctx.fillStyle = '#c0392b'; roundedRect(ctx, l.x + 38, l.y - 2, 30, 38, 8); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
  },
  vault(ctx, l, d) {
    card(ctx, l.x, l.y + 28, 108, 96, '#d9c9a3');
    ctx.fillStyle = '#8a97a5';
    ctx.beginPath(); ctx.arc(l.x, l.y - 26, 42, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
    ctx.beginPath(); ctx.arc(l.x, l.y - 26, 26, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 6;
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + 0.4;
      ctx.beginPath(); ctx.moveTo(l.x, l.y - 26);
      ctx.lineTo(l.x + Math.cos(a) * 26, l.y - 26 + Math.sin(a) * 26); ctx.stroke();
    }
    ctx.fillStyle = '#c9a227'; ctx.beginPath(); ctx.arc(l.x, l.y - 26, 9, 0, Math.PI * 2); ctx.fill();
  },
  typecase(ctx, l, d) {
    card(ctx, l.x, l.y + 28, 116, 104, '#8a6a45');
    const letters = 'ABCDEFGHIJKLMNOP';
    ctx.font = '800 19px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let i = 0; i < 16; i++) {
      const cx = l.x - 42 + (i % 4) * 28;
      const cy = l.y - 62 + Math.floor(i / 4) * 27;
      ctx.fillStyle = '#fff6e0'; ctx.fillRect(cx - 12, cy - 12, 24, 24);
      ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(cx - 12, cy - 12, 24, 24);
      ctx.fillStyle = INK; ctx.fillText(letters[i], cx, cy + 1);
    }
  },
  pen(ctx, l, d) {
    card(ctx, l.x, l.y + 28, 100, 48, '#fff6e0'); roof(ctx, l.x, l.y - 20, 100, 26, d.roof);
    ctx.save(); ctx.translate(l.x, l.y - 86); ctx.rotate(0.5);
    ctx.fillStyle = '#22335e'; ctx.fillRect(-13, -86, 26, 96);
    ctx.fillStyle = '#c9a227';
    ctx.beginPath(); ctx.moveTo(-15, 10); ctx.lineTo(0, 58); ctx.lineTo(15, 10); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(-13, -86, 26, 96); ctx.stroke();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(0, 26, 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  },
  arcade(ctx, l, d) {
    card(ctx, l.x, l.y + 28, 124, 78, '#fff6e0');
    roof(ctx, l.x, l.y - 50, 130, 34, d.roof);
    ctx.fillStyle = d.deep;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.arc(l.x + i * 38, l.y - 18, 16, Math.PI, 0);
      ctx.lineTo(l.x + i * 38 + 16, l.y + 28); ctx.lineTo(l.x + i * 38 - 16, l.y + 28); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
    }
  },
  gate(ctx, l, d) { KIND_DRAW.scissors(ctx, l, d); },
};

export function drawLandmark(ctx, landmark, time, isTarget, labels) {
  const d = DISTRICTS[landmark.district];
  shadow(ctx, landmark.x, landmark.y + 34, 76, 16);
  if (isTarget) {
    const pulse = 1 + Math.sin(time * 5) * 0.08;
    ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(landmark.x, landmark.y + 32, 94 * pulse, 26 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // Landmarks stand taller than filler houses: the signature pop-up of
  // each district is scaled up from its base.
  ctx.save();
  ctx.translate(landmark.x, landmark.y + 30);
  ctx.scale(1.18, 1.18);
  ctx.translate(-landmark.x, -(landmark.y + 30));
  (KIND_DRAW[landmark.kind] || KIND_DRAW.hall)(ctx, landmark, d, time);
  ctx.restore();
  // Name pill queued in the label layer with alternate spots: it moves
  // beside or above its building rather than sliding under HUD or flap.
  ctx.font = '800 16.5px Georgia, serif';
  const w = ctx.measureText(landmark.name).width + 22;
  labels.add({
    text: landmark.name, size: 16.5, priority: isTarget ? 92 : 66,
    fill: isTarget ? '#c0392b' : 'rgba(255,248,228,0.96)',
    color: isTarget ? '#fff6e0' : INK,
    anchors: [
      { x: landmark.x, y: landmark.y + 56 },
      { x: landmark.x + w / 2 + 76, y: landmark.y + 30 },
      { x: landmark.x - w / 2 - 76, y: landmark.y + 30 },
      { x: landmark.x + w / 2 + 128, y: landmark.y + 30 },
      { x: landmark.x - w / 2 - 128, y: landmark.y + 30 },
      { x: landmark.x, y: landmark.y - 128 },
    ],
  });
}

// A crease gate: two folded-card posts, a red dashed hinge arch, scissors.
export function drawGate(ctx, gate, folded, near, time, labels) {
  shadow(ctx, gate.x, gate.y + 16, 52, 12);
  ctx.strokeStyle = folded ? '#c0392b' : 'rgba(192,57,43,0.55)';
  ctx.lineWidth = 4;
  ctx.setLineDash([10, 8]);
  ctx.lineDashOffset = -time * 30;
  ctx.beginPath(); ctx.ellipse(gate.x, gate.y + 12, 58, 22, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]); ctx.lineDashOffset = 0;
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#fff6e0';
    ctx.fillRect(gate.x + s * 38 - 11, gate.y - 74, 22, 88);
    ctx.fillStyle = 'rgba(43,33,24,0.16)';
    ctx.fillRect(gate.x + s * 38 + 2, gate.y - 74, 9, 88);
    ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.strokeRect(gate.x + s * 38 - 11, gate.y - 74, 22, 88);
    ctx.fillStyle = '#c0392b';
    ctx.beginPath(); ctx.arc(gate.x + s * 38, gate.y - 82, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 7; ctx.setLineDash([13, 8]);
  ctx.beginPath(); ctx.arc(gate.x, gate.y - 66, 40, Math.PI, 0); ctx.stroke();
  ctx.setLineDash([]);
  // Little scissors at the crown.
  ctx.strokeStyle = '#5a6a78'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(gate.x - 16, gate.y - 128); ctx.lineTo(gate.x + 12, gate.y - 96); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(gate.x + 16, gate.y - 128); ctx.lineTo(gate.x - 12, gate.y - 96); ctx.stroke();
  if (near || folded) {
    // Queued with alternate spots so a fountain, arch or banner in front
    // of the gate moves the pill aside instead of covering its words.
    ctx.font = '800 15px Georgia, serif';
    const label = folded ? 'CREASE GATE · TOUCHING' : 'CREASE GATE · F TO FOLD';
    const w = ctx.measureText(label).width + 22;
    labels.add({
      text: label, size: 15, priority: near ? 84 : 78,
      fill: folded ? '#c0392b' : 'rgba(255,248,228,0.96)',
      color: folded ? '#fff6e0' : INK,
      anchors: [
        { x: gate.x, y: gate.y - 150 },
        { x: gate.x + w / 2 + 66, y: gate.y - 96 },
        { x: gate.x - w / 2 - 66, y: gate.y - 96 },
        { x: gate.x, y: gate.y + 48 },
      ],
    });
  }
}

// The courier: big, readable, red scarf streaming, mail bag on the hip.
export function drawCourier(ctx, x, y, s, walkPhase, facing, coat, scarf) {
  shadow(ctx, x, y + 6 * s, 30 * s, 10 * s);
  const bob = Math.abs(Math.sin(walkPhase)) * 5 * s;
  const legSwing = Math.sin(walkPhase) * 17 * s;
  ctx.lineCap = 'round';
  // Legs and boots.
  ctx.strokeStyle = '#3c4c5e'; ctx.lineWidth = 13 * s;
  ctx.beginPath(); ctx.moveTo(x - 8 * s, y - 34 * s - bob); ctx.lineTo(x - 10 * s + legSwing, y - 2 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 9 * s, y - 34 * s - bob); ctx.lineTo(x + 11 * s - legSwing, y - 2 * s); ctx.stroke();
  ctx.fillStyle = '#5a3620';
  ctx.beginPath(); ctx.ellipse(x - 8 * s + legSwing, y, 12 * s, 6 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + 13 * s - legSwing, y, 12 * s, 6 * s, 0, 0, Math.PI * 2); ctx.fill();
  // Coat body.
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(x - 24 * s, y - 30 * s - bob);
  ctx.quadraticCurveTo(x - 28 * s, y - 82 * s - bob, x - 15 * s, y - 96 * s - bob);
  ctx.lineTo(x + 16 * s, y - 96 * s - bob);
  ctx.quadraticCurveTo(x + 28 * s, y - 80 * s - bob, x + 24 * s, y - 30 * s - bob);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 3 * s; ctx.stroke();
  ctx.fillStyle = '#ffd873';
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x + 2 * s, y - (82 - i * 17) * s - bob, 3.4 * s, 0, Math.PI * 2); ctx.fill(); }
  // Arms.
  ctx.strokeStyle = coat; ctx.lineWidth = 12 * s;
  ctx.beginPath(); ctx.moveTo(x - 20 * s, y - 88 * s - bob);
  ctx.lineTo(x - 34 * s - legSwing * 0.6, y - 52 * s - bob); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 21 * s, y - 88 * s - bob);
  ctx.lineTo(x + 35 * s + legSwing * 0.6, y - 52 * s - bob); ctx.stroke();
  ctx.fillStyle = '#e8b58c';
  ctx.beginPath(); ctx.arc(x - 35 * s - legSwing * 0.6, y - 50 * s - bob, 7 * s, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 36 * s + legSwing * 0.6, y - 50 * s - bob, 7 * s, 0, Math.PI * 2); ctx.fill();
  // Mail bag with an envelope peeking out.
  ctx.fillStyle = '#8a5a33';
  roundedRect(ctx, x + 14 * s, y - 62 * s - bob, 34 * s, 36 * s, 7 * s); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.6 * s; ctx.stroke();
  ctx.fillStyle = '#fffaf0';
  ctx.save(); ctx.translate(x + 31 * s, y - 66 * s - bob); ctx.rotate(-0.18);
  ctx.fillRect(-15 * s, -13 * s, 30 * s, 20 * s);
  ctx.strokeRect(-15 * s, -13 * s, 30 * s, 20 * s);
  ctx.beginPath(); ctx.moveTo(-15 * s, -13 * s); ctx.lineTo(0, 0); ctx.lineTo(15 * s, -13 * s); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#c0392b';
  ctx.beginPath(); ctx.arc(x + 31 * s, y - 44 * s - bob, 6 * s, 0, Math.PI * 2); ctx.fill();
  // Head, cap, and the famous red scarf.
  ctx.fillStyle = '#e8b58c';
  ctx.beginPath(); ctx.arc(x, y - 114 * s - bob, 20 * s, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.6 * s; ctx.stroke();
  ctx.fillStyle = '#2e6f6a';
  ctx.beginPath(); ctx.arc(x, y - 120 * s - bob, 21 * s, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillRect(x + (facing >= 0 ? 4 : -30) * s, y - 124 * s - bob, 27 * s, 7 * s);
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.arc(x + facing * 8 * s - 6 * s, y - 112 * s - bob, 2.6 * s, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + facing * 8 * s + 7 * s, y - 112 * s - bob, 2.6 * s, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.4 * s;
  ctx.beginPath(); ctx.arc(x + facing * 6 * s, y - 104 * s - bob, 7 * s, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  ctx.fillStyle = scarf;
  ctx.beginPath(); ctx.ellipse(x, y - 95 * s - bob, 19 * s, 9 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.2 * s; ctx.stroke();
  const flutter = Math.sin(walkPhase * 0.9) * 8 * s;
  ctx.fillStyle = scarf;
  ctx.beginPath();
  ctx.moveTo(x - facing * 12 * s, y - 96 * s - bob);
  ctx.quadraticCurveTo(x - facing * 52 * s, y - 92 * s - bob + flutter, x - facing * 74 * s, y - 70 * s - bob + flutter);
  ctx.quadraticCurveTo(x - facing * 44 * s, y - 74 * s - bob, x - facing * 14 * s, y - 84 * s - bob);
  ctx.closePath(); ctx.fill(); ctx.stroke();
}

export function drawCraneShape(ctx, x, y, s, time, withRider, walkPhase = 0, facing = 1) {
  const flap = Math.sin(time * 6.2) * 0.42;
  shadow(ctx, x, y + 86 * s, 62 * s, 14 * s);
  // Origami wings: two big folded triangles.
  for (const side of [-1, 1]) {
    const tipY = y - 26 * s - Math.abs(flap) * 46 * s * (side === facing ? 1 : 0.82);
    ctx.fillStyle = side < 0 ? '#f2ead8' : '#fffdf4';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + side * 118 * s, tipY);
    ctx.lineTo(x + side * 52 * s, y + 26 * s);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3 * s; ctx.stroke();
    ctx.strokeStyle = 'rgba(192,57,43,0.65)'; ctx.lineWidth = 2.4 * s; ctx.setLineDash([8 * s, 7 * s]);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + side * 118 * s, tipY); ctx.stroke();
    ctx.setLineDash([]);
  }
  // Body, neck, head, tail.
  ctx.fillStyle = '#fffdf4';
  ctx.beginPath();
  ctx.moveTo(x - 58 * s, y + 18 * s); ctx.lineTo(x + 34 * s, y - 8 * s);
  ctx.lineTo(x + 62 * s, y + 14 * s); ctx.lineTo(x - 20 * s, y + 30 * s);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 3 * s; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 52 * s, y + 16 * s); ctx.lineTo(x - 104 * s, y - 30 * s); ctx.lineTo(x - 34 * s, y + 2 * s);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#fffdf4'; ctx.lineWidth = 15 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 48 * s, y + 4 * s);
  ctx.quadraticCurveTo(x + 86 * s, y - 30 * s, x + 96 * s, y - 52 * s); ctx.stroke();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.4 * s;
  ctx.beginPath(); ctx.moveTo(x + 42 * s, y + 10 * s);
  ctx.quadraticCurveTo(x + 80 * s, y - 26 * s, x + 90 * s, y - 50 * s); ctx.stroke();
  ctx.fillStyle = '#fffdf4';
  ctx.beginPath(); ctx.arc(x + 99 * s, y - 55 * s, 13 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e8a13a';
  ctx.beginPath(); ctx.moveTo(x + 110 * s, y - 58 * s); ctx.lineTo(x + 140 * s, y - 50 * s); ctx.lineTo(x + 110 * s, y - 46 * s);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#c0392b';
  ctx.beginPath(); ctx.arc(x + 97 * s, y - 66 * s, 7 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.arc(x + 103 * s, y - 57 * s, 2.8 * s, 0, Math.PI * 2); ctx.fill();
  if (withRider) drawCourier(ctx, x - 2 * s, y - 6 * s, 0.82 * s, walkPhase, facing, '#2e6f6a', '#c0392b');
}

export function drawInkCart(ctx, x, y, s, time, withRider, walkPhase = 0, facing = 1) {
  shadow(ctx, x, y + 8 * s, 66 * s, 13 * s);
  const roll = Math.sin(time * 9) * 1.6 * s;
  // Wheels with ink-dark tyres.
  for (const wx of [-42, 42]) {
    ctx.fillStyle = '#22335e';
    ctx.beginPath(); ctx.arc(x + wx * s, y - 16 * s, 21 * s, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3 * s; ctx.stroke();
    ctx.fillStyle = '#e8c877';
    ctx.beginPath(); ctx.arc(x + wx * s, y - 16 * s, 8 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#e8c877'; ctx.lineWidth = 4 * s;
    for (let i = 0; i < 3; i++) {
      const a = time * 4 + i * Math.PI / 3;
      ctx.beginPath();
      ctx.moveTo(x + wx * s - Math.cos(a) * 17 * s, y - 16 * s - Math.sin(a) * 17 * s);
      ctx.lineTo(x + wx * s + Math.cos(a) * 17 * s, y - 16 * s + Math.sin(a) * 17 * s);
      ctx.stroke();
    }
  }
  // Cart bed, ink barrel, parcels.
  ctx.fillStyle = '#a86f3d';
  ctx.fillRect(x - 66 * s, y - 52 * s + roll, 132 * s, 22 * s);
  ctx.strokeStyle = INK; ctx.lineWidth = 3 * s;
  ctx.strokeRect(x - 66 * s, y - 52 * s + roll, 132 * s, 22 * s);
  ctx.fillStyle = '#22335e';
  roundedRect(ctx, x - 58 * s, y - 104 * s + roll, 52 * s, 54 * s, 10 * s); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#7fb2e8';
  ctx.beginPath(); ctx.ellipse(x - 32 * s, y - 102 * s + roll, 21 * s, 7 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff6e0'; ctx.font = `800 ${15 * s}px Georgia, serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('INK', x - 32 * s, y - 74 * s + roll);
  ctx.fillStyle = '#d9b878';
  ctx.fillRect(x + 8 * s, y - 86 * s + roll, 46 * s, 36 * s);
  ctx.strokeRect(x + 8 * s, y - 86 * s + roll, 46 * s, 36 * s);
  ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 4 * s;
  ctx.beginPath(); ctx.moveTo(x + 31 * s, y - 86 * s + roll); ctx.lineTo(x + 31 * s, y - 50 * s + roll);
  ctx.moveTo(x + 8 * s, y - 68 * s + roll); ctx.lineTo(x + 54 * s, y - 68 * s + roll); ctx.stroke();
  // Ink splashes behind.
  ctx.fillStyle = 'rgba(34,51,94,0.75)';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(x - (76 + i * 22) * s, y - 4 * s + (i % 2) * 7 * s, (6 - i) * s, 0, Math.PI * 2);
    ctx.fill();
  }
  if (withRider) drawCourier(ctx, x + 44 * s, y - 44 * s + roll, 0.86 * s, walkPhase, facing, '#2e6f6a', '#c0392b');
}

export function drawCompassWheel(ctx, x, y, s, time, withRider, walkPhase = 0, facing = 1) {
  shadow(ctx, x, y + 8 * s, 58 * s, 12 * s);
  const cy = y - 62 * s;
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 13 * s;
  ctx.beginPath(); ctx.arc(x, cy, 58 * s, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = INK; ctx.lineWidth = 3 * s;
  ctx.beginPath(); ctx.arc(x, cy, 65 * s, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(x, cy, 51 * s, 0, Math.PI * 2); ctx.stroke();
  // Compass rose spokes, needle always hunting north.
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + time * 0.7;
    ctx.fillStyle = i % 2 === 0 ? '#c0392b' : '#2e6f6a';
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * 50 * s, cy + Math.sin(a) * 50 * s);
    ctx.lineTo(x + Math.cos(a + 0.3) * 13 * s, cy + Math.sin(a + 0.3) * 13 * s);
    ctx.lineTo(x + Math.cos(a - 0.3) * 13 * s, cy + Math.sin(a - 0.3) * 13 * s);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#c9a227';
  ctx.beginPath(); ctx.arc(x, cy, 12 * s, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.6 * s; ctx.stroke();
  ctx.fillStyle = INK; ctx.font = `800 ${17 * s}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillText('N', x, cy - 72 * s);
  if (withRider) drawCourier(ctx, x, cy + 34 * s, 0.78 * s, walkPhase, facing, '#2e6f6a', '#c0392b');
}

export function drawPigeon(ctx, x, y, s, time, phase) {
  const flap = Math.sin(time * 14 + phase) * 9 * s;
  ctx.fillStyle = 'rgba(43,33,24,0.2)';
  ctx.beginPath(); ctx.ellipse(x, y + 34 * s, 16 * s, 5 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#9db3c4';
  ctx.beginPath();
  ctx.moveTo(x, y); ctx.lineTo(x - 30 * s, y - 12 * s - flap); ctx.lineTo(x - 8 * s, y + 6 * s);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x, y); ctx.lineTo(x + 30 * s, y - 12 * s - flap); ctx.lineTo(x + 8 * s, y + 6 * s);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 1.8 * s; ctx.stroke();
  ctx.fillStyle = '#c7d5e0';
  ctx.beginPath(); ctx.ellipse(x, y + 3 * s, 15 * s, 9 * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#5b7a94';
  ctx.beginPath(); ctx.arc(x + 14 * s, y - 3 * s, 7 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8a13a';
  ctx.beginPath(); ctx.moveTo(x + 20 * s, y - 4 * s); ctx.lineTo(x + 29 * s, y - 1 * s); ctx.lineTo(x + 20 * s, y + 2 * s);
  ctx.closePath(); ctx.fill();
  // A tiny letter under the wing.
  ctx.fillStyle = '#fffaf0';
  ctx.fillRect(x - 7 * s, y + 8 * s, 15 * s, 10 * s);
  ctx.strokeRect(x - 7 * s, y + 8 * s, 15 * s, 10 * s);
}

export function drawTargetPin(ctx, x, y, time) {
  const bob = Math.sin(time * 4.2) * 8;
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.moveTo(x, y - 34 + bob);
  ctx.quadraticCurveTo(x - 30, y - 88 + bob, x, y - 118 + bob);
  ctx.quadraticCurveTo(x + 30, y - 88 + bob, x, y - 34 + bob);
  ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#fffaf0';
  ctx.fillRect(x - 17, y - 102 + bob, 34, 24);
  ctx.strokeRect(x - 17, y - 102 + bob, 34, 24);
  ctx.beginPath(); ctx.moveTo(x - 17, y - 102 + bob); ctx.lineTo(x, y - 88 + bob); ctx.lineTo(x + 17, y - 102 + bob); ctx.stroke();
}
