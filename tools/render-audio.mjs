// Renders the synthesised soundtrack of the demo timeline to a WAV file (to mux into a recording).
//
//   node tools/render-audio.mjs [--out out/replica.wav] [--from 0] [--to 131.37]
//   ffmpeg -i out/replica.mp4 -i out/replica.wav -c:v copy -c:a aac -shortest out/replica-sound.mp4
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : def;
};
const out = resolve(opt('out', 'out/replica.wav'));
const from = parseFloat(opt('from', '0'));
const to = parseFloat(opt('to', '131.37'));
const RATE = 44100;

const port = 8900 + Math.floor(Math.random() * 40);
const server = spawn('node', ['server.js', String(port)], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 500));
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome-stable',
  headless: 'new',
  args: ['--no-sandbox'],
});
const page = await browser.newPage();
await page.goto(`http://localhost:${port}/tools/blank.html`, { waitUntil: 'load' });
const b64 = await page.evaluate(
  async (a, b, rate) => {
    const { renderOffline } = await import('/src/audio.js');
    const pcm = await renderOffline(a, b, rate);
    const bytes = new Uint8Array(pcm.length * 2);
    const view = new DataView(bytes.buffer);
    for (let i = 0; i < pcm.length; i++) view.setInt16(i * 2, Math.max(-1, Math.min(1, pcm[i])) * 32767, true);
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s);
  },
  from,
  to,
  RATE,
);
await browser.close();
server.kill();

const data = Buffer.from(b64, 'base64');
const head = Buffer.alloc(44);
head.write('RIFF', 0);
head.writeUInt32LE(36 + data.length, 4);
head.write('WAVEfmt ', 8);
head.writeUInt32LE(16, 16);
head.writeUInt16LE(1, 20);
head.writeUInt16LE(1, 22);
head.writeUInt32LE(RATE, 24);
head.writeUInt32LE(RATE * 2, 28);
head.writeUInt16LE(2, 32);
head.writeUInt16LE(16, 34);
head.write('data', 36);
head.writeUInt32LE(data.length, 40);
writeFileSync(out, Buffer.concat([head, data]));
console.log(`wrote ${out} (${(data.length / 2 / RATE).toFixed(2)} s)`);
