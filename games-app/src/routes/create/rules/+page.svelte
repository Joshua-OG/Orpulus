<script>
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import ContentMeta from '#lib/components/ContentMeta.svelte';
	import { ROYAL_RULES, DICE_SETS } from '#lib/games/content/rules.js';
	import { loadItem } from '../load.js';

	let { data } = $props();
	let id = $state(null);
	let title = $state('My house rules');
	let rating = $state('adult');
	let shared = $state(true);
	let set = $state('royal');
	const defaults = (s) => structuredClone(s === 'royal' ? ROYAL_RULES : DICE_SETS.destiny.rules);
	let rules = $state(defaults('royal'));

	onMount(async () => {
		const it = await loadItem(page.url);
		if (it) {
			({ id, title, rating } = it);
			shared = !!it.shared;
			set = it.data.set || 'royal';
			rules = { ...defaults(set), ...it.data.rules };
		}
	});
	function switchSet(s) {
		set = s;
		rules = defaults(s);
	}
	const getData = () => ({ set, rules });
</script>

<svelte:head><title>House Rules · orpulus.com/games</title></svelte:head>

<div class="container">
	<h1>📏 House Rules Editor</h1>
	<p class="muted">Every friend group plays differently. Customize the rules, save them, then choose them in the game lobby.</p>
	{#if !id}
		<div class="row mb">
			<button class="chip" class:active={set === 'royal'} onclick={() => switchSet('royal')}>👑 Royal Deck</button>
			<button class="chip" class:active={set === 'destiny'} onclick={() => switchSet('destiny')}>🎲 Dice of Destiny</button>
		</div>
	{/if}
	<ContentMeta kind="rules" bind:id bind:title bind:rating bind:shared {getData} user={data.user} />
	<div class="stack mt">
		{#each Object.keys(rules) as k (k)}
			<div class="panel row">
				<span class="k">{set === 'royal' ? k : '🎲'}</span>
				<input bind:value={rules[k].title} style="max-width:220px" />
				<input bind:value={rules[k].rule} style="flex:1;min-width:220px" />
			</div>
		{/each}
	</div>
</div>

<style>
	.k { font-family: var(--display); font-size: 1.5rem; width: 2.2rem; text-align: center; }
</style>
