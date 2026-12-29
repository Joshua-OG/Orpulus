// Turns the SVG logos into PNGs, draws the social pictures and prints the guide.
//   python tools/brand/make.py && node tools/brand/export.js       with the site on BASE
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const BASE = process.env.BASE || 'http://127.0.0.1:8123', ROOT = path.join(__dirname, '../..');
(async () => {
  const b = await chromium.launch(), at = (...p) => path.join(ROOT, 'brand', ...p);
  fs.mkdirSync(at('png'), { recursive: true });
  const p = await b.newPage({ viewport: { width: 2100, height: 2100 } });
  for (const f of fs.readdirSync(at('logo'))) {
    const svg = fs.readFileSync(at('logo', f), 'utf8'), [, w, h] = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/).map(Number), W = /app-icon|mark/.test(f) ? 1024 : 2000;
    await p.setContent(`<body style="margin:0"><div style="width:${W}px;height:${Math.round((W * h) / w)}px">${svg.replace('<svg ', '<svg width="100%" height="100%" ')}</div>`);
    await p.locator('div').screenshot({ path: at('png', f.replace('.svg', '.png')), omitBackground: true });
  }
  // The site itself uses these two from img/.
  fs.copyFileSync(at('png', 'orpulus-app-icon.png'), path.join(ROOT, 'img/app-icon.png'));
  fs.copyFileSync(at('png', 'orpulus-mark-light-background.png'), path.join(ROOT, 'img/logo.png'));
  await p.goto(`${BASE}/tools/brand/social.html`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(600);
  for (const id of ['linkedin-banner', 'business-card-front', 'business-card-back', 'profile-dark', 'profile-indigo']) await p.locator(`#${id}`).screenshot({ path: at('social', `${id}.png`) });
  await p.locator('#share').screenshot({ path: path.join(ROOT, 'img/share.jpg'), type: 'jpeg', quality: 88 });
  const g = await b.newPage({ viewport: { width: 1280, height: 900 } }); await g.goto(`${BASE}/brand/`, { waitUntil: 'networkidle' });
  await g.pdf({ path: at('orpulus-brand-guide.pdf'), width: '1280px', height: '900px', printBackground: true });
  await b.close();
  fs.rmSync(at('orpulus-brand-kit.zip'), { force: true });
  fs.cpSync(path.join(ROOT, 'fonts'), at('fonts'), { recursive: true });
  execFileSync('python3', ['-c', "import zipfile,os\nz=zipfile.ZipFile('orpulus-brand-kit.zip','w',zipfile.ZIP_DEFLATED)\nfor d in ('logo','png','social','fonts'):\n  for f in sorted(os.listdir(d)): z.write(d+'/'+f,'orpulus-brand-kit/'+d+'/'+f)\nfor f in ('orpulus-brand-guide.pdf','tokens.css'): z.write(f,'orpulus-brand-kit/'+f)\nz.close()"], { cwd: at() });
  fs.rmSync(at('fonts'), { recursive: true });
  console.log('done');
})();
