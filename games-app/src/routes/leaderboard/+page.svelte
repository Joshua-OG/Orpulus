<script>
	import { BASE } from '#lib/base.js';
	import { onMount } from 'svelte';
	import { CATALOG, CATALOG_BY_ID } from '#lib/games/catalog.js';
	import { canPlay } from '#lib/components/access.js';
	let { data: pageData } = $props();
	let game = $state('');
	let data = $state(null);
	async function load() {
		data = await (await fetch(`${BASE}/api/stats${game ? `?game=${game}` : ''}`)).json();
	}
	onMount(load);
	const roomGames = $derived(CATALOG.filter((g) => g.kind === 'room' && canPlay(g, pageData.user)));
</script>

<svelte:head><title>Leaderboard · orpulus.com/games</title></svelte:head>

<div class="container">
	<div class="row between">
		<h1>🏆 Leaderboard</h1>
		<select bind:value={game} onchange={load} aria-label="Leaderboard for" style="width:auto;max-width:100%">
			<option value="">All games (household)</option>
			{#each roomGames as g}<option value={g.id}>{g.emoji} {g.name}</option>{/each}
		</select>
	</div>
	{#if data}
		<div class="grid two mt">
			<div class="panel">
				<h3>{game ? `${CATALOG_BY_ID[game].emoji} ${CATALOG_BY_ID[game].name}` : 'Most wins'}</h3>
				<table>
					<thead><tr><th>#</th><th>Player</th><th>Wins</th><th>Games</th>{#if game}<th>Best</th>{/if}</tr></thead>
					<tbody>
						{#each data.leaderboard as r, i}
							<tr><td>{['🥇', '🥈', '🥉'][i] ?? i + 1}</td><td>{r.avatar ?? ''} {r.name}</td><td>{r.wins}</td><td>{r.games}</td>{#if game}<td>{r.best}</td>{/if}</tr>
						{:else}
							<tr><td colspan="5" class="muted">No results yet — go play something!</td></tr>
						{/each}
					</tbody>
				</table>
			</div>
			<div class="panel">
				<h3>🔥 Most played</h3>
				{#each data.popular as p}
					<div class="row between"><a href="{BASE}/play/{p.game_id}">{CATALOG_BY_ID[p.game_id].emoji} {CATALOG_BY_ID[p.game_id].name}</a><span class="muted">{p.n} plays</span></div>
				{:else}<p class="muted">Nothing yet.</p>{/each}
			</div>
		</div>
	{/if}
</div>
