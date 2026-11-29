// Renders the demo timeline frame by frame (deterministic, independent of machine speed) into an mp4.
//
//   node tools/record.mjs [--out out/replica.mp4] [--from 0] [--to 131.37] [--fps 30] [--clean] [--jobs 3]
//
// Needs Chrome (set CHROME=/path/to/chrome if it is not /usr/bin/google-chrome-stable) and ffmpeg on PATH.
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : def;
};
const out = resolve(opt('out', 'out/replica.mp4'));
const from = parseFloat(opt('from', '0'));
const to = parseFloat(opt('to', '131.37'));
const fps = parseFloat(opt('fps', '30'));
const jobs = parseInt(opt('jobs', '3'), 10);
const clean = args.includes('--clean');
const total = Math.round((to - from) * fps);
const tmp = resolve(dirname(out), `.frames-${process.pid}`);
mkdirSync(tmp, { recursive: true });

const port = 8700 + Math.floor(Math.random() * 200);
const server = spawn('node', ['server.js', String(port)], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 500));
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome-stable',
  headless: 'new',
  args: ['--no-sandbox', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});

const errors = [];
let done = 0;
const started = Date.now();
async function worker(k) {
  const page = await browser.newPage();
  await page.setViewport({ width: 440, height: 960 });
  page.on('pageerror', (e) => errors.push(String(e.stack || e)));
  await page.goto(`http://localhost:${port}/?capture=1${clean ? '&clean=1' : ''}`, { waitUntil: 'load' });
  await page.waitForFunction('window.__ready === true', { timeout: 60000 });
  for (let i = k; i < total; i += jobs) {
    await page.evaluate((t) => window.__seek(t), from + i / fps);
    await page.screenshot({ path: `${tmp}/f${String(i).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 92, optimizeForSpeed: true });
    done++;
    if (done % 100 === 0) console.log(`${done}/${total} frames, ${((Date.now() - started) / 1000).toFixed(0)}s`);
  }
  await page.close();
}
await Promise.all(Array.from({ length: jobs }, (_, k) => worker(k)));
await browser.close();
server.kill();
if (errors.length) console.log('PAGE ERRORS', [...new Set(errors)].slice(0, 5));

await new Promise((res, rej) => {
  const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-framerate', String(fps), '-i', `${tmp}/f%05d.jpg`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-movflags', '+faststart', out], { stdio: 'inherit' });
  ff.on('exit', (c) => (c === 0 ? res() : rej(new Error(`ffmpeg exited ${c}`))));
});
rmSync(tmp, { recursive: true, force: true });
console.log(`wrote ${out} (${total} frames @ ${fps} fps)`);
