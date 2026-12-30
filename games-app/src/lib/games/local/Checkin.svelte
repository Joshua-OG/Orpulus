<script>
	import { onMount } from 'svelte';
	import { load, save } from './_store.js';
	let { user } = $props();

	const STEPS = [
		{ title: '🌡️ Temperature check', text: 'Each of you: on a scale of 1–10, how are you feeling about us this month? No explaining yet — just the number.', field: 'temp', kind: 'scale' },
		{ title: '🙏 Appreciations', text: 'Take turns: share three specific things your partner did this month that you appreciated. Say thank you after each one. No skipping!', field: 'appreciation' },
		{ title: '🏆 Wins', text: 'What went well for us? Celebrate the big and the tiny.', field: 'wins' },
		{ title: '🧩 Something to work on', text: 'Each share one thing that\'s been bugging you. Use "I feel… when… I\'d love…" Listener: just reflect back what you heard.', field: 'work' },
		{ title: '💡 Needs & wants', text: 'What do you each need more of next month? (Time, help, touch, space, fun…)', field: 'needs' },
		{ title: '📅 Plans', text: 'Pick one date, one shared goal and one thing to look forward to.', field: 'plans' },
		{ title: '🤗 Close', text: 'End with a hug, a thank-you, and one thing you love about each other right now.', field: 'close' }
	];
	let step = $state(-1);
	let entry = $state({});
	let past = $state([]);
	onMount(async () => { past = await load(user, 'checkin:history', []); });
	function finish() {
		past = [{ date: new Date().toLocaleDateString(), ...entry }, ...past].slice(0, 24);
		save(user, 'checkin:history', past);
		step = STEPS.length;
	}
</script>

<div class="narrow">
	{#if step < 0}
		<div class="panel pad-lg center stack">
			<div class="huge">🫶</div>
			<h2>Monthly check-in</h2>
			<p class="muted">About 20 minutes. Sit together, one device. Be kind, be curious. Notes are saved for next month.</p>
			<button class="btn primary large" onclick={() => { entry = {}; step = 0; }}>Begin</button>
		</div>
		{#if past.length}
			<h3 class="mt2">Previous check-ins</h3>
			{#each past as p}
				<details class="panel"><summary><b>{p.date}</b> · 🌡️ {p.temp?.a ?? '?'} / {p.temp?.b ?? '?'}</summary>
					{#each STEPS.filter((s) => s.kind !== 'scale' && p[s.field]) as s}<p class="small"><b>{s.title}</b><br /><span class="pre">{p[s.field]}</span></p>{/each}
				</details>
			{/each}
		{/if}
	{:else if step < STEPS.length}
		{@const s = STEPS[step]}
		<div class="prog">{#each STEPS as _, i}<span class:on={i <= step}></span>{/each}</div>
		<div class="panel pad-lg stack pop">
			<h2>{s.title}</h2>
			<p class="big">{s.text}</p>
			{#if s.kind === 'scale'}
				{#each ['a', 'b'] as who, k}
					<div><div class="label">Partner {k + 1}</div><div class="row">{#each Array(10) as _, n}<button class="chip" class:active={entry.temp?.[who] === n + 1} onclick={() => (entry.temp = { ...(entry.temp || {}), [who]: n + 1 })}>{n + 1}</button>{/each}</div></div>
				{/each}
			{:else}
				<textarea rows="4" bind:value={entry[s.field]} placeholder="Jot a few notes (optional)"></textarea>
			{/if}
			<div class="row between">
				<button class="btn ghost" onclick={() => step--}>← Back</button>
				{#if step < STEPS.length - 1}<button class="btn primary" onclick={() => step++}>Next →</button>{:else}<button class="btn primary" onclick={finish}>💾 Finish & save</button>{/if}
			</div>
		</div>
	{:else}
		<div class="panel pad-lg center pop"><h2>💞 Check-in complete</h2><p class="muted">See you next month. Set a reminder for the same day!</p><button class="btn" onclick={() => (step = -1)}>Done</button></div>
	{/if}
</div>

<style>
	.prog { display: flex; gap: 4px; margin-bottom: 0.8rem; }
	.prog span { flex: 1; height: 5px; border-radius: 3px; background: #1e293b; }
	.prog span.on { background: #ec4899; }
</style>
