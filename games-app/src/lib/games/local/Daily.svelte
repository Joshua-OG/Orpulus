<script>
	import { loadData, saveData } from '#lib/client/api.js';
	import { DECKS } from '#lib/games/content/decks.js';
	import { dayNumber, today } from './_store.js';
	import Partner from './_Partner.svelte';
	let { user } = $props();

	const POOL = [...(DECKS['get-to-know'] || []), ...(DECKS['deep-talk'] || []), ...(DECKS['future-us'] || []), ...(DECKS['memory-lane'] || [])].map((c) => c.text);
	const question = POOL[(dayNumber() * 31) % POOL.length];
	let pair = $state(null);
	let ans = $state({});
	let text = $state('');
	let history = $state([]);
	let streak = $state(0);

	async function onpick(p) {
		pair = p;
		ans = (await loadData(`${p.prefix}daily:${today()}`, {}, 'shared')) || {};
		const meta = (await loadData(`${p.prefix}daily:meta`, { history: [] }, 'shared')) || { history: [] };
		history = meta.history || [];
		// streak = consecutive days (ending yesterday or today) where both answered
		const both = (d) => history.some((h) => h.day === d && h.both);
		let s = 0;
		let d = dayNumber();
		if (!both(d)) d--;
		while (both(d)) { s++; d--; }
		streak = s;
	}
	async function submit() {
		if (!text.trim()) return;
		const key = `${pair.prefix}daily:${today()}`;
		const latest = (await loadData(key, {}, 'shared')) || {};
		latest[user.id] = { text: text.trim(), at: Date.now() };
		await saveData(key, latest, 'shared');
		ans = latest;
		text = '';
		const both = Object.keys(latest).length >= 2;
		history = [{ day: dayNumber(), q: question, both, answers: both ? latest : undefined }, ...history.filter((h) => h.day !== dayNumber())].slice(0, 120);
		await saveData(`${pair.prefix}daily:meta`, { history }, 'shared');
		if (both) streak++;
	}
	const mine = $derived(user && ans[user.id]);
	const theirs = $derived(pair && ans[pair.partner.id]);
</script>

<div class="narrow">
	<Partner {user} store="daily:partner" {onpick} />
	{#if pair}
		<div class="row between"><span class="chip">💞 with {pair.partner.avatar} {pair.partner.displayName}</span><span class="chip">🔥 {streak}-day streak</span></div>
		<div class="panel pad-lg mt center">
			<div class="small muted">Today's question</div>
			<h2 class="q">{question}</h2>
			{#if !mine}
				<textarea rows="4" bind:value={text} placeholder="Your answer stays hidden until you both reply…"></textarea>
				<button class="btn primary mt" disabled={!text.trim()} onclick={submit}>Send 💌</button>
			{:else if !theirs}
				<p class="muted">✅ You answered! Waiting for {pair.partner.displayName}… Come back later to see both answers.</p>
				<button class="btn small" onclick={() => onpick(pair)}>🔄 Check again</button>
			{:else}
				<div class="ans"><div class="bubble me"><b>You</b><p>{mine.text}</p></div><div class="bubble"><b>{pair.partner.displayName}</b><p>{theirs.text}</p></div></div>
			{/if}
		</div>
		{#if history.filter((h) => h.answers).length}
			<h3 class="mt2">📖 Our story so far</h3>
			{#each history.filter((h) => h.answers && h.day !== dayNumber()).slice(0, 20) as h}
				<details class="panel"><summary class="small">{h.q}</summary>{#each Object.entries(h.answers) as [id, a]}<p class="small"><b>{Number(id) === user.id ? 'You' : pair.partner.displayName}:</b> {a.text}</p>{/each}</details>
			{/each}
		{/if}
	{/if}
</div>

<style>
	.q { font-family: Georgia, serif; font-weight: 500; }
	.ans { display: grid; gap: 0.7rem; text-align: left; }
	.bubble { background: var(--panel-2); border-radius: 14px; padding: 0.7rem 1rem; }
	.bubble.me { background: #db277733; }
	.bubble p { margin: 0.3rem 0 0; white-space: pre-wrap; }
</style>
