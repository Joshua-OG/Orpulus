<script>
	import { onMount } from 'svelte';
	import { load, save } from './_store.js';
	import { reportPlay } from '#lib/client/api.js';
	let { game, user } = $props();

	let size = $state(4);
	let tiles = $state([]); // {id, v, r, c, merged, fresh}
	let score = $state(0), best = $state(0);
	let over = $state(false), won = $state(false), keepGoing = $state(false);
	let undoStack = $state([]);
	let nid = 1;

	onMount(async () => {
		best = await load(user, 'merge:best', 0);
		const saved = await load(user, 'merge:game', null);
		if (saved?.tiles?.length) ({ tiles, score, size } = saved), (nid = Math.max(...saved.tiles.map((t) => t.id)) + 1);
		else start();
	});
	function empty() {
		const out = [];
		for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (!tiles.some((t) => t.r === r && t.c === c)) out.push([r, c]);
		return out;
	}
	function add() {
		const e = empty();
		if (!e.length) return;
		const [r, c] = e[Math.floor(Math.random() * e.length)];
		tiles.push({ id: nid++, v: Math.random() < 0.9 ? 2 : 4, r, c, fresh: true });
	}
	function start(n = size) {
		size = n; tiles = []; score = 0; over = false; won = false; keepGoing = false; undoStack = [];
		add(); add();
		persist();
	}
	function persist() { save(user, 'merge:game', { tiles: tiles.map(({ id, v, r, c }) => ({ id, v, r, c })), score, size }); }
	function move(dir) {
		if (over || (won && !keepGoing)) return;
		const snapshot = JSON.stringify({ tiles, score });
		const vec = { left: [0, -1], right: [0, 1], up: [-1, 0], down: [1, 0] }[dir];
		const order = [...Array(size).keys()];
		if (vec[0] === 1 || vec[1] === 1) order.reverse();
		let moved = false;
		tiles = tiles.filter((t) => !t.gone).map((t) => ({ ...t, merged: false, fresh: false }));
		const at = (r, c) => tiles.find((t) => t.r === r && t.c === c && !t.gone);
		for (const a of order) for (const b of order) {
			const [r, c] = vec[0] ? [a, b] : [b, a];
			const t = at(r, c);
			if (!t) continue;
			let nr = r, nc = c;
			for (;;) {
				const rr = nr + vec[0], cc = nc + vec[1];
				if (rr < 0 || cc < 0 || rr >= size || cc >= size) break;
				const o = at(rr, cc);
				if (!o) { nr = rr; nc = cc; continue; }
				if (o.v === t.v && !o.merged && !t.merged) {
					o.v *= 2; o.merged = true; t.gone = true; t.r = rr; t.c = cc;
					score += o.v; moved = true;
					if (o.v === 2048 && !won) won = true;
				}
				break;
			}
			if (!t.gone && (nr !== r || nc !== c)) { t.r = nr; t.c = nc; moved = true; }
		}
		if (!moved) { tiles = tiles.filter((t) => !t.gone); return; }
		undoStack.push(snapshot);
		if (undoStack.length > 3) undoStack.shift();
		setTimeout(() => { tiles = tiles.filter((t) => !t.gone); add(); if (!canMove()) end(); persist(); }, 110);
		if (score > best) { best = score; save(user, 'merge:best', best); }
	}
	function canMove() {
		if (empty().length) return true;
		for (const t of tiles) if (tiles.some((o) => o.v === t.v && Math.abs(o.r - t.r) + Math.abs(o.c - t.c) === 1)) return true;
		return false;
	}
	function end() { over = true; reportPlay(game.id, score); }
	function undo() {
		const s = undoStack.pop();
		if (!s) return;
		({ tiles, score } = JSON.parse(s));
		over = false;
		persist();
	}
	function key(e) {
		const m = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down' }[e.key];
		if (m) { e.preventDefault(); move(m); }
	}
	let t0 = null;
	const ts = (e) => (t0 = [e.touches[0].clientX, e.touches[0].clientY]);
	function te(e) {
		if (!t0) return;
		const dx = e.changedTouches[0].clientX - t0[0], dy = e.changedTouches[0].clientY - t0[1];
		if (Math.max(Math.abs(dx), Math.abs(dy)) > 25) move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
		t0 = null;
	}
	const HUE = (v) => { const k = Math.log2(v); return `hsl(${(30 + k * 28) % 360} ${60 + Math.min(k, 8) * 4}% ${Math.max(32, 70 - k * 3.5)}%)`; };
</script>

<svelte:window onkeydown={key} />

<div class="narrow center">
	<div class="row" style="justify-content:center">
		<span class="chip">Score <strong>{score}</strong></span><span class="chip">🏆 {best}</span>
		<button class="btn small" onclick={undo} disabled={!undoStack.length}>↩️ Undo</button>
		<select value={size} onchange={(e) => start(Number(e.currentTarget.value))} style="width:auto"><option value={3}>3×3</option><option value={4}>4×4</option><option value={5}>5×5</option><option value={6}>6×6</option></select>
		<button class="btn small" onclick={() => start()}>New</button>
	</div>
	<div class="board" style="--n:{size}" ontouchstart={ts} ontouchend={te} role="application">
		{#each Array(size * size) as _}<div class="bg"></div>{/each}
		{#each tiles as t (t.id)}
			<div class="tile" class:fresh={t.fresh} class:merged={t.merged} style="--r:{t.r};--c:{t.c};background:{HUE(t.v)};font-size:{t.v >= 1024 ? 1.4 : t.v >= 128 ? 1.8 : 2.2}em">{t.v}</div>
		{/each}
		{#if over || (won && !keepGoing)}
			<div class="ov">
				<h2 class="pop">{won ? '🎉 2048!' : 'No more moves'}</h2>
				<div class="row" style="justify-content:center">
					{#if won && !over}<button class="btn primary" onclick={() => (keepGoing = true)}>Keep going</button>{/if}
					<button class="btn" onclick={() => start()}>New game</button>
					{#if over}<button class="btn" onclick={undo}>↩️ Undo</button>{/if}
				</div>
			</div>
		{/if}
	</div>
	<p class="small dim">Swipe or use arrow keys. Merge matching numbers. Reach 2048!</p>
</div>

<style>
	.board { --g: 8px; position: relative; display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: var(--g); padding: var(--g); background: #1e293b; border-radius: 14px; width: min(100%, 460px, var(--board)); aspect-ratio: 1; margin: 0.8rem auto; touch-action: none; font-size: calc(min(100vw, 460px, var(--board)) / var(--n) / 4.5); }
	.bg { background: #334155; border-radius: 8px; }
	.tile { position: absolute; width: calc((100% - var(--g) * (var(--n) + 1)) / var(--n)); aspect-ratio: 1; top: calc(var(--g) + var(--r) * ((100% - var(--g)) / var(--n))); left: calc(var(--g) + var(--c) * ((100% - var(--g)) / var(--n))); display: grid; place-items: center; border-radius: 8px; font-weight: 800; color: #fff; text-shadow: 0 1px 2px #0006; transition: top 0.1s, left 0.1s; }
	.tile.fresh { animation: pop 0.2s; }
	.tile.merged { animation: pop 0.2s; z-index: 2; }
	.ov { position: absolute; inset: 0; background: #0f172acc; border-radius: 14px; display: grid; place-content: center; z-index: 5; font-size: 1rem; }
</style>
