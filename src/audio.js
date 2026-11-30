// Synthesised soundtrack: a light looping tune plus effect cues tied to the demo timeline. Everything is
// generated with WebAudio at run time (no audio files). Browsers only allow sound after a user gesture,
// so nothing plays until the first tap / key press.

const BPM = 132;
const BEAT = 60 / BPM;
const SCALE = [0, 2, 4, 7, 9];
const ROOTS = [0, 0, -3, -3, -5, -5, -7, -5];
const LEAD = [0, 2, 4, 2, 3, 4, 2, 0, 1, 2, 4, 3, 2, 1, 0, -1];

// [time, effect] cues of the demo timeline
const CUES = [
  [0.05, 'roar'],
  [0.88, 'alert'],
  [2.4, 'splash'],
  [3.9, 'sparkle'],
  [5.9, 'alert'],
  [6.6, 'bite'],
  [7.1, 'bite'],
  [7.9, 'posts'],
  [8.42, 'land'],
  [9.0, 'coins'],
  [9.85, 'build'],
  [9.8, 'roar'],
  [10.75, 'shot'],
  [11.15, 'shot'],
  [11.55, 'shot'],
  [11.95, 'shot'],
  [12.3, 'shot'],
  [12.62, 'boom'],
  [13.72, 'coins'],
  [14.3, 'alert'],
  [16.98, 'chop'],
  [17.24, 'chop'],
  [18.45, 'posts'],
  [21.22, 'posts'],
  [21.3, 'land'],
  [22.5, 'sparkle'],
  [22.95, 'sparkle'],
  [24.95, 'build'],
  [25.7, 'chop'],
  [26.0, 'chop'],
  [26.3, 'chop'],
  [26.6, 'chop'],
  [28.0, 'posts'],
  [30.4, 'posts'],
  [30.55, 'land'],
  [32.2, 'alarm'],
  [33.0, 'boom'],
  [33.9, 'hit'],
  [34.35, 'hit'],
  [34.5, 'alert'],
  [36.0, 'coins'],
  [36.45, 'coins'],
  [37.0, 'coins'],
  [37.6, 'sparkle'],
  [37.85, 'build'],
  [39.68, 'hit'],
  [39.72, 'hit'],
  [39.75, 'hit'],
  [39.77, 'boom'],
  [41.55, 'build'],
  [41.75, 'build'],
  [43.5, 'posts'],
  [43.88, 'build'],
  [45.0, 'land'],
  // forest
  [48.85, 'alert'],
  [49.6, 'roar'],
  [50.6, 'shot'],
  [51.4, 'shot'],
  [52.2, 'shot'],
  [53.0, 'shot'],
  [53.8, 'shot'],
  [54.55, 'boom'],
  [57.12, 'coins'],
  [58.38, 'build'],
  [60.0, 'build'],
  [62.0, 'chop'],
  [62.5, 'chop'],
  [63.0, 'chop'],
  [67.03, 'boom'],
  [68.2, 'sparkle'],
  [70.0, 'alert'],
  [74.0, 'build'],
  [76.95, 'hit'],
  [77.5, 'hit'],
  [78.1, 'hit'],
  [78.7, 'hit'],
  [79.3, 'coins'],
  [83.2, 'build'],
  [84.0, 'build'],
  [85.6, 'alarm'],
  [88.0, 'hit'],
  [88.4, 'boom'],
  [89.3, 'land'],
  // desert
  [90.6, 'alert'],
  [92.45, 'posts'],
  [95.0, 'sparkle'],
  [98.2, 'build'],
  [100.0, 'coins'],
  [103.0, 'alert'],
  [107.1, 'build'],
  [109.0, 'chop'],
  [109.5, 'chop'],
  [110.0, 'chop'],
  [113.0, 'posts'],
  [117.0, 'build'],
  [119.0, 'boom'],
  [120.3, 'coins'],
  [122.82, 'land'],
  [123.12, 'build'],
  [123.52, 'posts'],
  [124.6, 'sparkle'],
  // end card
  [126.34, 'hit'],
  [126.9, 'boom'],
  [127.5, 'build'],
  [128.27, 'build'],
  [129.2, 'fanfare'],
];

let ctx = null;
let master = null;
let music = null;
let nextBeat = 0;
let beatNo = 0;
let lastT = null;
let silent = true;
let mode = 'demo';

function tone(type, f0, f1, t0, dur, vol, dest = master) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t0);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(dest);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

let noiseBuf = null;
function noise(t0, dur, vol, freq = 1800, q = 0.8, dest = master) {
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = ctx.createBufferSource();
  s.buffer = noiseBuf;
  s.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  s.connect(f).connect(g).connect(dest);
  s.start(t0);
  s.stop(t0 + dur + 0.02);
}

const hz = (semi) => 261.63 * Math.pow(2, semi / 12);
const deg = (d) => SCALE[((d % 5) + 5) % 5] + 12 * Math.floor(d / 5);

const FX = {
  posts(t) {
    for (let i = 0; i < 6; i++) tone('triangle', 300 + i * 70, 180 + i * 50, t + i * 0.035, 0.09, 0.16);
  },
  land(t) {
    noise(t, 0.5, 0.2, 900, 0.5);
    [0, 4, 7, 12].forEach((s, i) => tone('triangle', hz(s + 7), hz(s + 7), t + i * 0.06, 0.35, 0.14));
  },
  coins(t) {
    for (let i = 0; i < 5; i++) tone('square', 1320 + (i % 2) * 440, 1760 + (i % 2) * 440, t + i * 0.07, 0.09, 0.05);
  },
  build(t) {
    noise(t, 0.25, 0.22, 500, 0.6);
    tone('triangle', hz(0), hz(12), t, 0.18, 0.2);
    tone('triangle', hz(16), hz(16), t + 0.12, 0.4, 0.16);
    tone('triangle', hz(19), hz(19), t + 0.2, 0.5, 0.14);
  },
  shot(t) {
    noise(t, 0.12, 0.2, 2600, 1.5);
    tone('sawtooth', 900, 240, t, 0.1, 0.07);
  },
  hit(t) {
    noise(t, 0.12, 0.25, 1500, 0.8);
    tone('square', 220, 90, t, 0.1, 0.1);
  },
  boom(t) {
    noise(t, 0.6, 0.35, 260, 0.4);
    tone('sine', 150, 40, t, 0.5, 0.35);
  },
  roar(t) {
    tone('sawtooth', 120, 55, t, 0.7, 0.16);
    noise(t, 0.7, 0.14, 380, 0.7);
  },
  bite(t) {
    noise(t, 0.16, 0.25, 700, 1);
    tone('square', 160, 70, t, 0.14, 0.12);
  },
  splash(t) {
    noise(t, 0.4, 0.16, 2400, 0.4);
  },
  sparkle(t) {
    [12, 16, 19, 24].forEach((s, i) => tone('sine', hz(s + 12), hz(s + 12), t + i * 0.05, 0.25, 0.07));
  },
  alert(t) {
    tone('square', 880, 880, t, 0.08, 0.07);
    tone('square', 1175, 1175, t + 0.1, 0.12, 0.07);
  },
  alarm(t) {
    for (let i = 0; i < 4; i++) tone('sawtooth', 520, 700, t + i * 0.42, 0.34, 0.06);
  },
  chop(t) {
    noise(t, 0.08, 0.22, 1100, 1.2);
    tone('triangle', 420, 200, t, 0.08, 0.12);
  },
  fanfare(t) {
    [0, 4, 7, 12, 16].forEach((s, i) => tone('triangle', hz(s + 12), hz(s + 12), t + i * 0.11, i === 4 ? 1.2 : 0.3, 0.14));
    noise(t, 0.5, 0.12, 3000, 0.3);
  },
};

function beat(n, t) {
  const half = n % 2 === 0;
  const root = ROOTS[Math.floor(n / 8) % ROOTS.length];
  if (half) {
    const b = Math.floor(n / 2) % 4;
    tone('triangle', hz(root - 24), hz(root - 24), t, BEAT * 0.9, 0.2, music);
    if (b === 0 || b === 2) tone('sine', 130, 45, t, 0.14, 0.3, music);
    else noise(t, 0.09, 0.1, 2200, 0.7, music);
  }
  noise(t, 0.03, half ? 0.035 : 0.02, 7000, 1, music);
  const step = LEAD[n % LEAD.length];
  if (n % 16 !== 15) tone('square', hz(root + deg(step) + 12), hz(root + deg(step) + 12), t, BEAT * 0.42, 0.045, music);
  if (n % 4 === 2) [0, 2, 4].forEach((d) => tone('triangle', hz(root + deg(d)), hz(root + deg(d)), t, BEAT * 0.45, 0.04, music));
}

function scheduleMusic() {
  if (!ctx || silent) return;
  const now = ctx.currentTime;
  if (nextBeat < now) nextBeat = now + 0.05;
  while (nextBeat < now + 0.25) {
    beat(beatNo, nextBeat);
    nextBeat += BEAT / 2;
    beatNo++;
  }
}

function buses() {
  master = ctx.createGain();
  master.gain.value = 0.55;
  master.connect(ctx.destination);
  music = ctx.createGain();
  music.gain.value = 0.7;
  music.connect(master);
}

/** Renders the soundtrack of the demo timeline [from, to) to mono PCM (used by tools/record.mjs). */
export async function renderOffline(from, to, rate = 44100) {
  const live = [ctx, master, music, noiseBuf];
  ctx = new OfflineAudioContext(1, Math.ceil((to - from) * rate), rate);
  noiseBuf = null;
  buses();
  for (let n = 0; n * (BEAT / 2) < to - from; n++) beat(n, 0.02 + n * (BEAT / 2));
  for (const [tc, name] of CUES) if (tc >= from && tc < to) FX[name](tc - from + 0.01);
  const buf = await ctx.startRendering();
  [ctx, master, music, noiseBuf] = live;
  return buf.getChannelData(0);
}

export const audio = {
  /** Call from any user gesture. */
  unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      buses();
      setInterval(scheduleMusic, 60);
    }
    if (ctx.state === 'suspended') ctx.resume();
  },
  /** Demo clock → effect cues. Called every frame with the current demo time. */
  sync(t, paused) {
    if (!ctx) return;
    silent = paused && mode === 'demo';
    if (silent || lastT === null || t < lastT || t - lastT > 0.5) {
      lastT = t;
      return;
    }
    for (const [tc, name] of CUES) if (tc > lastT && tc <= t) FX[name](ctx.currentTime + 0.01);
    lastT = t;
  },
  setMode(m) {
    mode = m;
    silent = false;
    lastT = null;
  },
  /** One-shot effect (used by free play). */
  sfx(name) {
    if (ctx && FX[name]) FX[name](ctx.currentTime + 0.005);
  },
};
