// The scroll-driven 3D scene behind the page.
//
// The Orpulus mark is a ring gauge cut by a measuring scale. As the visitor
// scrolls, the ring opens, the scale tips over and its ticks become the
// rollers of a production line. The camera then travels along four stations
// and rises to show the Suite: twenty modules around one hub.
//
// Every <section data-stage="..."> in index.html is a stop. STAGES holds the
// camera and the state of the scene at each stop; positions between two stops
// are blended from the scroll position.
import * as T from './vendor/three.min.js';
import { AREAS, MODULES } from './suite-data.js';

const { lerp, clamp, smoothstep } = T.MathUtils;
const ease = (x) => smoothstep(x, 0, 1);
const between = (x, a, b) => ease((x - a) / (b - a));

const BG = 0x0a0e17;
const INDIGO = 0x6366f1;
const CYAN = 0x22d3ee;
const RED = 0xf43f5e;
const STEEL = 0xc3ccd8;

const LINE_Y = 0.92;      // height of the roller axes
const PITCH = 3.2;        // distance between two parts on the line
const CYCLE = 3.6;        // seconds per part
const MARK_Y = 4.2;       // height of the mark's centre
const R = 3;              // radius of the mark
const HUB_Y = 6.4;

// morph: 0 = mark, 1 = production line.  hub: 0..1 = Suite ring of modules.
// side: which part of the screen stays free for the scene (-1 left, 1 right).
// grow: 1 = two more lines stand beside the first (business growth).
// span: world width that has to stay visible on narrow screens.
const STAGES = {
  mark:    { cam: [0.6, 4.6, 13.5],   at: [0.2, 4.1, 0],     morph: 0,    hub: 0, side: 1,  span: 7 },
  turn:    { cam: [-3.2, 4.4, 12.5],  at: [0, 2.7, 0],       morph: 0.44, hub: 0, side: 1,  span: 9 },
  inspect: { cam: [-13.6, 3.5, 6.6],  at: [-9.5, 1.6, 0],    morph: 1,    hub: 0, side: 1,  span: 5.4 },
  solve:   { cam: [-0.4, 3.9, 6.8],   at: [-4.0, 1.5, -0.6], morph: 1,    hub: 0, side: -1, span: 6 },
  flow:    { cam: [-1.4, 4.4, 8.4],   at: [3.6, 1.6, -1.4],  morph: 1,    hub: 0, side: 1,  span: 7 },
  system:  { cam: [7.4, 2.9, 7.4],    at: [9.6, 2.6, -1.6],  morph: 1,    hub: 0, side: -1, span: 9 },
  grow:    { cam: [-10.5, 12.5, 23],  at: [-0.5, 0.6, 3.2],  morph: 1,    hub: 0, side: 1,  span: 15, grow: 1 },
  suite:   { cam: [0, 20.5, 16.5],    at: [0, 5.6, 0],       morph: 1,    hub: 1, side: 1,  span: 17.6 },
  close:   { cam: [-1.6, 4.4, 14.5],  at: [0, 4.1, 0],       morph: 0,    hub: 0, side: -1, span: 7 },
};

export function startScene(canvas, { reduced = false } = {}) {
  const small = Math.min(innerWidth, innerHeight) < 700;
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  let ratio = Math.min(devicePixelRatio || 1, small ? 1.6 : 1.8);

  const scene = new T.Scene();
  scene.background = new T.Color(BG);
  scene.fog = new T.Fog(BG, 15, 52);
  const camera = new T.PerspectiveCamera(34, 1, 0.1, 160);

  studio(renderer, scene);
  loadHall(renderer, scene, () => { dirty = true; });
  const key = new T.DirectionalLight(0xeaf0ff, 2.6);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(small ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 38 });
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.03;
  scene.add(key, key.target);
  const rim = new T.DirectionalLight(0x7c83ff, 1.1);
  scene.add(rim, rim.target);

  const mat = materials(() => { dirty = true; });
  const mark = buildMark(mat);
  const line = buildLine(mat, mark);
  const hall = buildHall(mat, small);
  const gantry = buildGantry(mat);
  const robot = buildRobot(mat);
  const store = buildStore(mat);
  const control = buildControl(mat, renderer);
  const hub = buildHub(mat, renderer);
  const more = buildMore(mat);
  scene.add(mark.group, line.group, hall.group, gantry.group, robot.group, store.group, control.group, hub.group, more.group);

  /* ── Camera effects: contact shadows and a soft glow ─────── */
  // Phones draw straight to the screen. Computers get the effects, and lose
  // them again one by one if frames take too long (see frame()).
  let fx = null, ao = null, bloom = null;
  if (!small && !reduced) {
    try {
      const target = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 });
      fx = new T.EffectComposer(renderer, target);
      fx.addPass(new T.RenderPass(scene, camera));
      ao = new T.GTAOPass(scene, camera, 4, 4);
      ao.updateGtaoMaterial({ radius: 0.55, distanceExponent: 1.4, thickness: 1.2, scale: 1.15, samples: 12 });
      ao.updatePdMaterial({ radius: 4, samples: 8 });
      bloom = new T.UnrealBloomPass(new T.Vector2(4, 4), 0.2, 0.5, 1.5);
      fx.addPass(ao); fx.addPass(bloom); fx.addPass(new T.OutputPass());
    } catch { fx = null; }
  }
  const glare = fx ? 1.35 : 1.25;            // screens and plates stay bright through the film curve

  /* ── Scroll position → state ─────────────────────────────── */
  const stops = [...document.querySelectorAll('[data-stage]')].map((el) => ({ el, s: { grow: 0, ...STAGES[el.dataset.stage] }, y: 0 }));
  function measure() {
    for (const p of stops) {
      const r = p.el.getBoundingClientRect();
      p.y = r.top + scrollY + Math.min(r.height, innerHeight * 1.6) / 2 - innerHeight / 2;
    }
    if (stops[0]) stops[0].y = 0;
  }
  const now = { cam: new T.Vector3(), at: new T.Vector3(), morph: 0, hub: 0, grow: 0, side: 1, span: 7 };
  const goal = { cam: new T.Vector3(), at: new T.Vector3(), morph: 0, hub: 0, grow: 0, side: 1, span: 7 };
  const a3 = new T.Vector3(), b3 = new T.Vector3();
  function aim() {
    const y = scrollY;
    let i = 0;
    while (i < stops.length - 2 && y > stops[i + 1].y) i++;
    const A = stops[i], B = stops[i + 1] || A;
    let u = clamp((y - A.y) / Math.max(1, B.y - A.y), 0, 1);
    u = reduced ? Math.round(u) : ease((u - 0.12) / 0.76);
    goal.cam.lerpVectors(a3.fromArray(A.s.cam), b3.fromArray(B.s.cam), u);
    goal.at.lerpVectors(a3.fromArray(A.s.at), b3.fromArray(B.s.at), u);
    for (const k of ['morph', 'hub', 'grow', 'side', 'span']) goal[k] = lerp(A.s[k], B.s[k], u);
  }

  /* ── Size ────────────────────────────────────────────────── */
  let W = 0, H = 0, portrait = false;
  function resize() {
    W = innerWidth;
    H = canvas.clientHeight || innerHeight;
    portrait = W < 900;
    size();
    camera.aspect = W / H;
    measure();
    aim();
    settle();
  }
  function size() {
    renderer.setPixelRatio(ratio);
    renderer.setSize(W, H, false);
    if (fx) { fx.setPixelRatio(ratio); fx.setSize(W, H); if (ao) ao.setSize(W * ratio * 0.6, H * ratio * 0.6); }
  }
  function settle() {
    now.cam.copy(goal.cam); now.at.copy(goal.at);
    for (const k of ['morph', 'hub', 'grow', 'side', 'span']) now[k] = goal[k];
  }

  /* ── Pointer ─────────────────────────────────────────────── */
  const ptr = { x: 0, y: 0, sx: 0, sy: 0 };
  if (!reduced && matchMedia('(hover:hover)').matches) {
    addEventListener('pointermove', (e) => {
      ptr.x = (e.clientX / W) * 2 - 1;
      ptr.y = (e.clientY / H) * 2 - 1;
    }, { passive: true });
  }

  /* ── Frame ───────────────────────────────────────────────── */
  const born = performance.now();
  let last = born, slow = 0, frames = 0, dirty = true;
  const visible = new Set();
  const watch = new IntersectionObserver((es) => {
    for (const e of es) e.isIntersecting ? visible.add(e.target) : visible.delete(e.target);
    dirty = true;
  });
  stops.forEach((p) => watch.observe(p.el));

  function frame(t) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (t - last) / 1000);
    const raw = t - last;
    last = t;
    if (!visible.size || document.hidden) return;
    if (reduced && !dirty) return;
    dirty = false;

    const k = reduced ? 1 : 1 - Math.exp(-dt * 5.5);
    now.cam.lerp(goal.cam, k); now.at.lerp(goal.at, k);
    for (const n of ['morph', 'hub', 'grow', 'side', 'span']) now[n] = lerp(now[n], goal[n], k);
    ptr.sx = lerp(ptr.sx, ptr.x, k * 0.5); ptr.sy = lerp(ptr.sy, ptr.y, k * 0.5);
    draw(reduced ? 7.4 : (t - born) / 1000, reduced ? 1 : clamp((t - born) / 1500, 0, 1));

    // Slow device: fewer pixels, then no effects, then no shadows.
    if (!reduced && ++frames > 20) {
      slow = lerp(slow, raw, 0.05);
      if (slow > 34 && frames > 80) {
        frames = 21; slow = 16;
        if (ratio > 1.3) { ratio = Math.max(1.3, ratio - 0.35); size(); }
        else if (ao?.enabled) ao.enabled = false;
        else if (fx) { fx = null; hub.glare = control.glare = 1.25; size(); }
        else if (ratio > 1) { ratio = 1; size(); }
        else if (renderer.shadowMap.enabled) { renderer.shadowMap.enabled = false; key.castShadow = false; }
      }
    }
  }

  const off = new T.Vector3();
  function draw(time, intro) {
    // Keep the subject whole on narrow screens by stepping back.
    const dist = now.cam.distanceTo(now.at);
    const tall = 2 * dist * Math.tan(T.MathUtils.degToRad(camera.fov / 2));
    const room = tall * camera.aspect * (portrait ? 0.94 : 0.56);
    const back = Math.max(1, now.span / room);
    off.subVectors(now.cam, now.at).multiplyScalar(back);
    camera.position.copy(now.at).add(off);
    camera.position.x += ptr.sx * 0.35;
    camera.position.y -= ptr.sy * 0.22;
    camera.lookAt(now.at);
    const sx = portrait ? 0 : -now.side * W * 0.21;
    const sy = portrait ? H * 0.2 : 0;
    camera.setViewOffset(W, H, sx, sy, W, H);
    scene.fog.near = 15 * back + now.hub * 10;
    scene.fog.far = 52 * back + now.hub * 14;

    key.position.set(now.at.x + 5, 13, now.at.z + 8);
    key.target.position.copy(now.at);
    rim.position.set(now.at.x - 7, 7, now.at.z - 9);
    rim.target.position.copy(now.at);

    const dim = 1 - now.hub * 0.92;
    key.intensity = 3 * dim; rim.intensity = 0.6 * dim;
    scene.environmentIntensity = 0.8 * (1 - now.hub * 0.75);
    scene.backgroundIntensity = 0.24 * (1 - now.hub * 0.8);
    const m = now.morph;
    mark.update(time, m, intro, ptr);
    const beat = time / CYCLE, n = Math.floor(beat), f = beat - n;
    line.update(time, m, n, f);
    hall.update(m, now.hub);
    gantry.update(m, f, time);
    robot.update(m, n, f, line);
    store.update(m - now.hub * 0.24, time);   // racks and screens make room for the ring
    control.update(m - now.hub * 0.24, n);
    more.update(now.grow, n, f);
    hub.update(time, now.hub, camera, portrait ? 1.08 : 1);
    fx ? fx.render() : renderer.render(scene, camera);
  }

  /* ── Module plates can be pointed at and clicked ─────────── */
  const ray = new T.Raycaster(), v2 = new T.Vector2();
  const suite = document.querySelector('[data-stage="suite"]');
  const pick = (e) => {
    v2.set((e.clientX / W) * 2 - 1, -(e.clientY / H) * 2 + 1);
    ray.setFromCamera(v2, camera);
    const hit = now.hub > 0.7 && ray.intersectObjects(hub.plates, false)[0];
    return hit ? hit.object.userData.id : null;
  };
  suite?.addEventListener('pointermove', (e) => {
    const id = e.target.closest('a,button') ? null : pick(e);
    hub.hover(id);
    suite.style.cursor = id ? 'pointer' : '';
  });
  suite?.addEventListener('click', (e) => {
    const id = e.target.closest('a,button') ? null : pick(e);
    if (id) dispatchEvent(new CustomEvent('orpulus:module', { detail: { id, scroll: true } }));
  });

  addEventListener('scroll', () => { aim(); dirty = true; }, { passive: true });
  addEventListener('resize', () => { resize(); dirty = true; });
  new ResizeObserver(() => { measure(); aim(); dirty = true; }).observe(document.body);
  hub.glare = control.glare = glare;
  resize();
  requestAnimationFrame(frame);

  return {
    area(id) { hub.area(id); dirty = true; },
    redrawLabels() { hub.relabel(); control.relabel(); dirty = true; },
  };
}

/* ════ Light and materials ═══════════════════════════════════ */

// Reflections come from a small studio of light panels, not from a photo.
function studio(renderer, scene) {
  const room = new T.Scene();
  room.background = new T.Color(0x05070c);
  const panel = (w, h, color, power, x, y, z) => {
    const p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power), side: T.DoubleSide }));
    p.position.set(x, y, z); p.lookAt(0, 0, 0); room.add(p);
  };
  panel(9, 3, 0xffffff, 9, 0, 8, 2);
  panel(2, 9, 0xbfd0ff, 5, -9, 2, 3);
  panel(1.2, 8, 0xffffff, 7, 9, 2, 1);
  panel(8, 1.2, 0x6f78ff, 5, 0, 1, -9);
  panel(12, 3, 0x223050, 1.4, 0, -6, 6);
  const pm = new T.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(room, 0.03).texture;
  scene.environmentIntensity = 0.85;
  pm.dispose();
}

// A 360 degree picture of the hall in tools/films: soft in the background and
// in every reflection. The lamps are added again because a picture cannot be
// as bright as a lamp.
function loadHall(renderer, scene, done) {
  new T.TextureLoader().load(new URL('../img/3d/hall.jpg', import.meta.url).href, (tx) => {
    tx.colorSpace = T.SRGBColorSpace; tx.mapping = T.EquirectangularReflectionMapping;
    const room = new T.Scene(), sky = new T.Mesh(new T.SphereGeometry(30, 48, 32), new T.MeshBasicMaterial({ map: tx, side: T.BackSide }));
    sky.scale.x = -1; sky.material.side = T.DoubleSide; sky.rotation.y = Math.PI / 2; room.add(sky);
    const lamp = (x, y, z, w, h, power, color) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
    for (const x of [-10.5, -3.5, 3.5, 10.5]) for (const z of [-9, -2.5, 4]) lamp(x, 7.5, z, 3.2, 0.5, 15, 0xeaf2ff);
    lamp(9, 5, 9, 5, 3.4, 5, 0xfff0dc); lamp(-10, 3, -5, 2, 7, 5, 0x7d86ff); lamp(0, 5.8, -14, 18, 1, 3, 0x9fc0ff);
    const pm = new T.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(room, 0.012).texture;
    scene.background = tx; scene.backgroundBlurriness = 0.32;
    pm.dispose(); done();
  });
}

function materials(done = () => {}) {
  const loader = new T.TextureLoader();
  const pic = (name, x = 1, y = 1, color = false) => {
    const t = loader.load(new URL(`../img/3d/${name}.jpg`, import.meta.url).href, done);
    t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(x, y); t.anisotropy = 8;
    if (color) t.colorSpace = T.SRGBColorSpace;
    return t;
  };
  const brushed = pic('brushed'), grain = pic('paint', 2, 2);
  const std = (color, metalness, roughness, more) => new T.MeshStandardMaterial({ color, metalness, roughness, ...more });
  const coat = (color, roughness, more) => new T.MeshPhysicalMaterial({ color, metalness: 0, roughness, clearcoat: 0.3, clearcoatRoughness: 0.25, roughnessMap: grain, bumpMap: grain, bumpScale: 0.12, ...more });
  // Roughness pictures are mid-grey, so the numbers here are about twice the result.
  return {
    steel: std(0xc9ced6, 1, 0.5, { roughnessMap: brushed, bumpMap: brushed, bumpScale: 0.1 }),
    brushed: std(0xaeb6c1, 1, 0.74, { roughnessMap: brushed, bumpMap: brushed, bumpScale: 0.25 }),
    dark: std(0x262b33, 0.1, 0.95, { roughnessMap: grain, bumpMap: grain, bumpScale: 0.2 }),
    body: std(0x323844, 0.1, 1, { roughnessMap: grain, bumpMap: grain, bumpScale: 0.2 }),
    paint: coat(0x4644ad, 0.7),
    white: coat(0xc6cad0, 0.85),
    carton: std(0xffffff, 0, 0.88, { map: pic('carton', 1, 1, true) }),
    wood: std(0xa98458, 0, 0.9, { bumpMap: brushed, bumpScale: 1.2 }),
    yellow: std(0xd39a1c, 0, 0.95, { roughnessMap: grain }),
    rubber: std(0x14161a, 0, 0.8),
    indigo: std(0x1a1b4b, 0, 0.4, { emissive: INDIGO, emissiveIntensity: 2.4 }),
    cyan: std(0x062a33, 0, 0.4, { emissive: CYAN, emissiveIntensity: 1.6 }),
    red: std(0x3a0713, 0, 0.4, { emissive: RED, emissiveIntensity: 1.8 }),
    pic,
  };
}

// Real edges are never perfectly sharp, so boxes are rounded a little.
const rounded = new Map();
const box = (w, h, d, material, x = 0, y = 0, z = 0) => {
  const least = Math.min(w, h, d), key = `${w},${h},${d}`;
  if (!rounded.has(key)) rounded.set(key, least < 0.03 || Math.max(w, h, d) / least > 90 ? new T.BoxGeometry(w, h, d) : new T.RoundedBoxGeometry(w, h, d, 2, Math.min(0.035, least * 0.18)));
  const m = new T.Mesh(rounded.get(key), material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
};
const tube = (r, h, material, x = 0, y = 0, z = 0, seg = 24, r2 = r) => {
  const m = new T.Mesh(new T.CylinderGeometry(r2, r, h, seg), material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
};
const rise = (group, morph, from) => {
  const k = between(morph, from, Math.min(1, from + 0.22));
  group.visible = k > 0.001;
  group.position.y = (k - 1) * 5.5;
  return k;
};
const hidden = new T.Matrix4().makeScale(0, 0, 0);

function merge(list) {
  const pos = [], nor = [];
  for (const g0 of list) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  return g;
}

/* ════ The mark: ring, scale, ticks ═══════════════════════════ */

function buildMark(mat) {
  const group = new T.Group();
  const outer = R + 0.15, inner = R - 0.15, cutL = 0.48, cutR = 0.94;

  // One side of the ring, with the cut faces parallel to the scale.
  const arc = (right) => {
    const x = right ? cutR : cutL;
    const ao = Math.acos(x / outer), ai = Math.acos(x / inner);
    const s = new T.Shape();
    if (right) { s.absarc(0, 0, outer, -ao, ao, false); s.absarc(0, 0, inner, ai, -ai, true); }
    else { s.absarc(0, 0, outer, ao, Math.PI * 2 - ao, false); s.absarc(0, 0, inner, Math.PI * 2 - ai, ai, true); }
    const g = new T.ExtrudeGeometry(s, { depth: 0.52, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 3, curveSegments: 96 });
    g.translate(0, 0, -0.26);
    const m = new T.Mesh(g, mat.steel);
    m.castShadow = true;
    return m;
  };
  const left = arc(false), right = arc(true);
  group.add(left, right);
  group.position.y = MARK_Y;
  const scaleX = (cutL + cutR) / 2;

  return {
    group, scaleX,
    update(time, m, intro, ptr) {
      const open = between(m, 0.04, 0.85);
      group.visible = m < 0.98;
      group.rotation.set(-0.06 + ptr.sy * 0.1, -0.5 + Math.sin(time * 0.35) * 0.14 * (1 - m) + ptr.sx * 0.18, 0);
      left.position.set(-9 * open * open, 1.2 * open, 5 * open);
      left.rotation.set(0, -1.1 * open, 0.5 * open);
      right.position.set(9 * open * open, 2.4 * open, 4 * open);
      right.rotation.set(0, 1.3 * open, -0.4 * open);
      const pop = 0.92 + 0.08 * ease(intro);
      group.scale.setScalar(pop);
      group.updateMatrixWorld(true);
    },
  };
}

// The part on the line: a flanged valve body with a bolt circle.
function valveBody() {
  const v = (x, y) => new T.Vector2(x, y);
  const body = new T.LatheGeometry([v(0.13, 0), v(0.44, 0), v(0.46, 0.02), v(0.46, 0.1), v(0.44, 0.12), v(0.27, 0.14), v(0.24, 0.2), v(0.24, 0.46), v(0.27, 0.52), v(0.36, 0.54), v(0.38, 0.56), v(0.38, 0.63), v(0.36, 0.65), v(0.15, 0.65), v(0.13, 0.63), v(0.13, 0)], 64);
  const bolts = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const b = new T.CylinderGeometry(0.042, 0.042, 0.06, 6); b.translate(Math.cos(a) * 0.36, 0.14, Math.sin(a) * 0.36);
    const c = new T.CylinderGeometry(0.034, 0.034, 0.05, 6); c.translate(Math.cos(a) * 0.29, 0.67, Math.sin(a) * 0.29);
    bolts.push(b, c);
  }
  return merge([body, ...bolts]);
}

/* ════ The line: the scale becomes a rail, ticks become rollers ═ */

function buildLine(mat, mark) {
  const group = new T.Group();
  const HALF = 62, STEP = 0.36;                   // rollers each side of the centre
  const N = HALF * 2 + 1;
  const rollers = new T.InstancedMesh(new T.CylinderGeometry(1, 1, 1, 22), mat.brushed, N);
  rollers.castShadow = rollers.receiveShadow = true;
  rollers.frustumCulled = false;
  rollers.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const accent = new T.Mesh(rollers.geometry, mat.indigo);
  const rail = new T.Mesh(new T.BoxGeometry(1, 1, 1), mat.steel);
  rail.castShadow = true;
  const back = box(HALF * 2 * STEP, 0.2, 0.09, mat.steel, 0, LINE_Y, -0.72);
  const frame = new T.Group();
  frame.add(back);
  for (let x = -21; x <= 21; x += 3) {
    frame.add(box(0.12, 0.86, 0.12, mat.dark, x, 0.43, 0.7), box(0.12, 0.86, 0.12, mat.dark, x, 0.43, -0.7), box(0.08, 0.08, 1.4, mat.dark, x, 0.3, 0));
  }
  group.add(rollers, accent, rail, frame);

  const partGeo = valveBody();
  const SLOTS = 15;
  const partMat = new T.MeshStandardMaterial({ name: 'steel', color: 0xffffff, metalness: 1, roughness: 0.27 });
  const parts = new T.InstancedMesh(partGeo, partMat, SLOTS);
  const trays = new T.InstancedMesh(new T.BoxGeometry(1.15, 0.07, 1.12), mat.body, SLOTS);
  for (const p of [parts, trays]) { p.castShadow = p.receiveShadow = true; p.frustumCulled = false; group.add(p); }
  const held = new T.Mesh(partGeo, new T.MeshStandardMaterial({ name: 'badpart', color: 0xff5470, metalness: 0.75, roughness: 0.34 }));
  held.castShadow = true;
  group.add(held);
  const good = new T.Color(STEEL), bad = new T.Color(0xff5470);

  const tickQ = new T.Quaternion().setFromEuler(new T.Euler(0, 0, Math.PI / 2));
  const rollQ = new T.Quaternion().setFromEuler(new T.Euler(Math.PI / 2, 0, 0));
  const railQ = new T.Quaternion().setFromEuler(new T.Euler(0, 0, -Math.PI / 2));
  const p0 = new T.Vector3(), p1 = new T.Vector3(), q0 = new T.Quaternion(), q1 = new T.Quaternion(), s = new T.Vector3(), M = new T.Matrix4(), id = new T.Quaternion();
  const up = new T.Vector3(), topY = LINE_Y + 0.09;
  let settled = false;

  const line = {
    group, held,
    isBad: (n) => ((n % 4) + 4) % 4 === 0,
    update(time, m, n, f) {
      const g = mark.group, turn = between(m, 0.12, 0.92);

      // Scale → front rail
      p0.set(mark.scaleX, 0, 0).applyMatrix4(g.matrixWorld);
      rail.position.lerpVectors(p0, p1.set(0, LINE_Y, 0.72), turn);
      rail.quaternion.copy(g.quaternion).slerp(railQ, turn);
      const grow = between(m, 0.45, 1);
      rail.scale.set(lerp(0.075, 0.2, turn), lerp(R * 2 + 0.3, HALF * 2 * STEP, grow), lerp(0.4, 0.09, turn));

      // Ticks → rollers. 17 of them are the ticks of the mark.
      if (m < 0.999 || !settled) {
        for (let i = 0; i < N; i++) {
          const k = i - HALF, isTick = Math.abs(k) <= 8;
          const len = k === 0 ? 0.62 : k % 2 ? 0.26 : 0.46;
          const e = isTick ? between(m, 0.16 + Math.abs(k) * 0.012, 0.9) : between(m, 0.55 + (Math.abs(k) / HALF) * 0.2, 0.8 + (Math.abs(k) / HALF) * 0.2);
          if (isTick) {
            p0.set(mark.scaleX + len / 2, -k * (R / 9.4), 0.02).applyMatrix4(g.matrixWorld);
            q0.copy(g.quaternion).multiply(tickQ);
          } else { p0.set(k * STEP, LINE_Y, 0); q0.copy(rollQ); }
          p1.set(k * STEP, LINE_Y, 0);
          p0.lerp(p1, e);
          p0.y += isTick ? Math.sin(e * Math.PI) * 0.8 : 0;
          q1.slerpQuaternions(q0, rollQ, e);
          const fat = isTick ? lerp(k === 0 ? 0.05 : 0.032, 0.085, e) : 0.085 * e;
          s.set(fat, isTick ? lerp(len, 1.34, e) : 1.34 * e, fat);
          M.compose(p0, q1, s);
          rollers.setMatrixAt(i, k === 0 ? hidden : M);
          if (k === 0) { accent.position.copy(p0); accent.quaternion.copy(q1); accent.scale.copy(s); }
        }
        rollers.instanceMatrix.needsUpdate = true;
        settled = m >= 0.999;
      }
      mat.indigo.emissiveIntensity = 2.2 + Math.sin(time * 2.2) * 0.5;

      const fk = between(m, 0.6, 0.85);
      frame.visible = fk > 0; frame.position.y = (fk - 1) * 2;

      // Stop-and-go: parts move one pitch, then dwell while stations work.
      const flow = between(m, 0.86, 1), go = ease(f / 0.5);
      parts.visible = trays.visible = flow > 0;
      for (let i = 0; i < SLOTS; i++) {
        const slot = i - 7, nr = n - slot, x = (slot - 1 + go) * PITCH;
        const badPart = line.isBad(nr);
        const gone = badPart && (slot > -1 || (slot === -1 && f > 0.66));
        const seen = slot > -3 || (slot === -3 && f > 0.72);
        const drop = (1 - flow) * 3;
        up.set(1, 1, 1).multiplyScalar(0.001 + flow);
        M.compose(p0.set(x, topY + 0.035 + drop, 0), id, up); trays.setMatrixAt(i, M);
        M.compose(p0.set(x, topY + 0.07 + drop, 0), id, up); parts.setMatrixAt(i, gone ? hidden : M);
        parts.setColorAt(i, badPart && seen ? bad : good);
      }
      parts.instanceMatrix.needsUpdate = trays.instanceMatrix.needsUpdate = true;
      parts.instanceColor.needsUpdate = true;
    },
    partTop: topY + 0.07,
  };
  return line;
}

/* ════ The hall: floor, aisle, light strips ═══════════════════ */

function buildHall(mat, small) {
  const group = new T.Group();
  const tile = 9, floor = new T.Mesh(new T.PlaneGeometry(180, 126), new T.MeshStandardMaterial({ color: 0x5c626e, metalness: 0, roughness: 1.35, map: mat.pic('concrete', 180 / tile, 126 / tile, true), roughnessMap: mat.pic('concrete-r', 180 / tile, 126 / tile), envMapIntensity: 0.8 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  const pts = [];
  for (let i = -45; i <= 45; i++) pts.push(i, 0.004, -30, i, 0.004, 30);
  for (let i = -30; i <= 30; i++) pts.push(-45, 0.004, i, 45, 0.004, i);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
  const grid = new T.LineSegments(g, new T.LineBasicMaterial({ color: 0x5b6b8c, transparent: true, opacity: 0.05 }));
  group.add(grid);

  // The aisle edge is a scale too: a long tick every fifth mark.
  const marks = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: 0xc99a2e, transparent: true, opacity: 0.8 }), 163);
  const M = new T.Matrix4(), q = new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, 0));
  for (let i = 0; i < 161; i++) {
    const long = i % 5 === 0 ? 0.42 : 0.2;
    marks.setMatrixAt(i, M.compose(new T.Vector3((i - 80) * 0.32, 0.008, 1.75 + long / 2), q, new T.Vector3(0.028, long, 1)));
  }
  marks.setMatrixAt(161, M.compose(new T.Vector3(0, 0.008, 1.72), q, new T.Vector3(52, 0.05, 1)));
  marks.setMatrixAt(162, M.compose(new T.Vector3(0, 0.008, 3.9), q, new T.Vector3(52, 0.05, 1)));
  marks.frustumCulled = false;
  group.add(marks);

  const lamps = new T.Group();
  const glow = new T.MeshBasicMaterial({ color: new T.Color(0xdfe9ff).multiplyScalar(3) });
  for (let x = -20; x <= 20; x += 5) for (const z of [-10.5, -5.5]) lamps.add(new T.Mesh(new T.BoxGeometry(2.6, 0.05, 0.12), glow).translateX(x).translateY(7.4).translateZ(z));
  // Ribbed steel wall
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 4;
  const c2 = cv.getContext('2d'), gr = c2.createLinearGradient(0, 0, 64, 0);
  for (const [t, v] of [[0, 88], [0.18, 116], [0.3, 130], [0.62, 124], [0.75, 97], [1, 88]]) gr.addColorStop(t, `rgb(${v},${v + 3},${v + 8})`);
  c2.fillStyle = gr; c2.fillRect(0, 0, 64, 4);
  const rib = new T.CanvasTexture(cv); rib.colorSpace = T.SRGBColorSpace; rib.wrapS = rib.wrapT = T.RepeatWrapping; rib.repeat.set(210, 1); rib.anisotropy = 8;
  const wall = new T.Mesh(new T.PlaneGeometry(70, 11), new T.MeshStandardMaterial({ color: 0x8b93a3, map: rib, metalness: 0.2, roughness: 0.65 })); wall.position.set(0, 5.5, -14); lamps.add(wall);
  const glass = new T.MeshBasicMaterial({ color: new T.Color(0x86a8e8).multiplyScalar(0.4) });
  for (let x = -29.5; x <= 30; x += 6.5) lamps.add(new T.Mesh(new T.BoxGeometry(5.2, 1.2, 0.1), glass).translateX(x).translateY(8.6).translateZ(-13.9));
  const duct = tube(0.36, 64, mat.brushed, 0, 7.1, -12.6, 32); duct.rotation.z = Math.PI / 2; lamps.add(duct);
  // Steel columns, and the machines next door.
  for (let x = -26; x <= 26; x += 6.5) for (const a of [-0.17, 0.17]) lamps.add(box(0.05, 9, 0.36, mat.body, x + a, 4.5, -11), box(0.32, 9, 0.05, mat.body, x, 4.5, -11));
  if (!small) for (const [x, w, m] of [[-17, 4.4, 'white'], [-11, 3.4, 'body'], [13.5, 4.2, 'white'], [20, 4, 'body']]) {
    const z = -9.4;
    lamps.add(box(w, 2.7, 2.2, mat[m], x, 1.45, z), box(w + 0.2, 0.2, 2.3, mat.dark, x, 0.1, z), box(w * 0.5, 1.2, 0.05, mat.rubber, x - w * 0.12, 1.6, z + 1.11));
    lamps.add(box(w * 0.2, 0.9, 0.09, mat.dark, x + w * 0.34, 1.6, z + 1.13), box(w * 0.15, 0.36, 0.012, mat.cyan, x + w * 0.34, 1.75, z + 1.19));
  }
  group.add(lamps);
  return {
    group,
    update(m, hub) {
      const k = between(m, 0.7, 1);
      marks.visible = k > 0.01;
      lamps.visible = hub < 0.3;
      marks.material.opacity = 0.8 * k;
    },
  };
}

/* ════ Station 1: inspection gantry ═══════════════════════════ */

function buildGantry(mat) {
  const group = new T.Group();
  const x = -3 * PITCH;
  const st = new T.Group(); st.position.x = x; group.add(st);
  for (const z of [-1.25, 1.25]) {
    st.add(box(0.62, 0.3, 0.46, mat.dark, 0, 0.15, z), box(0.42, 2.7, 0.3, mat.white, 0, 1.6, z));
  }
  st.add(box(0.5, 0.42, 3.1, mat.white, 0, 3.1, 0), box(0.52, 0.05, 2.9, mat.indigo, 0, 2.88, 0));
  const head = new T.Group(); st.add(head);
  head.add(box(0.62, 0.62, 0.5, mat.dark, 0, 3.1, 0), box(0.2, 1.1, 0.2, mat.steel, 0, 2.45, 0), tube(0.055, 0.34, mat.brushed, 0, 1.76, 0, 12), tube(0.018, 0.2, mat.steel, 0, 1.52, 0, 8));
  const tip = new T.Mesh(new T.SphereGeometry(0.045, 16, 12), mat.red); tip.position.y = 1.41; head.add(tip);
  const sheet = new T.Mesh(new T.PlaneGeometry(1.5, 1.05), new T.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0.26, side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false }));
  sheet.rotation.y = Math.PI / 2; sheet.position.y = 1.5; st.add(sheet);
  return {
    group,
    update(m, f, time) {
      if (!rise(group, m, 0.7)) return;
      const w = between(f, 0.5, 0.58) * (1 - between(f, 0.93, 1));      // working
      const sweep = clamp((f - 0.55) / 0.36, 0, 1);
      head.position.z = Math.sin(sweep * Math.PI * 2) * 0.3 * w;
      head.position.y = lerp(0.62, 0.36 + Math.abs(Math.cos(sweep * Math.PI * 3)) * 0.12, w);
      sheet.visible = w > 0.02;
      sheet.position.x = lerp(-0.6, 0.6, sweep);
      sheet.material.opacity = 0.3 * w;
    },
  };
}

/* ════ Station 2: robot that takes the bad part off the line ══ */

function buildRobot(mat) {
  const group = new T.Group();
  const X = -PITCH, Z = -1.95, L1 = 1.55, L2 = 1.5, SH = 1.35;
  const bin = new T.Vector3(X - 2.35, 0.62, Z + 0.1);
  const base = new T.Group(); base.position.set(X, 0, Z); group.add(base);
  base.add(tube(0.52, 0.16, mat.dark, 0, 0.08, 0, 32), tube(0.4, 0.62, mat.paint, 0, 0.46, 0, 32, 0.34));
  const yaw = new T.Group(); base.add(yaw);
  yaw.add(tube(0.36, 0.3, mat.dark, 0, 0.9, 0, 32), box(0.5, 0.62, 0.46, mat.paint, 0, 1.24, 0));
  const joint = (r, w, m) => { const c = tube(r, w, m, 0, 0, 0, 28); c.rotation.z = Math.PI / 2; return c; };
  const arm1 = new T.Group(); arm1.position.y = SH; yaw.add(arm1);
  arm1.add(joint(0.27, 0.66, mat.dark), box(0.3, 0.32, L1, mat.paint, 0, 0, L1 / 2));
  const arm2 = new T.Group(); arm2.position.z = L1; arm1.add(arm2);
  arm2.add(joint(0.22, 0.56, mat.dark), box(0.23, 0.24, L2, mat.paint, 0, 0, L2 / 2));
  const wrist = new T.Group(); wrist.position.z = L2; arm2.add(wrist);
  wrist.add(joint(0.15, 0.4, mat.dark), tube(0.09, 0.3, mat.brushed, 0, -0.18, 0, 16), box(0.62, 0.08, 0.16, mat.dark, 0, -0.36, 0));
  const jawA = box(0.06, 0.26, 0.14, mat.brushed, 0.3, -0.5, 0), jawB = box(0.06, 0.26, 0.14, mat.brushed, -0.3, -0.5, 0);
  wrist.add(jawA, jawB);
  for (const [part, rad, w] of [[arm1, 0.2, 0.72], [arm2, 0.16, 0.62], [wrist, 0.1, 0.46]]) { const cap = tube(rad, w, mat.brushed, 0, 0, 0, 32); cap.rotation.z = Math.PI / 2; part.add(cap); }
  for (const [part, len, x, y] of [[arm1, L1 * 0.86, 0.19, 0.12], [arm2, L2 * 0.84, 0.155, 0.1]]) { const h = tube(0.035, len, mat.rubber, x, y, len / 2 + 0.05, 12); h.rotation.x = Math.PI / 2; part.add(h); }
  arm1.add(tube(0.17, 0.34, mat.dark, -0.3, 0, 0, 24)); arm2.add(tube(0.14, 0.42, mat.dark, 0, 0.16, 0.12, 24));
  for (let i = 0; i < 8; i++) base.add(tube(0.028, 0.03, mat.steel, Math.cos(i * Math.PI / 4) * 0.46, 0.17, Math.sin(i * Math.PI / 4) * 0.46, 6));
  // Hold bin
  const tray = new T.Group(); tray.position.set(bin.x, 0, bin.z); group.add(tray);
  tray.add(box(1.5, 0.5, 1.3, mat.dark, 0, 0.25, 0), box(1.56, 0.06, 1.36, mat.red, 0, 0.53, 0), box(1.36, 0.04, 1.16, mat.body, 0, 0.56, 0));
  // Fence posts
  for (const [x, z] of [[-3.6, -1.3], [-1.4, -1.3], [1.2, -1.3]]) base.add(box(0.07, 1.7, 0.07, mat.dark, x, 0.85, z));
  base.add(box(4.8, 0.04, 0.04, mat.dark, -1.2, 1.66, -1.3), box(4.8, 0.04, 0.04, mat.dark, -1.2, 0.9, -1.3));

  const GRIP = 0.62;                       // wrist to top of the gripped part's flange
  const reach = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3();
  const pose = (p) => {
    const dx = p.x - X, dz = p.z - Z, r = Math.hypot(dx, dz), h = p.y - SH;
    const d = Math.min(Math.hypot(r, h), L1 + L2 - 0.01);
    const a1 = Math.atan2(h, r) + Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d));
    const a2 = Math.PI - Math.acos((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2));
    yaw.rotation.y = Math.atan2(dx, dz);
    arm1.rotation.x = -a1; arm2.rotation.x = a2; wrist.rotation.x = a1 - a2;
  };
  const arc = (from, to, u, lift) => reach.lerpVectors(from, to, ease(u)).setY(lerp(from.y, to.y, ease(u)) + Math.sin(Math.PI * clamp(u, 0, 1)) * lift);

  return {
    group,
    update(m, n, f, line) {
      if (!rise(group, m, 0.74)) { line.held.visible = false; return; }
      const top = line.partTop + 0.65;
      const ready = a.set(X + 0.55, top + GRIP + 0.75, -0.55);
      const pick = b.set(X, top + GRIP - 0.12, 0);
      const drop = new T.Vector3(bin.x, bin.y + 0.65 + GRIP - 0.12, bin.z);
      const slotNr = n + 1, taking = line.isBad(slotNr), placing = line.isBad(slotNr - 1);
      let grip = 0;
      line.held.visible = false;
      if (taking && f > 0.5) {
        if (f < 0.64) arc(ready, pick, (f - 0.5) / 0.14, 0);
        else { arc(pick, new T.Vector3(X, pick.y + 1.0, -0.1), (f - 0.66) / 0.34, 0); grip = 1; line.held.visible = f > 0.66; }
      } else if (placing && f < 0.62) {
        const lifted = new T.Vector3(X, pick.y + 1.0, -0.1);
        if (f < 0.36) { arc(lifted, drop, f / 0.36, 0.35); grip = 1; line.held.visible = true; }
        else { arc(drop, ready, (f - 0.38) / 0.24, 0.6); }
      } else reach.copy(ready);
      pose(reach);
      jawA.position.x = lerp(0.42, 0.36, grip); jawB.position.x = -jawA.position.x;
      if (line.held.visible) line.held.position.set(reach.x, reach.y - GRIP + 0.12 - 0.65 + group.position.y, reach.z);
      else if (!taking || f < 0.66) {
        // Last rejected part waits in the hold bin.
        line.held.visible = true;
        line.held.position.set(bin.x, bin.y - 0.02 + group.position.y, bin.z);
      }
    },
  };
}

/* ════ Station 3: racks and a mobile robot ════════════════════ */

function buildStore(mat) {
  const group = new T.Group();
  const bays = 4, levels = 3, bw = 1.9, lh = 1.25, X0 = -0.4;
  const unit = new T.BoxGeometry(1, 1, 1), soft = new T.RoundedBoxGeometry(1, 1, 1, 2, 0.02);
  const M = new T.Matrix4(), q = new T.Quaternion();
  const inst = (list, material) => {
    const im = new T.InstancedMesh(soft, material, list.length);
    list.forEach(([x, y, z, w, h, d], i) => im.setMatrixAt(i, M.compose(new T.Vector3(x, y, z), q, new T.Vector3(w, h, d))));
    im.castShadow = im.receiveShadow = true; im.frustumCulled = false;
    group.add(im); return im;
  };
  const posts = [], beams = [], pallets = [], cartons = [];
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const z of [-3.3, -5.9]) {
    for (let b = 0; b <= bays; b++) for (const dz of [-0.45, 0.45]) posts.push([X0 + b * bw, 2.1, z + dz, 0.09, 4.2, 0.09]);
    for (let l = 0; l < levels; l++) for (let b = 0; b < bays; b++) {
      const cx = X0 + (b + 0.5) * bw, y = 0.12 + l * lh;
      if (l) for (const dz of [-0.45, 0.45]) beams.push([cx, y - 0.05, z + dz, bw, 0.12, 0.06]);
      if (rnd() < 0.12) continue;
      pallets.push([cx, y + 0.07, z, 1.45, 0.12, 0.9]);
      const rows = 1 + Math.floor(rnd() * 2);
      for (let r = 0; r < rows; r++) for (const sx of [-0.36, 0.36]) {
        if (r && rnd() < 0.3) continue;
        cartons.push([cx + sx, y + 0.13 + 0.21 + r * 0.43, z, 0.66, 0.41, 0.8]);
      }
    }
  }
  inst(posts, mat.paint); inst(beams, mat.yellow); inst(pallets, mat.wood);
  const c = inst(cartons, new T.MeshStandardMaterial({ name: 'carton', color: 0xffffff, roughness: 0.88, map: mat.carton.map }));
  // A shipping label on the front of each carton.
  inst(cartons.map(([x, y, z, w, h, d], i) => [x + (i % 2 ? 0.12 : -0.1), y + 0.02, z + d / 2 + 0.003, 0.22, 0.14, 0.004]), new T.MeshStandardMaterial({ name: 'label', color: 0xe8eaee, roughness: 0.6 }));
  const col = new T.Color();
  cartons.forEach((_, i) => c.setColorAt(i, col.setHSL(0.09, 0.12, 0.72 + rnd() * 0.2)));

  // Mobile robot with a pallet, driving the marked aisle.
  const amr = new T.Group(); group.add(amr);
  amr.add(box(1.25, 0.26, 0.86, mat.white, 0, 0.2, 0), box(1.27, 0.05, 0.88, mat.cyan, 0, 0.12, 0), box(1.12, 0.05, 0.78, mat.dark, 0, 0.36, 0));
  amr.add(box(1.1, 0.12, 0.8, mat.wood, 0, 0.45, 0), box(0.5, 0.4, 0.7, mat.carton, -0.27, 0.71, 0), box(0.5, 0.4, 0.7, mat.carton, 0.27, 0.71, 0), box(0.5, 0.36, 0.7, mat.carton, -0.1, 1.09, 0));
  return {
    group,
    update(m, time) {
      if (!rise(group, m, 0.77)) return;
      const u = (time * 0.075) % 1, tri = u < 0.5 ? u * 2 : 2 - u * 2;
      amr.position.set(lerp(-1.4, 7.4, ease(tri)), 0, 2.85);
    },
  };
}

/* ════ Station 4: the board everyone looks at ═════════════════ */

function buildControl(mat, renderer) {
  const group = new T.Group();
  const X = 3 * PITCH;
  const screens = [];
  const screen = (w, h, x, y, z, ry, painter) => {
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = Math.round((1024 * h) / w);
    const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry;
    const face = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ name: 'sign', map: tx, toneMapped: false, fog: false }));
    face.userData.sign = cv; face.position.z = 0.061;
    g.add(box(w + 0.14, h + 0.14, 0.11, mat.dark), face);
    group.add(g);
    screens.push({ cv, tx, painter, face });
  };
  screen(3.4, 1.95, X, 3.35, -2.0, 0, paintLines);
  screen(2.3, 1.95, X - 2.95, 3.35, -1.62, 0.32, paintOee);
  screen(2.3, 1.95, X + 2.95, 3.35, -1.62, -0.32, paintTrend);
  for (const x of [-1.2, 1.2]) group.add(box(0.14, 2.5, 0.14, mat.dark, X + x, 1.2, -2.12));
  group.add(box(0.12, 2.4, 0.12, mat.dark, X - 2.95, 1.2, -1.75), box(0.12, 2.4, 0.12, mat.dark, X + 2.95, 1.2, -1.75));
  // Signal tower at the end of the line
  const tower = new T.Group(); tower.position.set(X - 1.5, 0, -1.15); group.add(tower);
  const lamp = (color, y, on) => tower.add(tube(0.1, 0.2, new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: on ? 1.7 : 0.12, roughness: 0.4 }), 0, y, 0, 20));
  tower.add(tube(0.035, 1.7, mat.brushed, 0, 0.85, 0, 12));
  lamp(0xf43f5e, 2.24, false); lamp(0xf59e0b, 2.02, false); lamp(0x10b981, 1.8, true);

  let shown = null;
  const paint = (n) => screens.forEach((s) => { s.painter(s.cv, n); s.tx.needsUpdate = true; });
  return {
    group,
    relabel() { shown = null; },
    set glare(v) { screens.forEach((s) => s.face.material.color.setScalar(v)); },
    update(m, n) {
      if (!rise(group, m, 0.8)) return;
      if (n !== shown) { shown = n; paint(n); }
    },
  };
}

const SANS = '"Space Grotesk",Inter,system-ui,sans-serif';
const MONO = '"JetBrains Mono",ui-monospace,monospace';
function sheet(cv, title) {
  const c = cv.getContext('2d'), W = cv.width, H = cv.height;
  c.fillStyle = '#0d1420'; c.fillRect(0, 0, W, H);
  c.textBaseline = 'alphabetic'; c.textAlign = 'left';
  c.fillStyle = '#e2e8f0'; c.font = `600 ${W * 0.05}px ${SANS}`; c.fillText(title, W * 0.05, H * 0.13);
  return [c, W, H];
}
const pseudo = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

function paintLines(cv, n) {
  const [c, W, H] = sheet(cv, 'Lines right now');
  const rows = [['Line 1', 'Valve body', 412 + (n % 40), 480, 'Running'], ['Line 2', 'Valve assembly', 268 + Math.floor(n / 2) % 30, 320, 'Running'], ['Line 3', 'Changeover', 0, 0, 'Waiting'], ['Line 4', 'Housing', 655 + (n % 25), 700, 'Running']];
  rows.forEach(([a, b, v, t, s], i) => {
    const y = H * (0.27 + i * 0.19), ok = s === 'Running';
    c.fillStyle = '#e2e8f0'; c.font = `600 40px ${SANS}`; c.fillText(a, W * 0.05, y);
    c.fillStyle = '#94a3b8'; c.font = `400 28px ${SANS}`; c.fillText(b, W * 0.05, y + 36);
    c.fillStyle = '#1e293b'; c.fillRect(W * 0.32, y - 22, W * 0.36, 22);
    if (t) { c.fillStyle = '#6366f1'; c.fillRect(W * 0.32, y - 22, W * 0.36 * Math.min(1, v / t), 22); c.fillStyle = '#94a3b8'; c.font = `500 26px ${MONO}`; c.fillText(`${v} / ${t}`, W * 0.32, y + 34); }
    c.fillStyle = ok ? '#10b981' : '#f59e0b';
    c.beginPath(); ok ? c.arc(W * 0.755, y - 11, 11, 0, 7) : c.rect(W * 0.745, y - 22, 22, 22); c.fill();
    c.fillStyle = '#e2e8f0'; c.font = `500 32px ${SANS}`; c.fillText(s, W * 0.785, y);
  });
}
function paintOee(cv) {
  const [c, W, H] = sheet(cv, 'Line 1 today');
  const val = 0.81, cx = W / 2, cy = H * 0.56, r = H * 0.28;
  c.lineWidth = 58; c.lineCap = 'butt';
  c.strokeStyle = '#1e293b'; c.beginPath(); c.arc(cx, cy, r, Math.PI * 0.8, Math.PI * 2.2); c.stroke();
  c.strokeStyle = '#6366f1'; c.beginPath(); c.arc(cx, cy, r, Math.PI * 0.8, Math.PI * (0.8 + 1.4 * val)); c.stroke();
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = `600 150px ${SANS}`; c.fillText('81%', cx, cy + 50);
  c.fillStyle = '#94a3b8'; c.font = `400 46px ${SANS}`; c.fillText('equipment effectiveness', cx, H * 0.93);
}
function paintTrend(cv, n) {
  const [c, W, H] = sheet(cv, 'Bore size');
  const y = (v) => H * (0.55 - v * 0.105), x0 = W * 0.06, x1 = W * 0.94;
  c.setLineDash([18, 12]); c.lineWidth = 4; c.strokeStyle = '#94a3b8';
  for (const l of [3, -3]) { c.beginPath(); c.moveTo(x0, y(l)); c.lineTo(x1, y(l)); c.stroke(); }
  c.setLineDash([]); c.strokeStyle = '#334155'; c.beginPath(); c.moveTo(x0, y(0)); c.lineTo(x1, y(0)); c.stroke();
  c.strokeStyle = '#818cf8'; c.lineWidth = 8; c.lineJoin = 'round'; c.beginPath();
  const P = 18, at = (i) => (pseudo(n + i) + pseudo(n + i + 91) + pseudo(n + i + 37) - 1.5) * 2.4;
  for (let i = 0; i < P; i++) c[i ? 'lineTo' : 'moveTo'](lerp(x0, x1, i / (P - 1)), y(at(i)));
  c.stroke();
  c.fillStyle = '#818cf8';
  for (let i = 0; i < P; i++) { c.beginPath(); c.arc(lerp(x0, x1, i / (P - 1)), y(at(i)), 13, 0, 7); c.fill(); }
  c.fillStyle = '#94a3b8'; c.font = `400 40px ${SANS}`; c.fillText('Inside the limits', x0, H * 0.95);
}

/* ════ Growth: two more lines rise beside the first ══════════ */

function buildMore(mat) {
  const group = new T.Group(), COUNT = 13, L = 40;
  const unit = new T.BoxGeometry(1, 1, 1), M = new T.Matrix4(), p = new T.Vector3(), q = new T.Quaternion(), s = new T.Vector3();
  const roll = new T.Quaternion().setFromEuler(new T.Euler(Math.PI / 2, 0, 0)), geo = valveBody();
  const lines = [6.4, 10].map((z) => {
    const g = new T.Group(); g.position.z = z; group.add(g);
    g.add(box(L, 0.2, 0.09, mat.steel, 0, LINE_Y, 0.72), box(L, 0.2, 0.09, mat.steel, 0, LINE_Y, -0.72));
    const n = Math.floor(L / 0.45), bars = new T.InstancedMesh(new T.CylinderGeometry(0.085, 0.085, 1.34, 10), mat.brushed, n);
    for (let i = 0; i < n; i++) bars.setMatrixAt(i, M.compose(p.set((i - n / 2) * 0.45, LINE_Y, 0), roll, s.set(1, 1, 1)));
    const parts = new T.InstancedMesh(geo, mat.steel, COUNT), trays = new T.InstancedMesh(unit, mat.body, COUNT);
    for (const m of [bars, parts, trays]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); }
    for (let x = -18; x <= 18; x += 4) for (const e of [-0.7, 0.7]) g.add(box(0.12, 0.86, 0.12, mat.dark, x, 0.43, e));
    for (const x of [-3.2, 3.2, 9.6]) {
      for (const e of [-1.15, 1.15]) g.add(box(0.36, 2.5, 0.26, mat.white, x, 1.25, e));
      g.add(box(0.46, 0.36, 2.8, mat.white, x, 2.6, 0), box(0.48, 0.05, 2.6, mat.indigo, x, 2.4, 0), box(0.4, 0.5, 0.4, mat.paint, x, 2.2, 0));
    }
    return { g, parts, trays };
  });
  return {
    group,
    update(k, n, f) {
      group.visible = k > 0.002;
      if (!group.visible) return;
      const go = ease(f / 0.5);
      lines.forEach(({ g, parts, trays }, i) => {
        g.position.y = (between(k, 0.15 + i * 0.3, 0.65 + i * 0.35) - 1) * 4;
        for (let j = 0; j < COUNT; j++) {
          const x = (j - 7 + go) * PITCH;
          trays.setMatrixAt(j, M.compose(p.set(x, LINE_Y + 0.125, 0), q, s.set(1.15, 0.07, 1.12)));
          parts.setMatrixAt(j, M.compose(p.set(x, LINE_Y + 0.16, 0), q, s.set(1, 1, 1)));
        }
        parts.instanceMatrix.needsUpdate = trays.instanceMatrix.needsUpdate = true;
      });
    },
  };
}

/* ════ The Suite: twenty modules around one hub ═══════════════ */

function buildHub(mat, renderer) {
  const group = new T.Group(); group.position.y = HUB_Y;
  const core = new T.Group(); group.add(core);
  const ring = new T.Mesh(new T.TorusGeometry(1.75, 0.12, 20, 120), mat.steel); ring.rotation.x = Math.PI / 2;
  const ring2 = new T.Mesh(new T.TorusGeometry(1.25, 0.03, 12, 100), mat.indigo); ring2.rotation.x = Math.PI / 2;
  core.add(ring, ring2);
  const ticks = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), mat.brushed, 60);
  const M = new T.Matrix4(), q = new T.Quaternion(), Y = new T.Vector3(0, 1, 0);
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2, l = i % 5 ? 0.12 : 0.26;
    ticks.setMatrixAt(i, M.compose(new T.Vector3(Math.cos(a) * (1.5 - l / 2 + 0.06), 0, Math.sin(a) * (1.5 - l / 2 + 0.06)), q.setFromAxisAngle(Y, -a), new T.Vector3(l, 0.05, 0.025)));
  }
  core.add(ticks);

  const RX = 7.3, RZ = 6.9, plates = [], links = [];
  const PW = 1.8, PH = 1.11;
  const geo = new T.BoxGeometry(PW, PH, 0.07);
  MODULES.forEach((mod, i) => {
    const area = AREAS.findIndex((a) => a.id === mod.area), inArea = i % 4;
    const ang = -Math.PI / 2 - Math.PI / 5 + ((area + (inArea + 0.5) / 4 * 0.9 + 0.05) / 5) * Math.PI * 2;
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 316;
    const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const face = new T.MeshBasicMaterial({ map: tx, toneMapped: false, fog: false });
    const p = new T.Mesh(geo, [mat.dark, mat.dark, mat.dark, mat.dark, face, mat.dark]);
    p.userData = { id: mod.id, area: mod.area, home: new T.Vector3(Math.cos(ang) * RX, 0, Math.sin(ang) * RZ), lift: 0, face, cv, tx, mod, i };
    group.add(p); plates.push(p);
    const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.BufferAttribute(new Float32Array(6), 3));
    const l = new T.Line(lg, new T.LineBasicMaterial({ color: 0x6b78b8, transparent: true, opacity: 0.5, fog: false }));
    l.frustumCulled = false; group.add(l); links.push(l);
  });
  const dots = new T.InstancedMesh(new T.SphereGeometry(0.06, 12, 8), new T.MeshBasicMaterial({ color: CYAN, fog: false }), 20);
  dots.frustumCulled = false; group.add(dots);

  const label = (p) => {
    const { cv, tx, mod } = p.userData, c = cv.getContext('2d'), W = cv.width, H = cv.height;
    c.fillStyle = '#22306b'; c.fillRect(0, 0, W, H);
    c.strokeStyle = '#6d7bf0'; c.lineWidth = 8; c.strokeRect(4, 4, W - 8, H - 8);
    c.save(); c.translate(38, 34); c.scale(4, 4);
    c.strokeStyle = '#d5dbff'; c.lineWidth = 1.9; c.lineCap = c.lineJoin = 'round'; c.stroke(new Path2D(mod.icon)); c.restore();
    c.fillStyle = '#f1f5f9'; c.textBaseline = 'alphabetic';
    let size = 86; do { c.font = `600 ${size}px ${SANS}`; size -= 2; } while (c.measureText(mod.name).width > W - 76);
    c.fillText(mod.name, 38, H - 50);
    tx.needsUpdate = true;
  };
  let hovered = null, areaOn = null, drawn = false;
  const from = new T.Vector3(), to = new T.Vector3(), unit = new T.Vector3(1, 1, 1), none = new T.Quaternion();

  return {
    group, plates, glare: 1,
    relabel() { plates.forEach(label); drawn = true; },
    hover(id) { hovered = id; },
    area(id) { areaOn = id; },
    update(time, h, camera, big) {
      group.visible = h > 0.004;
      if (!group.visible) return;
      if (!drawn) this.relabel();
      const spin = between(h, 0.2, 0.9);
      core.scale.setScalar(0.001 + between(h, 0.05, 0.6));
      core.rotation.y = time * 0.12;
      plates.forEach((p, i) => {
        const d = p.userData, k = between(h, 0.25 + i * 0.018, 0.62 + i * 0.018);
        const on = hovered ? hovered === d.id : areaOn ? areaOn === d.area : null;
        d.lift = lerp(d.lift, on ? 1 : 0, 0.12);
        const a = (1 - k) * 1.4;
        const cx = d.home.x * k, cz = d.home.z * k;
        p.position.set(cx * Math.cos(a) - cz * Math.sin(a), Math.sin(time * 0.7 + i * 0.9) * 0.05 + d.lift * 0.62 + (1 - k) * -3, cx * Math.sin(a) + cz * Math.cos(a));
        p.scale.setScalar(big * (0.001 + k) * (1 + d.lift * 0.16));
        p.quaternion.copy(camera.quaternion);
        const dim = on === false ? 0.34 : 1;
        d.dim = lerp(d.dim ?? 1, dim, 0.12);
        d.face.color.setScalar(d.dim * this.glare);
        const arr = links[i].geometry.attributes.position;
        from.set(p.position.x, 0, p.position.z).normalize().multiplyScalar(1.85);
        to.copy(p.position); to.y -= 0.5;
        arr.setXYZ(0, from.x, 0, from.z); arr.setXYZ(1, to.x, to.y, to.z); arr.needsUpdate = true;
        links[i].material.opacity = 0.55 * spin * d.dim;
        const u = (time * 0.22 + pseudo(i + 3)) % 1, dir = i % 2 ? u : 1 - u;
        from.lerp(to, dir);
        dots.setMatrixAt(i, M.compose(from, none, unit.setScalar(Math.sin(u * Math.PI) * spin * (d.dim > 0.6 ? 1 : 0.4))));
      });
      dots.instanceMatrix.needsUpdate = true;
    },
  };
}

// Also used by tools/films to render the videos in the same style.
export { studio, materials, box, tube, valveBody, buildMark, buildLine, buildGantry, buildRobot, buildStore, buildControl, buildMore };
