// The animated plant map: follows an everyday job from place to place.
// Jobs come from FLOWS in suite-data.js; each step names a place on the map.
import { FLOWS, byId } from './suite-data.js';

// Nine places on a 3 x 3 grid, with aisles between them, in a 720 x 562 box.
const CELL = { w: 208, h: 142 }, GAP = 32, PAD = 16, TOP = 32, HIGH = TOP + CELL.h * 3 + GAP * 2 + 40;
const PLACES = {
  customer: ['Customers', 0, 0], office: ['Office', 1, 0], supplier: ['Suppliers', 2, 0],
  shipping: ['Shipping', 0, 1], line: ['Line 1', 1, 1], receiving: ['Receiving', 2, 1],
  quality: ['Quality', 0, 2], maintenance: ['Maintenance', 1, 2], warehouse: ['Warehouse', 2, 2],
};
const corner = (id) => [PAD + PLACES[id][1] * (CELL.w + GAP), TOP + PLACES[id][2] * (CELL.h + GAP)];

// Small moving pictures, drawn in a 176 x 74 box at the bottom of each place.
const ART = {
  customer: '<g class="drive"><path class="f" d="M34 20h66v34H34z"/><path class="g" d="M102 32h20l12 12v10h-32z"/><circle class="k" cx="52" cy="57" r="8"/><circle class="k" cx="116" cy="57" r="8"/></g><path class="l" d="M4 67h168"/>',
  supplier: '<g class="drive slow"><path class="g" d="M34 20h66v34H34z"/><path class="f" d="M102 32h20l12 12v10h-32z"/><circle class="k" cx="52" cy="57" r="8"/><circle class="k" cx="116" cy="57" r="8"/></g><path class="l" d="M4 67h168"/>',
  office: '<path class="l" d="M10 66h156M54 66v-8M44 58h20M118 66v-8M108 58h20"/><rect class="k" x="26" y="16" width="56" height="40" rx="4"/><rect class="k" x="90" y="16" width="56" height="40" rx="4"/><path class="s draw" pathLength="1" d="M32 46l10-10 9 6 11-16 12 8"/><g class="f"><path class="grow g1" d="M99 26h8v24h-8z"/><path class="grow g2" d="M113 32h8v18h-8z"/><path class="grow g3" d="M127 22h8v28h-8z"/></g>',
  line: '<path class="l" d="M4 60h168"/><path class="belt" d="M4 66h168"/><g class="ride"><path class="f" d="M-26 42h18v16h-18zM32 42h18v16H32zM90 42h18v16H90zM148 42h18v16h-18z"/></g><g class="press"><path class="g" d="M34 0h14v20H34z"/><path class="k" d="M30 20h22v8H30z"/></g><g class="press p2"><path class="g" d="M92 0h14v20H92z"/><path class="k" d="M88 20h22v8H88z"/></g><g class="press p3"><path class="g" d="M150 0h14v20h-14z"/><path class="k" d="M146 20h22v8h-22z"/></g>',
  shipping: '<path class="l" d="M8 66h160"/><path class="k" d="M20 58h52v6H20zM104 58h52v6h-52z"/><g class="f"><path d="M22 36h23v21H22zM47 36h23v21H47z"/><path class="drop" d="M34 13h23v21H34z"/><path d="M106 36h23v21h-23zM131 36h23v21h-23z"/><path class="drop d2" d="M118 13h23v21h-23z"/></g>',
  receiving: '<path class="l" d="M8 66h160"/><g class="lift"><path class="g" d="M54 34h26l8 14v10H50V40z"/><path class="l" d="M94 14v46h22"/><path class="f raise" d="M97 38h20v20H97z"/><circle class="k" cx="60" cy="60" r="6"/><circle class="k" cx="82" cy="60" r="6"/></g>',
  quality: '<path class="l" d="M10 16h156M10 60h156" stroke-dasharray="5 4"/><path class="s draw" pathLength="1" d="M12 40l18-9 17 13 18-20 18 17 18-9 18 14 18-19 24 9"/><path class="scan" d="M12 8v58"/>',
  maintenance: '<g class="cog"><circle class="g" cx="70" cy="36" r="19"/><path class="cogs" d="M70 10v52M44 36h52M51.6 17.6l36.8 36.8M88.4 17.6L51.6 54.4"/><circle class="h" cx="70" cy="36" r="8"/></g><g class="cog rev"><circle class="f" cx="112" cy="46" r="13"/><path class="cogs c2" d="M112 28v36M94 46h36M99.3 33.3l25.4 25.4M124.7 33.3L99.3 58.7"/><circle class="h" cx="112" cy="46" r="5"/></g>',
  warehouse: '<path class="l" d="M12 4v64M88 4v64M164 4v64M12 34h152M12 66h152"/><g class="f"><path d="M20 14h16v18H20zM40 14h16v18H40zM96 14h16v18H96zM20 46h16v18H20zM60 46h16v18H60zM116 46h16v18h-16zM136 46h16v18h-16z"/><path class="blink" d="M60 14h16v18H60z"/><path class="blink b2" d="M136 14h16v18h-16z"/></g>',
};
const CARRY = {
  note: '<circle r="19"/><path class="i" d="M-10-7h20V7h-20zM-10-7L0 1l10-8"/>',
  box: '<circle r="19"/><path class="i" d="M-9-5L0-10l9 5v10L0 10l-9-5zM-9-5L0 0l9-5M0 0v10"/>',
  person: '<circle r="19"/><path class="i" d="M0-2a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM-9 11c0-6 4-9 9-9s9 3 9 9"/>',
};

// Things travel by the aisles: out of the top right corner of a place, along
// the aisle above it, down a side aisle if needed, and into the next place.
function route(from, to) {
  const [ax, ay] = corner(from), [bx, by] = corner(to), inX = CELL.w - 32, inY = 28;
  const A = [ax + inX, ay + inY], B = [bx + inX, by + inY];
  if (from === to) return [A];
  const [, ca, ra] = PLACES[from], [, cb, rb] = PLACES[to], up = ay - GAP / 2, down = by - GAP / 2;
  if (ra === rb) return [A, [A[0], up], [B[0], up], B];
  const right = cb > ca || (cb === ca && ca < 2), x = right ? ax + CELL.w + GAP / 2 : ax - GAP / 2;
  return [A, [A[0], up], [x, up], [x, down], [B[0], down], B];
}
const dpath = (pts) => 'M' + pts.map((p) => p.join(' ')).join('L');

export function startMap({ icon, reduced }) {
  const $ = (id) => document.getElementById(id);
  const tabs = $('flow-tabs'), map = $('flow-map'), steps = $('flow-steps'), lead = $('flow-lead'), play = $('flow-play'), panel = $('flow');
  let flow = FLOWS[0], step = 0, playing = !reduced, seen = false, wait = 0, raf = 0;

  tabs.innerHTML = FLOWS.map((f) => `<button type="button" role="tab" id="tab-${f.id}" aria-controls="flow" data-id="${f.id}">${f.name}</button>`).join('');
  map.innerHTML = `<svg viewBox="0 0 720 ${HIGH}" aria-hidden="true">
    <path class="road" d="M${PAD + CELL.w + GAP / 2} 16V${HIGH - 24}M${PAD + CELL.w * 2 + GAP * 1.5} 16V${HIGH - 24}${[0, 1, 2, 3].map((r) => `M4 ${TOP - GAP / 2 + r * (CELL.h + GAP)}H716`).join('')}"/>
    ${Object.entries(PLACES).map(([id, [name]]) => { const [x, y] = corner(id); return `<g class="place" data-place="${id}" transform="translate(${x} ${y})"><rect width="${CELL.w}" height="${CELL.h}" rx="14"/><text x="16" y="34">${name}</text><g class="art" transform="translate(16 56)">${ART[id]}</g></g>`; }).join('')}
    <path class="trail"/><path class="trail live"/><g class="token"></g></svg>`;
  const live = map.querySelector('.live'), trail = map.querySelector('.trail'), token = map.querySelector('.token');
  const place = (id) => map.querySelector(`[data-place="${id}"]`);

  function mark() {
    map.querySelectorAll('.place').forEach((p) => p.classList.toggle('on', p.dataset.place === flow.steps[step][2]));
    [...steps.children].forEach((li, i) => { li.classList.toggle('done', i < step); const b = li.firstElementChild; i === step ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); });
  }
  function moveTo(i, animate = true) {
    cancelAnimationFrame(raf); clearTimeout(wait);
    const from = flow.steps[Math.max(0, i - 1)][2], to = flow.steps[i][2], pts = route(from, to);
    step = i;
    trail.setAttribute('d', flow.steps.slice(1, i).map((s, k) => dpath(route(flow.steps[k][2], s[2]))).join('') || 'M0 0');
    live.setAttribute('d', dpath(pts));
    const len = pts.length > 1 ? live.getTotalLength() : 0, ms = reduced || !animate ? 0 : 400 + len * 2.2, t0 = performance.now();
    token.innerHTML = CARRY[flow.steps[i][3]];
    live.style.strokeDasharray = `${len} ${len || 1}`;
    if (len) map.querySelectorAll('.place').forEach((p) => p.classList.remove('on'));
    const tick = (t) => {
      const u = ms ? Math.min(1, (t - t0) / ms) : 1, e = u < 0.5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2;
      const p = len ? live.getPointAtLength(len * e) : { x: pts[0][0], y: pts[0][1] };
      token.setAttribute('transform', `translate(${p.x} ${p.y})`);
      live.style.strokeDashoffset = len * (1 - e);
      if (u < 1) { raf = requestAnimationFrame(tick); return; }
      mark();
      if (playing && seen) wait = setTimeout(() => moveTo((step + 1) % flow.steps.length), step === flow.steps.length - 1 ? 3800 : 1900);
    };
    tick(t0);
  }
  function setPlay(on) { playing = on; play.textContent = on ? 'Pause' : 'Play'; if (on) moveTo((step + 1) % flow.steps.length); else clearTimeout(wait); }
  function show(id, focus) {
    flow = FLOWS.find((f) => f.id === id);
    for (const b of tabs.children) { const on = b.dataset.id === id; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); }
    panel.setAttribute('aria-labelledby', `tab-${id}`);
    lead.textContent = flow.lead;
    steps.innerHTML = flow.steps.map(([m, text], i) => `<li><button type="button" data-step="${i}"><span class="node">${icon(m)}</span><span><b>${byId[m].name}</b>${text}</span></button></li>`).join('');
    steps.classList.toggle('long', flow.steps.length > 6);
    mark(); moveTo(0);
  }
  tabs.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) show(b.dataset.id); });
  tabs.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    show(FLOWS[(FLOWS.indexOf(flow) + d + FLOWS.length) % FLOWS.length].id, true);
  });
  steps.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { if (playing) { playing = false; play.textContent = 'Play'; } moveTo(+b.dataset.step); } });
  play.addEventListener('click', () => setPlay(!playing));
  play.textContent = playing ? 'Pause' : 'Play';
  new IntersectionObserver((es) => {
    seen = es.at(-1).isIntersecting;
    map.classList.toggle('resting', !seen);
    if (seen && playing) { clearTimeout(wait); wait = setTimeout(() => moveTo((step + 1) % flow.steps.length), 1200); } else clearTimeout(wait);
  }, { threshold: 0.25 }).observe(map);
  show('ship');
}
