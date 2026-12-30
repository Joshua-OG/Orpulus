<script>
	import { onMount } from 'svelte';
	import { load, save } from './_store.js';
	import { reportPlay } from '#lib/client/api.js';
	import Pad from './_Pad.svelte';
	let { game, user } = $props();

	const W = 10, H = 20;
	const SHAPES = {
		I: [[0, 1], [1, 1], [2, 1], [3, 1]], O: [[1, 0], [2, 0], [1, 1], [2, 1]], T: [[1, 0], [0, 1], [1, 1], [2, 1]],
		S: [[1, 0], [2, 0], [0, 1], [1, 1]], Z: [[0, 0], [1, 0], [1, 1], [2, 1]], J: [[0, 0], [0, 1], [1, 1], [2, 1]], L: [[2, 0], [0, 1], [1, 1], [2, 1]]
	};
	const COLORS = { I: '#22d3ee', O: '#facc15', T: '#a855f7', S: '#22c55e', Z: '#ef4444', J: '#3b82f6', L: '#f97316' };
	let grid = $state(Array.from({ length: H }, () => Array(W).fill(null)));
	let cur = $state(null);
	let nextQ = $state([]);
	let hold = $state(null);
	let canHold = true;
	let score = $state(0), lines = $state(0), level = $state(1), best = $state(0);
	let running = $state(false), over = $state(false), paused = $state(false);
	let flash = $state([]);
	let raf, last = 0, acc = 0;
	let canvas;

	onMount(async () => {
		best = await load(user, 'blocks:best', 0);
		draw();
		return () => cancelAnimationFrame(raf);
	});
	let bag = [];
	function nextType() {
		if (!bag.length) bag = Object.keys(SHAPES).sort(() => Math.random() - 0.5);
		return bag.pop();
	}
	function spawn(type) {
		const t = type ?? nextQ.shift();
		while (nextQ.length < 3) nextQ.push(nextType());
		cur = { t, cells: SHAPES[t].map((c) => [...c]), x: 3, y: t === 'I' ? -1 : 0 };
		if (collide(cur.cells, cur.x, cur.y)) gameOver();
	}
	const cellsAt = (cells, x, y) => cells.map(([cx, cy]) => [cx + x, cy + y]);
	function collide(cells, x, y) {
		return cellsAt(cells, x, y).some(([cx, cy]) => cx < 0 || cx >= W || cy >= H || (cy >= 0 && grid[cy][cx]));
	}
	function rotate(dir = 1) {
		if (cur.t === 'O') return;
		const size = cur.t === 'I' ? 4 : 3;
		const rc = cur.cells.map(([x, y]) => (dir > 0 ? [size - 1 - y, x] : [y, size - 1 - x]));
		for (const kick of [0, -1, 1, -2, 2]) if (!collide(rc, cur.x + kick, cur.y)) { cur.cells = rc; cur.x += kick; return; }
	}
	function moveX(d) { if (!collide(cur.cells, cur.x + d, cur.y)) cur.x += d; }
	function softDrop() {
		if (!collide(cur.cells, cur.x, cur.y + 1)) { cur.y++; score += 1; } else lock();
	}
	function hardDrop() {
		let n = 0;
		while (!collide(cur.cells, cur.x, cur.y + 1)) { cur.y++; n++; }
		score += n * 2;
		lock();
	}
	function ghostY() {
		let y = cur.y;
		while (!collide(cur.cells, cur.x, y + 1)) y++;
		return y;
	}
	function lock() {
		for (const [x, y] of cellsAt(cur.cells, cur.x, cur.y)) {
			if (y < 0) return gameOver();
			grid[y][x] = cur.t;
		}
		const full = grid.map((r, i) => (r.every(Boolean) ? i : -1)).filter((i) => i >= 0);
		if (full.length) {
			flash = full;
			setTimeout(() => (flash = []), 180);
			grid = [...Array.from({ length: full.length }, () => Array(W).fill(null)), ...grid.filter((_, i) => !full.includes(i))];
			score += [0, 100, 300, 500, 800][full.length] * level;
			lines += full.length;
			level = 1 + Math.floor(lines / 10);
			if (full.length === 4) navigator.vibrate?.([40, 40, 40]);
		}
		canHold = true;
		spawn();
	}
	function doHold() {
		if (!canHold) return;
		canHold = false;
		const t = cur.t;
		if (hold) spawn(hold);
		else spawn();
		hold = t;
	}
	function gameOver() {
		running = false;
		over = true;
		cancelAnimationFrame(raf);
		if (score > best) { best = score; save(user, 'blocks:best', best); }
		reportPlay(game.id, score);
	}
	function start() {
		grid = Array.from({ length: H }, () => Array(W).fill(null));
		score = 0; lines = 0; level = 1; hold = null; canHold = true; over = false; paused = false;
		bag = []; nextQ = [nextType(), nextType(), nextType()];
		spawn();
		running = true;
		last = performance.now(); acc = 0;
		raf = requestAnimationFrame(loop);
	}
	function loop(t) {
		if (!running) return;
		const dt = t - last; last = t;
		if (!paused) {
			acc += dt;
			const interval = Math.max(70, 800 * Math.pow(0.85, level - 1));
			while (acc > interval) { acc -= interval; if (!collide(cur.cells, cur.x, cur.y + 1)) cur.y++; else { lock(); if (!running) return; } }
		}
		draw();
		raf = requestAnimationFrame(loop);
	}
	function draw() {
		if (!canvas) return;
		const ctx = canvas.getContext('2d');
		const S = canvas.width / W;
		ctx.fillStyle = '#0b1120';
		ctx.fillRect(0, 0, canvas.width, canvas.height);
		ctx.strokeStyle = '#ffffff0c';
		for (let x = 0; x <= W; x++) { ctx.beginPath(); ctx.moveTo(x * S, 0); ctx.lineTo(x * S, H * S); ctx.stroke(); }
		for (let y = 0; y <= H; y++) { ctx.beginPath(); ctx.moveTo(0, y * S); ctx.lineTo(W * S, y * S); ctx.stroke(); }
		const block = (x, y, c, a = 1) => {
			ctx.globalAlpha = a;
			ctx.fillStyle = c;
			ctx.beginPath(); ctx.roundRect(x * S + 1, y * S + 1, S - 2, S - 2, 5); ctx.fill();
			ctx.fillStyle = '#ffffff33';
			ctx.fillRect(x * S + 3, y * S + 3, S - 6, 4);
			ctx.globalAlpha = 1;
		};
		grid.forEach((r, y) => r.forEach((t, x) => t && block(x, y, flash.includes(y) ? '#fff' : COLORS[t])));
		if (cur && running) {
			const gy = ghostY();
			for (const [x, y] of cellsAt(cur.cells, cur.x, gy)) if (y >= 0) block(x, y, COLORS[cur.t], 0.2);
			for (const [x, y] of cellsAt(cur.cells, cur.x, cur.y)) if (y >= 0) block(x, y, COLORS[cur.t]);
		}
	}
	function key(e) {
		if (!running) { if (e.key === ' ' || e.key === 'Enter') start(); return; }
		const k = e.key;
		if (k === 'p' || k === 'P' || k === 'Escape') { paused = !paused; return; }
		if (paused) return;
		const map = { ArrowLeft: () => moveX(-1), ArrowRight: () => moveX(1), ArrowDown: softDrop, ArrowUp: () => rotate(1), x: () => rotate(1), z: () => rotate(-1), ' ': hardDrop, c: doHold, C: doHold, Shift: doHold };
		if (map[k]) { e.preventDefault(); map[k](); draw(); }
	}
	let rep;
	function press(k) {
		if (!running || paused) return;
		const map = { l: () => moveX(-1), r: () => moveX(1), d: softDrop, rot: () => rotate(1), drop: hardDrop, hold: doHold };
		map[k]?.();
		draw();
		if (['l', 'r', 'd'].includes(k)) { clearInterval(rep); rep = setInterval(() => { map[k](); draw(); }, 110); }
	}
	const mini = (t) => (t ? SHAPES[t] : []);
</script>

<svelte:window onkeydown={key} />

<div class="wrap">
	<aside class="side">
		<div class="panel box"><div class="tiny muted">HOLD (C)</div><div class="mini">{#each mini(hold) as [x, y]}<span style="grid-column:{x + 1};grid-row:{y + 1};background:{COLORS[hold]}"></span>{/each}</div></div>
		<div class="panel box"><div class="tiny muted">SCORE</div><strong class="big">{score}</strong><div class="tiny muted mt">LINES {lines} · LVL {level}</div><div class="tiny muted">BEST {best}</div></div>
	</aside>
	<div class="main">
		<canvas bind:this={canvas} width="300" height="600"></canvas>
		{#if !running}
			<div class="overlay panel">
				{#if over}<h2 class="pop">Game over</h2><p>{score} points · {lines} lines</p>{:else}<h2>Block Drop</h2><p class="small muted">← → move · ↑ rotate · ↓ soft drop · space hard drop · C hold · P pause</p>{/if}
				<button class="btn primary large" onclick={start}>{over ? '🔁 Again' : '▶ Start'}</button>
			</div>
		{:else if paused}
			<div class="overlay panel"><h2>Paused</h2><button class="btn primary" onclick={() => (paused = false)}>Resume</button></div>
		{/if}
	</div>
	<aside class="side">
		<div class="panel box"><div class="tiny muted">NEXT</div>{#each nextQ as t}<div class="mini">{#each mini(t) as [x, y]}<span style="grid-column:{x + 1};grid-row:{y + 1};background:{COLORS[t]}"></span>{/each}</div>{/each}</div>
		{#if running}<button class="btn small" onclick={() => (paused = !paused)}>{paused ? '▶' : '⏸'} Pause</button>{/if}
	</aside>
</div>
<Pad buttons={[{ key: 'hold', label: '📥' }, { key: 'l', label: '⬅️' }, { key: 'rot', label: '🔄' }, { key: 'r', label: '➡️' }, { key: 'd', label: '⬇️' }, { key: 'drop', label: '⏬', wide: true }]} onpress={press} onrelease={() => clearInterval(rep)} />

<style>
	.wrap { display: flex; gap: 0.8rem; justify-content: center; align-items: flex-start; }
	.main { position: relative; }
	canvas { height: min(68vh, 600px); aspect-ratio: 1 / 2; border-radius: 10px; border: 2px solid var(--border); display: block; }
	.overlay { position: absolute; inset: 30% 6% auto; text-align: center; }
	.side { display: flex; flex-direction: column; gap: 0.6rem; width: 92px; }
	.box { padding: 0.5rem; text-align: center; }
	.mini { display: grid; grid-template-columns: repeat(4, 14px); grid-template-rows: repeat(2, 14px); gap: 2px; justify-content: center; margin: 0.35rem 0; }
	.mini span { border-radius: 3px; }
	@media (max-width: 520px) { .side { width: 70px; } .mini { grid-template-columns: repeat(4, 10px); grid-template-rows: repeat(2, 10px); } }
</style>
