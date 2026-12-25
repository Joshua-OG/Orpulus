// The five films on the site, as 3D scenes. Each returns { seconds, cam(f), draw(f) }
// where f runs from 0 to 1 and 1 looks the same as 0, so the videos loop.
import * as T from '../../js/vendor/three.min.js';
import { studio, materials, box, tube, valveBody, buildMark, buildLine, buildGantry, buildRobot, buildStore, buildControl, buildMore } from '../../js/scene.js';

const { lerp, clamp, smoothstep } = T.MathUtils;
const ease = (x) => smoothstep(x, 0, 1);
const span = (f, a, b) => ease((f - a) / (b - a));
const TAU = Math.PI * 2;
const rnd = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const at = (g, x, y, z) => { g.position.set(x, y, z); return g; };
const group = (...kids) => { const g = new T.Group(); if (kids.length) g.add(...kids); return g; };

// Many small things thrown from a point: chips, sparks, coolant.
function spray(n, geo, mat, life, seconds) {
  const im = new T.InstancedMesh(geo, mat, n); im.frustumCulled = false;
  const M = new T.Matrix4(), p = new T.Vector3(), q = new T.Quaternion(), e = new T.Euler(), s = new T.Vector3();
  const per = Math.round(seconds / life);
  const dir = new T.Vector3(), X1 = new T.Vector3(1, 0, 0);
  return { im, draw(f, from, throwOf, on, size = 1, flat = 0.02, streak = 0) {
    for (let i = 0; i < n; i++) {
      const c = f * per + i / n, u = c - Math.floor(c), born = f - (u * life) / seconds, k = Math.floor(c) * n + i;
      if (!on(born)) { M.makeScale(0, 0, 0); im.setMatrixAt(i, M); continue; }
      const a = from(born, k), v = throwOf(k), t = u * life;
      p.set(a.x + v.x * t, Math.max(flat, a.y + v.y * t - 4.9 * t * t), a.z + v.z * t);
      q.setFromEuler(e.set(k * 1.7 + t * 14, k * 0.9 + t * 9, 0));
      s.setScalar(size * (1 - u * 0.7));
      if (streak) { dir.set(v.x, v.y - 9.8 * t, v.z); s.x *= 1 + dir.length() * streak; q.setFromUnitVectors(X1, dir.normalize()); }
      im.setMatrixAt(i, M.compose(p, q, s));
    }
    im.instanceMatrix.needsUpdate = true;
  } };
}

function arm(mat, L1 = 1.55, L2 = 1.6, SH = 1.35) {
  const g = group(tube(0.52, 0.16, mat.dark, 0, 0.08, 0, 40), tube(0.4, 0.62, mat.paint, 0, 0.46, 0, 40, 0.34));
  const yaw = group(tube(0.36, 0.3, mat.dark, 0, 0.9, 0, 40), box(0.5, 0.62, 0.46, mat.paint, 0, 1.24, 0)); g.add(yaw);
  const joint = (r, w) => { const c = tube(r, w, mat.dark, 0, 0, 0, 36); c.rotation.z = Math.PI / 2; return c; };
  const a1 = at(group(joint(0.27, 0.66), box(0.3, 0.32, L1, mat.paint, 0, 0, L1 / 2)), 0, SH, 0); yaw.add(a1);
  const a2 = at(group(joint(0.22, 0.56), box(0.23, 0.24, L2, mat.paint, 0, 0, L2 / 2)), 0, 0, L1); a1.add(a2);
  const wrist = at(group(joint(0.15, 0.4)), 0, 0, L2); a2.add(wrist);
  const bolts = (parent, n, rad, y, size) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU; parent.add(tube(size, size * 0.8, mat.steel, Math.cos(a) * rad, y, Math.sin(a) * rad, 6)); } };
  bolts(g, 8, 0.46, 0.17, 0.028);
  for (const [at2, r, w] of [[a1, 0.2, 0.72], [a2, 0.16, 0.62], [wrist, 0.1, 0.44]]) { const cap = tube(r, w, mat.brushed, 0, 0, 0, 36); cap.rotation.z = Math.PI / 2; at2.add(cap); }
  const hose = (parent, len, x, y) => { const h = tube(0.035, len, mat.rubber, x, y, len / 2 + 0.05, 14); h.rotation.x = Math.PI / 2; parent.add(h); for (const z of [0.3, 0.7]) parent.add(box(0.06, 0.09, 0.05, mat.brushed, x, y - 0.01, len * z + 0.05)); };
  hose(a1, L1 * 0.86, 0.19, 0.12); hose(a2, L2 * 0.84, 0.155, 0.1);
  a1.add(tube(0.17, 0.34, mat.dark, -0.3, 0, 0, 28)); a2.add(tube(0.14, 0.42, mat.dark, 0, 0.16, 0.12, 28));
  return { g, wrist, pose(p) {
    const dx = p.x - g.position.x, dz = p.z - g.position.z, r = Math.hypot(dx, dz), h = p.y - SH - g.position.y;
    const d = Math.min(Math.hypot(r, h), L1 + L2 - 0.01);
    const u = Math.atan2(h, r) + Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)), v = Math.PI - Math.acos((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2));
    yaw.rotation.y = Math.atan2(dx, dz); a1.rotation.x = -u; a2.rotation.x = v; wrist.rotation.x = u - v;
  } };
}

function glow(color, size) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, '#fff'); g.addColorStop(0.18, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), blending: T.AdditiveBlending, depthWrite: false }));
  s.scale.setScalar(size); return s;
}

function sign(w, h, paint) {
  const c = document.createElement('canvas'); c.width = 768; c.height = Math.round((768 * h) / w);
  const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8;
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ name: 'sign', map: tx, toneMapped: false, fog: false, transparent: true }));
  m.userData.sign = c;
  let last; m.show = (state) => { if (state === last) return; last = state; const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); paint(x, c.width, c.height, state); tx.needsUpdate = true; };
  return m;
}
const HEAD = '"Space Grotesk",sans-serif';
const rollers = (g, mat, n, step, axis, y, len, from) => { for (let i = 0; i < n; i++) { const r = tube(0.09, len, mat.brushed, 0, y, 0, 18); axis === 'x' ? (r.rotation.x = Math.PI / 2, r.position.x = from + i * step) : (r.rotation.z = Math.PI / 2, r.position.z = from + i * step); g.add(r); } };

/* ── 1. Cutting: a face mill skims a block ──────────────────── */
function cut(scene, mat) {
  const seconds = 6, W = 2.6, TOP = 1.75;
  const raw = new T.MeshStandardMaterial({ name: 'raw', color: 0x4a4038, metalness: 0.5, roughness: 0.85 });
  const metal = new T.MeshStandardMaterial({ name: 'alu', color: 0xb4bfcd, metalness: 0.45, roughness: 0.34 });
  const block = () => {
    const g = group(box(3.5, 0.3, 2.3, mat.dark, 0, 0.75, 0), box(W, 0.85, 1.5, metal, 0, TOP - 0.425, 0));
    for (const x of [-1.55, 1.55]) { g.add(box(0.34, 0.6, 1.0, mat.paint, x, 1.15, 0), box(0.1, 0.46, 1.1, mat.steel, x * 0.87, 1.13, 0)); for (const z of [-0.3, 0.3]) g.add(tube(0.075, 0.05, mat.dark, x, 1.47, z, 6)); }
    for (const x of [-0.85, 0, 0.85]) for (const z of [-0.42, 0.42]) if (x || z > 0) g.add(tube(x ? 0.1 : 0.24, 0.012, mat.body, x, TOP + 0.002, x ? z : 0, 32));
    const skin = box(1, 0.12, 1.52, raw, 0, TOP + 0.06, 0); g.add(skin); g.skin = skin;
    return g;
  };
  // Inside of the machine: ribbed way covers, T-slots, splash guard, tool magazine.
  for (let i = 0; i < 26; i++) for (const s of [-1, 1]) scene.add(box(0.36, 0.05, 2.7, mat.brushed, s * (4.2 + i * 0.34), 0.63 + (i % 2) * 0.012, 0));
  for (const z of [-0.95, -0.5, 0.95, 1.3]) scene.add(box(9, 0.012, 0.07, mat.rubber, 0, 0.606, z));
  scene.add(box(26, 5.4, 0.12, mat.white, 0, 3.0, -4.1)); for (let x = -12; x <= 12; x += 1.5) scene.add(box(0.05, 5.4, 0.05, mat.brushed, x, 3.0, -4.02));
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, t = group(tube(0.09, 0.34, mat.steel, 0, 0, 0, 20), tube(0.13, 0.08, mat.dark, 0, 0.18, 0, 24), tube(0.05, 0.3, mat.brushed, 0, -0.3, 0, 14)); t.position.set(-3.9 + Math.cos(a) * 0.95, 3.0 + Math.sin(a) * 0.95, -3.4); scene.add(t); }
  const mag = tube(0.72, 0.16, mat.dark, -3.9, 3.0, -3.6, 48); mag.rotation.x = Math.PI / 2; scene.add(mag);
  const now = block(), next = block(); scene.add(now, next, box(26, 0.6, 2.9, mat.body, 0, 0.3, 0), box(26, 0.022, 0.03, mat.indigo, 0, 0.5, 1.46));
  const head = group(box(1.5, 2.2, 1.4, mat.white, 0, 2.55, -0.1), tube(0.42, 0.6, mat.dark, 0, 1.2, 0, 40), box(1.52, 0.06, 1.42, mat.indigo, 0, 1.5, -0.1));
  const tool = group(tube(0.3, 0.5, mat.brushed, 0, 0.72, 0, 32), tube(0.86, 0.28, mat.steel, 0, 0.3, 0, 48, 0.62));
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, b = box(0.2, 0.24, 0.1, i % 2 ? mat.dark : mat.paint, Math.cos(a) * 0.84, 0.13, Math.sin(a) * 0.84); b.rotation.y = -a; tool.add(b); }
  head.add(tool); scene.add(head, box(1.8, 6, 1.6, mat.body, 0, 4, -2.6));
  for (const s of [-1, 1]) { const n = tube(0.05, 0.9, mat.paint, s * 0.95, 0.75, 0.5, 14); n.rotation.z = s * 0.5; head.add(n); }
  const chips = spray(190, new T.BoxGeometry(0.1, 0.018, 0.045), new T.MeshStandardMaterial({ name: 'chips', color: 0xffd9a0, metalness: 0.9, roughness: 0.25, emissive: 0xff8a3c, emissiveIntensity: 0.35 }), 0.8, seconds);
  const wet = spray(260, new T.SphereGeometry(0.026, 6, 5), new T.MeshBasicMaterial({ name: 'wet', color: 0xa9c8ff, transparent: true, opacity: 0.55 }), 0.5, seconds);
  scene.add(chips.im, wet.im);
  const X = (f) => lerp(2.75, -2.75, clamp((f - 0.02) / 0.62, 0, 1)), busy = (f) => f > 0.02 && f < 0.64, inCut = (f) => busy(f) && Math.abs(X(f)) < 1.95;
  const v = new T.Vector3(), o = new T.Vector3();
  return { seconds, cam: (f) => [3.9 + Math.sin(f * TAU) * 0.7, 3.5, 5.6, -0.1, 1.75, 0],
    draw(f) {
      const x = f < 0.66 ? X(f) : lerp(-2.75, 2.75, span(f, 0.7, 0.92)), up = span(f, 0.64, 0.71) * (1 - span(f, 0.93, 1));
      head.position.set(x, TOP - 0.01 + up * 0.8, 0); tool.rotation.y = f * TAU * 40;
      const cutTo = clamp(x + 0.1, -W / 2 - 0.01, W / 2 + 0.01), left = f < 0.66 ? cutTo + W / 2 + 0.01 : 0;
      now.skin.visible = left > 0.015; now.skin.scale.x = left; now.skin.position.x = -W / 2 - 0.01 + left / 2;
      next.skin.scale.x = W + 0.02;
      const s = span(f, 0.72, 0.95); now.position.x = -8 * s; next.position.x = 8 - 8 * s;
      chips.draw(f, (b, k) => { const a = rnd(k) * TAU; return o.set(X(b) + Math.cos(a) * 0.85, TOP + 0.08, Math.sin(a) * 0.7); }, (k) => v.set((rnd(k + 5) - 0.2) * 3.4, 1.2 + rnd(k + 9) * 2.6, (rnd(k + 3) - 0.35) * 4), inCut, 1, 0.62, 0);
      wet.draw(f, (b, k) => o.set(X(b) + (k % 2 ? -0.95 : 0.95), TOP + 0.62, 0.5), (k) => v.set((k % 2 ? 1 : -1) * (1.2 + rnd(k) * 0.7), -0.8, -0.5 + rnd(k + 2) * 0.6), busy, 1, TOP + 0.02);
    } };
}

/* ── 2. Joining: two robots weld a frame ────────────────────── */
function weld(scene, mat) {
  const seconds = 6.5, Y = 1.32, N = 44, SX = 0.85;
  const table = group(tube(1.1, 0.7, mat.dark, 0, 0.35, 0, 48), box(4.4, 0.16, 4.6, mat.body, 0, 0.8, 0), box(4.6, 1.7, 0.1, mat.dark, 0, 1.7, 0), box(4.6, 0.05, 0.12, mat.indigo, 0, 2.57, 0)); scene.add(table);
  const bead = new T.SphereGeometry(0.062, 10, 8), M = new T.Matrix4(), c = new T.Color(), hot = new T.Color(0xfff0c0), warm = new T.Color(0xff6a1a), cold = new T.Color(0x59616e), gone = new T.Matrix4().makeScale(0, 0, 0);
  const frames = [1, -1].map((side) => {
    const g = group(); g.position.set(0, Y - 0.1, side * 1.3);
    for (const z of [-0.8, 0.8]) g.add(box(3.3, 0.22, 0.22, mat.brushed, 0, 0, z)); for (const x of [-1.54, -SX, SX, 1.54]) g.add(box(0.22, 0.2, 1.4, mat.steel, x, 0, 0));
    for (const x of [-1.2, 1.2]) for (const z of [-0.8, 0.8]) g.add(box(0.2, 0.34, 0.2, mat.yellow, x, -0.24, z), box(0.1, 0.3, 0.09, mat.dark, x, 0.06, z * 1.2), box(0.1, 0.06, 0.34, mat.brushed, x, 0.16, z * 1.08), tube(0.03, 0.2, mat.steel, x, 0.25, z * 1.2, 12));
    for (let x = -2; x <= 2; x += 0.5) for (const z of [-0.45, 0, 0.45]) g.add(tube(0.035, 0.012, mat.rubber, x, -0.41, z, 14));
    const b = new T.InstancedMesh(bead, new T.MeshBasicMaterial({ name: 'bead', color: 0xffffff }), N * 2); b.frustumCulled = false; g.add(b); g.b = b; table.add(g); return g;
  });
  const robots = [-1, 1].map((s) => { const a = arm(mat); a.g.position.set(s * 3.3, 0, 1.1); a.wrist.add(tube(0.09, 0.3, mat.dark, 0, -0.2, 0, 16), tube(0.05, 0.34, mat.brushed, 0, -0.46, 0, 14, 0.09)); scene.add(a.g); return a; });
  const flash = [0, 1].map(() => { const g = glow('#9db8ff', 1.7); scene.add(g); return g; }), lights = [0, 1].map(() => { const l = new T.PointLight(0xbcd0ff, 0, 9, 1.6); scene.add(l); return l; });
  const sparks = spray(420, new T.BoxGeometry(0.05, 0.0075, 0.0075), new T.MeshBasicMaterial({ name: 'sparks', color: new T.Color(0xffb54a).multiplyScalar(2.4), blending: T.AdditiveBlending, toneMapped: false }), 0.8, seconds); scene.add(sparks.im);
  const on = (f) => f > 0.07 && f < 0.7, path = (f) => clamp((f - 0.07) / 0.63, 0, 1);
  // Seam: along the member, from the back tube to the front tube.
  const seam = (s, u, o) => o.set(s * SX + s * 0.13, Y + 0.02, 1.3 + lerp(-0.72, 0.72, u));
  const o = new T.Vector3(), v = new T.Vector3(), t = new T.Vector3();
  const paint = (g, f, done) => { for (let i = 0; i < N * 2; i++) { const s = i < N ? -1 : 1, u = (i % N) / (N - 1), age = done ? 9 : (path(f) - u) * 0.63 * seconds + (f > 0.7 ? (f - 0.7) * seconds : 0); if (age < 0 || (!done && f <= 0.07)) { g.b.setMatrixAt(i, gone); continue; }
    M.makeTranslation(s * SX + s * 0.13, 0.1, lerp(-0.72, 0.72, u)); g.b.setMatrixAt(i, M); c.copy(hot).lerp(warm, clamp(age / 0.35, 0, 1)).lerp(cold, clamp((age - 0.3) / 1.3, 0, 1)); g.b.setColorAt(i, c); } g.b.instanceMatrix.needsUpdate = true; if (g.b.instanceColor) g.b.instanceColor.needsUpdate = true; };
  return { seconds, cam: (f) => [2.0 + Math.sin(f * TAU) * 0.8, 3.7, 8.2, 0, 1.45, 0.6],
    draw(f) {
      table.rotation.y = Math.PI * span(f, 0.77, 0.95);
      paint(frames[0], f, false); paint(frames[1], f, f < 0.4); if (f >= 0.4) for (let i = 0; i < N * 2; i++) frames[1].b.setMatrixAt(i, gone);
      const away = span(f, 0.7, 0.78) * (1 - span(f, 0.94, 1)), back = span(f, 0.78, 0.92);
      robots.forEach((r, i) => {
        const s = i ? 1 : -1; seam(s, f < 0.78 ? path(f) : lerp(1, 0, back), t); t.y += 0.73 + away * 0.75; t.x += s * away * 0.7; r.pose(t);
        const lit = on(f), k = lit ? 0.65 + 0.35 * rnd(Math.floor(f * 192) + i * 77) : 0; seam(s, path(f), t);
        flash[i].visible = lit; flash[i].position.copy(t).setY(t.y + 0.06); flash[i].scale.setScalar(1.3 + k * 1.1); lights[i].position.copy(t).setY(t.y + 0.4); lights[i].intensity = k * 10;
      });
      sparks.draw(f, (b, k) => seam(k % 2 ? 1 : -1, path(b), o), (k) => v.set((rnd(k) - 0.5) * 3.4, 0.8 + rnd(k + 4) * 3, (rnd(k + 8) - 0.35) * 3.6), on, 1, 0.9, 1.1);
    } };
}

/* ── 3. Assembly: a cover and four checked bolts ────────────── */
function assemble(scene, mat) {
  const seconds = 7.5, S = 1.7, P = 6, TOP = 1.02 + 0.65 * S, R0 = 0.44;
  const geo = valveBody(), unit = () => {
    const g = group(box(1.9, 0.12, 1.9, mat.body, 0, 0.96, 0)); const m = new T.Mesh(geo, mat.steel); m.scale.setScalar(S); m.position.y = 1.02; m.castShadow = m.receiveShadow = true; g.add(m);
    const cover = group(tube(0.66, 0.16, mat.paint, 0, 0.08, 0, 64), tube(0.24, 0.12, mat.white, 0, 0.21, 0, 48)); g.add(cover); g.cover = cover;
    g.bolts = [0, 1, 2, 3].map((i) => { const a = (i / 4) * TAU + Math.PI / 4, b = group(tube(0.095, 0.1, mat.steel, 0, 0.05, 0, 6), tube(0.13, 0.025, mat.brushed, 0, 0.012, 0, 28)), ring = new T.Mesh(new T.TorusGeometry(0.155, 0.018, 10, 40), new T.MeshBasicMaterial({ name: 'ring', color: 0x34e0a0, toneMapped: false })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.02; b.add(ring); b.ring = ring; b.position.set(Math.cos(a) * R0, 0.16, Math.sin(a) * R0); cover.add(b); return b; });
    scene.add(g); return g;
  };
  const units = [unit(), unit(), unit()];
  const line = group(box(30, 0.26, 0.1, mat.steel, 0, 0.8, 1.1), box(30, 0.26, 0.1, mat.steel, 0, 0.8, -1.1)); rollers(line, mat, 60, 0.42, 'x', 0.8, 2.1, -12.4); for (let x = -12; x <= 12; x += 4) for (const z of [-1.05, 1.05]) line.add(box(0.16, 0.7, 0.16, mat.dark, x, 0.35, z)); scene.add(line);
  for (const z of [1.18, -1.18]) line.add(box(30, 0.06, 0.03, mat.yellow, 0, 0.96, z));
  for (const x of [-1.5, 1.5]) line.add(box(0.05, 0.62, 0.05, mat.brushed, x, 1.2, 1.2), box(0.14, 0.12, 0.2, mat.dark, x, 1.5, 1.16), box(0.03, 0.03, 0.012, mat.cyan, x, 1.52, 1.05));
  const post = group(box(0.4, 5.2, 0.4, mat.white, 0, 2.6, -2.2), box(0.36, 0.36, 2.6, mat.white, 0, 4.9, -1.1)); scene.add(post);
  const driver = group(tube(0.2, 1.1, mat.dark, 0, 1.55, 0, 32), tube(0.23, 0.2, mat.paint, 0, 1.1, 0, 32), tube(0.07, 0.7, mat.brushed, 0, 0.68, 0, 20), tube(0.115, 0.3, mat.steel, 0, 0.2, 0, 6)); scene.add(driver);
  const cable = tube(0.035, 3, mat.paint, 0, 3.2, 0, 10); driver.add(cable);
  const hold = group(tube(0.05, 2.6, mat.brushed, 0, 1.6, 0, 16), tube(0.2, 0.12, mat.dark, 0, 0.3, 0, 24)); scene.add(hold);
  const board = at(sign(2.9, 1.9, (x, W, H, n) => {
    x.fillStyle = '#0d1420'; x.fillRect(0, 0, W, H); x.fillStyle = '#e2e8f0'; x.font = `600 58px ${HEAD}`; x.fillText('Tighten 4 bolts', 48, 92);
    for (let i = 0; i < 4; i++) { const cx = 100 + (i % 2) * 340, cy = 215 + Math.floor(i / 2) * 150, ok = i < n; x.fillStyle = ok ? '#10b981' : '#334155'; x.beginPath(); x.arc(cx, cy, 42, 0, 7); x.fill(); if (ok) { x.strokeStyle = '#fff'; x.lineWidth = 9; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx - 17, cy + 1); x.lineTo(cx - 4, cy + 15); x.lineTo(cx + 19, cy - 14); x.stroke(); } x.fillStyle = ok ? '#fff' : '#64748b'; x.font = `600 46px ${HEAD}`; x.fillText(ok ? ['24.1', '23.9', '24.0', '24.2'][i] + ' Nm' : 'Waiting', cx + 62, cy + 16); }
  }), 2.55, 3.1, -1.5); board.rotation.y = -0.35; scene.add(board); const back = box(3.05, 2.05, 0.1, mat.dark, 2.55, 3.1, -1.57); back.rotation.y = -0.35; scene.add(back, box(0.14, 2.2, 0.14, mat.dark, 2.7, 1.1, -1.7));
  const B0 = 0.27, BD = 0.135, p = new T.Vector3();
  return { seconds, cam: (f) => [3.0 + Math.sin(f * TAU) * 0.6, 4.1, 6.6, 0.7, 2.1, -0.2],
    draw(f) {
      const s = span(f, 0.86, 0.99);
      units.forEach((g, i) => { g.position.x = (1 - i) * P + s * P;                 // 0 = gone ahead, 1 = here, 2 = coming
        const land = i === 0 ? 1 : i === 1 ? span(f, 0.05, 0.17) : 0; g.cover.visible = i < 2; g.cover.position.y = TOP + (1 - land) * 2.4;
        g.bolts.forEach((b, k) => { const u = i === 0 ? 1 : i === 1 ? clamp((f - B0 - k * BD - BD * 0.4) / (BD * 0.38), 0, 1) : 0; b.position.y = 0.16 + (1 - u) * 0.12; b.rotation.y = -u * TAU * 3; b.ring.visible = u >= 1; }); });
      const n = clamp(Math.floor((f - B0 - BD * 0.78) / BD) + 1, 0, 4); board.show(f > 0.97 ? 0 : n);
      hold.position.set(0, TOP + 0.05 + (f < 0.2 ? (1 - span(f, 0.05, 0.17)) * 2.4 : span(f, 0.18, 0.26) * 2.4), 0);
      const home = [-0.2, TOP + 2.6, -1.3], k = clamp(Math.floor((f - B0) / BD), 0, 3), u = (f - B0 - k * BD) / BD;
      const spot = (i, o) => { const a = (i / 4) * TAU + Math.PI / 4; return o.set(Math.cos(a) * R0, TOP + 0.24, Math.sin(a) * R0); }, prev = new T.Vector3();
      if (f < B0) driver.position.fromArray(home); else if (f > B0 + BD * 4) { spot(3, p).y += 0.8; driver.position.copy(p).lerp(prev.fromArray(home), span(f, B0 + BD * 4, 0.92)); }
      else { spot(k, p); k ? spot(k - 1, prev) : prev.fromArray(home); if (k) prev.y += 0.8; const m = ease(u / 0.3); const down = span(u, 0.22, 0.4) * (1 - span(u, 0.82, 1)); driver.position.set(lerp(prev.x, p.x, m), lerp(prev.y, p.y + 0.8, m) - down * 0.68 - span(u, 0.4, 0.78) * 0.12 * down, lerp(prev.z, p.z, m)); }
      driver.rotation.y = -span(u, 0.4, 0.78) * TAU * 3;
    } };
}

/* ── 4. Checking: a scanner measures the whole part ─────────── */
function inspect(scene, mat) {
  const seconds = 6, S = 3.1, Y0 = 0.86;
  const turn = group(tube(1.9, 0.14, mat.dark, 0, 0.78, 0, 72), tube(1.92, 0.03, mat.indigo, 0, 0.72, 0, 72)); for (let i = 0; i < 48; i++) { const a = (i / 48) * TAU, l = i % 4 ? 0.1 : 0.22, b = box(l, 0.01, 0.022, mat.brushed, Math.cos(a) * (1.86 - l / 2), 0.857, Math.sin(a) * (1.86 - l / 2)); b.rotation.y = -a; turn.add(b); }
  const m = new T.Mesh(valveBody(), mat.steel); m.scale.setScalar(S); m.position.y = Y0; m.castShadow = m.receiveShadow = true; turn.add(m);
  scene.add(turn, box(6.4, 0.6, 3.6, mat.body, 0, 0.32, 0));
  const prof = [[0.44, 0], [0.46, 0.05], [0.46, 0.1], [0.42, 0.125], [0.33, 0.135], [0.27, 0.145], [0.24, 0.2], [0.24, 0.27], [0.24, 0.34], [0.24, 0.41], [0.24, 0.47], [0.27, 0.52], [0.36, 0.54], [0.38, 0.58], [0.38, 0.62], [0.34, 0.655], [0.24, 0.655], [0.17, 0.655]], A = 110;
  const pos = new Float32Array(prof.length * A * 3), col = new Float32Array(pos.length); let i = 0; const ang = [];
  prof.forEach(([r, y]) => { for (let k = 0; k < A; k++) { const a = (k / A) * TAU; pos.set([Math.cos(a) * (r * S + 0.012), Y0 + y * S + 0.008, Math.sin(a) * (r * S + 0.012)], i * 3); ang[i++] = a; } });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3));
  const dots = new T.Points(g, new T.PointsMaterial({ name: 'dots', size: 0.062, vertexColors: true, blending: T.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false })); dots.frustumCulled = false; turn.add(dots);
  const sheet = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ name: 'laser', color: 0x22d3ee, transparent: true, opacity: 0.17, side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
  sheet.geometry.setAttribute('position', new T.Float32BufferAttribute([2.95, 2.5, 0, 0.55, Y0, 0, 0.5, Y0 + 2.2, 0], 3)); scene.add(sheet);
  scene.add(box(0.5, 3.4, 0.5, mat.white, 3.4, 2, -0.35), box(0.62, 0.62, 0.46, mat.dark, 3.1, 2.5, 0), box(0.05, 0.36, 0.05, mat.cyan, 2.78, 2.5, 0));
  const facts = [['Height', '65.01 mm', -2.85, 3.3, 0.25], ['Bore', '25.002 mm', -2.85, 2.3, 0.45], ['Flange', '92.00 mm', -2.85, 1.3, 0.65]].map(([a, b, x, y, t]) => { const s = sign(2.0, 0.86, (c, W, H) => { c.fillStyle = 'rgba(17,24,39,.94)'; c.beginPath(); c.roundRect(6, 6, W - 12, H - 12, 34); c.fill(); c.fillStyle = '#10b981'; c.beginPath(); c.arc(96, H / 2, 48, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 11; c.lineCap = 'round'; c.beginPath(); c.moveTo(75, H / 2 + 2); c.lineTo(91, H / 2 + 18); c.lineTo(119, H / 2 - 16); c.stroke(); c.fillStyle = '#a3b0c4'; c.font = `500 60px ${HEAD}`; c.fillText(a, 184, 138); c.fillStyle = '#fff'; c.font = `600 92px ${HEAD}`; c.fillText(b, 184, 244); }); s.show(1); s.position.set(x, y, 0.9); s.t = t; scene.add(s); return s; });
  return { seconds, cam: (f) => [-0.35 + Math.sin(f * TAU) * 0.35, 3.3, 8.1, -0.15, 2.0, 0],
    draw(f) {
      turn.rotation.y = f * TAU; const fade = 1 - span(f, 0.93, 1);
      for (let k = 0; k < ang.length; k++) { const need = (((ang[k]) % TAU) + TAU) % TAU / TAU, age = f - need, on = age > 0 ? (0.5 + 1.1 * Math.exp(-age * 14)) * fade : 0; col[k * 3] = 0.13 * on; col[k * 3 + 1] = 0.83 * on; col[k * 3 + 2] = 0.95 * on; }
      g.attributes.color.needsUpdate = true; sheet.material.opacity = 0.15 + 0.05 * Math.sin(f * TAU * 18);
      facts.forEach((s) => { const u = span(f, s.t, s.t + 0.06) * fade; s.visible = u > 0.01; s.material.opacity = u; s.scale.setScalar(0.85 + 0.15 * u); });
    } };
}

/* ── 5. Shipping: cartons stacked on a self-driving cart ────── */
function ship(scene, mat) {
  const seconds = 8, C = 0.96, H = 0.76, ZP = 1.7, ZC = -1.35, PITCH = 1.55, YC = 1.12, STEP = 0.1;
  const label = new T.MeshStandardMaterial({ name: 'label', color: 0xf4f6fa, roughness: 0.6 }), tape = new T.MeshStandardMaterial({ name: 'tape', color: 0x8b6a45, roughness: 0.6 });
  const carton = () => { const g = group(box(C - 0.04, H, C - 0.04, mat.carton, 0, H / 2, 0), box(C - 0.03, 0.006, 0.12, tape, 0, H + 0.002, 0), box(0.12, 0.2, 0.006, tape, 0, H - 0.1, C / 2 - 0.019), box(C - 0.05, 0.004, 0.008, mat.rubber, 0, H + 0.0005, 0.07), box(0.4, 0.26, 0.012, label, 0.14, 0.46, C / 2 - 0.02), box(0.28, 0.02, 0.016, mat.body, 0.14, 0.5, C / 2 - 0.02), box(0.28, 0.06, 0.016, mat.body, 0.14, 0.42, C / 2 - 0.02)); scene.add(g); return g; };
  const cart = () => { const g = group(box(2.5, 0.34, 2.2, mat.white, 0, 0.26, 0), box(2.54, 0.06, 2.24, mat.cyan, 0, 0.14, 0), box(2.1, 0.05, 2.0, mat.dark, 0, 0.46, 0)); for (const x of [-0.85, 0, 0.85]) g.add(box(0.2, 0.12, 2.0, mat.wood, x, 0.55, 0)); for (let i = 0; i < 7; i++) g.add(box(2.1, 0.045, 0.22, mat.wood, 0, 0.63, -0.9 + i * 0.3)); scene.add(g); return g; };
  const here = cart(), next = cart(), stack = Array.from({ length: 8 }, carton), queue = Array.from({ length: 6 }, carton);
  const line = group(box(0.1, 0.24, 12, mat.steel, 0.62, 1.0, ZC - 5.5), box(0.1, 0.24, 12, mat.steel, -0.62, 1.0, ZC - 5.5)); rollers(line, mat, 30, 0.4, 'z', 1.02, 1.16, ZC - 11.2); for (const z of [-0.2, -3, -6]) for (const x of [-0.6, 0.6]) line.add(box(0.14, 0.95, 0.14, mat.dark, x, 0.47, ZC + z)); scene.add(line);
  for (const x of [-2.6, 2.6]) for (const z of [-2.4, 3.3]) scene.add(box(0.24, 4.5, 0.24, mat.paint, x, 2.25, z)); for (const x of [-2.6, 2.6]) scene.add(box(0.28, 0.3, 6, mat.paint, x, 4.5, 0.45));
  const beam = box(5.4, 0.3, 0.34, mat.white, 0, 4.5, 0), trolley = box(0.7, 0.44, 0.62, mat.dark, 0, 4.3, 0), mast = box(0.18, 3.2, 0.18, mat.brushed, 0, 0, 0), pad = group(box(0.86, 0.1, 0.86, mat.dark, 0, 0.14, 0)); for (const x of [-0.28, 0.28]) for (const z of [-0.28, 0.28]) pad.add(tube(0.09, 0.09, mat.indigo, x, 0.05, z, 20, 0.06)); scene.add(beam, trolley, mast, pad);
  scene.add(box(30, 7, 0.2, mat.body, 0, 3.5, -9)); for (const x of [-7, 0, 7]) scene.add(box(3.6, 3.7, 0.1, new T.MeshBasicMaterial({ name: 'door', color: 0x27325c }), x, 1.95, -8.88), box(3.9, 0.12, 0.14, mat.indigo, x, 3.86, -8.86));
  const slot = (i) => [(i % 2 ? 1 : -1) * C / 2, 0.66 + Math.floor(i / 4) * H, ZP + (i % 4 < 2 ? -1 : 1) * C / 2], pick = [0, YC, ZC];
  const p = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), hop = (from, to, u, lift) => { p.lerpVectors(a.fromArray(from), b.fromArray(to), ease((u - 0.18) / 0.64)); const y0 = from[1], y1 = to[1], top = Math.max(y0, y1) + lift; p.y = u < 0.5 ? lerp(y0, top, ease(u / 0.34)) : lerp(top, y1, ease((u - 0.66) / 0.34)); return p; };
  return { seconds, cam: (f) => [1.5 + Math.sin(f * TAU) * 0.7, 4.5, 10.4, 0, 1.85, 0.3],
    draw(f) {
      const i = Math.min(8, Math.floor(f / STEP + 1e-6)), u = i < 8 ? f / STEP - i : 0, go = span(f, 0.83, 0.995), rest = slot(7), GT = H;
      here.position.set(9 * go, 0, ZP); next.position.set(-9 + 9 * go, 0, ZP);
      let g; if (i < 8) g = u < 0.42 ? hop(slot(i ? i - 1 : 7).map((v, k) => (k === 1 && !i ? 2.9 : v)), pick, u / 0.42, 0.55) : hop(pick, slot(i), (u - 0.42) / 0.58, 0.55); else { const w = span(f, 0.8, 0.86); g = p.set(rest[0], lerp(rest[1], 2.9, w), rest[2]); }
      pad.position.set(g.x, g.y + GT, g.z); mast.position.set(g.x, g.y + GT + 1.8, g.z); trolley.position.set(g.x, 4.3, g.z); beam.position.z = g.z;
      stack.forEach((c, k) => { const s = slot(k); c.visible = k < i || (k === i && u >= 0.42); if (k < i) c.position.set(s[0] + 9 * go, s[1], s[2]); else c.position.copy(g); });
      const roll = i < 8 && u >= 0.5 ? ease((u - 0.5) / 0.46) : 0; queue.forEach((c, k) => { const first = k === 0; c.visible = !(first && i < 8 && u >= 0.42); c.position.set(0, YC, ZC - k * PITCH + (first ? 0 : roll * PITCH)); });
    } };
}

/* ── Stills: the mark on the shop floor, and the whole plant ── */
function mark(scene, mat) {
  const m = buildMark(mat); scene.add(m.group); m.update(0, 0, 1, { sx: 0, sy: 0 }); m.group.position.y = 3.17; m.group.rotation.set(0, -0.5, 0);
  m.group.add(box(0.075, 6.3, 0.4, mat.steel, m.scaleX, 0, 0));
  for (let k = -8; k <= 8; k++) { const len = k === 0 ? 0.62 : k % 2 ? 0.26 : 0.46, t = tube(k ? 0.032 : 0.05, len, k ? mat.brushed : mat.indigo, m.scaleX + len / 2, -k * (3 / 9.4), 0.02, 20); t.rotation.z = Math.PI / 2; m.group.add(t); }
  return { seconds: 1, cam: () => [-2.5, 2.0, 13.4, -2.7, 3.0, 0], draw() {} };
}
function plant(scene, mat) {
  const m = buildMark(mat), line = buildLine(mat, m), gantry = buildGantry(mat), robot = buildRobot(mat), store = buildStore(mat), control = buildControl(mat, { capabilities: { getMaxAnisotropy: () => 8 } }), more = buildMore(mat);
  for (const g of [line, gantry, robot, store, control, more]) scene.add(g.group);
  m.update(0, 1, 1, { sx: 0, sy: 0 });
  return { seconds: 1, cam: () => [-11.5, 6.1, 17.5, 0.2, 1.1, 1.2], draw() { const n = 3, f = 0.86; line.update(12, 1, n, f); gantry.update(1, f, 12); robot.update(1, n, f, line); store.update(1, 12); control.update(1, n); more.update(1, n, f); } };
}

const FILMS = { cut, weld, assemble, inspect, ship, mark, plant };

export function setup(canvas, name, W, H) {
  const r = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  r.setPixelRatio(1); r.setSize(W, H, false); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.12; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(); scene.background = new T.Color(0x07090f); scene.fog = new T.Fog(0x07090f, 12, 34); studio(r, scene);
  const key = new T.DirectionalLight(0xeaf0ff, 2.7); key.position.set(5, 11, 7); key.castShadow = true; key.shadow.mapSize.setScalar(2048); Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03;
  const rim = new T.DirectionalLight(0x7c83ff, 1.6); rim.position.set(-7, 6, -8); const fill = new T.DirectionalLight(0x9fb2e8, 0.7); fill.position.set(1, 3, 10); scene.add(key, rim, fill);
  const mat = materials(); mat.rubber = new T.MeshStandardMaterial({ color: 0x0b0d10, roughness: 0.75 }); mat.yellow = new T.MeshStandardMaterial({ color: 0xd9a514, roughness: 0.6 }); for (const k in mat) if (mat[k].isMaterial) mat[k].name = k;
  const floor = new T.Mesh(new T.PlaneGeometry(120, 90), new T.MeshStandardMaterial({ color: 0x0c1230, metalness: 0.55, roughness: 0.72, envMapIntensity: 0.5 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; floor.name = 'stage'; scene.add(floor);
  for (let x = -18; x <= 18; x += 6) for (const z of [-7, -13]) { const lamp = at(new T.Mesh(new T.BoxGeometry(3, 0.06, 0.14), new T.MeshBasicMaterial({ color: 0xb9c6ff })), x, 7.6, z); lamp.name = 'stage'; scene.add(lamp); }
  const film = FILMS[name](scene, mat), cam = new T.PerspectiveCamera(36, W / H, 0.1, 90);
  return { scene, film, seconds: film.seconds, draw(f) { const [x, y, z, a, b, c] = film.cam(f); cam.position.set(x, y, z); cam.lookAt(a, b, c); film.draw(f); r.render(scene, cam); } };
}
