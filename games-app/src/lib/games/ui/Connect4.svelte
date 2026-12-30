<script>
	import { room } from '#lib/client/room.svelte.js';
	import Duel from './common/Duel.svelte';
	import HostBar from './common/HostBar.svelte';
	import Err from './common/Err.svelte';
	import { act } from './common/act.svelte.js';
	let { tv = false } = $props();
	const v = $derived(room.view);
	const myTurn = $derived(!v.over && v.seats[v.turn] === room.me);
	let hover = $state(-1);
	const full = (c) => v.board[c] !== null;
</script>

<div class="c4">
	<Duel seats={v.seats} turn={v.turn} over={v.over} winner={v.winner} marks={['🔴', '🟡']} tally={v.tally} />
	<div class="frame" style="--w:{v.W}">
		<div class="arrows">
			{#each Array(v.W) as _, c}
				<span class:show={myTurn && hover === c}>{v.turn === 0 ? '🔴' : '🟡'}</span>
			{/each}
		</div>
		<div class="board">
			{#each Array(v.W) as _, c}
				<button class="col" disabled={!myTurn || full(c) || tv} onmouseenter={() => (hover = c)} onmouseleave={() => (hover = -1)} onclick={() => act('move', { col: c })} aria-label="Drop in column {c + 1}">
					{#each Array(v.H) as _, r}
						{@const i = r * v.W + c}
						<span class="slot" class:p0={v.board[i] === 0} class:p1={v.board[i] === 1} class:last={v.last === i} class:win={v.cells?.includes(i)}></span>
					{/each}
				</button>
			{/each}
		</div>
	</div>
	{#if v.over && v.mySeat >= 0}<div class="center mt"><button class="btn primary" onclick={() => act('rematch')}>🔁 Rematch</button></div>{/if}
	<HostBar />
	<Err />
</div>

<style>
	.frame { max-width: min(100%, calc(var(--board) * 1.05)); margin: 0 auto; }
	.arrows, .board { display: grid; grid-template-columns: repeat(var(--w), minmax(0, 1fr)); }
	.arrows span { text-align: center; opacity: 0; font-size: 1.6rem; transition: opacity 0.15s; }
	.arrows span.show { opacity: 1; }
	.board { background: #1d4ed8; padding: 0.4rem; border-radius: 16px; gap: 0.25rem; box-shadow: 0 10px 30px #0008; }
	.col { display: grid; gap: 0.25rem; background: none; border: none; padding: 0.1rem; border-radius: 10px; cursor: pointer; }
	.col:not(:disabled):hover { background: #ffffff18; }
	.col:disabled { cursor: default; }
	.slot { aspect-ratio: 1; border-radius: 50%; background: #0b1020; box-shadow: inset 0 3px 6px #0009; transition: background 0.2s; }
	.slot.p0 { background: radial-gradient(circle at 35% 35%, #fca5a5, #dc2626); animation: drop 0.35s ease-in; }
	.slot.p1 { background: radial-gradient(circle at 35% 35%, #fef08a, #eab308); animation: drop 0.35s ease-in; }
	.slot.last { outline: 3px solid #fff8; }
	.slot.win { outline: 4px solid #fff; box-shadow: 0 0 16px #fff; }
	@keyframes drop { from { transform: translateY(-300%); } }
</style>
