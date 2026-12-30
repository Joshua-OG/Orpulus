<script>
	import { onMount } from 'svelte';
	import { load, save } from './_store.js';
	import { reportPlay } from '#lib/client/api.js';
	import Pad from './_Pad.svelte';
	import Best from './_Best.svelte';
	let { game, user } = $props();

	const N = 20;
	let mode = $state(1); // players
	let snakes = $state([]);
	let food = $state([]);
	let running = $state(false);
	let over = $state(false);
	let best = $state(0);
	let speed = $state(130);
	let wrap = $state(false);
	let canvas;
	let timer;
	const COL = ['#22c55e', '#38bdf8'];

	onMount(async () => {
		best = await load(user, 'snake:best', 0);
		draw();
		return () => clearInterval(timer);
	});

	function freeCell() {
		for (;;) {
			const c = [Math.floor(Math.random() * N), Math.floor(Math.random() * N)];
			if (!snakes.some((s) => s.body.some((b) => b[0] === c[0] && b[1] === c[1])) && !food.some((f) => f[0] === c[0] && f[1] === c[1])) return c;
		}
	}
	function start() {
		snakes = [{ body: [[5, 10], [4, 10], [3, 10]], dir: [1, 0], next: [1, 0], alive: true, score: 0 }];
		if (mode === 2) snakes.push({ body: [[14, 9], [15, 9], [16, 9]], dir: [-1, 0], next: [-1, 0], alive: true, score: 0 });
		food = [];
		food = [freeCell(), ...(mode === 2 ? [freeCell()] : [])];
		over = false;
		running = true;
		clearInterval(timer);
		timer = setInterval(step, speed);
	}
	function step() {
		for (const s of snakes) {
			if (!s.alive) continue;
			s.dir = s.next;
			let h = [s.body[0][0] + s.dir[0], s.body[0][1] + s.dir[1]];
			if (wrap) h = [(h[0] + N) % N, (h[1] + N) % N];
			const hitWall = h[0] < 0 || h[1] < 0 || h[0] >= N || h[1] >= N;
			const hitBody = snakes.some((o) => o.body.some((b, i) => b[0] === h[0] && b[1] === h[1] && !(o === s && i === o.body.length - 1)));
			if (hitWall || hitBody) {
				s.alive = false;
				navigator.vibrate?.(120);
				continue;
			}
			s.body.unshift(h);
			const fi = food.findIndex((f) => f[0] === h[0] && f[1] === h[1]);
			if (fi >= 0) {
				s.score++;
				food[fi] = freeCell();
				if (mode === 1 && s.score % 5 === 0) {
					clearInterval(timer);
					timer = setInterval(step, Math.max(55, speed - s.score * 3));
				}
			} else s.body.pop();
		}
		if (snakes.every((s) => !s.alive) || (mode === 2 && snakes.some((s) => !s.alive))) finish();
		draw();
	}
	function finish() {
		clearInterval(timer);
		running = false;
		over = true;
		const top = Math.max(...snakes.map((s) => s.score));
		if (mode === 1 && top > best) {
			best = top;
			save(user, 'snake:best', best);
		}
		if (mode === 1) reportPlay(game.id, top);
	}
	function draw() {
		if (!canvas) return;
		const ctx = canvas.getContext('2d');
		const S = canvas.width / N;
		ctx.fillStyle = '#0b1120';
		ctx.fillRect(0, 0, canvas.width, canvas.height);
		ctx.fillStyle = '#ffffff08';
		for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) if ((x + y) % 2) ctx.fillRect(x * S, y * S, S, S);
		for (const f of food) {
			ctx.font = `${S * 0.9}px serif`;
			ctx.textAlign = 'center';
			ctx.textBaseline = 'middle';
			ctx.fillText('🍎', f[0] * S + S / 2, f[1] * S + S / 2 + 1);
		}
		snakes.forEach((s, si) => {
			s.body.forEach((b, i) => {
				ctx.fillStyle = s.alive ? COL[si] : '#64748b';
				ctx.globalAlpha = 1 - (i / s.body.length) * 0.5;
				const pad = i === 0 ? 1 : 2;
				ctx.beginPath();
				ctx.roundRect(b[0] * S + pad, b[1] * S + pad, S - pad * 2, S - pad * 2, S / 3);
				ctx.fill();
			});
			ctx.globalAlpha = 1;
		});
	}
	const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
	function turn(si, d) {
		const s = snakes[si];
		if (!s || !s.alive) return;
		const v = DIRS[d];
		if (v[0] === -s.dir[0] && v[1] === -s.dir[1]) return;
		s.next = v;
	}
	function key(e) {
		const map1 = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
		const map2 = { w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right' };
		if (e.key === ' ' && !running) return start();
		if (mode === 1) {
			const d = map1[e.key] || map2[e.key];
			if (d) { e.preventDefault(); turn(0, d); }
		} else {
			if (map2[e.key]) turn(0, map2[e.key]);
			if (map1[e.key]) { e.preventDefault(); turn(1, map1[e.key]); }
		}
	}
	let touch = null;
	function ts(e) { touch = [e.touches[0].clientX, e.touches[0].clientY]; }
	function te(e) {
		if (!touch) return;
		const dx = e.changedTouches[0].clientX - touch[0];
		const dy = e.changedTouches[0].clientY - touch[1];
		if (Math.max(Math.abs(dx), Math.abs(dy)) > 24) turn(0, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
		touch = null;
	}
</script>

<svelte:window onkeydown={key} />

<div class="narrow center">
	<Best score={snakes[0]?.score ?? 0} {best} extra={mode === 2 ? `🔵 ${snakes[1]?.score ?? 0}` : ''} label={mode === 2 ? '🟢' : 'Score'} />
	<canvas bind:this={canvas} width="600" height="600" ontouchstart={ts} ontouchend={te}></canvas>
	{#if !running}
		<div class="panel mt stack">
			{#if over}
				<h2 class="pop">{mode === 2 ? (snakes[0].alive ? '🟢 Green wins!' : snakes[1].alive ? '🔵 Blue wins!' : 'Double crash!') : `Game over — ${snakes[0].score} 🍎`}</h2>
			{/if}
			<div class="row" style="justify-content:center">
				<button class="chip" class:active={mode === 1} onclick={() => (mode = 1)}>1 player</button>
				<button class="chip" class:active={mode === 2} onclick={() => (mode = 2)}>2 players (WASD + arrows)</button>
				<button class="chip" class:active={wrap} onclick={() => (wrap = !wrap)}>🌀 Wrap walls</button>
				<select bind:value={speed} style="width:auto"><option value={170}>🐢 Chill</option><option value={130}>🐍 Normal</option><option value={90}>⚡ Fast</option></select>
			</div>
			<button class="btn primary large" onclick={start}>{over ? '🔁 Play again' : '▶ Start'}</button>
		</div>
	{:else}
		<Pad buttons={[{ key: 'left', label: '⬅️' }, { key: 'up', label: '⬆️' }, { key: 'down', label: '⬇️' }, { key: 'right', label: '➡️' }]} onpress={(k) => turn(0, k)} />
	{/if}
</div>

<style>
	canvas { width: min(100%, var(--board)); aspect-ratio: 1; border-radius: 14px; border: 2px solid var(--border); touch-action: none; display: block; margin: 0 auto; }
</style>
