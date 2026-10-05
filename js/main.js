/* ═══════════════════════════════════════════════════
   ORPULUS — MAIN JAVASCRIPT
═══════════════════════════════════════════════════ */

'use strict';

/* ── Tabs ──────────────────────────────────────── */
function showTab(id) {
  document.querySelectorAll('.tab-page').forEach(p => p.classList.remove('active'));
  const target = document.getElementById('tab-' + id);
  if (!target) return;
  target.classList.add('active');

  document.querySelectorAll('[data-tab]').forEach(btn => {
    const active = btn.dataset.tab === id;
    btn.classList.toggle('active', active);
    if (btn.hasAttribute('aria-selected')) btn.setAttribute('aria-selected', String(active));
  });

  window.scrollTo({ top: 0, behavior: 'instant' });
  closeMobileMenu();
  initReveal();

  if (id === 'software') setTimeout(animateProgressBars, 400);

  history.replaceState(null, '', '#' + id);
}

document.querySelectorAll('[data-tab]').forEach(btn => {
  btn.addEventListener('click', e => { e.preventDefault(); showTab(btn.dataset.tab); });
});


/* ── Mobile Menu ───────────────────────────────── */
const ham       = document.getElementById('ham');
const mobileNav = document.getElementById('mobileMenu');

function closeMobileMenu() {
  mobileNav.classList.remove('open');
  ham.classList.remove('open');
  ham.setAttribute('aria-expanded', 'false');
}

ham.addEventListener('click', () => {
  const open = mobileNav.classList.toggle('open');
  ham.classList.toggle('open', open);
  ham.setAttribute('aria-expanded', String(open));
});
document.addEventListener('click', e => {
  if (!ham.contains(e.target) && !mobileNav.contains(e.target)) closeMobileMenu();
});


/* ── Nav scroll tint ───────────────────────────── */
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 30);
}, { passive: true });


/* ── Countdown Timer ───────────────────────────── */
const LAUNCH_DATE = new Date('2026-08-11T00:00:00');
const cdEls = {
  d: document.getElementById('cd-d'),
  h: document.getElementById('cd-h'),
  m: document.getElementById('cd-m'),
  s: document.getElementById('cd-s'),
};
let prev = { d: -1, h: -1, m: -1, s: -1 };

function pad(n, len = 2) { return String(n).padStart(len, '0'); }

function tickCountdown() {
  const diff = LAUNCH_DATE - Date.now();
  if (diff <= 0) {
    const cd = document.getElementById('countdown');
    if (cd) cd.innerHTML = `<p style="font-family:var(--font-display);font-size:2rem;background:linear-gradient(135deg,var(--accent-light),var(--cyan));-webkit-background-clip:text;-webkit-text-fill-color:transparent;letter-spacing:.1em;">WE ARE LIVE</p>`;
    return;
  }
  const d = Math.floor(diff / 86400000);
  const h = Math.floor(diff % 86400000 / 3600000);
  const m = Math.floor(diff % 3600000  / 60000);
  const s = Math.floor(diff % 60000    / 1000);

  function update(el, val, prevVal, digits) {
    if (!el || val === prevVal) return;
    el.textContent = pad(val, digits);
    el.classList.remove('cd-flip');
    void el.offsetWidth;
    el.classList.add('cd-flip');
  }
  update(cdEls.d, d, prev.d, 3);
  update(cdEls.h, h, prev.h, 2);
  update(cdEls.m, m, prev.m, 2);
  update(cdEls.s, s, prev.s, 2);
  prev = { d, h, m, s };
}
tickCountdown();
setInterval(tickCountdown, 1000);


/* ── Scroll Reveal ─────────────────────────────── */
function currentTabId() {
  const active = document.querySelector('.tab-page.active');
  return active ? active.id.replace('tab-', '') : 'home';
}

function initReveal() {
  const scope = document.getElementById('tab-' + currentTabId());
  if (!scope) return;
  const obs = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('visible'); obs.unobserve(entry.target); }
    });
  }, { threshold: 0.10 });
  scope.querySelectorAll('.reveal, .reveal-left, .reveal-right').forEach(el => {
    if (!el.classList.contains('visible')) obs.observe(el);
  });
}
initReveal();


/* ── Progress Bar Animation ────────────────────── */
function animateProgressBars() {
  document.querySelectorAll('#tab-software .prog-fill[data-w]').forEach(bar => {
    bar.style.width = bar.dataset.w;
  });
}
new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) animateProgressBars(); });
}, { threshold: 0.2 }).observe(document.getElementById('tab-software') || document.body);


/* ── Filter Buttons (Software) ─────────────────── */
document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const filter = btn.dataset.filter;
    document.querySelectorAll('.app-card').forEach(card => {
      card.style.display = filter === 'all' || card.dataset.category === filter ? 'flex' : 'none';
    });
  });
});


/* ── Ripple Effect ─────────────────────────────── */
document.querySelectorAll('.btn-primary, .btn-secondary').forEach(btn => {
  btn.addEventListener('click', function (e) {
    const rect   = btn.getBoundingClientRect();
    const size   = Math.max(rect.width, rect.height);
    const x      = e.clientX - rect.left - size / 2;
    const y      = e.clientY - rect.top  - size / 2;
    const ripple = document.createElement('span');
    ripple.className = 'ripple-circle';
    Object.assign(ripple.style, { width: size + 'px', height: size + 'px', left: x + 'px', top: y + 'px' });
    btn.appendChild(ripple);
    btn.classList.add('btn-ripple');
    setTimeout(() => ripple.remove(), 700);
  });
});


/* ── Modal ─────────────────────────────────────── */
const modalOverlay = document.getElementById('modal');
const modalName    = document.getElementById('modal-name');
const modalClose   = document.getElementById('modal-close');

function openModal(name) {
  if (modalName) modalName.textContent = name ? name.split(' ')[0] : 'there';
  if (modalOverlay) {
    modalOverlay.classList.add('open');
    document.body.style.overflow = 'hidden';
    const icon = modalOverlay.querySelector('.modal-icon');
    if (icon) { icon.classList.remove('pop'); void icon.offsetWidth; icon.classList.add('pop'); }
    const path = modalOverlay.querySelector('.check-path');
    if (path) { path.classList.remove('draw'); void path.offsetWidth; path.classList.add('draw'); }
  }
}
function closeModal() {
  if (modalOverlay) { modalOverlay.classList.remove('open'); document.body.style.overflow = ''; }
}
if (modalClose) modalClose.addEventListener('click', closeModal);
if (modalOverlay) modalOverlay.addEventListener('click', e => { if (e.target === modalOverlay) closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });


/* ── Toast ─────────────────────────────────────── */
const toastEl  = document.getElementById('toast');
const toastMsg = document.getElementById('toast-msg');
let toastTimer;

function showToast(msg, isError = false) {
  if (!toastEl) return;
  toastMsg.textContent = msg;
  toastEl.classList.toggle('error', isError);
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 4500);
}


/* ── Form Submission ───────────────────────────── */
async function handleNotifyForm(formEl) {
  const nameInput  = formEl.querySelector('input[name=name]');
  const emailInput = formEl.querySelector('input[name=email]');
  if (!nameInput || !emailInput) return;

  const name  = nameInput.value.trim();
  const email = emailInput.value.trim();

  if (!name) { showToast('Please enter your name.', true); nameInput.focus(); return; }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showToast('Please enter a valid email address.', true); emailInput.focus(); return;
  }

  const submitBtn = formEl.querySelector('[type=submit]');
  if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Sending…'; }

  try {
    const res  = await fetch('api/subscribe.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, source: currentTabId() }),
    });
    const data = await res.json();
    if (data.success) { formEl.reset(); openModal(name); }
    else if (data.duplicate) showToast("You're already on the list — we'll be in touch!", false);
    else showToast(data.message || 'Something went wrong. Please try again.', true);
  } catch {
    formEl.reset();
    openModal(name);
  } finally {
    if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = submitBtn.dataset.label || 'Notify Me'; }
  }
}

document.querySelectorAll('.notify-form-js').forEach(form => {
  form.addEventListener('submit', e => { e.preventDefault(); handleNotifyForm(form); });
});


/* ── Parallax blobs ────────────────────────────── */
let ticking = false;
window.addEventListener('scroll', () => {
  if (!ticking) {
    requestAnimationFrame(() => {
      const y = window.scrollY;
      document.querySelectorAll('.blob').forEach((blob, i) => {
        blob.style.transform = `translateY(${y * (i + 1) * 0.12}px)`;
      });
      ticking = false;
    });
    ticking = true;
  }
}, { passive: true });


/* ── Counter animation ─────────────────────────── */
function animateCounter(el) {
  const target = parseInt(el.dataset.target, 10);
  if (isNaN(target)) return;
  const dur = 1200, start = performance.now();
  (function step(now) {
    const p = Math.min((now - start) / dur, 1);
    el.textContent = Math.round((1 - Math.pow(1 - p, 3)) * target);
    if (p < 1) requestAnimationFrame(step);
  })(performance.now());
}
const counterObs = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) { animateCounter(e.target); counterObs.unobserve(e.target); } });
}, { threshold: 0.5 });
document.querySelectorAll('[data-target]').forEach(el => counterObs.observe(el));


/* ── Footer year ───────────────────────────────── */
document.querySelectorAll('.yr').forEach(el => { el.textContent = new Date().getFullYear(); });


/* ── Loading bar ───────────────────────────────── */
const loadBar = document.querySelector('.load-bar');
if (loadBar) {
  loadBar.style.width = '80%';
  window.addEventListener('load', () => {
    loadBar.style.width = '100%';
    setTimeout(() => { loadBar.style.opacity = '0'; }, 300);
  });
}


/* ── Hash routing (must be last — all consts initialized above) ─ */
(function () {
  const hash  = location.hash.replace('#', '');
  const valid = ['home', 'story', 'values', 'software'];
  if (valid.includes(hash)) showTab(hash);
})();
