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
	let blurb = $state('');
	let emoji = $state('📖');
	let nodes = $state({
		start: { title: 'The beginning', text: 'You wake up somewhere unexpected…', ending: false, choices: [{ text: 'Look around', to: 'look' }] },
		look: { title: 'Looking around', text: 'You find a door. The end (for now)!', ending: true, choices: [] }
	});
	let selected = $state('start');

	onMount(async () => {
		const it = await loadItem(page.url);
		if (it) {
			({ id, title, rating } = it);
			shared = !!it.shared;
			nodes = it.data.nodes;
			blurb = it.data.blurb || '';
			emoji = it.data.emoji || '📖';
			selected = it.data.start;
		}
	});

	function addNode(fromChoice) {
		let n = Object.keys(nodes).length + 1;
		while (nodes[`scene${n}`]) n++;
		const key = `scene${n}`;
		nodes[key] = { title: `Scene ${n}`, text: '', ending: false, choices: [] };
		if (fromChoice) fromChoice.to = key;
		selected = key;
	}
	function removeNode(key) {
		if (key === 'start') return;
		delete nodes[key];
		for (const n of Object.values(nodes)) n.choices = n.choices.filter((c) => c.to !== key);
		selected = 'start';
	}
	const node = $derived(nodes[selected]);
	const incoming = $derived(Object.entries(nodes).filter(([, n]) => n.choices.some((c) => c.to === selected)).map(([k]) => k));
	const orphans = $derived(Object.keys(nodes).filter((k) => k !== 'start' && !Object.values(nodes).some((n) => n.choices.some((c) => c.to === k))));
	const deadEnds = $derived(Object.entries(nodes).filter(([, n]) => !n.ending && !n.choices.length).map(([k]) => k));
	const getData = () => ({ start: 'start', nodes, blurb, emoji });
</script>

<svelte:head><title>Story Builder · orpulus.com/games</title></svelte:head>

<div class="container">
	<h1>🧵 Story Builder</h1>
	<p class="muted">Write a branching story scene by scene. Saved stories appear in <a href="{BASE}/play/choose-path">Choose Your Path</a>.</p>
	<ContentMeta kind="story" bind:id bind:title bind:rating bind:shared {getData} user={data.user} />
	<div class="panel mt grid two">
		<div><label for="bl">Blurb</label><input id="bl" bind:value={blurb} placeholder="One-line teaser" /></div>
		<div><label for="em">Cover emoji</label><input id="em" bind:value={emoji} maxlength="4" /></div>
	</div>
	<div class="editor mt">
		<div class="panel list">
			<b>Scenes</b>
			{#each Object.entries(nodes) as [k, n] (k)}
				<button class="sc" class:on={k === selected} onclick={() => (selected = k)}>
					{k === 'start' ? '🏁' : n.ending ? '🏆' : '📄'} {n.title || k}
					{#if orphans.includes(k)}<span title="Nothing leads here">⚠️</span>{/if}
				</button>
			{/each}
			<button class="btn small mt" onclick={() => addNode()}>+ Scene</button>
			{#if deadEnds.length}<p class="tiny dim mt">⚠️ Dead ends (no choices, not an ending): {deadEnds.join(', ')}</p>{/if}
		</div>
		{#if node}
			<div class="panel stack">
				<div class="row between"><span class="dim small">id: {selected}{incoming.length ? ` · reached from ${incoming.join(', ')}` : ''}</span>{#if selected !== 'start'}<button class="btn small ghost" onclick={() => removeNode(selected)}>Delete scene</button>{/if}</div>
				<input bind:value={node.title} placeholder="Scene title" />
				<textarea bind:value={node.text} rows="8" placeholder="What happens in this scene?"></textarea>
				<label class="inline"><input type="checkbox" bind:checked={node.ending} /> This is an ending</label>
				{#if !node.ending}
					<b>Choices</b>
					{#each node.choices as c, i}
						<div class="row">
							<input bind:value={c.text} placeholder="Choice text" style="flex:1;min-width:160px" />
							<select bind:value={c.to} style="width:auto">
								{#each Object.entries(nodes) as [k, n]}<option value={k}>→ {n.title || k}</option>{/each}
							</select>
							<button class="btn small ghost" onclick={() => (selected = c.to)}>Go</button>
							<button class="btn small ghost" onclick={() => (node.choices = node.choices.filter((_, j) => j !== i))}>✕</button>
						</div>
					{/each}
					<div class="row">
						<button class="btn small" onclick={() => (node.choices = [...node.choices, { text: '', to: selected }])}>+ Choice</button>
						<button class="btn small" onclick={() => { const c = { text: 'Continue', to: '' }; node.choices = [...node.choices, c]; addNode(node.choices.at(-1)); }}>+ Choice → new scene</button>
					</div>
				{/if}
			</div>
		{/if}
	</div>
</div>

<style>
	.editor { display: grid; grid-template-columns: 260px 1fr; gap: 1rem; align-items: start; }
	.list { display: flex; flex-direction: column; gap: 0.25rem; }
	.sc { text-align: left; background: none; border: none; color: var(--text); padding: 0.45rem 0.6rem; border-radius: 8px; cursor: pointer; font: inherit; }
	.sc.on { background: var(--panel-2); }
	@media (max-width: 760px) { .editor { grid-template-columns: 1fr; } }
</style>
