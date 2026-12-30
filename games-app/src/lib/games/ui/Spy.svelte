<script>
	import { room } from '#lib/client/room.svelte.js';
	import PlayerChip from './common/PlayerChip.svelte';
	import Countdown from './common/Countdown.svelte';
	import Waiting from './common/Waiting.svelte';
	import HostBar from './common/HostBar.svelte';
	import Err from './common/Err.svelte';
	import { act, nameOf } from './common/act.svelte.js';

	let { tv = false } = $props();
	const v = $derived(room.view);
	const players = $derived(room.data.players.filter((p) => !p.spectator));
	let hidden = $state(false);
	let crossed = $state({});
	let guessOpen = $state(false);
</script>

<div class="spy">
	<div class="row between"><span class="chip">🕵️ {v.nSpies} spy{v.nSpies > 1 ? 'ies' : ''} among you</span>{#if v.phase !== 'over'}<Countdown deadline={v.deadline} total={v.secs} size={tv ? 'lg' : 'md'} />{/if}</div>

	{#if v.phase === 'over'}
		<div class="center mt2 pop">
			<h1>{v.winner === 'spy' ? '🕵️ The spy wins!' : '🛡️ The agents win!'}</h1>
			<p class="big">{v.why}</p>
			<p>The location was <b>{v.location}</b>. Spy: {v.spies.map(nameOf).join(', ')}</p>
			<div class="row" style="justify-content:center">{#each Object.entries(v.roles) as [id, role]}<span class="chip">{nameOf(id)}: {role}</span>{/each}</div>
		</div>
	{:else}
		{#if !tv}
			<button class="card panel glow center" onclick={() => (hidden = !hidden)}>
				{#if hidden}<p class="muted">👆 Tap to show your card</p>
				{:else if v.isSpy}<h1>🕵️ You are the SPY</h1><p>Blend in. Figure out the location from the questions.</p>
				{:else}<div class="dim small">Location</div><h1>{v.location}</h1><div class="dim small">Your role</div><h3>{v.role}</h3>{/if}
				<div class="dim tiny">Tap to {hidden ? 'reveal' : 'hide'}</div>
			</button>
		{:else}
			<div class="center mt2"><h2>Ask each other questions about the location.</h2><p class="muted">One of you doesn't know where you are…</p></div>
		{/if}
		<p class="center mt">🎤 <PlayerChip id={v.first} /> asks the first question.</p>

		{#if v.vote}
			<div class="alert mt pop">
				<b>{nameOf(v.vote.by)}</b> accuses <b>{nameOf(v.vote.target)}</b>! Everyone else must agree.
				{#if v.vote.target !== room.me && !v.vote.yes.includes(room.me)}
					<div class="row mt"><button class="btn good" onclick={() => act('voteAccuse', { yes: true })}>👍 Agree</button><button class="btn bad" onclick={() => act('voteAccuse', { yes: false })}>👎 Disagree</button></div>
				{/if}
				<div class="small mt">Agreed: {v.vote.yes.map(nameOf).join(', ')}</div>
			</div>
		{/if}

		{#if v.phase === 'play' && !v.vote && !tv}
			<details class="mt"><summary>☝️ Accuse someone</summary>
				<div class="row mt">{#each players.filter((p) => p.id !== room.me) as p}<button class="btn small" onclick={() => act('accuse', { target: p.id })}>{p.avatar} {p.name}</button>{/each}</div>
			</details>
		{/if}
		{#if v.phase === 'final'}
			<h2 class="center mt">⏰ Time's up! Vote for the spy</h2>
			{#if !v.myFinal}<div class="row" style="justify-content:center">{#each players as p}<button class="btn" onclick={() => act('finalVote', { target: p.id })}>{p.avatar} {p.name}</button>{/each}</div>{:else}<p class="center">You voted {nameOf(v.myFinal)}</p>{/if}
			<Waiting done={v.finalVoted} label="voting" />
		{/if}

		{#if v.isSpy}
			<button class="btn warn block mt" onclick={() => (guessOpen = !guessOpen)}>🎯 I know the location!</button>
			{#if guessOpen}<div class="places mt">{#each v.places as pl}<button class="btn small" onclick={() => confirm(`Guess "${pl}"? Wrong = you lose.`) && act('guessLocation', { place: pl })}>{pl}</button>{/each}</div>{/if}
		{:else if !tv}
			<details class="mt"><summary class="muted">🗺️ Possible locations (tap to cross off)</summary>
				<div class="places mt">{#each v.places as pl}<button class="chip" class:x={crossed[pl]} onclick={() => (crossed[pl] = !crossed[pl])}>{pl}</button>{/each}</div>
			</details>
		{/if}
	{/if}
	<HostBar />
	<Err />
</div>

<style>
	.card { display: block; width: 100%; max-width: 480px; margin: 1rem auto 0; color: var(--text); border: 1px solid var(--border); cursor: pointer; }
	.card h1 { margin: 0.2rem 0; }
	.places { display: flex; flex-wrap: wrap; gap: 0.35rem; }
	.chip.x { text-decoration: line-through; opacity: 0.4; }
</style>
