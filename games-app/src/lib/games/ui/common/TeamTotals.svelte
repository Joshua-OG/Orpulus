<script>
	// Group play: live team totals from individual scores {playerId: points}.
	import { room } from '#lib/client/room.svelte.js';
	import { teamStandings } from '#lib/games/teams.js';
	import Num from './Num.svelte';
	import { flip } from 'svelte/animate';
	let { scores = {}, big = false } = $props();
	const count = $derived(room.data?.teamCount || 0);
	const rows = $derived.by(() => {
		if (!count) return [];
		const teamOf = Object.fromEntries((room.data?.players || []).filter((p) => p.team != null).map((p) => [p.id, p.team]));
		return teamStandings(Object.entries(scores).map(([playerId, score]) => ({ playerId, score })), teamOf, count);
	});
</script>

{#if rows.length}
	<div class="tt" class:big>
		{#each rows as t, i (t.team)}
			<div class="t" class:lead={i === 0 && t.score > 0} style="--c:{t.color}" animate:flip={{ duration: 450 }}>
				<span class="e">{t.emoji}</span><span class="n">{t.name}</span><b><Num value={t.score} /></b>
			</div>
		{/each}
	</div>
{/if}

<style>
	.tt { display: flex; gap: 0.4rem; flex-wrap: wrap; margin-bottom: 0.5rem; }
	.t { flex: 1 1 8rem; display: flex; align-items: center; gap: 0.35rem; padding: 0.35rem 0.6rem; border-radius: 12px; background: color-mix(in srgb, var(--c) 16%, var(--panel)); border: 2px solid color-mix(in srgb, var(--c) 50%, transparent); font-size: 0.85rem; }
	.t.lead { box-shadow: 0 0 18px -4px var(--c); }
	.n { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; }
	.e { font-size: 1.2em; }
	b { font-variant-numeric: tabular-nums; }
	.big .t { font-size: 1.2rem; padding: 0.6rem 1rem; }
</style>
