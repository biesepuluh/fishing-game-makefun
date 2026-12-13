// Procedural WebAudio: every sound is synthesised, no audio files.
// Gentle water ambience, a splash on cast, a bright ding when a fish
// bites, reel clicks while winding, and a little arpeggio on a catch.
// The context only starts after the first user interaction.

let ctx = null;
let master = null;
let muted = false;
let ambienceStarted = false;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.55;
    master.connect(ctx.destination);
    startAmbience();
  } catch {
    ctx = null; // audio is a garnish, never a blocker
  }
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.55;
}
export const isMuted = () => muted;

function noiseBuffer(seconds) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function startAmbience() {
  if (ambienceStarted || !ctx) return;
  ambienceStarted = true;
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(3);
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const gain = ctx.createGain();
  gain.gain.value = 0.035;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.14;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.018;
  lfo.connect(lfoGain).connect(gain.gain);
  source.connect(filter).connect(gain).connect(master);
  source.start();
  lfo.start();
}

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, filterFreq, vol, type = 'lowpass') {
  if (!ctx || muted) return;
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(dur + 0.05);
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  source.connect(filter).connect(gain).connect(master);
  source.start();
}

export const playCastWhoosh = () => noiseBurst(0.35, 1400, 0.1, 'bandpass');
export const playSplash = (big = false) => { noiseBurst(big ? 0.7 : 0.4, big ? 900 : 1200, big ? 0.32 : 0.18); tone(320, 0.18, 'sine', 0.06, 140); };
export const playNibble = () => tone(880, 0.07, 'sine', 0.08);
export const playBite = () => { tone(1320, 0.14, 'triangle', 0.22); tone(1760, 0.18, 'triangle', 0.18, null, 0.09); };
export const playHook = () => { tone(520, 0.16, 'square', 0.1, 900); noiseBurst(0.2, 2000, 0.1, 'highpass'); };
export const playReelClick = () => tone(2100 + Math.random() * 500, 0.025, 'square', 0.045);
export const playSnap = () => { noiseBurst(0.12, 3200, 0.25, 'highpass'); tone(220, 0.3, 'sawtooth', 0.12, 70); };
export const playEscape = () => tone(660, 0.35, 'sine', 0.14, 300);
export const playCoin = () => { tone(1568, 0.1, 'triangle', 0.16); tone(2093, 0.16, 'triangle', 0.14, null, 0.07); };
export const playCatch = (rare = false) => {
  const notes = rare ? [784, 988, 1175, 1568, 1976] : [659, 784, 988, 1319];
  notes.forEach((f, i) => tone(f, 0.32, 'triangle', 0.18, null, i * 0.1));
};
export const playQuestDone = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.16, null, i * 0.09));
export const playBuy = () => { playCoin(); tone(1047, 0.2, 'sine', 0.12, null, 0.12); };

// Storm thunder: a crack up top, then a long low rumble rolling away.
export const playThunder = () => {
  noiseBurst(0.28, 2600, 0.2, 'highpass');
  noiseBurst(1.6, 160, 0.34);
  tone(58, 1.4, 'sine', 0.22, 38, 0.08);
};

// The boss announces itself with three low drum-heartbeats.
export const playBossSting = () => [98, 98, 147].forEach((f, i) => tone(f, 0.42, 'triangle', 0.26, f * 0.8, i * 0.24));

// A perfect hook rings one bright bell above the ordinary hook sound.
export const playPerfectHook = () => { tone(2093, 0.3, 'sine', 0.2); tone(3136, 0.36, 'sine', 0.12, null, 0.06); };
