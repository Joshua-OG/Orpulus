// src/lib/client/fx.js
var TAPPABLE = "button:not(:disabled), .btn, a.card, .chip, [role=\"button\"]";
var browser = typeof window !== "undefined";
var reducedMotion = () => browser && matchMedia("(prefers-reduced-motion: reduce)").matches;
var lastPressed = null;
var lastPressedAt = 0;
var installed = false;
/** Install the global tap ripple + haptic tick. Call once from the root layout. */
function installFx() {
	if (!browser || installed) return;
	installed = true;
	document.addEventListener("pointerdown", (e) => {
		const el = e.target instanceof Element ? e.target.closest(TAPPABLE) : null;
		if (!el) return;
		lastPressed = el;
		lastPressedAt = performance.now();
		if (!reducedMotion()) ripple(e.clientX, e.clientY, el);
	}, {
		capture: true,
		passive: true
	});
	document.addEventListener("click", (e) => {
		if (e.target instanceof Element && e.target.closest(TAPPABLE) && navigator.vibrate && matchMedia("(pointer: coarse)").matches) try {
			navigator.vibrate(8);
		} catch {}
	}, {
		capture: true,
		passive: true
	});
}
function ripple(x, y, el) {
	const r = el.getBoundingClientRect();
	const size = Math.min(220, Math.max(r.width, r.height) * 1.4);
	const dot = document.createElement("span");
	dot.className = "fx-ripple";
	dot.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px`;
	document.body.appendChild(dot);
	dot.addEventListener("animationend", () => dot.remove(), { once: true });
	setTimeout(() => dot.remove(), 900);
}
/**
* Mark the control the player just pressed as "sending" while a server call runs.
* Only shows if the reply takes longer than a blink, so fast LAN replies don't flicker.
* Returns a function that clears it.
*/
function markPending() {
	if (!browser) return () => {};
	const el = lastPressed && performance.now() - lastPressedAt < 1500 ? lastPressed : null;
	lastPressed = null;
	if (!el) return () => {};
	const t = setTimeout(() => el.setAttribute("data-pending", ""), 120);
	return () => {
		clearTimeout(t);
		el.removeAttribute("data-pending");
	};
}
var COLORS = [
	"#a78bfa",
	"#f472b6",
	"#fb923c",
	"#22d3ee",
	"#34d399",
	"#fbbf24",
	"#ffffff"
];
var pageTheme = null;
var glyphCache = /* @__PURE__ */ new Map();
function glyphImg(text) {
	let c = glyphCache.get(text);
	if (c) return c;
	c = document.createElement("canvas");
	c.width = c.height = 64;
	const g = c.getContext("2d");
	g.font = "48px \"Apple Color Emoji\",\"Segoe UI Emoji\",\"Noto Color Emoji\",sans-serif";
	g.textAlign = "center";
	g.textBaseline = "middle";
	g.fillText(text, 32, 35);
	glyphCache.set(text, c);
	return c;
}
/**
* Fire a burst of confetti. `power` 0.3 (small pop) … 1 (big win).
* `glyphs`: emoji mixed into the burst (a game's theme), `colors`: ribbon colours.
*/
function confetti({ power = 1, x = .5, y = .35, glyphs = null, colors = null } = {}) {
	var _glyphs, _colors;
	if (!browser || reducedMotion()) return;
	if (document.documentElement.dataset.fx === "off") return;
	(_glyphs = glyphs) !== null && _glyphs !== void 0 || (glyphs = pageTheme === null || pageTheme === void 0 ? void 0 : pageTheme.glyphs);
	(_colors = colors) !== null && _colors !== void 0 || (colors = pageTheme === null || pageTheme === void 0 ? void 0 : pageTheme.colors);
	const imgs = (glyphs === null || glyphs === void 0 ? void 0 : glyphs.length) ? glyphs.map(glyphImg) : null;
	const palette = (colors === null || colors === void 0 ? void 0 : colors.length) ? [...colors, "#ffffff"] : COLORS;
	const canvas = document.createElement("canvas");
	canvas.className = "fx-confetti";
	const dpr = Math.min(2, window.devicePixelRatio || 1);
	const W = innerWidth;
	const H = innerHeight;
	canvas.width = W * dpr;
	canvas.height = H * dpr;
	document.body.appendChild(canvas);
	const ctx = canvas.getContext("2d");
	ctx.scale(dpr, dpr);
	const n = Math.round(40 + 140 * power);
	const ox = W * x;
	const oy = H * y;
	const parts = Array.from({ length: n }, () => {
		const a = Math.random() * Math.PI * 2;
		const v = (4 + Math.random() * 9) * (.6 + power * .6);
		return {
			x: ox,
			y: oy,
			vx: Math.cos(a) * v,
			vy: Math.sin(a) * v - 6 * power,
			s: 5 + Math.random() * 7,
			r: Math.random() * Math.PI,
			vr: (Math.random() - .5) * .4,
			c: palette[Math.random() * palette.length | 0],
			round: Math.random() < .3,
			img: imgs && Math.random() < .35 ? imgs[Math.random() * imgs.length | 0] : null
		};
	});
	const start = performance.now();
	const life = 1800 + 1200 * power;
	function frame(now) {
		const t = now - start;
		ctx.clearRect(0, 0, W, H);
		ctx.globalAlpha = Math.max(0, 1 - Math.max(0, t - life * .6) / (life * .4));
		for (const p of parts) {
			p.vx *= .985;
			p.vy = p.vy * .985 + .32;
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
export { reducedMotion as i, installFx as n, markPending as r, confetti as t };

//# sourceMappingURL=fx.js.map