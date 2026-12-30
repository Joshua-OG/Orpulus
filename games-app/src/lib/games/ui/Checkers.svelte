<script>
	import { room } from '#lib/client/room.svelte.js';
	import Duel from './common/Duel.svelte';
	import HostBar from './common/HostBar.svelte';
	import Err from './common/Err.svelte';
	import { act } from './common/act.svelte.js';
	let { tv = false } = $props();
	const v = $derived(room.view);
	let sel = $state(null);
	// Player in seat 1 sees the board flipped so their pieces are at the bottom
	const flip = $derived(v.mySeat === 1);
	const order = $derived(flip ? [...Array(64).keys()].reverse() : [...Array(64).keys()]);
	const froms = $derived(new Set(v.legal.map((m) => m.from)));
	const targets = $derived(sel === null ? new Set() : new Set(v.legal.filter((m) => m.from === sel).map((m) => m.to)));
	const mustJump = $derived(v.legal.some((m) => m.cap !== null && m.cap !== undefined));
	$effect(() => {
		if (v.chain !== null && v.chain !== undefined && v.mySeat === v.turn) sel = v.chain;
	});
	function click(i) {
		if (tv) return;
		if (targets.has(i)) {
			act('move', { from: sel, to: i });
			sel = null;
		} else if (froms.has(i)) sel = sel === i ? null : i;
		else sel = null;
	}
</script>

<div class="ck">
	<Duel seats={v.seats} turn={v.turn} over={v.over} winner={v.winner} marks={['🔴', '⚫']} />
	<div class="row center-row small muted">
		<span>🔴 {v.counts[0]} pieces</span><span>⚫ {v.counts[1]} pieces</span>
		{#if mustJump && v.mySeat === v.turn}<span class="chip warn">Capture available — you must jump!</span>{/if}
	</div>
	<div class="board">
		{#each order as i (i)}
			{@const r = Math.floor(i / 8)}
			{@const c = i % 8}
			{@const p = v.board[i]}
			<button class="sq" class:dark={(r + c) % 2 === 1} class:sel={sel === i} class:can={froms.has(i)} class:tgt={targets.has(i)} class:last={v.last && (v.last.from === i || v.last.to === i)} onclick={() => click(i)} disabled={(r + c) % 2 === 0}>
				{#if p}<span class="pc s{p.s}" class:king={p.k}>{p.k ? '👑' : ''}</span>{/if}
				{#if targets.has(i)}<span class="dot"></span>{/if}
			</button>
		{/each}
	</div>
	{#if !v.over && v.mySeat >= 0}<div class="center mt"><button class="btn small ghost" onclick={() => confirm('Resign this game?') && act('resign')}>🏳️ Resign</button></div>{/if}
	<HostBar />
	<Err />
</div>

<style>
	.center-row { justify-content: center; gap: 1rem; margin-bottom: 0.6rem; }
	.warn { background: #f9731633; border-color: #f97316; color: #fdba74; }
	.board { display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); width: min(100%, var(--board)); margin: 0 auto; border: 6px solid #78350f; border-radius: 8px; box-shadow: 0 12px 30px #0009; }
	.sq { aspect-ratio: 1; border: none; background: #fde68a; position: relative; padding: 0; display: grid; place-items: center; }
	.sq.dark { background: #92400e; cursor: pointer; }
	.sq.last { background: #b45309; }
	.sq.sel { background: #16a34a; }
	.sq.can .pc { box-shadow: 0 0 0 3px #ffffff88, 0 4px 6px #0008; }
	.pc { width: 78%; height: 78%; border-radius: 50%; display: grid; place-items: center; font-size: clamp(0.8rem, 3.5vw, 1.4rem); box-shadow: 0 4px 6px #0008; transition: transform 0.15s; }
	.pc.s0 { background: radial-gradient(circle at 35% 30%, #f87171, #b91c1c); }
	.pc.s1 { background: radial-gradient(circle at 35% 30%, #525252, #0a0a0a); }
	.sq.sel .pc { transform: scale(1.1); }
	.dot { position: absolute; width: 30%; height: 30%; border-radius: 50%; background: #22c55e; opacity: 0.85; }
</style>
