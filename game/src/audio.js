// Procedural WebAudio: footsteps, a bicycle bell, water, the beacon chord
// and a soft wind-and-birds ambience. No audio files; starts on first input.

export function createAudio() {
  let ctx = null;
  let master = null;
  let ambienceStarted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return false;
    ctx = new AudioCtor();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    return true;
  }

  function tone(freq, seconds, type = 'sine', gain = 0.16, slideTo = null, delay = 0) {
    if (!ensure()) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
    env.gain.setValueAtTime(0, start);
    env.gain.linearRampToValueAtTime(gain, start + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(env).connect(master);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  }

  function noise(seconds, gain = 0.08, filterFreq = 900, delay = 0) {
    if (!ensure()) return;
    const start = ctx.currentTime + delay;
    const buffer = ctx.createBuffer(1, Math.max(1, ctx.sampleRate * seconds), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const env = ctx.createGain();
    env.gain.value = gain;
    source.connect(filter).connect(env).connect(master);
    source.start(start);
  }

  return {
    unlock() {
      if (!ensure() || ambienceStarted) return;
      ambienceStarted = true;
      // Wind: looped filtered noise breathing slowly.
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < data.length; i++) {
        last = last * 0.98 + (Math.random() * 2 - 1) * 0.02;
        data[i] = last * 3;
      }
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      const gain = ctx.createGain();
      gain.gain.value = 0.05;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.07;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.025;
      lfo.connect(lfoGain).connect(gain.gain);
      source.connect(filter).connect(gain).connect(master);
      source.start();
      lfo.start();
    },
    step(onRoad) { noise(0.07, onRoad ? 0.05 : 0.035, onRoad ? 1400 : 700); },
    splash() { noise(0.28, 0.09, 1100); },
    bell() { tone(1568, 0.5, 'sine', 0.12); tone(2093, 0.35, 'sine', 0.07, null, 0.02); },
    beaconChord() {
      [261.6, 329.6, 392, 523.3].forEach((freq, i) => tone(freq, 1.6, 'triangle', 0.13, null, i * 0.12));
      noise(1.1, 0.05, 600, 0.1);
    },
    errandDone() { [523.3, 659.3, 784].forEach((freq, i) => tone(freq, 0.4, 'triangle', 0.12, null, i * 0.09)); },
    discover() { tone(880, 0.35, 'sine', 0.09, 1318); },
    routeSet() { tone(659.3, 0.14, 'sine', 0.07, 880); },
    denied() { tone(196, 0.22, 'square', 0.05, 147); },
    mount() { tone(392, 0.16, 'triangle', 0.1, 523.3); },
  };
}
