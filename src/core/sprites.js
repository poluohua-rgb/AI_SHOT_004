import * as THREE from 'three';
import { clamp, easeOutBack, seg } from './util.js';

const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Twemoji Mozilla",sans-serif';
const CJK_FONT = '"PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans CJK SC","Noto Sans SC","WenQuanYi Micro Hei",sans-serif';

const texCache = new Map();

function canvasTex(key, w, h, draw) {
  let tex = texCache.get(key);
  if (tex) return tex;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const g = cv.getContext('2d');
  draw(g, w, h);
  tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  texCache.set(key, tex);
  return tex;
}
export { canvasTex };

function makeSprite(tex, w, h, anchorY = 0) {
  const mat = new THREE.SpriteMaterial({ map: tex, depthTest: false, depthWrite: false, transparent: true });
  const s = new THREE.Sprite(mat);
  s.center.set(0.5, anchorY);
  s.userData.w = w;
  s.userData.h = h;
  s.scale.set(w, h, 1);
  s.renderOrder = 20;
  /**
   * Time-driven visibility with a pop-in / shrink-out. Call every frame: spr.show(t, tIn, tOut).
   * Optional k scales the sprite. Returns visibility amount 0..1.
   */
  s.show = (t, t0, t1 = 1e9, k = 1) => {
    if (t < t0 || t >= t1) {
      s.visible = false;
      return 0;
    }
    const a = easeOutBack(clamp((t - t0) / 0.22)) * (1 - seg(t, t1 - 0.12, t1));
    s.visible = a > 0.01;
    s.scale.set(w * a * k, h * a * k, 1);
    return a;
  };
  s.setSize = (k) => s.scale.set(w * k, h * k, 1);
  return s;
}

/**
 * White speech bubble with an emoji (or short text) inside; anchored at the tail tip.
 * size = bubble height in world units.
 */
export function bubble(emoji, size = 1.5, o = {}) {
  const tex = canvasTex(`b|${emoji}|${o.round ? 1 : 0}`, 160, 192, (g) => {
    g.lineJoin = 'round';
    const path = () => {
      g.beginPath();
      g.arc(80, 78, 66, Math.PI * 0.62, Math.PI * 2.38);
      g.lineTo(80, 184);
      g.closePath();
    };
    g.shadowColor = 'rgba(0,0,0,0.25)';
    g.shadowBlur = 6;
    g.shadowOffsetY = 3;
    path();
    g.fillStyle = '#fff';
    g.fill();
    g.shadowColor = 'transparent';
    g.lineWidth = 4;
    g.strokeStyle = '#cfd6da';
    path();
    g.stroke();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `${emoji.length > 2 && !/\p{Extended_Pictographic}/u.test(emoji) ? 44 : 84}px ${EMOJI_FONT}`;
    g.fillStyle = '#333';
    g.fillText(emoji, 80, 84);
  });
  return makeSprite(tex, (size * 160) / 192, size, 0);
}

/** Bare emoji with a soft glow behind it (no bubble). */
export function emoji(ch, size = 1.5) {
  const tex = canvasTex(`e|${ch}`, 176, 176, (g) => {
    const gr = g.createRadialGradient(88, 88, 30, 88, 88, 88);
    gr.addColorStop(0, 'rgba(255,255,255,0.55)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 176, 176);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `118px ${EMOJI_FONT}`;
    g.fillText(ch, 88, 94);
  });
  return makeSprite(tex, size, size, 0.5);
}

/** Speech bubble whose content is drawn by a callback (g, cx, cy, r) – for item icons. */
export function iconBubble(key, draw, size = 1.5) {
  const tex = canvasTex(`ib|${key}`, 160, 192, (g) => {
    g.lineJoin = 'round';
    g.beginPath();
    g.arc(80, 78, 66, Math.PI * 0.62, Math.PI * 2.38);
    g.lineTo(80, 184);
    g.closePath();
    g.fillStyle = '#fff';
    g.fill();
    g.lineWidth = 4;
    g.strokeStyle = '#cfd6da';
    g.stroke();
    draw(g, 80, 78, 50);
  });
  return makeSprite(tex, (size * 160) / 192, size, 0);
}

/**
 * Outlined text sprite. o: {color, stroke, size (world height), weight, italic, font: 'cjk'|'num', glow}
 * Anchored at its centre (o.anchorY to change).
 */
export function label(text, o = {}) {
  const color = o.color || '#fff';
  const stroke = o.stroke || '#222';
  const px = 72;
  const font = `${o.italic ? 'italic ' : ''}900 ${px}px ${o.font === 'num' ? '"Arial Black","Helvetica Neue",Arial,' : ''}${CJK_FONT}`;
  const probe = document.createElement('canvas').getContext('2d');
  probe.font = font;
  const tw = Math.ceil(probe.measureText(text).width) + 40;
  const th = 112;
  const tex = canvasTex(`l|${text}|${color}|${stroke}|${o.italic ? 1 : 0}|${o.font || ''}`, tw, th, (g, w, h) => {
    g.font = font;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = 16;
    g.strokeStyle = stroke;
    g.strokeText(text, w / 2, h / 2 + 3);
    if (o.stroke2) {
      g.lineWidth = 7;
      g.strokeStyle = o.stroke2;
      g.strokeText(text, w / 2, h / 2);
    }
    g.fillStyle = color;
    g.fillText(text, w / 2, h / 2);
  });
  const hgt = o.size || 0.7;
  return makeSprite(tex, (hgt * tw) / th, hgt, o.anchorY ?? 0.5);
}

/** 救命!-style shout: bold red text, white edge, with red shout ticks underneath. */
export function shout(text = '救命!', size = 1.1) {
  const tex = canvasTex(`sh|${text}`, 300, 200, (g) => {
    g.save();
    g.translate(150, 78);
    g.rotate(-0.06);
    g.font = `900 78px ${CJK_FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = 20;
    g.strokeStyle = '#5a0500';
    g.strokeText(text, 0, 3);
    g.lineWidth = 9;
    g.strokeStyle = '#fff3e6';
    g.strokeText(text, 0, 0);
    g.fillStyle = '#e8190f';
    g.fillText(text, 0, 0);
    g.restore();
    g.fillStyle = '#e3160c';
    g.strokeStyle = '#5a0500';
    g.lineWidth = 3;
    const tick = (x, y, a, len, wd) => {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.beginPath();
      g.moveTo(-wd, 0);
      g.lineTo(wd, 0);
      g.lineTo(0, len);
      g.closePath();
      g.fill();
      g.stroke();
      g.restore();
    };
    tick(98, 132, 0.75, 52, 9);
    tick(150, 138, 0, 46, 8);
    tick(202, 132, -0.75, 52, 9);
  });
  return makeSprite(tex, size * 1.5, size, 0);
}

/** Red spiky alert burst with white !! (enemy / danger). */
export function bang(text = '!!', size = 1.5) {
  const tex = canvasTex(`bang|${text}`, 200, 200, (g) => {
    g.translate(100, 100);
    g.rotate(0.12);
    g.beginPath();
    const n = 9;
    for (let i = 0; i < n * 2; i++) {
      const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 ? 52 : 92 - (i % 4 === 0 ? 10 : 0);
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.closePath();
    g.fillStyle = '#ee2a24';
    g.strokeStyle = '#8c0d0a';
    g.lineWidth = 5;
    g.lineJoin = 'round';
    g.fill();
    g.stroke();
    g.fillStyle = '#fff';
    const mark = (x) => {
      g.beginPath();
      g.moveTo(x - 11, -44);
      g.lineTo(x + 11, -44);
      g.lineTo(x + 6, 14);
      g.lineTo(x - 6, 14);
      g.closePath();
      g.fill();
      g.beginPath();
      g.arc(x, 34, 10, 0, Math.PI * 2);
      g.fill();
    };
    if (text === '!!') {
      mark(-17);
      mark(17);
    } else mark(0);
  });
  return makeSprite(tex, size, size, 0.5);
}

/** Plain "?" / "!" floating mark (yellow question, red exclamation). */
export function mark(ch = '?', color = '#ffb81c', size = 1.2) {
  const tex = canvasTex(`mk|${ch}|${color}`, 128, 160, (g) => {
    g.font = `900 140px "Arial Black",Arial,sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = 18;
    g.strokeStyle = '#5a3200';
    g.strokeText(ch, 64, 84);
    g.fillStyle = color;
    g.fillText(ch, 64, 84);
  });
  return makeSprite(tex, size * 0.8, size, 0);
}

/** Soft round glow / spark / ring textures for FX. kind: 'glow' | 'spark' | 'ring' | 'puff' | 'beam' */
export function fxTex(kind) {
  return canvasTex(`fx|${kind}`, 128, 128, (g) => {
    if (kind === 'glow' || kind === 'puff') {
      const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, 'rgba(255,255,255,1)');
      gr.addColorStop(kind === 'puff' ? 0.55 : 0.25, kind === 'puff' ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.55)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, 128, 128);
    } else if (kind === 'ring') {
      g.strokeStyle = '#fff';
      g.lineWidth = 7;
      g.beginPath();
      g.arc(64, 64, 54, 0, Math.PI * 2);
      g.stroke();
    } else if (kind === 'beam') {
      const gr = g.createLinearGradient(0, 0, 128, 0);
      gr.addColorStop(0, 'rgba(255,255,255,0)');
      gr.addColorStop(0.5, 'rgba(255,255,255,1)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, 128, 128);
      const gv = g.createLinearGradient(0, 0, 0, 128);
      gv.addColorStop(0, 'rgba(0,0,0,1)');
      gv.addColorStop(0.5, 'rgba(0,0,0,0.15)');
      gv.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalCompositeOperation = 'destination-out';
      g.fillStyle = gv;
      g.fillRect(0, 0, 128, 128);
    } else {
      // 4+4 point spark
      g.translate(64, 64);
      g.fillStyle = '#fff';
      for (let k = 0; k < 2; k++) {
        g.rotate(k ? Math.PI / 4 : 0);
        const r = k ? 34 : 62;
        g.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const rr = i % 2 ? 7 : r;
          g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        g.closePath();
        g.fill();
      }
    }
  });
}

/** Camera-facing FX sprite (additive by default). */
export function fxSprite(kind, color = 0xffffff, o = {}) {
  const mat = new THREE.SpriteMaterial({
    map: fxTex(kind),
    color,
    depthTest: o.depthTest ?? false,
    depthWrite: false,
    transparent: true,
    blending: o.normal ? THREE.NormalBlending : THREE.AdditiveBlending,
  });
  const s = new THREE.Sprite(mat);
  s.renderOrder = o.order ?? 15;
  s.visible = false;
  return s;
}

const PAD_ICONS = {
  tower(g) {
    g.lineWidth = 9;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(-34, 44);
    g.lineTo(-22, -6);
    g.lineTo(22, -6);
    g.lineTo(34, 44);
    g.moveTo(-28, 20);
    g.lineTo(28, 20);
    g.moveTo(-30, -8);
    g.lineTo(30, -8);
    g.moveTo(-40, -30);
    g.quadraticCurveTo(0, -62, 40, -30);
    g.moveTo(0, -52);
    g.lineTo(0, -8);
    g.moveTo(-40, -30);
    g.lineTo(0, -14);
    g.lineTo(40, -30);
    g.stroke();
  },
  swords(g) {
    g.lineWidth = 12;
    g.lineCap = 'round';
    for (const s of [-1, 1]) {
      g.save();
      g.scale(s, 1);
      g.rotate(Math.PI / 4);
      g.beginPath();
      g.moveTo(0, -56);
      g.lineTo(0, 34);
      g.moveTo(-17, 22);
      g.lineTo(17, 22);
      g.moveTo(0, 34);
      g.lineTo(0, 50);
      g.stroke();
      g.restore();
    }
  },
  house(g) {
    g.lineWidth = 9;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-46, -6);
    g.lineTo(0, -46);
    g.lineTo(46, -6);
    g.moveTo(-32, -14);
    g.lineTo(-32, 40);
    g.lineTo(32, 40);
    g.lineTo(32, -14);
    g.moveTo(-9, 40);
    g.lineTo(-9, 12);
    g.lineTo(9, 12);
    g.lineTo(9, 40);
    g.stroke();
  },
  pen(g) {
    g.lineWidth = 9;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.beginPath();
    for (const x of [-38, -13, 13, 38]) {
      g.moveTo(x, -34);
      g.lineTo(x, 40);
    }
    g.moveTo(-48, -12);
    g.lineTo(48, -12);
    g.moveTo(-48, 20);
    g.lineTo(48, 20);
    g.stroke();
  },
  none() {},
};

const COST_ICONS = {
  coin(g, x, y, r) {
    g.fillStyle = '#b57b0d';
    g.beginPath();
    g.arc(x, y + 2, r, 0, 7);
    g.fill();
    g.fillStyle = '#f7c52b';
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
    g.fillStyle = '#b06a08';
    g.beginPath();
    g.moveTo(x - r * 0.55, y + r * 0.4);
    g.lineTo(x - r * 0.62, y - r * 0.35);
    g.lineTo(x - r * 0.25, y - r * 0.02);
    g.lineTo(x, y - r * 0.5);
    g.lineTo(x + r * 0.25, y - r * 0.02);
    g.lineTo(x + r * 0.62, y - r * 0.35);
    g.lineTo(x + r * 0.55, y + r * 0.4);
    g.closePath();
    g.fill();
  },
  meat(g, x, y, r) {
    g.fillStyle = '#f3c7be';
    g.beginPath();
    g.ellipse(x, y, r * 1.15, r * 0.85, -0.4, 0, 7);
    g.fill();
    g.fillStyle = '#d9534f';
    g.beginPath();
    g.ellipse(x, y, r * 0.85, r * 0.58, -0.4, 0, 7);
    g.fill();
  },
  wood(g, x, y, r) {
    g.save();
    g.translate(x, y);
    g.rotate(-0.5);
    g.fillStyle = '#7a4a26';
    g.fillRect(-r * 1.2, -r * 0.5, r * 2.2, r);
    g.fillStyle = '#e2b888';
    g.beginPath();
    g.ellipse(r, 0, r * 0.38, r * 0.5, 0, 0, 7);
    g.fill();
    g.restore();
  },
};

/**
 * Ground build-pad texture: dark slab, white dashed frame with rounded corner brackets, white icon, cost.
 * kind: 'tower' | 'swords' | 'house' | 'pen' | 'none';  cost: number|null;  fill: css colour of the slab;
 * currency: 'coin' | 'meat' | 'wood'.
 */
export function padTex(kind, cost, fill = 'rgba(52,52,58,0.88)', currency = 'coin') {
  return canvasTex(`pad|${kind}|${cost}|${fill}|${currency}`, 256, 256, (g) => {
    g.fillStyle = fill;
    g.fillRect(22, 22, 212, 212);
    g.strokeStyle = '#fff';
    g.lineWidth = 9;
    g.lineCap = 'butt';
    // dashed edges
    g.setLineDash([24, 17]);
    for (const [x0, y0, x1, y1] of [
      [58, 14, 198, 14],
      [58, 242, 198, 242],
      [14, 58, 14, 198],
      [242, 58, 242, 198],
    ]) {
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.stroke();
    }
    g.setLineDash([]);
    g.lineCap = 'round';
    for (const [cx, cy, a] of [
      [38, 38, Math.PI],
      [218, 38, -Math.PI / 2],
      [218, 218, 0],
      [38, 218, Math.PI / 2],
    ]) {
      g.beginPath();
      g.arc(cx, cy, 24, a, a + Math.PI / 2);
      g.stroke();
    }
    g.save();
    g.translate(128, cost == null ? 128 : 100);
    g.strokeStyle = '#fff';
    g.fillStyle = '#fff';
    (PAD_ICONS[kind] || PAD_ICONS.none)(g);
    g.restore();
    if (cost != null) {
      const txt = String(cost);
      g.font = '900 54px "Arial Black",Arial,sans-serif';
      g.textBaseline = 'middle';
      const tw = g.measureText(txt).width;
      const total = 44 + 8 + tw;
      const x0 = 128 - total / 2;
      (COST_ICONS[currency] || COST_ICONS.coin)(g, x0 + 22, 192, 21);
      g.textAlign = 'left';
      g.lineJoin = 'round';
      g.lineWidth = 8;
      g.strokeStyle = 'rgba(20,20,24,0.9)';
      g.strokeText(txt, x0 + 52, 195);
      g.fillStyle = '#fff';
      g.fillText(txt, x0 + 52, 195);
    }
  });
}
