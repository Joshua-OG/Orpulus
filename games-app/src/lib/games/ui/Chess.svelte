<script>
	import { Chess } from 'chess.js';
	import { room } from '#lib/client/room.svelte.js';
	import Duel from './common/Duel.svelte';
	import HostBar from './common/HostBar.svelte';
	import Err from './common/Err.svelte';
	import { act } from './common/act.svelte.js';
	let { tv = false } = $props();
	const v = $derived(room.view);
	const game = $derived(new Chess(v.fen));
	const turnSeat = $derived(game.turn() === 'w' ? 0 : 1);
	const myTurn = $derived(!v.over && v.seats[turnSeat] === room.me);
	const flip = $derived(v.mySeat === 1);
	const FILES = 'abcdefgh';
	const squares = $derived.by(() => {
		const out = [];
		for (let r = 7; r >= 0; r--) for (let f = 0; f < 8; f++) out.push(FILES[f] + (r + 1));
		return flip ? out.reverse() : out;
	});
	const GLYPH = { wk: '♔', wq: '♕', wr: '♖', wb: '♗', wn: '♘', wp: '♙', bk: '♚', bq: '♛', br: '♜', bb: '♝', bn: '♞', bp: '♟' };
	const PVAL = { p: 1, n: 3, b: 3, r: 5, q: 9 };
	let sel = $state(null);
	let promo = $state(null); // {from, to}
	const targets = $derived(sel && myTurn ? game.moves({ square: sel, verbose: true }) : []);
	const tset = $derived(new Set(targets.map((m) => m.to)));
	const checkSq = $derived.by(() => {
		if (!game.inCheck()) return null;
		for (const row of game.board()) for (const p of row) if (p && p.type === 'k' && p.color === game.turn()) return p.square;
		return null;
	});
	function click(sq) {
		if (tv || !myTurn) return;
		const p = game.get(sq);
		if (sel && tset.has(sq)) {
			const m = targets.find((x) => x.to === sq);
			if (m.promotion) promo = { from: sel, to: sq };
			else act('move', { from: sel, to: sq });
			sel = null;
		} else if (p && p.color === game.turn()) sel = sel === sq ? null : sq;
		else sel = null;
	}
	const material = $derived([v.captured.w.reduce((s, p) => s + PVAL[p], 0), v.captured.b.reduce((s, p) => s + PVAL[p], 0)]);
	const STATUS = { check: '⚠️ Check!', checkmate: '♚ Checkmate', stalemate: '🤝 Stalemate', repetition: '🤝 Draw by repetition', insufficient: '🤝 Draw — insufficient material', draw: '🤝 Draw', resigned: '🏳️ Resigned' };
	// Tutor: a gentle hint about what the last move threatened
	const tip = $derived.by(() => {
		if (!v.tutor || !myTurn) return '';
		const moves = game.moves({ verbose: true });
		const caps = moves.filter((m) => m.captured).sort((a, b) => PVAL[b.captured] - PVAL[a.captured]);
		if (game.inCheck()) return 'You are in check — move the king, block, or capture the attacker.';
		if (caps.length && PVAL[caps[0].captured] >= 3) return `Look around ${caps[0].to} — something valuable might be hanging.`;
		if (v.history.length < 6) return 'Opening tip: control the centre, develop knights and bishops, castle early.';
		return '';
	});
</script>

<div class="chess">
	<Duel seats={v.seats} turn={turnSeat} over={v.over} winner={v.winner} marks={['♔', '♚']} />
	{#if STATUS[v.status]}<div class="center"><span class="chip">{STATUS[v.status]}</span></div>{/if}
	<div class="layout">
		<div class="boardwrap">
			<div class="caps">{#each v.captured[flip ? 'w' : 'b'] as p}{GLYPH[(flip ? 'b' : 'w') + p]}{/each}</div>
			<div class="board">
				{#each squares as sq (sq)}
					{@const p = game.get(sq)}
					{@const dark = (FILES.indexOf(sq[0]) + Number(sq[1])) % 2 === 1}
					<button class="sq" class:dark class:sel={sel === sq} class:last={v.last && (v.last.from === sq || v.last.to === sq)} class:check={checkSq === sq} onclick={() => click(sq)} aria-label={sq}>
						{#if p}<span class="pc {p.color}">{GLYPH[p.color + p.type]}</span>{/if}
						{#if tset.has(sq)}<span class={p ? 'ring' : 'dot'}></span>{/if}
						{#if sq[1] === (flip ? '8' : '1')}<span class="lbl f">{sq[0]}</span>{/if}
						{#if sq[0] === (flip ? 'h' : 'a')}<span class="lbl r">{sq[1]}</span>{/if}
					</button>
				{/each}
			</div>
			<div class="caps">{#each v.captured[flip ? 'b' : 'w'] as p}{GLYPH[(flip ? 'w' : 'b') + p]}{/each}
				{#if material[0] !== material[1]}<span class="small muted"> {material[0] > material[1] ? 'White' : 'Black'} +{Math.abs(material[0] - material[1])}</span>{/if}</div>
		</div>
		<aside class="side panel">
			<h4>Moves</h4>
			<ol class="moves">
				{#each Array(Math.ceil(v.history.length / 2)) as _, i}
					<li><span>{v.history[i * 2]}</span><span>{v.history[i * 2 + 1] ?? ''}</span></li>
				{/each}
			</ol>
			{#if tip}<p class="tip small">🎓 {tip}</p>{/if}
			{#if !v.over && v.mySeat >= 0}
				<div class="row">
					{#if v.vsBot}<button class="btn small" onclick={() => act('undo')}>↩️ Undo</button>{/if}
					<button class="btn small ghost" onclick={() => confirm('Resign?') && act('resign')}>🏳️ Resign</button>
				</div>
			{/if}
		</aside>
	</div>
	{#if promo}
		<div class="modal-bg" role="presentation" onclick={() => (promo = null)}>
			<div class="panel promo" role="dialog" tabindex="-1" onclick={(e) => e.stopPropagation()} onkeydown={() => {}}>
				<h3>Promote to…</h3>
				<div class="row">
					{#each ['q', 'r', 'b', 'n'] as t}
						<button class="btn large" onclick={() => { act('move', { ...promo, promotion: t }); promo = null; }}>{GLYPH[game.turn() + t]}</button>
					{/each}
				</div>
			</div>
		</div>
	{/if}
	<HostBar />
	<Err />
</div>

<style>
	.layout { display: grid; grid-template-columns: minmax(0, var(--board)) 220px; gap: 1rem; justify-content: center; margin-top: 0.6rem; }
	/* minmax(0, 1fr): squares may shrink below the piece glyph size, so the board can fit short screens. */
	.board { display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); border: 6px solid #3f2d1e; border-radius: 6px; box-shadow: 0 12px 30px #0009; container-type: inline-size; }
	.sq { aspect-ratio: 1; border: none; background: #f0d9b5; position: relative; padding: 0; display: grid; place-items: center; cursor: pointer; overflow: hidden; min-width: 0; transition: background 0.2s; }
	.sq:active { filter: brightness(1.15); }
	.sq.dark { background: #b58863; }
	.sq.last { background: #cdd26a; }
	.sq.dark.last { background: #aaa23a; }
	.sq.sel { background: #7fc97f !important; }
	.sq.check { background: radial-gradient(circle, #ef4444, #b91c1c 70%) !important; }
	.pc { font-size: clamp(1.6rem, 8.5vw, 3.2rem); font-size: 9.5cqi; line-height: 1; user-select: none; display: inline-block; animation: pop 0.3s var(--spring); }
	.sq.sel .pc { transform: scale(1.15) translateY(-6%); transition: transform 0.2s var(--spring); }
	.pc.w { color: #fff; text-shadow: 0 0 2px #000, 0 2px 3px #0008; }
	.pc.b { color: #111; text-shadow: 0 1px 1px #fff6; }
	.dot { position: absolute; width: 28%; height: 28%; border-radius: 50%; background: #0005; }
	.ring { position: absolute; inset: 6%; border-radius: 50%; border: 5px solid #0005; }
	.lbl { position: absolute; font-size: 0.65rem; font-weight: 700; color: #0008; }
	.lbl.f { right: 3px; bottom: 1px; }
	.lbl.r { left: 3px; top: 1px; }
	.caps { min-height: 1.6rem; font-size: 1.3rem; letter-spacing: -0.1em; }
	.side h4 { margin: 0 0 0.4rem; }
	.moves { max-height: 300px; overflow: auto; margin: 0 0 0.6rem; padding-left: 1.6rem; font-family: ui-monospace, monospace; font-size: 0.9rem; }
	.moves li span { display: inline-block; width: 4.2rem; }
	.tip { background: #a855f722; border-radius: 10px; padding: 0.5rem; }
	.modal-bg { position: fixed; inset: 0; background: #000a; display: grid; place-items: center; z-index: 50; }
	.promo .btn { font-size: 2.2rem; }
	@media (max-width: 820px) { .layout { grid-template-columns: 1fr; } .boardwrap { width: min(100%, var(--board)); margin: 0 auto; } }
</style>
