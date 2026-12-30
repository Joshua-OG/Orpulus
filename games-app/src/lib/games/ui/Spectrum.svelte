<script>
	import { room } from '#lib/client/room.svelte.js';
	import PlayerChip from './common/PlayerChip.svelte';
	import Countdown from './common/Countdown.svelte';
	import Scoreboard from './common/Scoreboard.svelte';
	import Waiting from './common/Waiting.svelte';
	import Submit from './common/Submit.svelte';
	import HostBar from './common/HostBar.svelte';
	import Err from './common/Err.svelte';
	import { act, nameOf } from './common/act.svelte.js';

	let { tv = false } = $props();
	const v = $derived(room.view);
	const players = $derived(room.data.players.filter((p) => !p.spectator));
	const isPsychic = $derived(v.psychic === room.me);
	let dial = $state(50);
	// Reset only when the round really changes. The view object is replaced on every update
	// (e.g. another player submitting), so depending on it directly would wipe what you're typing.
	let roundSeen = -1;
	$effect(() => {
		if (v.round === roundSeen) return;
		roundSeen = v.round;
		dial = 50;
	});
	const angle = (x) => -90 + (x / 100) * 180;
</script>

<div class="sp">
	<div class="row between"><span class="chip">Round {v.round + 1}/{v.rounds}</span><Countdown deadline={v.deadline} total={v.secs} /></div>
	<div class="center mt"><PlayerChip id={v.psychic} size="lg" extra=" is the psychic 🔮" /></div>

	<div class="dialwrap">
		<svg viewBox="-110 -110 220 120" class="dial">
			<path d="M -100 0 A 100 100 0 0 1 100 0 Z" fill="#ffffff10" stroke="#ffffff30" />
			{#if v.target !== null}
				{#each [[17, '#3b82f655'], [10, '#22c55e77'], [4, '#fbbf24']] as [w, c]}
					{@const a1 = (angle(Math.max(0, v.target - w)) * Math.PI) / 180}
					{@const a2 = (angle(Math.min(100, v.target + w)) * Math.PI) / 180}
					<path d="M 0 0 L {100 * Math.sin(a1)} {-100 * Math.cos(a1)} A 100 100 0 0 1 {100 * Math.sin(a2)} {-100 * Math.cos(a2)} Z" fill={c} />
				{/each}
			{/if}
			{#if v.guesses}
				{#each Object.entries(v.guesses) as [id, g]}
					<line x1="0" y1="0" x2={95 * Math.sin((angle(g) * Math.PI) / 180)} y2={-95 * Math.cos((angle(g) * Math.PI) / 180)} stroke={room.player(id)?.color ?? '#fff'} stroke-width="2" />
				{/each}
			{:else if !isPsychic && v.phase === 'guess'}
				<line x1="0" y1="0" x2={95 * Math.sin((angle(dial) * Math.PI) / 180)} y2={-95 * Math.cos((angle(dial) * Math.PI) / 180)} stroke="#f472b6" stroke-width="4" stroke-linecap="round" />
			{/if}
			<circle r="6" fill="#fff" />
		</svg>
		<div class="ends row between"><b>⬅ {v.left}</b><b>{v.right} ➡</b></div>
	</div>

	{#if v.clue}<h2 class="center pop">“{v.clue}”</h2>{/if}

	{#if v.phase === 'clue'}
		{#if isPsychic}
			<p class="center muted">The target is at <b>{v.target}</b>. Give a clue that sits there between “{v.left}” and “{v.right}”.</p>
			<div class="narrow"><Submit placeholder="e.g. A warm bath" maxlength={80} onsubmit={(t) => act('clue', { text: t })} button="Send clue" /></div>
		{:else}<p class="center muted">{nameOf(v.psychic)} is thinking of a clue…</p>{/if}
	{:else if v.phase === 'guess'}
		{#if !isPsychic && v.myGuess === undefined}
			<div class="narrow stack">
				<input type="range" min="0" max="100" bind:value={dial} />
				<button class="btn primary" onclick={() => act('guess', { value: Number(dial) })}>Lock dial at {dial}</button>
			</div>
		{:else if v.myGuess !== undefined}<p class="center">Locked at {v.myGuess}</p>{/if}
		<div class="mt"><Waiting done={v.guessed} among={players.map((p) => p.id).filter((id) => id !== v.psychic)} label="guessing" /></div>
	{:else if v.reveal}
		<p class="center big">🎯 Target: <b>{v.reveal.target}</b></p>
		<div class="row" style="justify-content:center">{#each Object.entries(v.reveal.gained) as [id, g]}<span class="chip">{nameOf(id)} +{g}</span>{/each}</div>
	{/if}

	{#if room.isHost && v.phase !== 'done'}<div class="center mt"><button class="btn small ghost" onclick={() => act('skip')}>⏭ Skip ahead</button></div>{/if}
	<div class="mt2"><Scoreboard scores={v.scores} highlight={room.me} compact /></div>
	<HostBar />
	<Err />
</div>

<style>
	.dialwrap { max-width: 520px; margin: 1rem auto 0; }
	.dial { width: 100%; }
	.ends { font-size: 1.05rem; }
</style>
