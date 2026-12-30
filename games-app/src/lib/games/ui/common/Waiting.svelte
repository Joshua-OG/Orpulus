<script>
	import { room } from '#lib/client/room.svelte.js';
	import PlayerChip from './PlayerChip.svelte';
	/** done: ids that are done; among: ids we wait on (default all players) */
	let { done = [], among = null, label = 'Waiting for' } = $props();
	const ids = $derived((among ?? room.data?.players.filter((p) => !p.spectator).map((p) => p.id) ?? []).filter((id) => !done.includes(id)));
</script>

{#if ids.length}
	<div class="w">
		<span class="muted small">{label}:</span>
		{#each ids as id (id)}<PlayerChip {id} size="sm" />{/each}
	</div>
{/if}

<style>
	.w { display: flex; flex-wrap: wrap; gap: 0.4rem 0.8rem; align-items: center; justify-content: center; margin-top: 0.8rem; }
</style>
