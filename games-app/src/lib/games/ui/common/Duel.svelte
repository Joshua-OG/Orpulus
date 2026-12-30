<script>
	// Two-seat header: who's who, whose turn, running tally.
	import { room } from '#lib/client/room.svelte.js';
	import PlayerChip from './PlayerChip.svelte';
	import { confetti } from '#lib/client/fx.js';
	let { seats, turn, over = false, winner = null, marks = ['', ''], tally = null } = $props();
	// Confetti once per game when you win (not again on re-renders).
	let celebrated = '';
	$effect(() => {
		const key = `${seats.join()}|${tally ? tally[0] + tally[1] + tally.draw : ''}`;
		if (over && winner !== null && seats[winner] === room.me && celebrated !== key) {
			celebrated = key;
			confetti({ power: 0.9 });
		}
	});
</script>

<div class="duel">
	{#each seats as id, i}
		<div class="side" class:active={!over && turn === i} class:won={over && winner === i}>
			<span class="mark">{marks[i]}</span>
			<PlayerChip {id} />
			{#if tally}<span class="tally">{tally[i]}</span>{/if}
		</div>
		{#if i === 0}<div class="vs">{tally ? `· ${tally.draw} draw${tally.draw === 1 ? '' : 's'} ·` : 'vs'}</div>{/if}
	{/each}
</div>
<div class="status center">
	{#if over}
		{#if winner === null}<strong>🤝 It's a draw!</strong>
		{:else if seats[winner] === room.me}<strong class="gradient-text big">🏆 You win!</strong>
		{:else}<strong><PlayerChip id={seats[winner]} extra=" wins!" /></strong>{/if}
	{:else if seats[turn] === room.me}<strong class="pulse">Your move</strong>
	{:else}<span class="muted">Waiting for <PlayerChip id={seats[turn]} size="sm" />…</span>{/if}
</div>

<style>
	.duel { display: flex; align-items: center; justify-content: center; gap: 0.8rem; flex-wrap: wrap; }
	.side { display: flex; align-items: center; gap: 0.5rem; padding: 0.45rem 0.8rem; border-radius: 999px; border: 2px solid transparent; background: var(--panel-2); transition: border-color 0.3s, box-shadow 0.3s, transform 0.35s var(--spring), opacity 0.3s; opacity: 0.75; }
	.side.active { border-color: var(--accent); opacity: 1; transform: scale(1.06); animation: turn-glow 1.6s ease-in-out infinite; }
	.side.won { border-color: #facc15; opacity: 1; transform: scale(1.1); box-shadow: 0 0 28px #facc1588; animation: pop 0.5s var(--spring); }
	@keyframes turn-glow { 0%, 100% { box-shadow: 0 0 10px #a855f744; } 50% { box-shadow: 0 0 26px #a855f799; } }
	.status :global(strong) { display: inline-block; animation: pop 0.4s var(--spring); }
	.mark { font-size: 1.3rem; }
	.tally { font-weight: 800; font-size: 1.2rem; margin-left: 0.3rem; }
	.vs { color: var(--muted); font-size: 0.9rem; }
	.status { margin: 0.8rem 0; min-height: 1.8rem; }
	.pulse { animation: pulse 1.4s infinite; }
	@keyframes pulse { 50% { opacity: 0.55; } }
</style>
