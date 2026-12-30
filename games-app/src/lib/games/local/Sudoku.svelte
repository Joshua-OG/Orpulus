<script>
	import { onMount, onDestroy } from 'svelte';
	import { load, save, dayNumber, seeded, shuffle } from './_store.js';
	import { reportPlay } from '#lib/client/api.js';
	let { game, user } = $props();

	let diff = $state('medium');
	let solution = $state.raw([]);
	let puzzle = $state([]); // given digits (0 empty)
	let grid = $state([]);
	let notes = $state([]);
	let sel = $state(-1);
	let pencil = $state(false);
	let mistakes = $state(0);
	let time = $state(0);
	let done = $state(false);
	let daily = $state(false);
	let stats = $state({ solved: 0, best: {} });
	let timer;
	const HOLES = { easy: 36, medium: 46, hard: 53 };

	onMount(async () => {
		stats = await load(user, 'sudoku:stats', { solved: 0, best: {} });
		const s = await load(user, 'sudoku:game', null);
		if (s?.grid && !s.done) { ({ solution, puzzle, grid, notes, mistakes, time, diff, daily } = s); notes = notes.map((n) => n ?? []); run(); }
		else generate();
	});
	onDestroy(() => clearInterval(timer));
	function run() { clearInterval(timer); timer = setInterval(() => { time++; if (time % 5 === 0) persist(); }, 1000); }
	function persist() { save(user, 'sudoku:game', { solution, puzzle, grid, notes, mistakes, time, diff, daily, done }); }

	function solve(g, rand, count = false) {
		let n = 0;
		const ok = (g, i, v) => {
			const r = Math.floor(i / 9), c = i % 9, br = r - (r % 3), bc = c - (c % 3);
			for (let k = 0; k < 9; k++) if (g[r * 9 + k] === v || g[k * 9 + c] === v || g[(br + Math.floor(k / 3)) * 9 + bc + (k % 3)] === v) return false;
			return true;
		};
		const rec = () => {
			const i = g.indexOf(0);
			if (i < 0) { n++; return !count || n > 1; }
			for (const v of rand ? shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], rand) : [1, 2, 3, 4, 5, 6, 7, 8, 9]) {
				if (ok(g, i, v)) { g[i] = v; if (rec()) return true; g[i] = 0; }
			}
			return false;
		};
		rec();
		return count ? n : g;
	}
	function generate(d = diff, isDaily = false) {
		diff = d; daily = isDaily;
		const rand = isDaily ? seeded(dayNumber() * 7919 + { easy: 1, medium: 2, hard: 3 }[d]) : Math.random;
		solution = solve(Array(81).fill(0), rand);
		const p = [...solution];
		let holes = 0;
		for (const i of shuffle([...Array(81).keys()], rand)) {
			if (holes >= HOLES[d]) break;
			const keep = p[i];
			p[i] = 0;
			if (solve([...p], null, true) !== 1) p[i] = keep;
			else holes++;
		}
		puzzle = p; grid = [...p]; notes = Array.from({ length: 81 }, () => []);
		mistakes = 0; time = 0; done = false; sel = -1;
		run(); persist();
	}
	function input(v) {
		if (sel < 0 || puzzle[sel] || done) return;
		if (v === 0) { grid[sel] = 0; notes[sel] = []; return persist(); }
		if (pencil) {
			notes[sel] = notes[sel].includes(v) ? notes[sel].filter((x) => x !== v) : [...notes[sel], v].sort();
			return persist();
		}
		grid[sel] = v;
		notes[sel] = [];
		if (v !== solution[sel]) { mistakes++; navigator.vibrate?.(80); }
		else {
			// clear this digit from notes in peers
			const r = Math.floor(sel / 9), c = sel % 9;
			for (let i = 0; i < 81; i++) if (peer(i, r, c)) notes[i] = notes[i].filter((x) => x !== v);
		}
		if (grid.every((x, i) => x === solution[i])) win();
		persist();
	}
	const peer = (i, r, c) => { const ir = Math.floor(i / 9), ic = i % 9; return ir === r || ic === c || (Math.floor(ir / 3) === Math.floor(r / 3) && Math.floor(ic / 3) === Math.floor(c / 3)); };
	function win() {
		done = true; clearInterval(timer);
		stats.solved++;
		if (!stats.best[diff] || time < stats.best[diff]) stats.best[diff] = time;
		save(user, 'sudoku:stats', stats);
		reportPlay(game.id, Math.max(1, 3600 - time), true);
	}
	function hint() {
		const empties = grid.map((v, i) => (v !== solution[i] ? i : -1)).filter((i) => i >= 0);
		const i = sel >= 0 && grid[sel] !== solution[sel] ? sel : empties[Math.floor(Math.random() * empties.length)];
		if (i === undefined || i < 0) return;
		sel = i; time += 30;
		const p = pencil; pencil = false; input(solution[i]); pencil = p;
	}
	function key(e) {
		if (/^[1-9]$/.test(e.key)) input(Number(e.key));
		else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') input(0);
		else if (e.key === 'p' || e.key === 'n') pencil = !pencil;
		else if (sel >= 0 && e.key.startsWith('Arrow')) {
			e.preventDefault();
			const d = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }[e.key];
			sel = (sel + d + 81) % 81;
		}
	}
	const selV = $derived(sel >= 0 ? grid[sel] : 0);
	const counts = $derived([...Array(10).keys()].map((d) => grid.filter((x, i) => x === d && x === solution[i]).length));
	const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
</script>

<svelte:window onkeydown={key} />

<div class="narrow center">
	<div class="row" style="justify-content:center">
		{#each ['easy', 'medium', 'hard'] as d}<button class="chip" class:active={diff === d && !daily} onclick={() => generate(d)}>{d}</button>{/each}
		<button class="chip" class:active={daily} onclick={() => generate(diff, true)}>📅 Daily</button>
	</div>
	<div class="row mt" style="justify-content:center">
		<span class="chip">⏱️ {fmt(time)}</span><span class="chip">❌ {mistakes}</span><span class="chip">✅ {stats.solved} solved</span>
		{#if stats.best[diff]}<span class="chip">🏆 {fmt(stats.best[diff])}</span>{/if}
	</div>
	<div class="board">
		{#each grid as v, i}
			{@const r = Math.floor(i / 9)}
			{@const c = i % 9}
			<button class="cell" class:given={puzzle[i]} class:sel={sel === i} class:peer={sel >= 0 && sel !== i && peer(i, Math.floor(sel / 9), sel % 9)} class:same={v && v === selV} class:bad={v && v !== solution[i]} class:br={c % 3 === 2 && c < 8} class:bb={r % 3 === 2 && r < 8} onclick={() => (sel = i)}>
				{#if v}{v}{:else if notes[i]?.length}<span class="notes">{#each [1, 2, 3, 4, 5, 6, 7, 8, 9] as n}<span>{notes[i].includes(n) ? n : ''}</span>{/each}</span>{/if}
			</button>
		{/each}
	</div>
	<div class="digits">
		{#each [1, 2, 3, 4, 5, 6, 7, 8, 9] as d}<button class="btn dg" disabled={counts[d] >= 9} onclick={() => input(d)}>{d}</button>{/each}
	</div>
	<div class="row" style="justify-content:center">
		<button class="btn" class:primary={pencil} onclick={() => (pencil = !pencil)}>✏️ Notes {pencil ? 'on' : 'off'}</button>
		<button class="btn" onclick={() => input(0)}>⌫ Erase</button>
		<button class="btn" onclick={hint}>💡 Hint (+30s)</button>
	</div>
	{#if done}<div class="panel mt pop"><h2>🎉 Solved in {fmt(time)}!</h2><button class="btn primary" onclick={() => generate(diff)}>Next puzzle</button></div>{/if}
</div>

<style>
	.board { display: grid; grid-template-columns: repeat(9, minmax(0, 1fr)); width: min(100%, 460px, var(--board)); aspect-ratio: 1; margin: 0.8rem auto; border: 3px solid #94a3b8; border-radius: 8px; overflow: hidden; }
	.cell { border: none; border-right: 1px solid #334155; border-bottom: 1px solid #334155; background: #0f172a; color: #93c5fd; font-size: clamp(1rem, 5vw, 1.6rem); font-weight: 600; padding: 0; display: grid; place-items: center; cursor: pointer; }
	.cell.given { color: #f1f5f9; font-weight: 800; }
	.cell.br { border-right: 3px solid #94a3b8; }
	.cell.bb { border-bottom: 3px solid #94a3b8; }
	.cell.peer { background: #1e293b; }
	.cell.same { background: #3730a3; }
	.cell.sel { background: #6d28d9; }
	.cell.bad { color: #f87171; }
	.notes { display: grid; grid-template-columns: repeat(3, 1fr); width: 100%; height: 100%; font-size: clamp(0.45rem, 1.8vw, 0.65rem); color: #94a3b8; }
	.notes span { display: grid; place-items: center; }
	.digits { display: grid; grid-template-columns: repeat(9, 1fr); gap: 0.3rem; width: min(100%, 460px); margin: 0 auto 0.6rem; }
	.dg { padding: 0.7rem 0; font-size: 1.3rem; }
</style>
