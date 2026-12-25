// Character and vehicle sprites, all drawn with canvas paths.
// The courier is deliberately large in frame: red scarf, teal coat, parcel satchel.

export function drawCourier(ctx, x, y, s, opts = {}) {
  const { facing = 1, walkPhase = 0, airborne = false, t = 0 } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * facing, s);
  const bob = airborne ? 0 : Math.abs(Math.sin(walkPhase)) * 3;
  ctx.translate(0, -bob);
  const legSwing = airborne ? 0.35 : Math.sin(walkPhase) * 0.55;
  // Legs and boots
  ctx.strokeStyle = '#2c3550';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -42); ctx.lineTo(Math.sin(legSwing) * 20, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -42); ctx.lineTo(Math.sin(-legSwing) * 20, -4); ctx.stroke();
  ctx.fillStyle = '#5a3a26';
  ctx.fillRect(Math.sin(legSwing) * 20 - 4, -8, 16, 7);
  ctx.fillRect(Math.sin(-legSwing) * 20 - 4, -8, 16, 7);
  // Coat: teal, flaring skirt
  ctx.fillStyle = '#17707c';
  ctx.beginPath();
  ctx.moveTo(-13, -88); ctx.lineTo(13, -88); ctx.lineTo(19, -38); ctx.lineTo(-19, -38);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#0f5560';
  ctx.fillRect(-19, -46, 38, 8);
  // Belt and brass buckle
  ctx.fillStyle = '#6b4429';
  ctx.fillRect(-14, -62, 28, 7);
  ctx.fillStyle = '#f2b544';
  ctx.fillRect(-4, -62, 9, 7);
  // Satchel with a parcel poking out
  ctx.fillStyle = '#8a5a33';
  ctx.beginPath(); ctx.roundRect(-26, -66, 20, 24, 4); ctx.fill();
  ctx.fillStyle = '#e8d9b0';
  ctx.fillRect(-23, -76, 14, 12);
  ctx.strokeStyle = '#b83a4a';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(-16, -76); ctx.lineTo(-16, -64); ctx.stroke();
  // Arm reaching forward
  ctx.strokeStyle = '#17707c';
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(8, -82); ctx.lineTo(26, airborne ? -70 : -58); ctx.stroke();
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath(); ctx.arc(28, airborne ? -70 : -57, 6, 0, Math.PI * 2); ctx.fill();
  // Head, hair, courier cap
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath(); ctx.arc(2, -100, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4a2e1c';
  ctx.beginPath(); ctx.arc(-2, -104, 12, Math.PI * 0.7, Math.PI * 1.9); ctx.fill();
  ctx.fillStyle = '#c94f38';
  ctx.beginPath(); ctx.arc(2, -108, 13.5, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(2, -110, 20, 5);
  // Eye
  ctx.fillStyle = '#22263a';
  ctx.beginPath(); ctx.arc(10, -100, 2.2, 0, Math.PI * 2); ctx.fill();
  // Red scarf streaming behind, wave driven by time
  ctx.fillStyle = '#d23b3b';
  ctx.beginPath();
  ctx.moveTo(-6, -92);
  const wave = Math.sin(t * 6) * 6;
  ctx.quadraticCurveTo(-34, -96 + wave, -58, -84 + wave * 1.6);
  ctx.quadraticCurveTo(-36, -78 + wave, -8, -80);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a82a2a';
  ctx.beginPath(); ctx.roundRect(-10, -94, 20, 10, 5); ctx.fill();
  ctx.restore();
}

export function drawTownsperson(ctx, x, y, s, color, t, seed) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const bob = Math.abs(Math.sin(t * 3 + seed * 9)) * 2;
  ctx.translate(0, -bob);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-7, -30); ctx.lineTo(7, -30); ctx.lineTo(10, 0); ctx.lineTo(-10, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath(); ctx.arc(0, -38, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2c20';
  ctx.beginPath(); ctx.arc(0, -41, 7.5, Math.PI, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawGlider(ctx, x, y, s, t, withRider = true) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.rotate(Math.sin(t * 1.4) * 0.045);
  // Sail wing: cream canvas with red ribs, curved like a gull wing
  ctx.fillStyle = '#f3e5c3';
  ctx.beginPath();
  ctx.moveTo(-118, 6);
  ctx.quadraticCurveTo(-40, -34, 0, -26);
  ctx.quadraticCurveTo(52, -36, 124, -2);
  ctx.quadraticCurveTo(56, 10, 0, 4);
  ctx.quadraticCurveTo(-58, 12, -118, 6);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#c94f38';
  ctx.lineWidth = 3;
  for (const rx of [-84, -46, -12, 24, 60, 94]) {
    ctx.beginPath();
    ctx.moveTo(rx, -18 + Math.abs(rx) * 0.14);
    ctx.lineTo(rx * 0.92, 6);
    ctx.stroke();
  }
  ctx.strokeStyle = '#6b4429';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-118, 6); ctx.quadraticCurveTo(0, -30, 124, -2); ctx.stroke();
  // Rigging down to the harness bar
  ctx.strokeStyle = 'rgba(40,36,50,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-70, 4); ctx.lineTo(0, 44);
  ctx.moveTo(70, 2); ctx.lineTo(0, 44);
  ctx.moveTo(0, 2); ctx.lineTo(0, 44);
  ctx.stroke();
  ctx.strokeStyle = '#6b4429';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-22, 46); ctx.lineTo(24, 46); ctx.stroke();
  ctx.restore();
  if (withRider) drawCourier(ctx, x + 2 * s, y + 118 * s, s * 0.92, { facing: 1, airborne: true, t });
}

export function drawCart(ctx, x, y, s, t, opts = {}) {
  const { driver = true } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // Wheels on the arm rail
  ctx.fillStyle = '#333a52';
  for (const wx of [-30, 30]) {
    ctx.beginPath(); ctx.arc(wx, 0, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2b544';
    ctx.beginPath(); ctx.arc(wx, 0, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#333a52';
  }
  // Wooden cart body with brass trim
  ctx.fillStyle = '#8a5a33';
  ctx.beginPath(); ctx.roundRect(-48, -52, 96, 42, 7); ctx.fill();
  ctx.fillStyle = '#6f4626';
  ctx.fillRect(-48, -34, 96, 6);
  ctx.fillRect(-48, -20, 96, 5);
  ctx.strokeStyle = '#f2b544';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(-48, -52, 96, 42, 7); ctx.stroke();
  // Parcels stacked in the cart
  ctx.fillStyle = '#e8d9b0';
  ctx.fillRect(-38, -74, 30, 24);
  ctx.fillRect(-4, -70, 26, 20);
  ctx.strokeStyle = '#b83a4a';
  ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(-23, -74); ctx.lineTo(-23, -50); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(9, -70); ctx.lineTo(9, -50); ctx.stroke();
  // Driver silhouette with cap (absent when the cart stands empty)
  if (!driver) { ctx.restore(); return; }
  ctx.fillStyle = '#17707c';
  ctx.beginPath(); ctx.roundRect(24, -82, 20, 34, 8); ctx.fill();
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath(); ctx.arc(34, -90, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c94f38';
  ctx.beginPath(); ctx.arc(34, -94, 10.5, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(34, -96, 16, 4);
  ctx.restore();
}

export function drawBalloon(ctx, x, y, s, t, opts = {}) {
  const { passenger = true } = opts;
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 0.9) * 4 * s);
  ctx.scale(s, s);
  // Envelope: striped gores in crimson and cream
  const stripes = ['#c23b4e', '#f3e5c3', '#17707c', '#f3e5c3', '#c23b4e', '#f3e5c3', '#17707c'];
  for (let i = 0; i < stripes.length; i += 1) {
    const cx = -54 + i * 18;
    ctx.fillStyle = stripes[i];
    ctx.beginPath();
    ctx.ellipse(cx, 0, 17, 62, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.ellipse(-26, -24, 20, 34, -0.4, 0, Math.PI * 2); ctx.fill();
  // Ropes and basket
  ctx.strokeStyle = 'rgba(40,36,50,0.9)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-34, 48); ctx.lineTo(-18, 92);
  ctx.moveTo(34, 48); ctx.lineTo(18, 92);
  ctx.moveTo(-12, 58); ctx.lineTo(-10, 92);
  ctx.moveTo(12, 58); ctx.lineTo(10, 92);
  ctx.stroke();
  ctx.fillStyle = '#8a5a33';
  ctx.beginPath(); ctx.roundRect(-24, 92, 48, 34, 5); ctx.fill();
  ctx.fillStyle = '#6f4626';
  ctx.fillRect(-24, 104, 48, 5);
  ctx.fillRect(-24, 116, 48, 5);
  // Passenger head over the rim (absent when the balloon floats empty)
  if (passenger) {
    ctx.fillStyle = '#e8b08a';
    ctx.beginPath(); ctx.arc(4, 88, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c94f38';
    ctx.beginPath(); ctx.arc(4, 84, 10.5, Math.PI, Math.PI * 2); ctx.fill();
  }
  // Burner flame
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.moveTo(-6, 90); ctx.quadraticCurveTo(0, 66 + Math.sin(t * 11) * 4, 6, 90);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

// Empty courier boots and a walking stick: the on-foot way, nobody in it.
export function drawBoots(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = '#6b4429';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(34, 0); ctx.lineTo(48, -96); ctx.stroke();
  ctx.beginPath(); ctx.arc(42, -100, 10, Math.PI * 0.9, Math.PI * 2.1); ctx.stroke();
  for (const [bx, flip] of [[-26, 1], [8, 1]]) {
    ctx.fillStyle = '#5a3a26';
    ctx.beginPath();
    ctx.moveTo(bx, 0); ctx.lineTo(bx, -34); ctx.lineTo(bx + 17, -34);
    ctx.lineTo(bx + 17, -12); ctx.lineTo(bx + 34 * flip, -8); ctx.lineTo(bx + 34 * flip, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3c2617';
    ctx.fillRect(bx - 2, -6, 38, 6);
    ctx.fillStyle = '#c94f38';
    ctx.fillRect(bx, -38, 17, 7);
  }
  ctx.restore();
}

export function drawBird(ctx, x, y, s, t, seed) {
  const flap = Math.sin(t * 7 + seed * 13) * 7;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = 'rgba(24,28,48,0.85)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-14, flap);
  ctx.quadraticCurveTo(-5, -4, 0, 0);
  ctx.quadraticCurveTo(5, -4, 14, flap);
  ctx.stroke();
  ctx.restore();
}
