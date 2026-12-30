// Shared UI effects: tap ripples, haptics, "sending…" feedback, confetti and card tilt.
// Everything here is browser-only and respects prefers-reduced-motion.

const TAPPABLE = 'button:not(:disabled), .btn, a.card, .chip, [role="button"]';
const browser = typeof window !== 'undefined';

export const reducedMotion = () => browser && matchMedia('(prefers-reduced-motion: reduce)').matches;

let lastPressed = null;
let lastPressedAt = 0;
let installed = false;

/** Install the global tap ripple + haptic tick. Call once from the root layout. */
export function installFx() {
	if (!browser || installed) return;
	installed = true;
	document.addEventListener(
		'pointerdown',
		(e) => {
			const el = e.target instanceof Element ? e.target.closest(TAPPABLE) : null;
			if (!el) return;
			lastPressed = el;
			lastPressedAt = performance.now();
			if (!reducedMotion()) ripple(e.clientX, e.clientY, el);
		},
		{ capture: true, passive: true }
	);
	// Vibration needs a user activation, which a touch pointerdown doesn't give yet; click does.
	document.addEventListener(
		'click',
		(e) => {
			if (e.target instanceof Element && e.target.closest(TAPPABLE) && navigator.vibrate && matchMedia('(pointer: coarse)').matches) {
				try { navigator.vibrate(8); } catch {}
			}
		},
		{ capture: true, passive: true }
	);
}

function ripple(x, y, el) {
	const r = el.getBoundingClientRect();
	const size = Math.min(220, Math.max(r.width, r.height) * 1.4);
	const dot = document.createElement('span');
	dot.className = 'fx-ripple';
	dot.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px`;
	document.body.appendChild(dot);
	dot.addEventListener('animationend', () => dot.remove(), { once: true });
	setTimeout(() => dot.remove(), 900);
}

/**
 * Mark the control the player just pressed as "sending" while a server call runs.
 * Only shows if the reply takes longer than a blink, so fast LAN replies don't flicker.
 * Returns a function that clears it.
 */
export function markPending() {
	if (!browser) return () => {};
	const el = lastPressed && performance.now() - lastPressedAt < 1500 ? lastPressed : null;
	lastPressed = null;
	if (!el) return () => {};
	const t = setTimeout(() => el.setAttribute('data-pending', ''), 120);
	return () => {
		clearTimeout(t);
		el.removeAttribute('data-pending');
	};
}

const COLORS = ['#a78bfa', '#f472b6', '#fb923c', '#22d3ee', '#34d399', '#fbbf24', '#ffffff'];

// The open game's burst (set by ThemeLayer), so every confetti call on the page is themed.
let pageTheme = null;
export function setFxTheme(t) {
	pageTheme = t ? { glyphs: t.burst, colors: t.colors } : null;
}

const glyphCache = new Map();
function glyphImg(text) {
	let c = glyphCache.get(text);
	if (c) return c;
	c = document.createElement('canvas');
	c.width = c.height = 64;
	const g = c.getContext('2d');
	g.font = '48px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
	g.textAlign = 'center';
	g.textBaseline = 'middle';
	g.fillText(text, 32, 35);
	glyphCache.set(text, c);
	return c;
}

/**
 * Fire a burst of confetti. `power` 0.3 (small pop) … 1 (big win).
 * `glyphs`: emoji mixed into the burst (a game's theme), `colors`: ribbon colours.
 */
export function confetti({ power = 1, x = 0.5, y = 0.35, glyphs = null, colors = null } = {}) {
	if (!browser || reducedMotion()) return;
	if (document.documentElement.dataset.fx === 'off') return;
	glyphs ??= pageTheme?.glyphs;
	colors ??= pageTheme?.colors;
	const imgs = glyphs?.length ? glyphs.map(glyphImg) : null;
	const palette = colors?.length ? [...colors, '#ffffff'] : COLORS;
	const canvas = document.createElement('canvas');
	canvas.className = 'fx-confetti';
	const dpr = Math.min(2, window.devicePixelRatio || 1);
	const W = innerWidth;
	const H = innerHeight;
	canvas.width = W * dpr;
	canvas.height = H * dpr;
	document.body.appendChild(canvas);
	const ctx = canvas.getContext('2d');
	ctx.scale(dpr, dpr);
	const n = Math.round(40 + 140 * power);
	const ox = W * x;
	const oy = H * y;
	const parts = Array.from({ length: n }, () => {
		const a = Math.random() * Math.PI * 2;
		const v = (4 + Math.random() * 9) * (0.6 + power * 0.6);
		return {
			x: ox, y: oy,
			vx: Math.cos(a) * v, vy: Math.sin(a) * v - 6 * power,
			s: 5 + Math.random() * 7,
			r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.4,
			c: palette[(Math.random() * palette.length) | 0],
			round: Math.random() < 0.3,
			// About a third of a themed burst is the game's own emoji.
			img: imgs && Math.random() < 0.35 ? imgs[(Math.random() * imgs.length) | 0] : null
		};
	});
	const start = performance.now();
	const life = 1800 + 1200 * power;
	function frame(now) {
		const t = now - start;
		ctx.clearRect(0, 0, W, H);
		ctx.globalAlpha = Math.max(0, 1 - Math.max(0, t - life * 0.6) / (life * 0.4));
		for (const p of parts) {
			p.vx *= 0.985;
			p.vy = p.vy * 0.985 + 0.32;
			p.x += p.vx;
			p.y += p.vy;
			p.r += p.vr;
			ctx.save();
			ctx.translate(p.x, p.y);
			ctx.rotate(p.r);
			ctx.fillStyle = p.c;
			if (p.img) {
				const s = p.s * 3.2;
				ctx.drawImage(p.img, -s / 2, -s / 2, s, s);
			} else if (p.round) {
				ctx.beginPath();
				ctx.arc(0, 0, p.s / 2.4, 0, Math.PI * 2);
				ctx.fill();
			} else ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
			ctx.restore();
		}
		if (t < life) requestAnimationFrame(frame);
		else canvas.remove();
	}
	requestAnimationFrame(frame);
}

/** Svelte action: a gentle 3D tilt that follows the mouse (mouse/pen only, never touch). */
export function tilt(node, max = 7) {
	if (!browser || reducedMotion() || !matchMedia('(hover: hover) and (pointer: fine)').matches) return {};
	let raf = 0;
	function move(e) {
		const r = node.getBoundingClientRect();
		const px = (e.clientX - r.left) / r.width - 0.5;
		const py = (e.clientY - r.top) / r.height - 0.5;
		cancelAnimationFrame(raf);
		raf = requestAnimationFrame(() => {
			node.style.setProperty('--ry', `${(px * max).toFixed(2)}deg`);
			node.style.setProperty('--rx', `${(-py * max).toFixed(2)}deg`);
			node.style.setProperty('--mx', `${((px + 0.5) * 100).toFixed(1)}%`);
			node.style.setProperty('--my', `${((py + 0.5) * 100).toFixed(1)}%`);
		});
	}
	function leave() {
		cancelAnimationFrame(raf);
		node.style.removeProperty('--rx');
		node.style.removeProperty('--ry');
	}
	node.addEventListener('pointermove', move);
	node.addEventListener('pointerleave', leave);
	return {
		destroy() {
			cancelAnimationFrame(raf);
			node.removeEventListener('pointermove', move);
			node.removeEventListener('pointerleave', leave);
		}
	};
}
