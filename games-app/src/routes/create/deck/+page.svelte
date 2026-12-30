<script>
	import { BASE } from '#lib/base.js';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import ContentMeta from '#lib/components/ContentMeta.svelte';
	import { loadItem } from '../load.js';

	let { data } = $props();
	let id = $state(null);
	let title = $state('');
	let rating = $state('family');
	let shared = $state(true);
	let cards = $state([{ text: '', heat: 'mild', type: '' }]);
	let bulk = $state('');

	onMount(async () => {
		const draft = sessionStorage.getItem('gjl:aidraft:deck');
		const it = await loadItem(page.url);
		if (it) {
			({ id, title, rating } = it);
			shared = !!it.shared;
			cards = it.data.cards.map((c) => ({ type: '', ...c }));
		} else if (draft) {
			const d = JSON.parse(draft);
			title = d.title;
			rating = d.rating || 'family';
			cards = d.cards.map((c) => ({ type: '', ...c }));
			sessionStorage.removeItem('gjl:aidraft:deck');
		}
	});
	function addBulk() {
		const lines = bulk.split('\n').map((l) => l.trim()).filter(Boolean);
		cards = [...cards.filter((c) => c.text.trim()), ...lines.map((text) => ({ text, heat: 'mild', type: '' }))];
		bulk = '';
	}
	const getData = () => ({ cards: cards.filter((c) => c.text.trim()).map((c) => ({ text: c.text, heat: c.heat, ...(c.type ? { type: c.type } : {}) })) });
</script>

<svelte:head><title>Deck Builder · orpulus.com/games</title></svelte:head>

<div class="container">
	<h1>🃏 Deck Builder</h1>
	<p class="muted">Cards work in every card game: prompts, Never Ever, Most Likely, Truth or Dare (set the type), Would You Rather (write "A or B"). Use <span class="kbd">{'{player}'}</span> for the current player and <span class="kbd">{'{other}'}</span> for someone random.</p>
	<ContentMeta kind="deck" bind:id bind:title bind:rating bind:shared {getData} user={data.user} />
	<div class="panel mt stack">
		<h3>Cards ({cards.filter((c) => c.text.trim()).length})</h3>
		{#each cards as c, i}
			<div class="row card">
				<input bind:value={c.text} placeholder="Card text…" aria-label="Card {i + 1} text" style="flex:1;min-width:200px" />
				<select bind:value={c.heat} aria-label="Card {i + 1} heat" style="width:auto"><option value="mild">🌶️ Mild</option><option value="medium">🌶️🌶️ Medium</option><option value="hot">🌶️🌶️🌶️ Hot</option></select>
				<select bind:value={c.type} aria-label="Card {i + 1} type" style="width:auto"><option value="">Any</option><option value="truth">Truth</option><option value="dare">Dare</option></select>
				<button class="btn small ghost" aria-label="Remove card {i + 1}" onclick={() => (cards = cards.filter((_, j) => j !== i))}>✕</button>
			</div>
		{/each}
		<button class="btn" onclick={() => (cards = [...cards, { text: '', heat: 'mild', type: '' }])}>+ Add card</button>
		<details>
			<summary class="muted">Paste many at once</summary>
			<textarea aria-label="Cards to add, one per line" bind:value={bulk} rows="6" placeholder="One card per line"></textarea>
			<button class="btn small mt" onclick={addBulk}>Add these</button>
		</details>
		<p class="small muted">Want a head start? <a href="{BASE}/create/ai">Let Claude draft a deck</a>.</p>
	</div>
</div>
