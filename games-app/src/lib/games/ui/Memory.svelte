<script>
	import { room } from '#lib/client/room.svelte.js';
	import PlayerChip from './common/PlayerChip.svelte';
	import Scoreboard from './common/Scoreboard.svelte';
	import HostBar from './common/HostBar.svelte';
	import Err from './common/Err.svelte';
	import { act } from './common/act.svelte.js';

	let { tv = false } = $props();
	const v = $derived(room.view);
	const players = $derived(room.data.players.filter((p) => !p.spectator));
	const mine = $derived(v.turn === room.me);
	const cols = $derived(v.cards.length <= 16 ? 4 : v.cards.length <= 24 ? 6 : 6);
</script>

<div class="mm">
	<div class="row between">
		{#if players.length > 1}<PlayerChip id={v.turn} extra={mine ? ' — your turn!' : "'s turn"} />{:else}<span></span>{/if}
		<span class="chip">Moves: {v.moves}</span>
	</div>
	<div class="board" style="grid-template-columns: repeat({cols}, 1fr)">
		{#each v.cards as c, i}
			<button class="mc" class:up={c.e} class:matched={c.by} style={c.by ? `border-color:${room.player(c.by)?.color}` : ''} disabled={!mine || !!c.e || v.open.length >= 2 || tv} onclick={() => act('flip', { index: i })}>
				<span class="inner">{c.e ?? '❔'}</span>
			</button>
		{/each}
	</div>
	{#if v.over}<h2 class="center pop mt">🎉 All pairs found{players.length === 1 ? ` in ${v.moves} moves!` : '!'}</h2>{/if}
	{#if players.length > 1}<div class="mt2"><Scoreboard scores={v.scores} label="pairs" highlight={room.me} compact /></div>{/if}
	<HostBar />
	<Err />
</div>

<style>
	.board { display: grid; gap: 0.45rem; max-width: 640px; margin: 1rem auto 0; }
	.mc { aspect-ratio: 1; border-radius: 14px; border: 3px solid transparent; background: linear-gradient(135deg, #6d28d9, #db2777); font-size: clamp(1.4rem, 6vw, 2.6rem); cursor: pointer; color: #fff; transition: transform 0.25s; }
	.mc.up { background: #fafafa; transform: rotateY(180deg); }
	.mc.up .inner { display: inline-block; transform: rotateY(180deg); }
	.mc .inner { opacity: 1; }
	.mc:not(.up) .inner { opacity: 0.35; }
	.mc.matched { opacity: 0.85; }
	.mc:disabled { cursor: default; }
</style>
