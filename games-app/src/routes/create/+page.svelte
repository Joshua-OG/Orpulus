<script>
	import { BASE } from '#lib/base.js';
	import { onMount } from 'svelte';
	import { CATALOG } from '#lib/games/catalog.js';
	let { data } = $props();
	let items = $state({ deck: [], quiz: [], story: [], rules: [] });
	const tools = CATALOG.filter((g) => g.kind === 'tool' && (g.rating !== 'adult' || data.user?.adultOk));
	onMount(async () => {
		for (const k of Object.keys(items)) items[k] = (await (await fetch(`${BASE}/api/content?kind=${k}`)).json()).items;
	});
	const EDIT = { deck: '/create/deck', quiz: '/create/quiz', story: '/create/story', rules: '/create/rules' };
	const LABEL = { deck: '🃏 Decks', quiz: '❓ Quizzes', story: '🧵 Stories', rules: '📏 House rules' };
</script>

<svelte:head><title>Create · orpulus.com/games</title></svelte:head>

<div class="container">
	<h1>🛠️ Create</h1>
	<p class="muted">Everything you make shows up in game lobbies for the whole household.</p>
	<div class="grid cards">
		{#each tools as t}
			<a class="panel tool" href={BASE + t.href}><span class="e">{t.emoji}</span><b>{t.name}</b><span class="small muted">{t.tagline}</span></a>
		{/each}
	</div>
	{#each Object.keys(items) as k}
		{#if items[k].length}
			<h2 class="mt2">{LABEL[k]}</h2>
			<div class="stack">
				{#each items[k] as it (it.id)}
					<a class="panel row between item" href="{BASE}{EDIT[k]}?id={it.id}">
						<span><b>{it.title}</b> <span class="dim small">· {it.size} items · by {it.owner_name}</span></span>
						<span class="badge {it.rating}">{it.rating}</span>
					</a>
				{/each}
			</div>
		{/if}
	{/each}
</div>

<style>
	.tool { display: flex; flex-direction: column; gap: 0.3rem; color: var(--text); text-decoration: none; }
	.tool .e { font-size: 2.2rem; }
	.item { color: var(--text); text-decoration: none; }
</style>
