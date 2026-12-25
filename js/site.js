// Page behaviour: menu, scale gauge, click-around Suite, flows, request form.
import { AREAS, MODULES, FLOWS, byId } from './suite-data.js';
import { startApp, openModule } from './suite-app.js';
import { startDemo } from './signal-demo.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const icon = (id) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${byId[id].icon}"/></svg>`;
$('#year').textContent = new Date().getFullYear();

/* ── Menu ───────────────────────────────────────────────────── */
const menu = $('#menu'), menuBtn = $('#menu-btn');
const setMenu = (open) => {
  menu.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', open);
  menuBtn.firstElementChild.textContent = open ? 'Close' : 'Menu';
};
menuBtn.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
});

/* ── Gauge and current menu entry ───────────────────────────── */
const needle = $('#gauge i');
const links = $$('#menu a:not(.btn)').map((a) => [a, $(a.hash)]);
let queued = false;
function onScroll() {
  queued = false;
  const max = document.documentElement.scrollHeight - innerHeight;
  needle.style.transform = `translateY(${(scrollY / Math.max(1, max)) * (innerHeight - 103)}px)`;
  let current = null;
  for (const [a, el] of links) if (el.getBoundingClientRect().top < innerHeight * 0.45) current = a;
  for (const [a] of links) a === current ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
}
addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } }, { passive: true });
addEventListener('resize', onScroll);
onScroll();

/* ── Suite groups on the 3D ring ────────────────────────────── */
let scene = null, areaPinned = null;
const areaBox = $('#areas'), areaText = $('#area-text'), areaHint = areaText.textContent;
areaBox.innerHTML = AREAS.map((a) => `<button type="button" aria-pressed="false" data-area="${a.id}">${a.name}</button>`).join('');
function showArea(id) {
  const a = AREAS.find((x) => x.id === id);
  areaText.textContent = a ? `${a.text} ${MODULES.filter((m) => m.area === id).map((m) => m.name).join(', ')}.` : areaHint;
  scene?.area(id);
}
for (const b of $$('button', areaBox)) {
  const id = b.dataset.area;
  b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') showArea(id); });
  b.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') showArea(areaPinned); });
  b.addEventListener('click', () => {
    areaPinned = areaPinned === id ? null : id;
    $$('button', areaBox).forEach((x) => x.setAttribute('aria-pressed', x.dataset.area === areaPinned));
    showArea(areaPinned);
  });
}

/* ── Click-around Suite ─────────────────────────────────────── */
startApp($('#suite-app'), { reduced });
addEventListener('orpulus:module', (e) => {
  openModule(e.detail.id);
  $('#suite-app').scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
});

/* ── Flows ──────────────────────────────────────────────────── */
const tabs = $('#flow-tabs'), flowBox = $('#flow');
tabs.innerHTML = FLOWS.map((f) => `<button type="button" role="tab" id="tab-${f.id}" aria-controls="flow" data-id="${f.id}">${f.name}</button>`).join('');
function showFlow(id, focus) {
  const f = FLOWS.find((x) => x.id === id);
  for (const b of $$('button', tabs)) {
    const on = b.dataset.id === id;
    b.setAttribute('aria-selected', on);
    b.tabIndex = on ? 0 : -1;
    if (on && focus) { b.focus(); b.scrollIntoView({ inline: 'nearest', block: 'nearest' }); }
  }
  flowBox.setAttribute('aria-labelledby', `tab-${id}`);
  flowBox.innerHTML = `<p>${f.lead}</p><ol class="track">${f.steps.map(([m, text], i) =>
    `<li style="--i:${i}"><span class="node">${icon(m)}</span><b>${byId[m].name}</b><p>${text}</p></li>`).join('')}</ol>`;
}
tabs.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) showFlow(b.dataset.id); });
tabs.addEventListener('keydown', (e) => {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (!step) return;
  e.preventDefault();
  const i = FLOWS.findIndex((f) => $(`#tab-${f.id}`).getAttribute('aria-selected') === 'true');
  showFlow(FLOWS[(i + step + FLOWS.length) % FLOWS.length].id, true);
});
showFlow('ship');
// Replay the path the first time it comes into view.
const flowSeen = new IntersectionObserver((es) => {
  if (es.some((e) => e.isIntersecting)) { flowSeen.disconnect(); showFlow($('[aria-selected="true"]', tabs).dataset.id); }
}, { threshold: 0.35 });
flowSeen.observe(flowBox);

startDemo({ icon, reduced });

/* ── Request form ───────────────────────────────────────────── */
const form = $('#demo-form'), msg = $('#form-msg'), KEY = 'orpulus-request';
const fields = ['name', 'company', 'email', 'message'];
try {
  const kept = JSON.parse(sessionStorage.getItem(KEY) || '{}');
  for (const f of fields) if (typeof kept[f] === 'string') form.elements[f].value = kept[f];
} catch { /* storage may be blocked */ }
form.addEventListener('input', () => {
  try { sessionStorage.setItem(KEY, JSON.stringify(Object.fromEntries(fields.map((f) => [f, form.elements[f].value])))); } catch { /* fine */ }
});
const say = (text, good) => { msg.textContent = text; msg.classList.toggle('good', !!good); };
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const problems = { name: 'your name', company: 'your company', email: 'a valid email address' };
  const wrong = Object.keys(problems).filter((f) => {
    const el = form.elements[f], bad = !el.value.trim() || !el.checkValidity();
    bad ? el.setAttribute('aria-invalid', 'true') : el.removeAttribute('aria-invalid');
    return bad;
  });
  if (wrong.length) {
    say(`Please add ${wrong.map((f) => problems[f]).join(' and ').replace(/ and (?=.* and )/g, ', ')}.`);
    form.elements[wrong[0]].focus();
    return;
  }
  const btn = $('button[type=submit]', form);
  btn.disabled = true; btn.textContent = 'Sending';
  try {
    const res = await fetch('api/demo.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(form))) });
    const out = await res.json();
    if (!out.success) throw Object.assign(new Error(out.message), { shown: res.status === 422 || res.status === 429 });
    say(out.message, true);
    form.reset();
    try { sessionStorage.removeItem(KEY); } catch { /* fine */ }
  } catch (err) {
    say(err.shown ? err.message : 'Your request did not go through. Please email hello@orpulus.com and we will take it from there.');
  } finally {
    btn.disabled = false; btn.textContent = 'Send request';
  }
});

/* ── 3D scene, loaded last so the text is never held up ─────── */
const root = document.documentElement;
try {
  const { startScene } = await import('./scene.js');
  scene = startScene($('#scene'), { reduced });
  root.classList.add('gl');
  document.fonts?.ready.then(() => scene.redrawLabels());
} catch (err) {
  console.warn('3D scene is off:', err);
  root.classList.add('no-gl');
}
