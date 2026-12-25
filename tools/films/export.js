// Writes every frame of the films (shapes, places, colours) to files that
// render.py turns into realistic pictures with Blender.
//   node tools/films/export.js <out folder> [film ...]      with the site on BASE
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const [out, ...names] = process.argv.slice(2), BASE = process.env.BASE || 'http://127.0.0.1:8123', FPS = +(process.env.FPS || 24);

function collect(fps) {
  const { scene, film: F } = film, frames = Math.round(film.seconds * fps), geos = [], objs = [], byGeo = new Map(), images = [];
  const b64 = (arr) => { const u = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
  const list = [];
  film.draw(0);
  scene.traverse((o) => { if ((o.isMesh || o.isPoints || o.isPointLight) && o.name !== 'stage' && !o.isSprite) list.push(o); });
  const geo = (g) => { if (!byGeo.has(g)) { byGeo.set(g, geos.length); geos.push({ type: g.type, pos: b64(new Float32Array(g.attributes.position.array)), uv: g.attributes.uv ? b64(new Float32Array(g.attributes.uv.array)) : null, idx: g.index ? b64(new Uint32Array(g.index.array)) : null }); } return byGeo.get(g); };
  const seen = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const last = [];
  for (const o of list) objs.push(o.isPointLight ? { kind: 'light', data: [] } : { kind: o.isInstancedMesh ? 'inst' : o.isPoints ? 'points' : 'mesh', geo: geo(o.geometry), mat: o.material.name || 'body', world: [], show: [], alpha: [], inst: [], col: [], img: [] });
  for (let i = 0; i < frames; i++) {
    film.draw(i / frames); scene.updateMatrixWorld(true);
    list.forEach((o, k) => {
      const d = objs[k], m = Array.from(o.matrixWorld.elements, (x) => +x.toFixed(5));
      if (o.isPointLight) { d.data.push([m[12], m[13], m[14], +o.intensity.toFixed(3)]); return; }
      const w = m.join(); if (w !== last[k]?.w) { d.world.push([i, m]); last[k] = { ...last[k], w }; }
      d.show.push(seen(o) ? 1 : 0);
      if (o.material.transparent) d.alpha.push(+o.material.opacity.toFixed(3));
      if (o.isInstancedMesh) { const s = b64(o.instanceMatrix.array); if (s !== last[k].s) { d.inst.push([i, s]); last[k].s = s; } if (o.instanceColor) d.col.push([i, b64(o.instanceColor.array)]); }
      if (o.isPoints) d.col.push([i, b64(o.geometry.attributes.color.array)]);
      if (o.userData.sign) { const u = o.userData.sign.toDataURL(); let n = images.indexOf(u); if (n < 0) n = images.push(u) - 1; d.img.push(n); }
    });
  }
  return JSON.stringify({ fps, frames, cam: F.cam(0.25), geos, objs, images });
}
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  fs.mkdirSync(out, { recursive: true });
  for (const n of names.length ? names : ['cut', 'weld', 'assemble', 'inspect', 'ship']) {
    const p = await b.newPage(); p.on('pageerror', (e) => { console.error(n, e); process.exitCode = 1; });
    await p.goto(`${BASE}/tools/films/?render&w=64&film=${n}`); await p.waitForFunction(() => window.ready);
    fs.writeFileSync(path.join(out, `${n}.json`), await p.evaluate(collect, FPS)); await p.close(); console.log(n);
  }
  await b.close();
})();
