const ICONS = {
  coin: `<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#8a5a0c"/><circle cx="16" cy="15" r="13" fill="#f5b81f"/><circle cx="16" cy="15" r="9.6" fill="#ffd94a" stroke="#c98a10" stroke-width="1.6"/><path d="M9.8 19.5 8.9 11.800l4 3 3.1-4.6 3.1 4.6 4-3-.9 7.700z" fill="#b06a08"/></svg>`,
  wood: `<svg viewBox="0 0 32 32"><g transform="rotate(-28 16 16)"><rect x="3" y="10" width="24" height="12" rx="5" fill="#6b3d1e" stroke="#2c170a" stroke-width="1.6"/><rect x="5" y="12.5" width="17" height="2.6" rx="1.3" fill="#8a5630"/><ellipse cx="26" cy="16" rx="4.2" ry="6" fill="#e2b888" stroke="#2c170a" stroke-width="1.6"/><ellipse cx="26" cy="16" rx="1.9" ry="3" fill="none" stroke="#b98350" stroke-width="1.2"/></g></svg>`,
  meat: `<svg viewBox="0 0 32 32"><path d="M5 20c-2-5 1-11 7-13 6-2 13 0 15 5 1.6 4-1 7-5 8-2 .5-3 1.5-4 3.5-1.3 2.5-4.5 3.6-8 2.5-3-.9-4.3-3.6-5-6z" fill="#f6c9c0" stroke="#7a2a22" stroke-width="1.5"/><path d="M7.5 19c-1.3-4 1.2-8.3 5.8-9.8 4.6-1.5 9.9 0 11.2 3.6 1 2.8-1 4.8-4 5.6-2.2.6-3.6 2-4.6 3.8-.9 1.7-3 2.3-5.2 1.6-1.9-.6-2.7-2.7-3.2-4.800z" fill="#d9534f"/><circle cx="16.5" cy="14" r="2.3" fill="#f6dcd4" stroke="#b03a36" stroke-width="1"/></svg>`,
  gold: `<svg viewBox="0 0 32 32"><path d="M4 21 8 11l8-5 9 3 4 9-5 8-13 1z" fill="#f2b418" stroke="#6b4406" stroke-width="1.6" stroke-linejoin="round"/><path d="m8 11 8 3 9-5M16 14l-2 12M16 14l8 4" fill="none" stroke="#b97f0c" stroke-width="1.3"/><path d="m8 11 8-5 9 3-9 5z" fill="#ffe06a"/></svg>`,
};

const hudEl = document.getElementById('hud');
const logoEl = document.getElementById('logo');
const pills = {};
let lastKey = '';

export function hudSet(items) {
  const key = items.map((i) => i[0]).join(',');
  if (key !== lastKey) {
    lastKey = key;
    hudEl.textContent = '';
    for (const [name] of items) {
      let p = pills[name];
      if (!p) {
        p = document.createElement('div');
        p.className = 'pill';
        p.innerHTML = `${ICONS[name]}<b></b>`;
        p._b = p.querySelector('b');
        p._v = null;
        pills[name] = p;
      }
      hudEl.appendChild(p);
    }
  }
  for (const [name, v] of items) {
    const p = pills[name];
    if (p._v !== v) {
      p._v = v;
      p._b.textContent = String(v);
    }
  }
}

let logoOn = null;
export function logoSet(on) {
  if (on === logoOn) return;
  logoOn = on;
  logoEl.style.display = on ? 'block' : 'none';
}

/** Draws the chunky gold 奔奔王国 wordmark into a canvas (shared by the HUD logo and the end card). */
export function drawLogo(cv, text = '奔奔王国') {
  const g = cv.getContext('2d');
  const w = cv.width;
  const h = cv.height;
  g.clearRect(0, 0, w, h);
  const n = text.length;
  const size = Math.min(h * 0.78, (w * 0.96) / n);
  g.font = `900 ${size}px "PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans CJK SC","Noto Sans SC","WenQuanYi Micro Hei",sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  const step = (w * 0.97) / n;
  for (let i = 0; i < n; i++) {
    const cx = w * 0.015 + step * (i + 0.5);
    const cy = h * 0.5 + (i % 2 ? -1 : 1) * h * 0.01;
    const ch = text[i];
    g.save();
    g.translate(cx, cy);
    g.transform(1, 0, 0, 1.06, 0, 0);
    // drop block
    g.lineWidth = size * 0.3;
    g.strokeStyle = '#3a1c06';
    g.strokeText(ch, 0, size * 0.09);
    g.lineWidth = size * 0.2;
    g.strokeStyle = '#8a4a0d';
    g.strokeText(ch, 0, size * 0.05);
    g.lineWidth = size * 0.19;
    g.strokeStyle = '#a45f12';
    g.strokeText(ch, 0, 0);
    // face: fatten glyph with a stroke of the same gradient
    const grad = g.createLinearGradient(0, -size * 0.5, 0, size * 0.5);
    grad.addColorStop(0, '#fff3a8');
    grad.addColorStop(0.45, '#ffd23a');
    grad.addColorStop(0.55, '#f6b21c');
    grad.addColorStop(1, '#e58a0c');
    g.lineWidth = size * 0.09;
    g.strokeStyle = grad;
    g.strokeText(ch, 0, -size * 0.02);
    g.fillStyle = grad;
    g.fillText(ch, 0, -size * 0.02);
    g.restore();
  }
}

export function initHud() {
  const cv = document.createElement('canvas');
  cv.width = 420;
  cv.height = 156;
  logoEl.appendChild(cv);
  const paint = () => drawLogo(cv);
  paint();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(paint);

  // feed avatar: cartoon king
  const av = document.querySelector('#bar .avatar');
  if (av) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 44"><rect width="44" height="44" fill="#3d8fe0"/><path d="M6 44c1-9 7-13 16-13s15 4 16 13z" fill="#2a57b8"/><ellipse cx="22" cy="24" rx="11" ry="11.5" fill="#f1c09a"/><path d="M11 25c0 9 5 14 11 14s11-5 11-14c-3 3-7 4-11 4s-8-1-11-4z" fill="#d9a441"/><path d="M15 30c2 3 4.5 4.5 7 4.500s5-1.5 7-4.500c-2 .8-4.5 1.2-7 1.200s-5-.4-7-1.200z" fill="#7a2f1b"/><path d="M10 17 9 6l6 4.500L22 3l7 7.500L35 6l-1 11z" fill="#ffd23a" stroke="#b57b0d" stroke-width="1"/><rect x="10" y="15" width="24" height="4" rx="1" fill="#e9a91a"/><circle cx="22" cy="12" r="1.8" fill="#e2483d"/><circle cx="17.5" cy="23" r="1.5" fill="#2b1a12"/><circle cx="26.5" cy="23" r="1.5" fill="#2b1a12"/><path d="M14.5 20.500l5 1M29.5 20.500l-5 1" stroke="#7a4a1e" stroke-width="1.6" stroke-linecap="round"/></svg>`;
    av.style.backgroundImage = `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
  }
}
