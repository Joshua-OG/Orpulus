<script>
	import { room } from '#lib/client/room.svelte.js';
	import PlayerChip from './common/PlayerChip.svelte';
	import Countdown from './common/Countdown.svelte';
	import Waiting from './common/Waiting.svelte';
	import Submit from './common/Submit.svelte';
	import HostBar from './common/HostBar.svelte';
	import Err from './common/Err.svelte';
	import { act, nameOf } from './common/act.svelte.js';

	let { tv = false } = $props();
	const v = $derived(room.view);
	const alive = $derived(v.order.filter((id) => v.alive[id]));
	const ROLE = { civilian: '🙂 Civilian', undercover: '🎭 Undercover', white: '👻 Mr. White' };
	let hide = $state(false);
</script>

<div class="uc">
	<div class="row between"><span class="chip">Round {v.round}</span>{#if v.phase !== 'over'}<Countdown deadline={v.deadline} total={v.secs} />{/if}</div>

	{#if !tv && v.phase !== 'over' && v.alive[room.me] !== undefined}
		<button class="word panel glow center" onclick={() => (hide = !hide)}>
			{#if hide}<span class="muted">👆 Tap to show your word</span>
			{:else if v.isWhite}<h2>👻 You are Mr. White</h2><p class="small">You have no word. Listen, bluff, and guess the civilians' word if caught.</p>
			{:else}<div class="dim small">Your secret word</div><h1>{v.myWord}</h1><p class="dim small">Someone may have a slightly different word…</p>{/if}
		</button>
	{/if}

	{#if v.lastOut && v.phase !== 'over'}
		<p class="center">{v.lastOut.tie ? '⚖️ Tie vote — nobody left. Another round!' : `🚪 ${nameOf(v.lastOut.id)} was out: ${ROLE[v.lastOut.role]}`}{#if v.lastOut.guess} — guessed “{v.lastOut.guess}” ❌{/if}</p>
	{/if}

	<div class="clues mt">
		{#each v.order as id}
			<div class="row clue" class:out={!v.alive[id]} class:speaking={v.phase === 'clue' && v.speaker === id}>
				<PlayerChip {id} size="sm" dim={!v.alive[id]} />
				{#if v.outRoles[id]}<span class="badge">{ROLE[v.outRoles[id]]}</span>{/if}
				<span class="spacer"></span>
				{#each Object.keys(v.clues) as r}{#if v.clues[r][id]}<span class="chip">{v.clues[r][id]}</span>{/if}{/each}
			</div>
		{/each}
	</div>

	{#if v.phase === 'clue'}
		{#if v.speaker === room.me}
			<p class="center big">Your turn: describe your word in a word or two.</p>
			<div class="narrow"><Submit placeholder="A short clue…" maxlength={40} onsubmit={(t) => act('clue', { text: t })} button="Say it" /></div>
		{:else}<p class="center muted">🎤 {nameOf(v.speaker)} is giving a clue…</p>{/if}
	{:else if v.phase === 'vote'}
		<h3 class="center">Who is the impostor?</h3>
		{#if v.alive[room.me] && !tv}
			<div class="row" style="justify-content:center">{#each alive.filter((id) => id !== room.me) as id}<button class="btn" class:selected={v.myVote === id} onclick={() => act('vote', { target: id })}>{room.player(id)?.avatar} {nameOf(id)}</button>{/each}</div>
		{/if}
		<Waiting done={v.voted} among={alive} label="voting" />
	{:else if v.phase === 'whiteGuess'}
		{#if v.lastOut?.id === room.me}
			<p class="center big">👻 Last chance! Guess the civilians' word:</p>
			<div class="narrow"><Submit placeholder="The word is…" maxlength={40} onsubmit={(t) => act('whiteGuess', { text: t })} button="Guess" /></div>
		{:else}<p class="center big">👻 Mr. White is guessing the word…</p>{/if}
	{:else if v.phase === 'over'}
		<div class="center mt2 pop">
			<h1>{v.winner === 'civilians' ? '🙂 Civilians win!' : v.winner === 'white' ? '👻 Mr. White wins!' : '🎭 The impostors win!'}</h1>
			<p>{v.why}</p>
			<p>Civilians: <b>{v.words.civilian}</b> · Undercover: <b>{v.words.undercover}</b></p>
			<div class="row" style="justify-content:center">{#each Object.entries(v.roles) as [id, r]}<span class="chip">{nameOf(id)} · {ROLE[r]}</span>{/each}</div>
		</div>
	{/if}
	{#if room.isHost && ['clue', 'vote'].includes(v.phase)}<div class="center mt"><button class="btn small ghost" onclick={() => act('skip')}>⏭ Skip</button></div>{/if}
	<HostBar />
	<Err />
</div>

<style>
	.word { display: block; width: 100%; max-width: 460px; margin: 1rem auto; color: var(--text); border: 1px solid var(--border); cursor: pointer; }
	.word h1 { font-size: 2.6rem; margin: 0.2rem 0; }
	.clue { padding: 0.35rem 0.6rem; border-radius: 10px; background: var(--panel); }
	.clue.speaking { outline: 2px solid var(--accent); }
	.clue.out { opacity: 0.5; }
	.clues { display: grid; gap: 0.35rem; }
</style>
