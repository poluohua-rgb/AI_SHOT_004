// node tools/dbg.mjs "<js expression evaluated in page after seek>" [t]
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
const port = 8950 + Math.floor(Math.random() * 40);
const server = spawn('node', ['server.js', String(port)], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 400));
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome-stable', headless: 'new', args: ['--no-sandbox', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
await page.setViewport({ width: 440, height: 866 });
page.on('pageerror', (e) => console.log('PAGEERROR', e.stack || e));
page.on('console', (m) => console.log('CONSOLE', m.type(), m.text()));
await page.goto(`http://localhost:${port}/?capture=1`, { waitUntil: 'load' });
await page.waitForFunction('window.__ready === true', { timeout: 20000 }).catch(() => console.log('not ready'));
const t = Number(process.argv[3] || 0);
await page.evaluate((tt) => window.__seek(tt), t);
const res = await page.evaluate(process.argv[2]);
console.log(JSON.stringify(res, null, 1));
await browser.close();
server.kill();
