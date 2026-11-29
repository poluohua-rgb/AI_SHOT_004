import { env, fit, renderer, scene, camera } from './core/stage.js';
import { initHud } from './core/hud.js';
import { sequences, DURATION } from './seq/index.js';
import { audio } from './audio.js';
import { play } from './play.js';


const params = new URLSearchParams(location.search);
if (params.has('clean')) document.body.classList.add('clean');

initHud();

const built = new Map();
let current = null;

function ensure(seq) {
  if (!built.has(seq)) {
    const root = seq.build(env);
    root.visible = false;
    scene.add(root);
    built.set(seq, root);
  }
  return built.get(seq);
}

function seqAt(t) {
  for (const s of sequences) if (t >= s.start && t < s.end) return s;
  return sequences[sequences.length - 1];
}

// The counters sit and scale differently in each world of the reference clip: [top px, scale, row gap px].
const HUD_LAYOUT = { forest: [61, 0.85, 11.5], desert: [39, 0.87, 17.5] };
const hudEl = document.getElementById('hud');
function layoutHud(name) {
  const [top, scale, gap] = HUD_LAYOUT[name] ?? [83, 1, 19];
  hudEl.style.top = `${top}px`;
  hudEl.style.transform = `scale(${scale})`;
  hudEl.style.setProperty('--gap', `${gap}px`);
}

function renderDemo(t) {
  const seq = seqAt(t);
  if (seq !== current) {
    if (current) built.get(current).visible = false;
    current = seq;
    ensure(seq).visible = true;
    play.hide();
    layoutHud(seq.name);
  }
  env.alarm(0);
  env.dim(0);
  env.logo(true);
  seq.update(t, env);
  renderer.render(scene, camera);
}

// ---------- clock ----------
let mode = 'demo';
let time = params.has('t') ? parseFloat(params.get('t')) : 0;
let paused = params.has('t') || params.has('capture');
let speed = params.has('speed') ? parseFloat(params.get('speed')) : 1;
let last = performance.now();

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (mode === 'demo') {
    if (!paused) {
      time += dt * speed;
      if (time >= DURATION) time -= DURATION;
    }
    renderDemo(time);
    audio.sync(time, paused);
  } else {
    play.update(dt);
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
}

function enterPlay() {
  if (mode === 'play') return;
  mode = 'play';
  if (current) built.get(current).visible = false;
  current = null;
  play.show(env);
  layoutHud('play');
  audio.setMode('play');
  document.getElementById('playbar').classList.add('on');
}

function enterDemo() {
  if (mode === 'demo') return;
  mode = 'demo';
  play.hide();
  audio.setMode('demo');
  document.getElementById('playbar').classList.remove('on');
}

// ---------- input: drag anywhere on the game = take control of the king (free play) ----------
const gameEl = document.getElementById('game');
let down = null;
gameEl.addEventListener('pointerdown', (e) => {
  audio.unlock();
  if (e.target.id === 'backdemo') return;
  down = { x: e.clientX, y: e.clientY, id: e.pointerId };
  if (mode === 'play') play.pointer('down', e);
});
window.addEventListener('pointermove', (e) => {
  if (!down || e.pointerId !== down.id) return;
  if (mode === 'demo' && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 14 && !params.has('capture')) {
    enterPlay();
    play.pointer('down', { clientX: down.x, clientY: down.y });
  }
  if (mode === 'play') play.pointer('move', e);
});
const up = (e) => {
  if (down && e.pointerId === down.id) {
    down = null;
    if (mode === 'play') play.pointer('up', e);
  }
};
window.addEventListener('pointerup', up);
window.addEventListener('pointercancel', up);
document.getElementById('backdemo').addEventListener('click', enterDemo);

window.addEventListener('keydown', (e) => {
  audio.unlock();
  if (e.key === ' ') paused = !paused;
  else if (e.key === 'ArrowRight') time = Math.min(DURATION - 0.01, time + (e.shiftKey ? 5 : 1));
  else if (e.key === 'ArrowLeft') time = Math.max(0, time - (e.shiftKey ? 5 : 1));
  else if (e.key === 'h' || e.key === 'H') document.body.classList.toggle('clean');
  else if (e.key === 'p' || e.key === 'P') (mode === 'demo' ? enterPlay : enterDemo)();
  else if (e.key === 'Escape') enterDemo();
  if (mode === 'play') play.key(e, true);
});
window.addEventListener('keyup', (e) => {
  if (mode === 'play') play.key(e, false);
});

// ---------- hooks for the capture / compare tooling ----------
window.__seek = (t) => {
  if (mode !== 'demo') enterDemo();
  paused = true;
  time = t;
  renderDemo(t);
  return true;
};
window.__play = (on = true) => (on ? enterPlay() : enterDemo());
window.__playApi = play;
window.__scene = scene;
window.__camera = camera;
window.__state = () => ({ mode, time, paused });
window.__resume = () => {
  paused = false;
};

for (const s of sequences) ensure(s);
fit();
renderDemo(time);
if (params.has('play')) enterPlay();
requestAnimationFrame(frame);
window.__ready = true;
