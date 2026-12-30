// Ambient background simulations, one per theme kind (see games/themes.js).
// Each scene is a small particle system: make(W, H) -> { step(dt), draw(ctx), resize(W, H) }.
// dt is in seconds. Sizes are CSS pixels. Emoji/symbols are pre-rendered to sprites once.

const R = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const TAU = Math.PI * 2;

// ---------- sprites ----------
const spriteCache = new Map();
function glyphSprite(text, size, color) {
	const k = `${text}|${size}|${color}`;
	let c = spriteCache.get(k);
	if (c) return c;
	const pad = Math.ceil(size * 0.25);
	c = document.createElement('canvas');
	c.width = c.height = size + pad * 2;
	const x = c.getContext('2d');
	x.font = `${size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",Fredoka,ui-rounded,sans-serif`;
	x.textAlign = 'center';
	x.textBaseline = 'middle';
	x.fillStyle = color || '#fff';
	x.fillText(text, c.width / 2, c.height / 2 + size * 0.05);
	if (spriteCache.size > 300) spriteCache.clear();
	spriteCache.set(k, c);
	return c;
}
function glowSprite(color, size = 64) {
	const k = `glow|${color}|${size}`;
	let c = spriteCache.get(k);
	if (c) return c;
	c = document.createElement('canvas');
	c.width = c.height = size;
	const x = c.getContext('2d');
	const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
	g.addColorStop(0, color);
	g.addColorStop(0.35, color + '88');
	g.addColorStop(1, color + '00');
	x.fillStyle = g;
	x.fillRect(0, 0, size, size);
	spriteCache.set(k, c);
	return c;
}
const count = (W, H, per, density = 1, cap = 120) => Math.max(4, Math.min(cap, Math.round(((W * H) / per) * density)));

// ---------- scenes ----------
const SCENES = {
	bubbles(o) {
		const cols = o.colors || ['#ffffff'];
		const filled = o.fill ?? (o.size || 1) > 1.4;
		let W, H, ps;
		const spawn = (init) => ({
			x: R(0, W), y: init ? R(0, H) : o.fall ? -20 : H + 20,
			r: R(2, 7) * (o.size || 1), v: R(18, 55), ph: R(0, TAU), w: R(0.6, 1.8), c: pick(cols)
		});
		return {
			resize(w, h) { W = w; H = h; ps = Array.from({ length: count(W, H, 16000, o.density) }, () => spawn(true)); },
			step(dt) {
				for (const p of ps) {
					p.ph += dt * p.w;
					p.y += (o.fall ? 1 : -1) * p.v * dt * (0.6 + p.r / 12);
					p.x += Math.sin(p.ph) * 12 * dt;
					if (p.y < -30 || p.y > H + 30) Object.assign(p, spawn(false));
				}
			},
			draw(x) {
				for (const p of ps) {
					x.beginPath();
					x.arc(p.x, p.y, p.r, 0, TAU);
					if (filled) {
						x.globalAlpha = 0.45;
						x.fillStyle = p.c;
						x.fill();
					} else {
						x.globalAlpha = 0.55;
						x.strokeStyle = p.c;
						x.lineWidth = 1.2;
						x.stroke();
						x.globalAlpha = 0.7;
						x.fillStyle = '#ffffff';
						x.beginPath();
						x.arc(p.x - p.r * 0.35, p.y - p.r * 0.35, p.r * 0.22, 0, TAU);
						x.fill();
					}
				}
				x.globalAlpha = 1;
			}
		};
	},

	embers(o) {
		const cols = o.colors || ['#f97316', '#fbbf24'];
		let W, H, ps;
		const spawn = (init) => ({ x: R(0, W), y: init ? R(0, H) : H + 10, s: R(1.2, 3.4), vy: R(14, 40) * (o.speed || 1), vx: R(-8, 8), ph: R(0, TAU), c: pick(cols), life: R(0.6, 1) });
		return {
			resize(w, h) { W = w; H = h; ps = Array.from({ length: count(W, H, 14000, o.density) }, () => spawn(true)); },
			step(dt) {
				for (const p of ps) {
					p.ph += dt * 3;
					p.y -= p.vy * dt;
					p.x += (p.vx + Math.sin(p.ph * 0.7) * 10) * dt;
					if (p.y < -20) Object.assign(p, spawn(false));
				}
			},
			draw(x) {
				for (const p of ps) {
					const fl = 0.55 + 0.45 * Math.sin(p.ph * 2.3);
					const fade = Math.min(1, p.y / (H * 0.9));
					x.globalAlpha = Math.max(0, fl * fade * p.life);
					const g = glowSprite(p.c, 32);
					const s = p.s * 7;
					x.drawImage(g, p.x - s / 2, p.y - s / 2, s, s);
				}
				x.globalAlpha = 1;
			}
		};
	},

	stars(o) {
		const cols = o.colors || ['#ffffff', '#c7d2fe', '#fde68a'];
		let W, H, ps, shoot = null, nextShoot = R(2, 6);
		const spawn = () => ({ x: R(0, W), y: R(0, H), r: R(0.4, 1.7), ph: R(0, TAU), w: R(0.5, 2.2), c: pick(cols), z: R(0.2, 1) });
		return {
			resize(w, h) { W = w; H = h; ps = Array.from({ length: count(W, H, 5500, o.density, 240) }, spawn); },
			step(dt) {
				for (const p of ps) {
					p.ph += dt * p.w;
					if (o.warp) {
						const dx = p.x - W / 2, dy = p.y - H / 2;
						p.x += dx * dt * 0.35 * p.z;
						p.y += dy * dt * 0.35 * p.z;
						p.r = Math.min(2.6, p.r + dt * 0.4 * p.z);
						if (p.x < 0 || p.x > W || p.y < 0 || p.y > H) Object.assign(p, spawn(), { x: W / 2 + R(-40, 40), y: H / 2 + R(-40, 40), r: 0.3 });
					}
				}
				nextShoot -= dt;
				if (!shoot && nextShoot <= 0) {
					shoot = { x: R(W * 0.1, W * 0.9), y: R(0, H * 0.4), vx: R(-1, 1) > 0 ? 520 : -520, vy: 220, t: 0 };
					nextShoot = R(4, 9);
				}
				if (shoot) {
					shoot.t += dt;
					shoot.x += shoot.vx * dt;
					shoot.y += shoot.vy * dt;
					if (shoot.t > 1.1) shoot = null;
				}
			},
			draw(x) {
				for (const p of ps) {
					x.globalAlpha = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(p.ph));
					x.fillStyle = p.c;
					x.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
				}
				if (shoot) {
					const a = 1 - shoot.t / 1.1;
					const g = x.createLinearGradient(shoot.x, shoot.y, shoot.x - shoot.vx * 0.18, shoot.y - shoot.vy * 0.18);
					g.addColorStop(0, `rgba(255,255,255,${a})`);
					g.addColorStop(1, 'rgba(255,255,255,0)');
					x.globalAlpha = 1;
					x.strokeStyle = g;
					x.lineWidth = 2;
					x.beginPath();
					x.moveTo(shoot.x, shoot.y);
					x.lineTo(shoot.x - shoot.vx * 0.18, shoot.y - shoot.vy * 0.18);
					x.stroke();
				}
				x.globalAlpha = 1;
			}
		};
	},

	confetti(o, theme) {
		const cols = o.colors || [...theme.colors, '#ffffff', '#facc15'];
		let W, H, ps;
		const spawn = (init) => ({ x: R(0, W), y: init ? R(0, H) : -20, w: R(5, 10), h: R(3, 6), vy: R(20, 50), vx: R(-10, 10), rot: R(0, TAU), vr: R(-2, 2), flip: R(0, TAU), vf: R(2, 5), c: pick(cols) });
		return {
			resize(w, h) { W = w; H = h; ps = Array.from({ length: count(W, H, 22000, o.density) }, () => spawn(true)); },
			step(dt) {
				for (const p of ps) {
					p.y += p.vy * dt;
					p.x += (p.vx + Math.sin(p.flip) * 14) * dt;
					p.rot += p.vr * dt;
					p.flip += p.vf * dt;
					if (p.y > H + 20) Object.assign(p, spawn(false));
				}
			},
			draw(x) {
				x.globalAlpha = 0.7;
				for (const p of ps) {
					x.save();
					x.translate(p.x, p.y);
					x.rotate(p.rot);
					x.scale(1, Math.cos(p.flip));
					x.fillStyle = p.c;
					x.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
					x.restore();
				}
				x.globalAlpha = 1;
			}
		};
	},

	grid(o, theme) {
		const [c1, c2] = theme.colors;
		let W, H, off = 0;
		return {
			resize(w, h) { W = w; H = h; },
			step(dt) { off = (off + dt * 0.45) % 1; },
			draw(x) {
				const hz = H * 0.62;
				// Sun
				const sr = Math.min(W, H) * 0.16;
				const sg = x.createLinearGradient(0, hz - sr * 2, 0, hz);
				sg.addColorStop(0, c2);
				sg.addColorStop(1, c1);
				x.globalAlpha = 0.55;
				x.fillStyle = sg;
				x.beginPath();
				x.arc(W / 2, hz, sr, Math.PI, TAU);
				x.fill();
				// Stripes cut through the sun
				x.globalCompositeOperation = 'destination-out';
				for (let i = 1; i < 6; i++) x.fillRect(W / 2 - sr, hz - i * sr * 0.17, sr * 2, 2 + i * 0.8);
				x.globalCompositeOperation = 'source-over';
				// Floor grid
				x.strokeStyle = c1;
				x.lineWidth = 1;
				x.globalAlpha = 0.5;
				const n = 18;
				for (let i = -n; i <= n; i++) {
					x.beginPath();
					x.moveTo(W / 2 + i * 6, hz);
					x.lineTo(W / 2 + i * W * 0.12, H);
					x.stroke();
				}
				for (let i = 0; i < 14; i++) {
					const t = (i + off) / 14;
					const y = hz + (H - hz) * t * t;
					x.globalAlpha = 0.15 + 0.5 * t;
					x.beginPath();
					x.moveTo(0, y);
					x.lineTo(W, y);
					x.stroke();
				}
				x.globalAlpha = 1;
			}
		};
	},

	fog(o) {
		const cols = o.colors || ['#475569', '#312e81'];
		let W, H, blobs, t = 0;
		return {
			resize(w, h) {
				W = w; H = h;
				blobs = Array.from({ length: 7 }, () => ({ x: R(-0.2, 1.2) * W, y: R(0.35, 1.05) * H, s: R(0.45, 0.9) * Math.max(W, H), v: R(6, 18) * (Math.random() < 0.5 ? -1 : 1), c: pick(cols), a: R(0.25, 0.5) }));
			},
			step(dt) {
				t += dt;
				for (const b of blobs) {
					b.x += b.v * dt;
					if (b.x < -b.s) b.x = W + b.s / 2;
					if (b.x > W + b.s) b.x = -b.s / 2;
				}
			},
			draw(x) {
				if (o.moon !== false) {
					const mx = W * 0.8, my = H * 0.18, mr = Math.min(W, H) * 0.07;
					x.globalAlpha = 0.6;
					const halo = glowSprite('#e2e8f0', 128);
					x.drawImage(halo, mx - mr * 4, my - mr * 4, mr * 8, mr * 8);
					x.globalAlpha = 0.9;
					x.fillStyle = '#f1f5f9';
					x.beginPath();
					x.arc(mx, my, mr, 0, TAU);
					x.fill();
					x.fillStyle = '#cbd5e1';
					for (const [dx, dy, r] of [[-0.3, -0.2, 0.18], [0.25, 0.15, 0.12], [-0.05, 0.35, 0.1]]) {
						x.beginPath();
						x.arc(mx + dx * mr, my + dy * mr, r * mr, 0, TAU);
						x.fill();
					}
				}
				for (const b of blobs) {
					x.globalAlpha = b.a * (0.8 + 0.2 * Math.sin(t * 0.3 + b.x * 0.001));
					x.drawImage(glowSprite(b.c, 128), b.x - b.s / 2, b.y - b.s / 4, b.s, b.s / 2);
				}
				x.globalAlpha = 1;
			}
		};
	},

	matrix(o) {
		const col = (o.colors || ['#22c55e'])[0];
		const chars = 'アカサタナハマヤラワ0123456789ABCDEF#$%&*+<>'.split('');
		const fs = 16;
		let W, H, drops, acc = 0;
		return {
			trails: true,
			resize(w, h) { W = w; H = h; drops = Array.from({ length: Math.ceil(W / fs) }, () => R(-H, 0)); },
			step(dt) { acc += dt; },
			draw(x) {
				// Fade what's there (keeps the canvas see-through), then add the next characters.
				x.globalCompositeOperation = 'destination-out';
				x.fillStyle = 'rgba(0,0,0,0.12)';
				x.fillRect(0, 0, W, H);
				x.globalCompositeOperation = 'source-over';
				if (acc < 0.07) return;
				acc = 0;
				x.font = `${fs}px ui-monospace, monospace`;
				x.fillStyle = col;
				for (let i = 0; i < drops.length; i++) {
					if (Math.random() < 0.35) continue;
					x.globalAlpha = R(0.5, 1);
					x.fillText(pick(chars), i * fs, drops[i]);
					drops[i] += fs;
					if (drops[i] > H && Math.random() > 0.96) drops[i] = R(-200, 0);
				}
				x.globalAlpha = 1;
			}
		};
	},

	rings(o, theme) {
		const cols = o.colors || theme.colors;
		let W, H, rs = [], next = 0;
		return {
			resize(w, h) { W = w; H = h; },
			step(dt) {
				next -= dt;
				if (next <= 0) {
					rs.push({ x: R(0.15, 0.85) * W, y: R(0.2, 0.85) * H, r: 4, v: R(18, 32), a: 0.6, c: pick(cols) });
					next = R(1.2, 2.6);
				}
				for (const r of rs) {
					r.r += r.v * dt;
					r.a -= dt * 0.09;
				}
				rs = rs.filter((r) => r.a > 0);
			},
			draw(x) {
				for (const r of rs) {
					for (let k = 0; k < 3; k++) {
						const rr = r.r - k * 18;
						if (rr <= 0) continue;
						x.globalAlpha = Math.max(0, r.a - k * 0.15);
						x.strokeStyle = r.c;
						x.lineWidth = 1.5;
						x.beginPath();
						x.arc(r.x, r.y, rr, 0, TAU);
						x.stroke();
					}
				}
				x.globalAlpha = 1;
			}
		};
	},

	snow(o) {
		let W, H, ps;
		const spawn = (init) => ({ x: R(0, W), y: init ? R(0, H) : -10, r: R(1, 3.6), v: R(18, 45), ph: R(0, TAU) });
		return {
			resize(w, h) { W = w; H = h; ps = Array.from({ length: count(W, H, 9000, o.density, 160) }, () => spawn(true)); },
			step(dt) {
				for (const p of ps) {
					p.ph += dt;
					p.y += p.v * dt;
					p.x += Math.sin(p.ph) * 15 * dt;
					if (p.y > H + 10) Object.assign(p, spawn(false));
				}
			},
			draw(x) {
				x.fillStyle = '#ffffff';
				for (const p of ps) {
					x.globalAlpha = 0.4 + p.r / 8;
					x.beginPath();
					x.arc(p.x, p.y, p.r, 0, TAU);
					x.fill();
				}
				x.globalAlpha = 1;
			}
		};
	},

	spotlight(o, theme) {
		const cols = o.colors || [theme.colors[0], theme.colors[2] || '#ffffff', theme.colors[1]];
		let W, H, t = R(0, 10);
		const beams = cols.slice(0, 3).map((c, i) => ({ c, base: (i + 0.5) / 3, sp: R(0.25, 0.45), ph: R(0, TAU) }));
		return {
			resize(w, h) { W = w; H = h; },
			step(dt) { t += dt; },
			draw(x) {
				x.globalCompositeOperation = 'lighter';
				for (const b of beams) {
					const ox = b.base * W, oy = H + 20;
					const ang = -Math.PI / 2 + Math.sin(t * b.sp + b.ph) * 0.55;
					const len = H * 1.3, spread = 0.16;
					const g = x.createLinearGradient(ox, oy, ox + Math.cos(ang) * len, oy + Math.sin(ang) * len);
					g.addColorStop(0, b.c + '55');
					g.addColorStop(1, b.c + '00');
					x.fillStyle = g;
					x.beginPath();
					x.moveTo(ox, oy);
					x.lineTo(ox + Math.cos(ang - spread) * len, oy + Math.sin(ang - spread) * len);
					x.lineTo(ox + Math.cos(ang + spread) * len, oy + Math.sin(ang + spread) * len);
					x.closePath();
					x.fill();
				}
				x.globalCompositeOperation = 'source-over';
			}
		};
	},

	glyphs(o) {
		const glyphs = o.glyphs || ['✨'];
		const cols = o.colors || [null];
		const m = o.motion || 'drift';
		let W, H, ps;
		const spawn = (init) => {
			const size = Math.round(R(16, 34));
			const p = { g: glyphSprite(pick(glyphs), size, pick(cols)), size, x: R(0, W), y: R(0, H), ph: R(0, TAU), rot: R(-0.4, 0.4), vr: R(-0.6, 0.6), a: R(0.35, 0.75), v: R(14, 38), dir: R(0, TAU) };
			if (!init) {
				if (m === 'rise') p.y = H + 40;
				else if (m === 'fall' || m === 'tumble') p.y = -40;
				else if (m === 'drift') p.x = -40;
			}
			return p;
		};
		return {
			resize(w, h) { W = w; H = h; ps = Array.from({ length: count(W, H, 30000, o.density, 60) }, () => spawn(true)); },
			step(dt) {
				for (const p of ps) {
					p.ph += dt;
					if (m === 'rise') { p.y -= p.v * dt; p.x += Math.sin(p.ph) * 10 * dt; p.rot = Math.sin(p.ph) * 0.2; }
					else if (m === 'fall') { p.y += p.v * dt; p.x += Math.sin(p.ph * 0.8) * 8 * dt; p.rot = Math.sin(p.ph) * 0.25; }
					else if (m === 'tumble') { p.y += p.v * dt; p.rot += p.vr * dt * 2; }
					else if (m === 'drift') { p.x += p.v * 0.7 * dt; p.y += Math.sin(p.ph * 0.6) * 6 * dt; }
					else if (m === 'wander') {
						p.dir += Math.sin(p.ph * 0.9) * dt * 1.5;
						p.x += Math.cos(p.dir) * p.v * dt;
						p.y += Math.sin(p.dir) * p.v * dt;
						if (p.x < -30) p.x = W + 30; else if (p.x > W + 30) p.x = -30;
						if (p.y < -30) p.y = H + 30; else if (p.y > H + 30) p.y = -30;
						p.rot = Math.cos(p.dir) < 0 ? 0.15 : -0.15;
					}
					if (p.y < -50 || p.y > H + 50 || p.x > W + 50) Object.assign(p, spawn(false));
				}
			},
			draw(x) {
				for (const p of ps) {
					x.globalAlpha = p.a;
					x.save();
					x.translate(p.x, p.y);
					x.rotate(p.rot);
					x.drawImage(p.g, -p.g.width / 2, -p.g.height / 2);
					x.restore();
				}
				x.globalAlpha = 1;
			}
		};
	}
};

export const SCENE_KINDS = Object.keys(SCENES);

/** Build a scene for a theme. */
export function makeScene(theme) {
	const sim = theme.sim || { kind: 'confetti' };
	const f = SCENES[sim.kind] || SCENES.confetti;
	return f(sim, theme);
}
