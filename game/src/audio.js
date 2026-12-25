// Procedural WebAudio: soft wind, a slow pentatonic pluck line, and short
// cues for waking a giant, picking up and delivering a parcel. No audio files.
let ctx = null;
let master = null;
let muted = false;
let pluckTimer = 0;

export function startAudio() {
  if (ctx) { ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  } catch { return; }
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  // Wind: filtered noise, breathing slowly.
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  noise.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 420;
  filter.Q.value = 0.6;
  const windGain = ctx.createGain();
  windGain.gain.value = 0.035;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.02;
  lfo.connect(lfoGain).connect(windGain.gain);
  noise.connect(filter).connect(windGain).connect(master);
  noise.start();
  lfo.start();
}

function tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null) {
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  gain.gain.setValueAtTime(vol, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  osc.connect(gain).connect(master);
  osc.start();
  osc.stop(ctx.currentTime + dur);
}

const SCALE = [262, 294, 330, 392, 440, 523, 587];
export function tickAudio(dt, rand) {
  if (!ctx || muted) return;
  pluckTimer -= dt;
  if (pluckTimer <= 0) {
    pluckTimer = 2.4 + rand() * 3.2;
    tone(SCALE[Math.floor(rand() * SCALE.length)], 1.6, 'triangle', 0.07);
  }
}

export const cueWake = () => { tone(74, 1.8, 'sine', 0.5, 52); tone(148, 1.2, 'triangle', 0.18, 110); };
export const cuePickup = () => { tone(523, 0.35, 'triangle', 0.2); tone(784, 0.5, 'triangle', 0.16); };
export const cueDeliver = () => { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.7, 'triangle', 0.2), i * 110)); };
export const cueDenied = () => tone(196, 0.3, 'square', 0.06, 165);
export function toggleMute() { muted = !muted; return muted; }
