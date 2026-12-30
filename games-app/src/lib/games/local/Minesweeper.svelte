<script>
	import { onMount, onDestroy } from 'svelte';
	import { load, save } from './_store.js';
	import { reportPlay } from '#lib/client/api.js';
	let { game, user } = $props();

	const LEVELS = { easy: [9, 9, 10], medium: [16, 16, 40], hard: [16, 30, 99] };
	let level = $state('easy');
	let R = $state(9), C = $state(9), M = $state(10);
	let cells = $state([]);
	let started = false;
	let state = $state('ready'); // ready | play | won | lost
	let flagMode = $state(false);
	let time = $state(0);
	let bests = $state({});
	let timer;

	onMount(async () => { bests = await load(user, 'mines:best', {}); newGame(); });
	onDestroy(() => clearInterval(timer));
	function newGame(l = level) {
		level = l;
		[R, C, M] = LEVELS[l];
		cells = Array.from({ length: R * C }, () => ({ mine: false, open: false, flag: false, n: 0 }));
		started = false; state = 'ready'; time = 0;
		clearInterval(timer);
	}
	const nb = (i) => {
		const r = Math.floor(i / C), c = i % C, out = [];
		for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
			if (!dr && !dc) continue;
			const rr = r + dr, cc = c + dc;
			if (rr >= 0 && cc >= 0 && rr < R && cc < C) out.push(rr * C + cc);
		}
		return out;
	};
	function plant(safe) {
		const no = new Set([safe, ...nb(safe)]);
		let k = 0;
		while (k < M) { const i = Math.floor(Math.random() * R * C); if (!no.has(i) && !cells[i].mine) { cells[i].mine = true; k++; } }
		cells.forEach((cell, i) => (cell.n = nb(i).filter((j) => cells[j].mine).length));
		started = true; state = 'play';
		timer = setInterval(() => time++, 1000);
	}
	function open(i) {
		if (state === 'won' || state === 'lost') return;
		if (!started) plant(i);
		const cell = cells[i];
		if (cell.flag) return;
		if (cell.open) return chord(i);
		if (cell.mine) return lose(i);
		const stack = [i];
		while (stack.length) {
			const j = stack.pop();
			const x = cells[j];
			if (x.open || x.flag) continue;
			x.open = true;
			if (x.n === 0) stack.push(...nb(j));
		}
		check();
	}
	function chord(i) {
		const cell = cells[i];
		const n = nb(i);
		if (n.filter((j) => cells[j].flag).length !== cell.n) return;
		for (const j of n) if (!cells[j].open && !cells[j].flag) { if (cells[j].mine) return lose(j); open(j); }
	}
	function flag(i) {
		if (state !== 'play' || cells[i].open) return;
		cells[i].flag = !cells[i].flag;
		navigator.vibrate?.(25);
	}
	function lose(i) {
		cells[i].boom = true;
		cells.forEach((c) => { if (c.mine) c.open = true; });
		state = 'lost';
		clearInterval(timer);
		navigator.vibrate?.(300);
		reportPlay(game.id, 0, false);
	}
	function check() {
		if (cells.every((c) => c.mine || c.open)) {
			state = 'won';
			clearInterval(timer);
			cells.forEach((c) => c.mine && (c.flag = true));
			if (!bests[level] || time < bests[level]) { bests = { ...bests, [level]: time }; save(user, 'mines:best', bests); }
			reportPlay(game.id, Math.max(1, 1000 - time), true);
		}
	}
	let press;
	const down = (i) => { press = setTimeout(() => { flag(i); press = 'done'; }, 420); };
	function up(i) {
		if (press === 'done') { press = null; return; }
		clearTimeout(press); press = null;
		flagMode ? flag(i) : open(i);
	}
	const left = $derived(M - cells.filter((c) => c.flag).length);
	const NC = ['', '#60a5fa', '#4ade80', '#f87171', '#a78bfa', '#fb923c', '#22d3ee', '#f472b6', '#e5e7eb'];
</script>

<div class="center">
	<div class="row" style="justify-content:center">
		{#each Object.keys(LEVELS) as l}<button class="chip" class:active={level === l} onclick={() => newGame(l)}>{l}</button>{/each}
		<span class="chip">💣 {left}</span><span class="chip">⏱️ {time}s</span>
		{#if bests[level]}<span class="chip">🏆 {bests[level]}s</span>{/if}
		<button class="btn small" class:primary={flagMode} onclick={() => (flagMode = !flagMode)}>🚩 Flag mode {flagMode ? 'ON' : 'off'}</button>
		<button class="btn small" onclick={() => newGame()}>{state === 'lost' ? '😵' : state === 'won' ? '😎' : '🙂'} New</button>
	</div>
	<div class="scroll">
		<div class="board" style="grid-template-columns: repeat({C}, var(--s))">
			{#each cells as cell, i}
				<button class="c" class:open={cell.open} class:boom={cell.boom} style="color:{NC[cell.n]}" onpointerdown={() => down(i)} onpointerup={() => up(i)} onpointerleave={() => press && press !== 'done' && clearTimeout(press)} oncontextmenu={(e) => { e.preventDefault(); flag(i); }}>
					{#if cell.open}{cell.mine ? '💣' : cell.n || ''}{:else if cell.flag}🚩{/if}
				</button>
			{/each}
		</div>
	</div>
	{#if state === 'won'}<h2 class="pop mt">😎 Cleared in {time}s!</h2>{:else if state === 'lost'}<h2 class="pop mt">💥 Boom!</h2>{/if}
	<p class="small dim">Tap to reveal · long-press or right-click to flag · tap a number to clear around it</p>
</div>

<style>
	.scroll { overflow-x: auto; padding: 0.5rem 0; }
	.board { --s: min(2.2rem, calc((100vw - 2rem) / 16)); display: inline-grid; gap: 2px; background: #1e293b; padding: 4px; border-radius: 8px; user-select: none; touch-action: manipulation; }
	.c { width: var(--s); height: var(--s); border: none; border-radius: 4px; background: linear-gradient(#64748b, #475569); font-weight: 800; font-size: calc(var(--s) * 0.55); padding: 0; cursor: pointer; }
	.c.open { background: #0f172a; cursor: default; }
	.c.boom { background: #dc2626; }
</style>
