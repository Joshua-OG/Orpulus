<script>
	import { room } from '#lib/client/room.svelte.js';
	import Duel from './common/Duel.svelte';
	import HostBar from './common/HostBar.svelte';
	import Err from './common/Err.svelte';
	import { act } from './common/act.svelte.js';
	let { tv = false } = $props();
	const v = $derived(room.view);
	const MARK = ['❌', '⭕'];
	const myTurn = $derived(!v.over && v.seats[v.turn] === room.me);
</script>

<div class="ttt">
	<Duel seats={v.seats} turn={v.turn} over={v.over} winner={v.winner} marks={MARK} tally={v.tally} />
	<div class="grid3">
		{#each v.board as cell, i}
			<button class="cell" class:win={v.line?.includes(i)} class:last={v.last === i} disabled={!myTurn || cell !== null || tv} onclick={() => act('move', { index: i })}>
				{#if cell !== null}<span class="pop">{MARK[cell]}</span>{/if}
			</button>
		{/each}
	</div>
	{#if v.over && v.mySeat >= 0}<div class="center mt"><button class="btn primary" onclick={() => act('rematch')}>🔁 Rematch (swap sides)</button></div>{/if}
	<HostBar />
	<Err />
</div>

<style>
	.grid3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.6rem; width: min(100%, 360px, var(--board)); margin: 0 auto; }
	.cell { aspect-ratio: 1; border-radius: 18px; background: var(--panel-2); border: 2px solid var(--border); font-size: clamp(2.4rem, 12vw, 4rem); cursor: pointer; }
	.cell:not(:disabled):hover { border-color: var(--accent); }
	.cell.last { border-color: #64748b; }
	.cell.win { background: #facc1533; border-color: #facc15; }
	.cell:disabled { cursor: default; }
</style>
