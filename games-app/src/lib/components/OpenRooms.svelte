<script>
	import { BASE } from '#lib/base.js';
	import { onMount } from 'svelte';
	import { CATALOG_BY_ID } from '#lib/games/catalog.js';
	let rooms = $state([]);
	let status = $state('Looking for open games…');
	onMount(() => {
		const controller = new AbortController();
		let timer;
		async function refresh() {
			try {
				const response = await fetch(BASE + '/api/rooms', { signal: controller.signal });
				if (!response.ok) throw new Error();
				rooms = await response.json();
				status = 'No open games right now. Enter a code or ask a host to list their game.';
			} catch {
				rooms = [];
				status = 'Couldn’t load games. Trying again…';
			}
			if (!controller.signal.aborted) timer = setTimeout(refresh, 5000);
		}
		refresh();
		return () => { controller.abort(); clearTimeout(timer); };
	});
</script>

<section class="panel stack open">
	<div class="row between"><h2>Open games</h2><span class="small muted">No account needed</span></div>
	{#each rooms as r (r.code)}
		{@const game = CATALOG_BY_ID[r.gameId]}
		<a class="row between listing" href="{BASE}/r/{r.code}">
			<span class="row"><span class="icon">{game.emoji}</span>
				<span><b>{game.name}</b><br /><span class="small muted">{r.count} of {game.players[1]} seats filled · {r.code}</span></span>
			</span>
			<span class="btn primary">Join →</span>
		</a>
	{:else}
		<p class="muted">{status}</p>
	{/each}
</section>

<style>
	.open { margin: 1.25rem 0; }
	h2, p { margin: 0; }
	.listing { color: inherit; border-top: 1px solid #ffffff20; padding-top: .85rem; }
	.icon { font-size: 2rem; }
</style>
