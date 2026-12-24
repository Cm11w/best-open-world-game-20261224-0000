// Procedural WebAudio: paper rustle, fold whoosh, delivery chime, crane
// wingbeats. No audio files, nothing loaded. Starts on first interaction.
let ctx = null;
function ensure() {
  if (!ctx && typeof window !== 'undefined' && window.AudioContext) {
    ctx = new window.AudioContext();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type, gain, slideTo) {
  const ac = ensure();
  if (!ac) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  osc.connect(g).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}
function rustle(dur, gain) {
  const ac = ensure();
  if (!ac) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(900, ac.currentTime);
  filter.frequency.exponentialRampToValueAtTime(2600, ac.currentTime + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  src.connect(filter).connect(g).connect(ac.destination);
  src.start();
}
export const sfx = {
  unlock() { ensure(); },
  step() { rustle(0.07, 0.05); },
  fold() { rustle(0.7, 0.22); tone(180, 0.7, 'sine', 0.08, 520); },
  unfold() { rustle(0.5, 0.16); tone(520, 0.5, 'sine', 0.06, 190); },
  pickup() { tone(660, 0.14, 'triangle', 0.12); tone(880, 0.18, 'triangle', 0.1); },
  delivered() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.32, 'triangle', 0.13), i * 95)); },
  gate() { tone(392, 0.25, 'sine', 0.1, 784); rustle(0.3, 0.1); },
  sealed() { tone(140, 0.22, 'square', 0.05, 110); },
  wing() { rustle(0.18, 0.07); },
};
