<script>
	// Host-only footer: end the game and show results (+ optional extra controls).
	import { room } from '#lib/client/room.svelte.js';
	import { act } from './act.svelte.js';
	let { label = '🏁 End & show results', children = null, action = 'end' } = $props();
</script>

{#if room.isHost}
	<div class="hostbar row">
		<span class="dim small">Host</span>
		{#if children}{@render children()}{/if}
		<button class="btn small ghost" onclick={() => confirm('End the game now?') && act(action)}>{label}</button>
	</div>
{/if}

<style>
	.hostbar { margin-top: 1.5rem; padding-top: 0.8rem; border-top: 1px dashed var(--border); justify-content: flex-end; }
</style>
