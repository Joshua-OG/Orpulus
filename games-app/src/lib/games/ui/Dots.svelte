<script>
	import { room } from '#lib/client/room.svelte.js';
	import PlayerChip from './common/PlayerChip.svelte';
	import Scoreboard from './common/Scoreboard.svelte';
	import HostBar from './common/HostBar.svelte';
	import Err from './common/Err.svelte';
	import { act } from './common/act.svelte.js';
	let { tv = false } = $props();
	const v = $derived(room.view);
	const mine = $derived(!v.over && v.turn === room.me);
	const col = (id) => room.player(id)?.color ?? '#888';
	const S = 60; // spacing in svg units
	const P = 14;
	const size = $derived(v.n * S + P * 2);
	const isLast = (k, r, c) => v.last && v.last.kind === k && v.last.r === r && v.last.c === c;
	const line = (kind, r, c) => mine && !tv && act('line', { kind, r, c });
</script>

<div class="db">
	<div class="center">
		{#if v.over}<h2 class="pop">🎉 Board complete!</h2>
		{:else}<PlayerChip id={v.turn} extra={mine ? ' — your turn! Close a box to go again' : "'s turn"} />{/if}
	</div>
	<svg viewBox="0 0 {size} {size}" class="board">
		{#each v.boxes as row, r}
			{#each row as b, c}
				{#if b}<rect x={P + c * S + 4} y={P + r * S + 4} width={S - 8} height={S - 8} rx="8" fill={col(b)} opacity="0.45" class="pop" />
					<text x={P + c * S + S / 2} y={P + r * S + S / 2 + 7} text-anchor="middle" font-size="22">{room.player(b)?.avatar ?? '•'}</text>{/if}
			{/each}
		{/each}
		{#each v.h as row, r}
			{#each row as owner, c}
				<line x1={P + c * S} y1={P + r * S} x2={P + (c + 1) * S} y2={P + r * S} class="ln" class:set={owner} class:last={isLast('h', r, c)} stroke={owner ? col(owner) : undefined} />
				{#if !owner}<rect role="button" tabindex="-1" aria-label="line" x={P + c * S + 8} y={P + r * S - 12} width={S - 16} height="24" class="hit" class:on={mine} onclick={() => line('h', r, c)} onkeydown={() => {}} />{/if}
			{/each}
		{/each}
		{#each v.v as row, r}
			{#each row as owner, c}
				<line x1={P + c * S} y1={P + r * S} x2={P + c * S} y2={P + (r + 1) * S} class="ln" class:set={owner} class:last={isLast('v', r, c)} stroke={owner ? col(owner) : undefined} />
				{#if !owner}<rect role="button" tabindex="-1" aria-label="line" x={P + c * S - 12} y={P + r * S + 8} width="24" height={S - 16} class="hit" class:on={mine} onclick={() => line('v', r, c)} onkeydown={() => {}} />{/if}
			{/each}
		{/each}
		{#each Array(v.n + 1) as _, r}
			{#each Array(v.n + 1) as _, c}<circle cx={P + c * S} cy={P + r * S} r="6" fill="#e5e7eb" />{/each}
		{/each}
	</svg>
	<div class="mt"><Scoreboard scores={v.scores} label="boxes" highlight={room.me} compact /></div>
	<HostBar />
	<Err />
</div>

<style>
	.board { display: block; width: min(100%, var(--board)); margin: 0.8rem auto; touch-action: manipulation; }
	.ln { stroke: #ffffff14; stroke-width: 5; stroke-linecap: round; }
	.ln.set { stroke-width: 7; }
	.ln.last { filter: drop-shadow(0 0 6px #fff); }
	.hit { fill: transparent; }
	.hit.on { cursor: pointer; }
	.hit.on:hover { fill: #ffffff30; }
</style>
