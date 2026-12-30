<script>
	import { room } from '#lib/client/room.svelte.js';
	import PlayerChip from './common/PlayerChip.svelte';
	import Die from './common/Die.svelte';
	import Countdown from './common/Countdown.svelte';
	import HostBar from './common/HostBar.svelte';
	import Err from './common/Err.svelte';
	import { act, nameOf } from './common/act.svelte.js';

	let { tv = false } = $props();
	const v = $derived(room.view);
	const players = $derived(room.data.players.filter((p) => !p.spectator));
	const canRoll = $derived(v.next === room.me || room.isHost || players.length === 1);
	const r = $derived(v.roll);
	let settled = $state(true);
	// Animate once per new roll (not on every update from other players).
	const rollN = $derived(r?.n);
	$effect(() => {
		if (rollN === undefined) return;
		settled = false;
		const t = setTimeout(() => (settled = true), 900);
		return () => clearTimeout(t);
	});
</script>

<div class="dicegame">
	<div class="center">
		{#if r}<div class="muted"><PlayerChip id={r.by} /> rolled</div>{/if}
		<div class="row dice mt">
			{#if v.set === 'destiny'}
				<Die value={r?.d1 ?? 1} rollKey={r?.n ?? 0} size={tv ? 'lg' : 'md'} />
				<Die value={r?.d2 ?? 1} rollKey={r?.n ?? 0} size={tv ? 'lg' : 'md'} />
			{:else}
				<Die label={r?.action ?? 'Action'} rollKey={r?.n ?? 0} size="lg" color="#fecdd3" />
				<Die label={r?.place ?? 'Place'} rollKey={r?.n ?? 0} size="lg" color="#fde68a" />
				<Die label={r ? `${r.secs}s` : 'Time'} rollKey={r?.n ?? 0} size="lg" color="#c7d2fe" />
			{/if}
		</div>

		{#if r && settled}
			<div class="pop mt">
				{#if v.set === 'destiny'}
					<h2>Total {r.d1 + r.d2}</h2>
					{#each r.rules as rule}<div class="panel rule"><b>{rule.title}</b><p>{rule.rule}</p></div>{/each}
				{:else}
					<h2 class="gradient-text">{r.action} {r.partner ? nameOf(r.partner) + "'s" : 'your partner\'s'} {r.place.toLowerCase()}</h2>
					<p class="muted">for {r.secs} seconds</p>
					{#if r.until}<Countdown deadline={r.until} total={r.secs} />{:else}<button class="btn" onclick={() => act('startTimer')}>⏱️ Start timer</button>{/if}
					<p class="dim small mt">Not feeling it? Just roll again — no explanation needed.</p>
				{/if}
			</div>
		{/if}

		<div class="mt2">
			{#if canRoll}
				<button class="btn primary xl" onclick={() => act('roll')}>🎲 Roll{v.next !== room.me && players.length > 1 ? ` for ${nameOf(v.next)}` : ''}</button>
			{:else}
				<p class="muted">Next up: <PlayerChip id={v.next} /></p>
			{/if}
		</div>
	</div>

	{#if v.set === 'destiny'}
		<details class="mt2"><summary class="muted">📜 All combos</summary>{#each Object.values(v.rules) as rule}<div class="small"><b>{rule.title}</b> — {rule.rule}</div>{/each}</details>
	{:else}
		<details class="mt2"><summary class="muted">🎲 Die faces</summary><div class="small">Actions: {v.actions.join(', ')}</div><div class="small">Places: {v.places.join(', ')}</div></details>
	{/if}
	<HostBar />
	<Err />
</div>

<style>
	.dice { justify-content: center; gap: 1.2rem; }
	.rule { max-width: 520px; margin: 0.5rem auto; }
	.rule p { margin: 0.3rem 0 0; }
</style>
