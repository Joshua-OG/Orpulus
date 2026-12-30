<script>
	import { onMount } from 'svelte';
	import { load, save, shuffle } from './_store.js';
	import { reportPlay } from '#lib/client/api.js';
	let { game, user } = $props();

	const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
	const SUITS = ['♠', '♥', '♦', '♣'];
	const red = (c) => c.s === '♥' || c.s === '♦';
	const val = (c) => RANKS.indexOf(c.r) + 1;

	let s = $state(null); // { stock, waste, found[4], tab[7] of {c, up} }
	let sel = $state(null); // { from: 'waste'|'tab', col, idx }
	let draw3 = $state(false);
	let moves = $state(0);
	let won = $state(false);
	let stats = $state({ played: 0, won: 0, best: null });
	let hist = [];

	onMount(async () => {
		stats = await load(user, 'solitaire:stats', { played: 0, won: 0, best: null });
		const g = await load(user, 'solitaire:game', null);
		if (g?.s && !g.won) ({ s, moves, draw3 } = g);
		else deal();
	});
	function deal() {
		const d = shuffle(SUITS.flatMap((su) => RANKS.map((r) => ({ r, s: su }))));
		const tab = Array.from({ length: 7 }, (_, i) => d.splice(0, i + 1).map((c, k) => ({ ...c, up: k === i })));
		s = { stock: d.map((c) => ({ ...c, up: false })), waste: [], found: [[], [], [], []], tab };
		moves = 0; won = false; sel = null; hist = [];
		stats.played++; save(user, 'solitaire:stats', stats);
		persist();
	}
	const persist = () => save(user, 'solitaire:game', { s, moves, draw3, won });
	const snap = () => { hist.push(JSON.stringify({ s, moves })); if (hist.length > 50) hist.shift(); };
	function undo() { const h = hist.pop(); if (h) ({ s, moves } = JSON.parse(h)); sel = null; persist(); }

	function flipStock() {
		snap();
		if (!s.stock.length) { s.waste = s.waste.reverse().map((c) => ({ ...c, up: false })); s.stock = s.waste; s.waste = []; }
		else { const n = draw3 ? 3 : 1; const take = s.stock.splice(-n).reverse().map((c) => ({ ...c, up: true })); s.waste.push(...take); }
		sel = null; moves++; persist();
	}
	const canFound = (c, f) => (f.length ? f.at(-1).s === c.s && val(c) === val(f.at(-1)) + 1 : c.r === 'A');
	const canTab = (c, col) => (col.length ? col.at(-1).up && red(col.at(-1)) !== red(c) && val(col.at(-1)) === val(c) + 1 : c.r === 'K');
	function picked() {
		if (!sel) return [];
		if (sel.from === 'waste') return [s.waste.at(-1)];
		if (sel.from === 'found') return [s.found[sel.col].at(-1)];
		return s.tab[sel.col].slice(sel.idx);
	}
	function removePicked() {
		if (sel.from === 'waste') s.waste.pop();
		else if (sel.from === 'found') s.found[sel.col].pop();
		else { s.tab[sel.col].splice(sel.idx); const col = s.tab[sel.col]; if (col.length && !col.at(-1).up) col.at(-1).up = true; }
	}
	function tryTo(dest, i) {
		const cards = picked();
		if (!cards.length) return false;
		if (dest === 'found') { if (cards.length !== 1 || !canFound(cards[0], s.found[i])) return false; snap(); removePicked(); s.found[i].push(cards[0]); }
		else { if (sel.from === 'tab' && sel.col === i) return false; if (!canTab(cards[0], s.tab[i])) return false; snap(); removePicked(); s.tab[i].push(...cards); }
		moves++; sel = null; afterMove(); return true;
	}
	function autoMove(from, col, idx) {
		sel = { from, col, idx };
		const cards = picked();
		if (cards.length === 1) for (let f = 0; f < 4; f++) if (tryTo('found', f)) return true;
		for (let t = 0; t < 7; t++) if (tryTo('tab', t)) return true;
		sel = null; return false;
	}
	function clickTab(col, idx) {
		const column = s.tab[col];
		if (sel) { if (tryTo('tab', col)) return; if (sel.from === 'tab' && sel.col === col && sel.idx === idx) { sel = null; return autoMove('tab', col, idx); } }
		if (idx < 0) { sel = null; return; }
		if (!column[idx].up) return;
		sel = { from: 'tab', col, idx };
	}
	function clickWaste() {
		if (!s.waste.length) return;
		if (sel?.from === 'waste') { sel = null; return autoMove('waste', 0, 0); }
		sel = { from: 'waste' };
	}
	function clickFound(i) {
		if (sel) { if (tryTo('found', i)) return; }
		if (s.found[i].length) sel = { from: 'found', col: i };
	}
	function afterMove() {
		persist();
		if (s.found.every((f) => f.length === 13)) {
			won = true; stats.won++;
			if (!stats.best || moves < stats.best) stats.best = moves;
			save(user, 'solitaire:stats', stats); persist();
			reportPlay(game.id, Math.max(1, 500 - moves), true);
		}
	}
	const canAuto = $derived(s && !won && !s.stock.length && !s.waste.length && s.tab.every((c) => c.every((x) => x.up)));
	async function autoFinish() {
		while (!won) {
			let moved = false;
			for (let t = 0; t < 7 && !moved; t++) if (s.tab[t].length) { sel = { from: 'tab', col: t, idx: s.tab[t].length - 1 }; for (let f = 0; f < 4 && !moved; f++) moved = tryTo('found', f); }
			sel = null;
			if (!moved) break;
			await new Promise((r) => setTimeout(r, 60));
		}
	}
	const isSel = (from, col, idx) => sel && sel.from === from && (from === 'waste' || (sel.col === col && (from === 'found' || idx >= sel.idx)));
</script>

{#if s}
	<div class="sol">
		<div class="row bar">
			<button class="btn small" onclick={deal}>🔀 New deal</button>
			<button class="btn small" onclick={undo}>↩️ Undo</button>
			<button class="chip" class:active={draw3} onclick={() => { draw3 = !draw3; persist(); }}>Draw {draw3 ? 3 : 1}</button>
			<span class="chip">Moves {moves}</span>
			<span class="chip">🏆 {stats.won}/{stats.played}{stats.best ? ` · best ${stats.best}` : ''}</span>
			{#if canAuto}<button class="btn small primary" onclick={autoFinish}>⚡ Auto-finish</button>{/if}
		</div>
		<div class="top">
			<button class="slot" onclick={flipStock} aria-label="stock">{#if s.stock.length}<span class="card back"></span>{:else}<span class="re">↻</span>{/if}</button>
			<div class="slot waste">
				{#each s.waste.slice(draw3 ? -3 : -1) as c, i (c.r + c.s)}
					{@const last = i === Math.min(s.waste.length, draw3 ? 3 : 1) - 1}
					<button class="card" class:red={red(c)} class:sel={last && isSel('waste')} style="left:{i * 22}%" disabled={!last} onclick={clickWaste}><span>{c.r}{c.s}</span><b>{c.s}</b></button>
				{/each}
			</div>
			<span></span>
			{#each s.found as f, i}
				<button class="slot" onclick={() => clickFound(i)} aria-label="foundation">
					{#if f.length}<span class="card" class:red={red(f.at(-1))} class:sel={isSel('found', i)}><span>{f.at(-1).r}{f.at(-1).s}</span><b>{f.at(-1).s}</b></span>{:else}<span class="ghost">{SUITS[i]}</span>{/if}
				</button>
			{/each}
		</div>
		<div class="tab">
			{#each s.tab as col, ci}
				<div class="col" role="button" tabindex="-1" onclick={(e) => e.target === e.currentTarget && clickTab(ci, -1)} onkeydown={() => {}}>
					{#if !col.length}<button class="slot empty" onclick={() => clickTab(ci, -1)} aria-label="empty column">K</button>{/if}
					{#each col as c, k}
						<button class="card" class:back={!c.up} class:red={c.up && red(c)} class:sel={c.up && isSel('tab', ci, k)} style="top:{col.slice(0, k).reduce((a, x) => a + (x.up ? 1 : 0.45), 0) * 1.55}em" onclick={() => clickTab(ci, k)}>
							{#if c.up}<span>{c.r}{c.s}</span><b>{c.s}</b>{/if}
						</button>
					{/each}
				</div>
			{/each}
		</div>
		{#if won}<div class="panel center pop mt"><h2>🎉 You won in {moves} moves!</h2><button class="btn primary" onclick={deal}>Deal again</button></div>{/if}
		<p class="small dim center">Tap a card, then tap where it goes. Tap a selected card again to auto-move it.</p>
	</div>
{/if}

<style>
	.sol { --w: min(12.5vw, 88px); font-size: calc(var(--w) / 4.4); max-width: 680px; margin: 0 auto; }
	.bar { justify-content: center; font-size: 1rem; margin-bottom: 0.6rem; }
	.top, .tab { display: grid; grid-template-columns: repeat(7, var(--w)); gap: calc(var(--w) * 0.12); justify-content: center; }
	.tab { margin-top: 0.8em; min-height: 60vh; }
	.slot { position: relative; width: var(--w); aspect-ratio: 5 / 7; border-radius: 8px; border: 2px dashed #ffffff22; background: #ffffff06; padding: 0; display: grid; place-items: center; color: #fff4; font-size: 2em; }
	.slot .card { position: absolute; inset: 0; }
	.waste { border: none; background: none; }
	.col { position: relative; }
	.card { position: absolute; left: 0; width: var(--w); aspect-ratio: 5 / 7; border-radius: 8px; background: #fafafa; color: #111; border: 1px solid #0003; box-shadow: 0 2px 5px #0006; padding: 0.15em 0.25em; text-align: left; display: block; font-weight: 800; cursor: pointer; }
	.card span { display: block; line-height: 1; font-size: 1.05em; }
	.card b { position: absolute; right: 8%; bottom: 6%; font-size: 1.9em; line-height: 1; }
	.card.red { color: #dc2626; }
	.card.back { background: repeating-linear-gradient(45deg, #6d28d9 0 5px, #7c3aed 5px 10px); cursor: default; }
	.card.sel { outline: 3px solid #facc15; transform: translateY(-3px); z-index: 5; }
	.ghost { font-size: 1.8em; }
	.re { font-size: 1.6em; }
	.empty { position: absolute; top: 0; }
</style>
