<script>
	import { onMount } from 'svelte';
	import { load, save } from './_store.js';
	import { reportPlay } from '#lib/client/api.js';
	import Pad from './_Pad.svelte';
	let { game, user } = $props();

	const W = 800, H = 600;
	let canvas;
	let score = $state(0), lives = $state(3), wave = $state(1), best = $state(0);
	let running = $state(false), over = $state(false);
	const keys = {};
	let ship, rocks, bullets, parts, raf, last, invuln, cooldown;

	onMount(async () => {
		best = await load(user, 'asteroids:best', 0);
		reset();
		drawFrame();
		return () => cancelAnimationFrame(raf);
	});
	function rock(size, x, y) {
		const a = Math.random() * Math.PI * 2;
		const sp = (1.4 - size * 0.3) * (0.6 + Math.random() * 0.8) * (1 + wave * 0.08);
		const pts = Array.from({ length: 11 }, () => 0.7 + Math.random() * 0.4);
		return { x: x ?? (Math.random() < 0.5 ? 0 : W), y: y ?? Math.random() * H, vx: Math.cos(a) * sp * 60, vy: Math.sin(a) * sp * 60, r: [0, 14, 28, 48][size], size, pts, rot: Math.random() * 6, spin: (Math.random() - 0.5) * 1.5 };
	}
	function reset() {
		ship = { x: W / 2, y: H / 2, a: -Math.PI / 2, vx: 0, vy: 0 };
		rocks = Array.from({ length: 3 + wave }, () => rock(3));
		bullets = []; parts = []; invuln = 2; cooldown = 0;
	}
	function start() {
		score = 0; lives = 3; wave = 1; over = false;
		reset();
		running = true;
		last = performance.now();
		raf = requestAnimationFrame(loop);
	}
	function boom(x, y, n, c = '#fbbf24') {
		for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = 40 + Math.random() * 160; parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.6 + Math.random() * 0.5, c }); }
	}
	const wrapP = (o) => { o.x = (o.x + W) % W; o.y = (o.y + H) % H; };
	function loop(t) {
		const dt = Math.min(0.05, (t - last) / 1000); last = t;
		if (keys.left) ship.a -= 4.2 * dt;
		if (keys.right) ship.a += 4.2 * dt;
		if (keys.up) { ship.vx += Math.cos(ship.a) * 260 * dt; ship.vy += Math.sin(ship.a) * 260 * dt; if (Math.random() < 0.6) parts.push({ x: ship.x - Math.cos(ship.a) * 14, y: ship.y - Math.sin(ship.a) * 14, vx: -Math.cos(ship.a) * 120 + (Math.random() - 0.5) * 60, vy: -Math.sin(ship.a) * 120 + (Math.random() - 0.5) * 60, life: 0.3, c: '#f97316' }); }
		ship.vx *= Math.pow(0.55, dt); ship.vy *= Math.pow(0.55, dt);
		ship.x += ship.vx * dt; ship.y += ship.vy * dt; wrapP(ship);
		cooldown -= dt; invuln -= dt;
		if (keys.fire && cooldown <= 0 && bullets.length < 8) {
			bullets.push({ x: ship.x + Math.cos(ship.a) * 16, y: ship.y + Math.sin(ship.a) * 16, vx: Math.cos(ship.a) * 520 + ship.vx, vy: Math.sin(ship.a) * 520 + ship.vy, life: 1.1 });
			cooldown = 0.18;
		}
		for (const b of bullets) { b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; wrapP(b); }
		bullets = bullets.filter((b) => b.life > 0);
		for (const r of rocks) { r.x += r.vx * dt; r.y += r.vy * dt; r.rot += r.spin * dt; wrapP(r); }
		for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
		parts = parts.filter((p) => p.life > 0);
		// bullets vs rocks
		const born = [];
		for (const r of rocks) {
			for (const b of bullets) {
				if (b.life > 0 && Math.hypot(b.x - r.x, b.y - r.y) < r.r) {
					b.life = 0; r.dead = true;
					score += [0, 100, 50, 20][r.size];
					boom(r.x, r.y, 8 + r.size * 4, '#cbd5e1');
					if (r.size > 1) born.push(rock(r.size - 1, r.x, r.y), rock(r.size - 1, r.x, r.y));
					break;
				}
			}
		}
		rocks = [...rocks.filter((r) => !r.dead), ...born];
		// ship vs rocks
		if (invuln <= 0 && rocks.some((r) => Math.hypot(ship.x - r.x, ship.y - r.y) < r.r + 10)) {
			boom(ship.x, ship.y, 40, '#f87171');
			navigator.vibrate?.(200);
			lives--;
			if (lives <= 0) return end();
			ship = { x: W / 2, y: H / 2, a: -Math.PI / 2, vx: 0, vy: 0 };
			invuln = 2.5;
		}
		if (!rocks.length) { wave++; rocks = Array.from({ length: 3 + wave }, () => rock(3)); invuln = 1.5; }
		drawFrame();
		raf = requestAnimationFrame(loop);
	}
	function end() {
		running = false; over = true;
		if (score > best) { best = score; save(user, 'asteroids:best', best); }
		reportPlay(game.id, score);
		drawFrame();
	}
	function drawFrame() {
		if (!canvas) return;
		const c = canvas.getContext('2d');
		c.fillStyle = '#030712'; c.fillRect(0, 0, W, H);
		c.fillStyle = '#ffffff22';
		for (let i = 0; i < 60; i++) c.fillRect((i * 137) % W, (i * 89) % H, 2, 2);
		c.lineWidth = 2;
		for (const r of rocks || []) {
			c.strokeStyle = '#cbd5e1';
			c.beginPath();
			r.pts.forEach((k, i) => { const a = r.rot + (i / r.pts.length) * 6.283; const px = r.x + Math.cos(a) * r.r * k, py = r.y + Math.sin(a) * r.r * k; i ? c.lineTo(px, py) : c.moveTo(px, py); });
			c.closePath(); c.stroke();
		}
		for (const p of parts || []) { c.globalAlpha = Math.max(0, p.life * 1.6); c.fillStyle = p.c; c.fillRect(p.x - 1.5, p.y - 1.5, 3, 3); }
		c.globalAlpha = 1;
		c.fillStyle = '#fde047';
		for (const b of bullets || []) { c.beginPath(); c.arc(b.x, b.y, 2.5, 0, 6.28); c.fill(); }
		if (ship && running && (invuln <= 0 || Math.floor(invuln * 8) % 2)) {
			c.save(); c.translate(ship.x, ship.y); c.rotate(ship.a);
			c.strokeStyle = '#22d3ee'; c.shadowColor = '#22d3ee'; c.shadowBlur = 12;
			c.beginPath(); c.moveTo(16, 0); c.lineTo(-11, -10); c.lineTo(-6, 0); c.lineTo(-11, 10); c.closePath(); c.stroke();
			c.restore();
		}
	}
	const KM = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'up', w: 'up', ' ': 'fire' };
	function kd(e) {
		if (!running && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); return start(); }
		if (KM[e.key]) { keys[KM[e.key]] = true; e.preventDefault(); }
	}
	function ku(e) { if (KM[e.key]) keys[KM[e.key]] = false; }
</script>

<svelte:window onkeydown={kd} onkeyup={ku} />

<div class="center">
	<div class="row" style="justify-content:center">
		<span class="chip">Score <strong>{score}</strong></span><span class="chip">{'🚀'.repeat(Math.max(0, lives))}</span><span class="chip">Wave {wave}</span><span class="chip">🏆 {best}</span>
	</div>
	<div class="stage">
		<canvas bind:this={canvas} width={W} height={H}></canvas>
		{#if !running}
			<div class="overlay panel">
				{#if over}<h2 class="pop">💥 Game over — {score}</h2>{:else}<h2>☄️ Rock Blaster</h2><p class="small muted">← → rotate · ↑ thrust · space fire</p>{/if}
				<button class="btn primary large" onclick={start}>{over ? '🔁 Again' : '▶ Launch'}</button>
			</div>
		{/if}
	</div>
	<Pad buttons={[{ key: 'left', label: '↺' }, { key: 'up', label: '🔥' }, { key: 'right', label: '↻' }, { key: 'fire', label: '💥 Fire', wide: true }]} onpress={(k) => (keys[k] = true)} onrelease={(k) => (keys[k] = false)} />
</div>

<style>
	.stage { position: relative; max-width: 800px; margin: 0.6rem auto 0; }
	canvas { width: 100%; border-radius: 12px; border: 2px solid var(--border); display: block; }
	.overlay { position: absolute; inset: 30% 20% auto; }
</style>
