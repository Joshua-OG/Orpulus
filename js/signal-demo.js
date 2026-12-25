// "Wear out a tool": a small control chart that reacts like the Suite does.
// Sizes are random around 25 mm; tool wear moves the average up. Two common
// control-chart rules raise the signal: one part outside the limits, or eight
// parts in a row on the same side of the target.
const TARGET = 25, SIGMA = 0.004, LIMIT = 3 * SIGMA, KEEP = 30, BEAT = 850;

const STEPS = [
  ['spc', 'Process control', 'Watching every part', (why) => why],
  ['qms', 'Quality', 'Ready to open a record', () => 'Record opened, chart attached'],
  ['wms', 'Warehouse', 'Stock is free to use', () => '12 parts blocked on the shelf'],
  ['mes', 'Production', 'Line is running', () => 'Line 1 stopped, operator told why'],
];
const ENDINGS = {
  rework: '12 parts sent to rework. The drill was changed, and the line is running again.',
  scrap: '12 parts scrapped and taken out of stock. The drill was changed, and the line is running again.',
  release: '12 parts released, with your name and the reason on record. The drill was changed, and the line is running again.',
};

export function startDemo({ icon, reduced }) {
  const $ = (id) => document.getElementById(id);
  const chart = $('demo-chart'), wear = $('wear'), steps = $('demo-steps'), stateEl = $('demo-state');
  const choice = $('demo-choice'), log = $('demo-log'), read = $('demo-read'), pause = $('demo-pause');
  const body = $('demo-table').tBodies[0];
  let pts = [], nr = 1180, held = false, paused = false, inView = false, hover = null, timers = [], since = 0;

  const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
  const shift = () => (wear.value / 100) ** 1.4 * 3.6 * SIGMA;
  const calm = () => { let g; do g = gauss(); while (Math.abs(g) > 2.4); return g; };
  function add() {
    let off = shift() + calm() * SIGMA * 0.85;
    // Chance alone puts 8 in a row on one side now and then. With a fresh tool
    // that would look like a false alarm, so break the run.
    const run = pts.slice(-7);
    if (shift() < SIGMA * 0.3 && run.length === 7 && run.every((p) => (p.v - TARGET) * off > 0)) off = -off;
    pts.push({ nr: ++nr, v: TARGET + off, bad: false });
    if (pts.length > KEEP) pts.shift();
    since++;
  }
  const seed = () => { while (pts.length < 22) { add(); if (rule()) pts.pop(); } since = 0; };

  function rule() {
    const last = pts.at(-1);
    if (Math.abs(last.v - TARGET) > LIMIT) return 'One part is outside the limits';
    const run = pts.slice(-8);
    if (run.length === 8 && since >= 8 && (run.every((p) => p.v > TARGET) || run.every((p) => p.v < TARGET))) return '8 parts in a row on one side: it is drifting';
    return null;
  }

  function drawSteps(reached, why, done) {
    steps.innerHTML = STEPS.map(([id, name, idle, act], i) => `<li class="${i < reached ? (done ? 'done' : 'on') : ''}">${icon(id)}<div><b>${name}</b><span>${done ? 'Cleared and back to normal' : i < reached ? act(why) : idle}</span></div></li>`).join('');
  }
  function setState(cls, text) { stateEl.className = `state ${cls}`; stateEl.textContent = text; }

  function signal(why) {
    held = true;
    pts.at(-1).bad = true;
    log.textContent = '';
    setState('hold', 'On hold');
    timers = STEPS.map((_, i) => setTimeout(() => {
      drawSteps(i + 1, why);
      if (i === STEPS.length - 1) { choice.hidden = false; log.textContent = `${why}. The line is stopped and 12 parts are on hold.`; }
    }, reduced ? 0 : 350 + i * 620));
  }

  choice.addEventListener('click', (e) => {
    const c = e.target.closest('button')?.dataset.choice;
    if (!c) return;
    timers.forEach(clearTimeout);
    choice.hidden = true;
    wear.value = 0; label();
    held = false; since = 0;
    drawSteps(4, '', true);
    setState('ok', 'Running');
    log.textContent = ENDINGS[c];
    wear.focus({ preventScroll: true });
    timers = [setTimeout(() => { if (!held) drawSteps(0); }, 5000)];
  });

  const label = () => { $('wear-out').textContent = ['New', 'Slightly worn', 'Worn', 'Badly worn'][Math.min(3, Math.floor(wear.value / 26))]; };
  wear.addEventListener('input', label);
  pause.addEventListener('click', () => {
    paused = !paused;
    pause.textContent = paused ? 'Resume' : 'Pause';
    if (!held) paused ? setState('wait', 'Paused') : setState('ok', 'Running');
  });

  /* ── Chart ─────────────────────────────────────────────────── */
  const fmt = (v) => v.toFixed(3);
  function draw() {
    const W = chart.clientWidth, H = chart.clientHeight;
    if (!W) return;
    const L = 58, R = 18, T = 14, B = 26, top = TARGET + 0.0225, low = TARGET - 0.0165;
    const x = (i) => L + ((W - L - R) * i) / (KEEP - 1), y = (v) => T + ((H - T - B) * (top - Math.min(top, v))) / (top - low);
    const lim = (v, name) => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="#a3b0c4" stroke-width="1.5" stroke-dasharray="6 4"/><text x="${L + 6}" y="${y(v) + (v > TARGET ? -7 : 17)}">${name}</text>`;
    const h = hover != null && pts[hover];
    let tip = '';
    if (h) {
      const tx = Math.min(W - 150, Math.max(L, x(hover) - 70)), ty = y(h.v) > 90 ? y(h.v) - 66 : y(h.v) + 16;
      tip = `<line x1="${x(hover)}" x2="${x(hover)}" y1="${T}" y2="${H - B}" stroke="#64748b"/><g transform="translate(${tx} ${ty})"><rect width="140" height="50" rx="8" fill="#1a2332" stroke="#475569"/><text x="12" y="20" style="fill:#fff;font-weight:600">${fmt(h.v)} mm</text><text x="12" y="39">Part ${h.nr}</text></g>`;
    }
    const lx = (i) => x(i).toFixed(1), ly = (p) => y(p.v).toFixed(1);
    chart.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Control chart of the last ${pts.length} bore sizes. Latest: ${fmt(pts.at(-1).v)} mm.">
      <line x1="${L}" x2="${W - R}" y1="${y(TARGET)}" y2="${y(TARGET)}" stroke="#334155"/>
      ${lim(TARGET + LIMIT, 'Upper limit 25.012')}${lim(TARGET - LIMIT, 'Lower limit 24.988')}
      <text x="${L - 10}" y="${y(TARGET) + 4}" text-anchor="end">25.000</text>
      <polyline points="${pts.map((p, i) => `${lx(i)},${ly(p)}`).join(' ')}" fill="none" stroke="#818cf8" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
      ${pts.map((p, i) => `<circle cx="${lx(i)}" cy="${ly(p)}" r="${p.bad ? 7 : 4}" fill="${p.bad ? '#f43f5e' : '#818cf8'}" stroke="#0d1117" stroke-width="2"/>`).join('')}
      <text x="${L}" y="${H - 5}">Older</text><text x="${W - R}" y="${H - 5}" text-anchor="end">Newest part</text>${tip}</svg>`;
    const near = pts.slice(-8), mean = near.reduce((s, p) => s + p.v, 0) / near.length;
    read.textContent = `Average of the last 8: ${fmt(mean)} mm`;
    body.innerHTML = pts.slice(-8).reverse().map((p) => `<tr><td>${p.nr}</td><td>${fmt(p.v)}</td><td>${Math.abs(p.v - TARGET) > LIMIT ? 'Outside the limits' : p.bad ? 'Drifting' : 'Good'}</td></tr>`).join('');
  }
  chart.addEventListener('pointermove', (e) => {
    const b = chart.getBoundingClientRect(), i = Math.round(((e.clientX - b.left - 58) / (b.width - 76)) * (KEEP - 1));
    hover = i >= 0 && i < pts.length ? i : null; draw();
  });
  chart.addEventListener('pointerleave', () => { hover = null; draw(); });

  const size = new ResizeObserver(draw);
  const view = new IntersectionObserver((es) => { inView = es.at(-1).isIntersecting; });
  seed(); drawSteps(0); size.observe(chart); view.observe(chart);
  setInterval(() => {
    if (!inView || paused || held || document.hidden) return;
    add();
    const why = rule();
    if (why) signal(why);
    draw();
  }, BEAT);
}
