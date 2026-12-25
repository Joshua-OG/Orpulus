// "Watch it being made" (five films) and the race between big batches and
// one-piece flow.

/* ── Films ──────────────────────────────────────────────────── */
// Rendered by tools/films. [file, name, what you see, module, what the Suite does]
const FILMS = [
  ['cut', 'Cutting', 'A cutter skims a raw block flat, one pass at a time.', 'spc', 'Process control follows the size of every part and warns you before the cutter wears out.'],
  ['weld', 'Joining', 'Two robots weld a frame while the next one is loaded behind the screen.', 'cmms', 'Maintenance plans robot service for a time when the line is free.'],
  ['assemble', 'Assembly', 'A cover goes on, and four bolts are tightened to the right torque.', 'mes', 'Production checks each bolt and will not move on until all four are right.'],
  ['inspect', 'Checking', 'A scanner measures the part all the way around.', 'qms', 'Quality keeps the results with the part, so you can prove it was good.'],
  ['ship', 'Shipping', 'Cartons are stacked on a cart that drives itself to the dock.', 'wms', 'Warehouse prints the labels and knows what is on every pallet.'],
];
export function startFilms({ icon, reduced }) {
  const video = document.getElementById('film'), list = document.getElementById('film-list'), text = document.getElementById('film-text'), btn = document.getElementById('film-play');
  let at = 0, want = !reduced, inView = false, bars;
  list.innerHTML = FILMS.map((f, i) => `<li><button type="button" data-i="${i}"><img src="video/${f[0]}.jpg" alt="" width="160" height="90" loading="lazy"/><span>${f[1]}</span><i><b></b></i></button></li>`).join('');
  bars = [...list.querySelectorAll('i b')];
  const run = () => { if (want && inView) video.play().catch((e) => { if (e.name === 'NotAllowedError') { want = false; label(); } }); else video.pause(); };
  const label = () => { btn.textContent = want ? 'Pause' : 'Play'; };
  function load(i) {
    at = i;
    const [file, name, see, mod, does] = FILMS[i];
    video.poster = `video/${file}.jpg`; video.src = `video/${file}.mp4`;
    video.setAttribute('aria-label', `${name}: ${see}`);
    [...list.children].forEach((li, k) => { const b = li.firstElementChild; k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); bars[k].style.transform = 'scaleX(0)'; });
    text.innerHTML = `<div><h3>${name}</h3><p>${see}</p></div><div class="mean"><h4>${icon(mod)}Meanwhile in the Suite</h4><p>${does}</p><button type="button" class="btn small ghost" data-open="${mod}">Try it in the demo</button></div>`;
    run();
  }
  list.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { want = true; label(); load(+b.dataset.i); } });
  text.addEventListener('click', (e) => { const b = e.target.closest('[data-open]'); if (b) dispatchEvent(new CustomEvent('orpulus:module', { detail: { id: b.dataset.open } })); });
  btn.addEventListener('click', () => { want = !want; label(); run(); });
  video.addEventListener('ended', () => load((at + 1) % FILMS.length));
  const tick = () => { if (!video.paused && video.duration) bars[at].style.transform = `scaleX(${video.currentTime / video.duration})`; if (inView) requestAnimationFrame(tick); };
  // Nothing is downloaded until the section is near.
  const near = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { near.disconnect(); load(0); } }, { rootMargin: '600px' });
  near.observe(video);
  new IntersectionObserver((es) => { const was = inView; inView = es.at(-1).isIntersecting; run(); if (inView && !was) requestAnimationFrame(tick); }, { threshold: 0.3 }).observe(video);
  label();
}

/* ── Batches against one-piece flow ─────────────────────────── */
// Ten parts, four steps, one minute per part and step. The clock is worked
// out, not made up: a batch only moves on when its last part is finished.
const PARTS = 10, STEPS = ['Cut', 'Weld', 'Fit', 'Check'], SPEED = 0.45;   // seconds on screen per minute
function schedule(batch) {
  const out = Array.from({ length: PARTS }, () => []);                        // [arrives, starts, ends] per step
  STEPS.forEach((_, s) => {
    let free = 0;
    for (let p = 0; p < PARTS; p++) {
      const last = Math.min(PARTS, (Math.floor(p / batch) + 1) * batch) - 1;
      const arrives = s ? out[last][s - 1][2] : 0, starts = Math.max(free, arrives);
      out[p].push([arrives, starts, starts + 1]); free = starts + 1;
    }
  });
  return out;
}
export function startRace({ reduced }) {
  const box = document.getElementById('race'), again = document.getElementById('race-again'), size = document.getElementById('race-size'), sum = document.getElementById('race-sum');
  let rows = [], clock = 0, last = 0, on = false, raf = 0;
  function build(batch) {
    size.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.size === batch));
    rows = [[batch, `Moving parts in groups of ${batch}`], [1, 'Moving parts one at a time']].map(([n, name]) => { const plan = schedule(n); return { n, name, plan, first: plan[n - 1][3][2], end: plan[PARTS - 1][3][2] }; });
    box.innerHTML = rows.map((r) => `<div class="lane"><div class="lane-head"><h4>${r.name}</h4><p></p></div><div class="floor">${['Waiting', ...STEPS, 'Done'].map((s, i) => `<div class="stop${i && i < 5 ? ' mach' : ''}"><span>${s}</span></div>`).join('')}${Array.from({ length: PARTS }, () => '<i></i>').join('')}</div></div>`).join('');
    rows.forEach((r, k) => { const el = box.children[k]; r.el = el; r.dots = [...el.querySelectorAll('i')]; r.out = el.querySelector('p'); r.works = [...el.querySelectorAll('.mach')]; });
    const [a, b] = rows;
    sum.innerHTML = `<b>${a.end} minutes against ${b.end}.</b> Same people, same machines, same ten parts. The first good parts are ready after ${b.first} minutes instead of ${a.first}, so a mistake shows up right away.`;
    clock = reduced ? a.end : 0; last = 0; draw(); start();
  }
  function draw() {
    for (const r of rows) {
      const stacks = {}; let done = 0; const busy = new Set();
      r.dots.forEach((d, p) => {
        const plan = r.plan[p]; let col = 0, state = 'wait';
        for (let s = 0; s < 4; s++) if (clock >= plan[s][0]) { col = s + 1; state = clock < plan[s][1] ? 'wait' : clock < plan[s][2] ? 'run' : 'made'; }
        if (clock >= plan[3][2]) { col = 5; state = 'done'; done++; }
        if (clock === 0) { col = 0; state = 'wait'; }
        const work = state === 'run'; if (work) busy.add(col);
        const k = work ? 0 : (stacks[col] = (stacks[col] ?? -1) + 1);
        // Working parts sit on the machine; the others wait in rows of five below it.
        d.style.left = `${(col + (work ? 0.5 : 0.18 + (k % 5) * 0.16)) * (100 / 6)}%`;
        d.style.top = work ? '54px' : `${98 + Math.floor(k / 5) * 20}px`;
        d.className = state;
      });
      r.works.forEach((w, i) => w.classList.toggle('busy', busy.has(i + 1)));
      const t = Math.min(clock, r.end);
      r.out.innerHTML = `<b>${Math.floor(t)} min</b> ${done === PARTS ? 'all 10 finished' : `${done} of 10 finished`}`;
      r.el.classList.toggle('over', done === PARTS);
    }
  }
  function frame(t) {
    if (last) clock = Math.min(rows[0].end, clock + Math.min(0.1, (t - last) / 1000) / SPEED);
    last = t; draw();
    if (on && clock < rows[0].end) raf = requestAnimationFrame(frame); else raf = 0;
  }
  function start() { if (on && !raf && !reduced && clock < rows[0].end) { last = 0; raf = requestAnimationFrame(frame); } }
  size.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) build(+b.dataset.size); });
  again.addEventListener('click', () => build(rows[0].n));
  new IntersectionObserver((es) => { on = es.at(-1).isIntersecting; start(); }, { threshold: 0.3 }).observe(box);
  build(10);
}
