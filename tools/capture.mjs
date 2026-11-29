// Renders the replica at exact timeline times in headless Chrome and (optionally) puts each frame next to
// the same instant of the reference video.
//
//   node tools/capture.mjs 1 2.5 10            → out/shot_1.00.png …
//   node tools/capture.mjs --ref video.mp4 --sheet out/a.png 1 2 3   → [ref|ours] pairs tiled into one sheet
//   node tools/capture.mjs --range 0:15:1 --ref video.mp4 --sheet out/a.png
//   options: --scale 2 (device scale), --clean (hide feed chrome), --url http://localhost:8000/, --width 264 (sheet cell width)
import puppeteer from 'puppeteer-core';
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, existsSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = { q: '', scale: 1, url: null, ref: null, sheet: null, clean: false, width: 264, out: join(root, 'out'), per: 4 };
const times = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--scale') opt.scale = Number(args[++i]);
  else if (a === '--url') opt.url = args[++i];
  else if (a === '--ref') opt.ref = args[++i];
  else if (a === '--sheet') opt.sheet = args[++i];
  else if (a === '--clean') opt.clean = true;
  else if (a === '--q') opt.q = '&' + args[++i];
  else if (a === '--width') opt.width = Number(args[++i]);
  else if (a === '--per') opt.per = Number(args[++i]);
  else if (a === '--out') opt.out = args[++i];
  else if (a === '--range') {
    const [s, e, st] = args[++i].split(':').map(Number);
    for (let t = s; t <= e + 1e-6; t += st) times.push(Math.round(t * 1000) / 1000);
  } else times.push(Number(a));
}
mkdirSync(opt.out, { recursive: true });

export async function launch() {
  return puppeteer.launch({
    executablePath: process.env.CHROME || '/usr/bin/google-chrome-stable',
    headless: 'new',
    args: ['--no-sandbox', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--hide-scrollbars', '--mute-audio'],
  });
}

let server = null;
let url = opt.url;
if (!url) {
  const port = 8100 + Math.floor(Math.random() * 800);
  server = spawn('node', [join(root, 'server.js'), String(port)], { stdio: 'ignore' });
  url = `http://localhost:${port}/`;
  await new Promise((r) => setTimeout(r, 400));
}

const browser = await launch();
const page = await browser.newPage();
await page.setViewport({ width: 440, height: 866, deviceScaleFactor: opt.scale });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e.stack || e)));
page.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text());
});
await page.goto(`${url}?capture=1${opt.clean ? '&clean=1' : ''}${opt.q}`, { waitUntil: 'load' });
try {
  await page.waitForFunction('window.__ready === true', { timeout: 20000 });
} catch (e) {
  console.error('page never became ready');
}
await page.evaluate(() => document.fonts.ready);

const pairs = [];
for (const t of times) {
  await page.evaluate((tt) => window.__seek(tt), t);
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const file = join(opt.out, `shot_${t.toFixed(2)}.png`);
  await page.screenshot({ path: file });
  if (opt.ref) {
    const ref = join(opt.out, `ref_${t.toFixed(2)}.png`);
    if (!existsSync(ref)) execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-ss', String(t), '-i', opt.ref, '-frames:v', '1', '-update', '1', '-vf', 'crop=440:866:0:0', ref]);
    pairs.push([t, ref, file]);
  }
}
if (errors.length) console.error('PAGE ERRORS:\n' + [...new Set(errors)].slice(0, 12).join('\n'));
await browser.close();
if (server) server.kill();

if (opt.sheet && pairs.length) {
  const w = opt.width;
  const h = Math.round((w * 866) / 440);
  const rows = [];
  for (let i = 0; i < pairs.length; i += opt.per) rows.push(pairs.slice(i, i + opt.per));
  const tmp = [];
  rows.forEach((row, ri) => {
    const inputs = [];
    const filt = [];
    row.forEach(([t, ref, mine], k) => {
      inputs.push('-i', ref, '-i', mine);
      filt.push(`[${k * 2}:v]scale=${w}:${h},drawtext=text='REF ${t.toFixed(2)}':x=4:y=4:fontsize=13:fontcolor=yellow:box=1:boxcolor=black@0.7[a${k}]`);
      filt.push(`[${k * 2 + 1}:v]scale=${w}:${h},drawtext=text='OURS':x=4:y=4:fontsize=13:fontcolor=lime:box=1:boxcolor=black@0.7,pad=${w + 6}:${h}:0:0:white[b${k}]`);
    });
    const order = row.map((_, k) => `[a${k}][b${k}]`).join('');
    filt.push(`${order}hstack=inputs=${row.length * 2}[o]`);
    const f = join(opt.out, `_row${ri}.png`);
    execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...inputs, '-filter_complex', filt.join(';'), '-map', '[o]', f]);
    tmp.push(f);
  });
  if (tmp.length === 1) execFileSync('cp', [tmp[0], opt.sheet]);
  else {
    // pad rows to equal width then vstack
    const inputs = tmp.flatMap((f) => ['-i', f]);
    const maxW = (w * 2 + 6) * opt.per;
    const filt = tmp.map((_, i) => `[${i}:v]pad=${maxW}:${h + 4}:0:0:black[r${i}]`).join(';') + ';' + tmp.map((_, i) => `[r${i}]`).join('') + `vstack=inputs=${tmp.length}[o]`;
    execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...inputs, '-filter_complex', filt, '-map', '[o]', opt.sheet]);
  }
  for (const f of tmp) rmSync(f);
  console.log('sheet:', opt.sheet);
}
console.log('done', times.length, 'frames');
