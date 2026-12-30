<script>
	import { BASE } from '#lib/base.js';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { STORIES } from '#lib/games/content/stories.js';
	import { api } from '#lib/client/api.js';
	import { load, save } from './_store.js';
	let { user } = $props();

	let custom = $state([]);
	let story = $state(null); // { id, title, emoji, nodes, start }
	let node = $state(null);
	let path = $state([]);
	let progress = $state({}); // storyId -> [ending ids]
	let flash = $state(false);

	onMount(async () => {
		progress = await load(user, 'story:endings', {});
		try { custom = (await api('/api/content?kind=story')).items || []; } catch {}
		const id = page.url.searchParams.get('story');
		if (id) openCustom(id);
	});
	async function openCustom(id) {
		try {
			const { item } = await api(`/api/content/${id}`);
			begin({ id: 'c' + id, title: item.title, ...item.data });
		} catch { alert('Could not load that story.'); }
	}
	function begin(s) {
		story = s;
		path = [s.start];
		node = s.nodes[s.start];
	}
	function choose(c) {
		flash = true;
		setTimeout(() => (flash = false), 250);
		path = [...path, c.to];
		node = story.nodes[c.to];
		if (node?.ending || !node?.choices?.length) {
			const got = new Set(progress[story.id] || []);
			got.add(c.to);
			progress = { ...progress, [story.id]: [...got] };
			save(user, 'story:endings', progress);
		}
		window.scrollTo({ top: 0, behavior: 'smooth' });
	}
	function back() {
		if (path.length < 2) return;
		path = path.slice(0, -1);
		node = story.nodes[path.at(-1)];
	}
	const endingsOf = (s) => Object.entries(s.nodes).filter(([, n]) => n.ending || !n.choices?.length).length;
	const builtIns = Object.entries(STORIES).map(([id, s]) => ({ id, ...s }));
</script>

<div class="narrow">
	{#if !story}
		<h2>📚 Pick a story</h2>
		<div class="stack">
			{#each builtIns as s}
				<button class="panel pick" onclick={() => begin(s)}>
					<span class="em">{s.emoji}</span>
					<span><strong>{s.title}</strong><br /><span class="small muted">{s.blurb}</span><br /><span class="tiny dim">Endings found: {(progress[s.id] || []).length}/{endingsOf(s)}</span></span>
				</button>
			{/each}
		</div>
		{#if custom.length}
			<h3 class="mt2">✍️ Stories from Story Builder</h3>
			<div class="stack">
				{#each custom as c}
					<button class="panel pick" onclick={() => openCustom(c.id)}><span class="em">📖</span><span><strong>{c.title}</strong><br /><span class="tiny dim">{c.size} scenes · by {c.owner_name ?? 'someone'}</span></span></button>
				{/each}
			</div>
		{/if}
		<p class="small dim mt">Write your own branching story in <a href="{BASE}/create">Create → Story</a>.</p>
	{:else if node}
		<div class="row between mb">
			<button class="btn small ghost" onclick={() => (story = null)}>← Stories</button>
			<span class="small muted">{story.emoji} {story.title} · scene {path.length}</span>
		</div>
		<article class="panel pad-lg page" class:flash>
			<h2>{node.title}</h2>
			{#each node.text.split('\n').filter(Boolean) as para}<p class="big">{para}</p>{/each}
			{#if node.ending || !node.choices?.length}
				<div class="center mt">
					<p class="muted">You found {(progress[story.id] || []).length} of {endingsOf(story)} endings.</p>
					<div class="row" style="justify-content:center">
						<button class="btn primary" onclick={() => begin(story)}>🔁 Play again</button>
						<button class="btn" onclick={back}>↩️ Go back one choice</button>
					</div>
				</div>
			{:else}
				<div class="stack mt">
					{#each node.choices as c}<button class="choice-btn" onclick={() => choose(c)}>➜ {c.text}</button>{/each}
				</div>
				{#if path.length > 1}<button class="btn small ghost mt" onclick={back}>↩️ Undo last choice</button>{/if}
			{/if}
		</article>
	{/if}
</div>

<style>
	.pick { display: flex; gap: 1rem; align-items: center; text-align: left; cursor: pointer; color: var(--text); }
	.pick:hover { border-color: var(--accent); }
	.em { font-size: 2.6rem; }
	.page { line-height: 1.65; transition: opacity 0.25s; }
	.page.flash { opacity: 0.3; }
</style>
