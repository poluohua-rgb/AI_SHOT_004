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
  // Hand-built block glyphs on a 100×100 grid (y down); every stroke is one polygon.
  const rect = (x0, y0, x1, y1) => [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ];
  const SHAPES = {
    奔: {
      split: 0.47,
      parts: [
        [
          [
            [41.5, 2],
            [61.5, 6.5],
            [61.5, 14],
            [41.5, 14],
          ],
          rect(8, 14, 96, 27),
          [
            [55.5, 27],
            [40, 27],
            [2, 42],
            [4.5, 49],
            [29, 54],
            [33, 41],
            [55.5, 29.5],
          ],
          [
            [55.5, 27],
            [69, 27],
            [98, 42.5],
            [97, 48.5],
            [75, 54.5],
            [75, 41],
            [55.5, 29.5],
          ],
          rect(31, 41, 77, 54),
        ],
        [
          rect(3, 67.5, 96, 78),
          [
            [30, 59],
            [41.5, 59],
            [41.5, 80],
            [31, 98],
            [16.5, 98],
            [27, 80],
            [30, 70],
          ],
          rect(72.7, 58, 83, 98),
        ],
      ],
    },
    王: {
      split: 0.38,
      parts: [[rect(2, 2, 96.6, 19), rect(7.5, 39, 92.5, 58), rect(0.6, 78, 98, 98), rect(35, 2, 60, 98)]],
    },
    国: {
      split: 0.36,
      well: [12, 12, 86, 88],
      parts: [
        [
          rect(2, 2, 98, 14),
          rect(2, 83.5, 98, 98),
          rect(2, 2, 15, 98),
          rect(81.6, 2, 98, 98),
          rect(24, 26.5, 72.5, 33),
          rect(29, 42, 70.5, 48),
          rect(23, 65, 75, 73.5),
          rect(43.5, 27, 53.5, 73),
          rect(57.5, 56, 61, 60),
          [
            [49, 2],
            [57, -19],
            [64, -19.5],
            [72, -8],
            [81, -20],
            [86, -18],
            [92.5, -7],
            [104, -3],
            [105, 2],
            [98, 12],
          ],
        ],
      ],
    },
  };
  const FONT = '"PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans CJK SC","Noto Sans SC","WenQuanYi Micro Hei",sans-serif';
  const layer = (cw, ch) => {
    const c = document.createElement('canvas');
    c.width = cw;
    c.height = ch;
    return c;
  };
  const tint = (mask, style) => {
    const c = layer(mask.width, mask.height);
    const x = c.getContext('2d');
    x.drawImage(mask, 0, 0);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = typeof style === 'function' ? style(x) : style;
    x.fillRect(0, 0, c.width, c.height);
    return c;
  };
  // One glyph whose golden face fills the box (bx, by, bw, bh); bevel and outline spill outside it.
  const glyph = (ch, bx, by, bw, bh) => {
    const S = Math.max(bw, bh);
    const ex = Math.max(1.5, S * 0.075);
    const ol = Math.max(1.2, S * 0.027);
    const pad = Math.ceil(S * 0.26 + ex + ol + 2);
    const mw = Math.ceil(bw) + pad * 2;
    const mh = Math.ceil(bh) + pad * 2;
    const def = SHAPES[ch];
    const X = Math.round(bx) - pad;
    const Y = Math.round(by) - pad;
    const sx = 0.32;
    const parts = def ? def.parts : [null];
    parts.forEach((polys, pi) => {
      const mask = layer(mw, mh);
      const m = mask.getContext('2d');
      m.fillStyle = '#fff';
      m.strokeStyle = '#fff';
      m.lineJoin = 'round';
      if (polys) {
        m.lineWidth = S * 0.04;
        for (const poly of polys) {
          m.beginPath();
          poly.forEach((p, i) => {
            const x = pad + (p[0] / 100) * bw;
            const y = pad + (p[1] / 100) * bh;
            if (i) m.lineTo(x, y);
            else m.moveTo(x, y);
          });
          m.closePath();
          m.fill();
          m.stroke();
        }
      } else {
        m.font = `900 ${bh * 0.94}px ${FONT}`;
        m.textAlign = 'center';
        m.textBaseline = 'middle';
        m.lineWidth = S * 0.085;
        m.save();
        m.translate(pad + bw / 2, pad + bh * 0.52);
        m.scale(bw / bh, 1);
        m.strokeText(ch, 0, 0);
        m.fillText(ch, 0, 0);
        m.restore();
      }
      const body = layer(mw, mh);
      const b = body.getContext('2d');
      for (let k = 0; k <= ex; k += 0.5) b.drawImage(mask, k * sx, k);
      const rim = layer(mw, mh);
      const r = rim.getContext('2d');
      for (let i = 0; i < 20; i++) r.drawImage(body, Math.cos((i / 20) * Math.PI * 2) * ol, Math.sin((i / 20) * Math.PI * 2) * ol);
      r.drawImage(body, 0, ol * 0.6);
      g.drawImage(tint(rim, '#3a1606'), X, Y);
      if (def && def.well && !pi) {
        const q = def.well;
        g.fillStyle = '#93431a';
        g.fillRect(X + pad + (q[0] / 100) * bw, Y + pad + (q[1] / 100) * bh, ((q[2] - q[0]) / 100) * bw, ((q[3] - q[1]) / 100) * bh);
      }
      const low = tint(mask, '#a5440f');
      const mid = tint(mask, '#e98a1e');
      for (let k = ex; k > 0; k -= 0.5) g.drawImage(k > ex * 0.5 ? low : mid, X + k * sx, Y + k);
      const face = tint(mask, (x) => {
        const gr = x.createLinearGradient(0, pad - bh * 0.05, 0, pad + bh);
        const sp = (def ? def.split : 0.5) * 0.95 + 0.05;
        gr.addColorStop(0, '#fff9c4');
        gr.addColorStop(Math.max(0.01, sp - 0.02), '#ffe980');
        gr.addColorStop(sp + 0.015, '#f6ae2a');
        gr.addColorStop(1, '#ffdc5e');
        return gr;
      });
      g.drawImage(face, X, Y);
      const edge = (dx, dy, color, alpha) => {
        const c = layer(mw, mh);
        const x = c.getContext('2d');
        x.drawImage(mask, 0, 0);
        x.globalCompositeOperation = 'destination-out';
        x.drawImage(mask, dx, dy);
        g.globalAlpha = alpha;
        g.drawImage(tint(c, color), X, Y);
        g.globalAlpha = 1;
      };
      const e = Math.max(0.8, S * 0.02);
      edge(-e * 0.3, -e * 0.8, '#ef951f', 0.75);
      edge(e * 0.3, e, '#fffde8', 0.95);
    });
  };
  const n = text.length;
  if (text === '奔奔王国') {
    // face boxes measured on the reference title, in a 354×110 design frame; later entries overlap earlier ones
    const k = Math.min((w * 0.97) / 354, (h * 0.94) / 110);
    const x0 = (w - 354 * k) / 2;
    const y0 = (h - 110 * k) / 2;
    const boxes = [
      ['王', 192, 13, 73, 75],
      ['奔', 105, 16, 83, 85],
      ['奔', 2, 4.4, 99, 95.6],
      ['国', 268.4, 19, 78.6, 81],
    ];
    for (const [ch, x, y, bw, bh] of boxes) glyph(ch, x0 + x * k, y0 + y * k, bw * k, bh * k);
    return;
  }
  // any other text (or a single glyph): equal cells, face = 66 % of the cell, centred at 53 % of the height
  const cell = w / n;
  const S = Math.min(cell, h) * 0.66;
  for (let i = 0; i < n; i++) {
    const cy = h * 0.53 + (n > 1 ? (i % 2 ? -1 : 1) * h * 0.012 : 0);
    glyph(text[i], cell * (i + 0.5) - S / 2, cy - S / 2, S, S);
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
