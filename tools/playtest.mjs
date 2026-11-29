// node tools/playtest.mjs [out.png]  – drives the free-play mode through a scripted lap and prints its state.
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
const port = 8990 + Math.floor(Math.random() * 40);
const server = spawn('node', ['server.js', String(port)], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 400));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome-stable', headless: 'new', args: ['--no-sandbox', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
await page.setViewport({ width: 440, height: 960 });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e.stack || e)));
await page.goto(`http://localhost:${port}/?t=0`, { waitUntil: 'load' });
await page.waitForFunction('window.__ready === true', { timeout: 20000 });
await page.evaluate(() => window.__play(true));
const lap = [
  [-1, 0, 1.3],
  [0, -1, 1.5],
  [1, 0, 1.5],
  [0, 1, 1.5],
  [-1, 0, 0.9],
  [0, -1, 0.7],
  [1, -1, 1.6],
  [0, -1, 1.2],
  [1, 0, 1.6],
  [0, 1, 1.6],
  [-1, 0.2, 2.4],
  [0, 0, 6],
];
let i = 0;
for (const [vx, vz, s] of lap) {
  const st = await page.evaluate((a, b, c) => window.__playApi.drive(a, b, c), vx, vz, s);
  console.log(JSON.stringify(st));
  if (process.argv[2]) await page.screenshot({ path: process.argv[2].replace('.png', `_${i++}.png`) });
}
if (errors.length) console.log('PAGE ERRORS', errors);
await browser.close();
server.kill();
