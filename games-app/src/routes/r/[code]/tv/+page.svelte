<script>
	// One room on a TV / big screen. For the living-room TV, /tv is better: it follows every game.
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { room } from '#lib/client/room.svelte.js';
	import TvShell from '#lib/components/tv/TvShell.svelte';
	import TvRoom from '#lib/components/tv/TvRoom.svelte';

	const code = $derived(page.params.code.toUpperCase());
	let err = $state('');
	onMount(async () => {
		const r = await room.watch(code);
		if (!r.ok) err = r.error;
	});
</script>

<svelte:head><title>📺 {code}</title></svelte:head>

<TvShell>
	{#if err}
		<div class="center mt2"><div class="alert narrow">{err}</div></div>
	{:else}
		<TvRoom />
	{/if}
</TvShell>
