// Renders the films in ./films.js to ../../video as looping mp4 files with posters.
//   php -S 127.0.0.1:8123            (in the site's folder)
//   node tools/films/render.js [film ...]     needs playwright and an ffmpeg with x264 (FFMPEG=path)
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const FPS = 24, BASE = process.env.BASE || 'http://127.0.0.1:8123', OUT = path.join(__dirname, '../../video');
const POSTER = { cut: 0.3, weld: 0.45, assemble: 0.62, inspect: 0.8, ship: 0.66 };

async function render(name) {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage();
  p.on('pageerror', (e) => { throw e; });
  await p.goto(`${BASE}/tools/films/?render&film=${name}`);
  await p.waitForFunction(() => window.ready);
  const n = Math.round((await p.evaluate(() => film.seconds)) * FPS);
  const ff = spawn(process.env.FFMPEG || 'ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', FPS, '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '25', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(OUT, `${name}.mp4`)], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((ok, no) => ff.on('close', (c) => (c ? no(new Error(`ffmpeg ${c}`)) : ok())));
  for (let i = 0; i < n; i++) ff.stdin.write(Buffer.from(await p.evaluate((f) => shot(f), i / n), 'base64'));
  ff.stdin.end();
  await done;
  fs.writeFileSync(path.join(OUT, `${name}.jpg`), Buffer.from(await p.evaluate((f) => { film.draw(f); return document.getElementById('c').toDataURL('image/jpeg', 0.8).split(',')[1]; }, POSTER[name]), 'base64'));
  await b.close();
  console.log(name, n, 'frames');
}
fs.mkdirSync(OUT, { recursive: true });
Promise.all((process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(POSTER)).map(render)).catch((e) => { console.error(e); process.exit(1); });
