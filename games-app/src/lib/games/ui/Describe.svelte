<script>
	import { room } from '#lib/client/room.svelte.js';
	import PlayerChip from './common/PlayerChip.svelte';
	import Countdown from './common/Countdown.svelte';
	import Scoreboard from './common/Scoreboard.svelte';
	import Submit from './common/Submit.svelte';
	import HostBar from './common/HostBar.svelte';
	import Err from './common/Err.svelte';
	import { act, nameOf } from './common/act.svelte.js';

	let { tv = false } = $props();
	const v = $derived(room.view);
	const players = $derived(room.data.players.filter((p) => !p.spectator));
	const isD = $derived(v.describer === room.me);
	let text = $state('');
	let awarding = $state(false);
</script>

<div class="ds">
	<div class="row between"><span class="chip">Turn {v.turnNo}/{v.totalTurns}</span>{#if v.phase === 'turn'}<Countdown deadline={v.deadline} total={v.secs} size={tv ? 'lg' : 'md'} />{/if}</div>
	<div class="center mt"><PlayerChip id={v.describer} size="lg" extra={v.act ? ' is acting 🎭' : ' is describing 🗣️'} /></div>

	{#if v.phase === 'break'}
		<div class="center mt2">
			{#if isD}<p class="big">You're up! {v.act ? 'Act it out — no words, no sounds!' : "Describe the word — but don't say any of the forbidden ones!"}</p><button class="btn primary xl" onclick={() => act('begin')}>▶ Start my turn</button>
			{:else}<p class="big muted">Get ready to guess…</p>{/if}
		</div>
	{:else if v.phase === 'turn'}
		{#if isD && !tv}
			<div class="panel glow center card pop">
				<h1>{v.card.word}</h1>
				{#if v.card.bans}<div class="bans">{#each v.card.bans as b}<span class="ban">🚫 {b}</span>{/each}</div>{/if}
			</div>
			<div class="row mt" style="justify-content:center">
				<button class="btn good large" onclick={() => (awarding = !awarding)}>✅ Got it!</button>
				<button class="btn large" onclick={() => act('pass')}>⏭ Pass</button>
			</div>
			{#if awarding}
				<p class="center small">Who guessed it?</p>
				<div class="row" style="justify-content:center">
					{#each players.filter((p) => p.id !== room.me) as p}<button class="btn small" onclick={() => { act('got', { guesser: p.id }); awarding = false; }}>{p.avatar} {p.name}</button>{/each}
				</div>
			{/if}
		{:else}
			{#if !v.act}
				<div class="narrow mt"><Submit bind:value={text} placeholder="Type your guess…" maxlength={40} button="Guess" onsubmit={async (t) => { await act('guess', { text: t }); text = ''; }} /></div>
				<div class="center mt"><button class="btn small bad" onclick={() => act('buzz')}>🚨 Buzz! They said a forbidden word ({v.buzzes.length})</button></div>
			{:else}<p class="center big muted mt">Shout your guesses! 📣</p>{/if}
			<div class="guesses mt">{#each v.guesses.slice(0, 6) as g}<span class="chip" class:ok={g.ok}>{room.player(g.by)?.avatar} {g.text}</span>{/each}</div>
		{/if}
		<div class="row mt" style="justify-content:center">{#each v.turnLog as l}<span class="chip" class:ok={l.ok}>{l.ok ? '✅' : l.buzzed ? '🚨' : '⏭'} {l.word}</span>{/each}</div>
	{/if}

	<div class="mt2"><Scoreboard scores={v.scores} highlight={room.me} compact /></div>
	<HostBar />
	<Err />
</div>

<style>
	.card h1 { font-size: clamp(2rem, 7vw, 3.5rem); margin: 0.2rem 0; }
	.bans { display: flex; flex-wrap: wrap; gap: 0.4rem; justify-content: center; }
	.ban { background: #f8717133; color: #fecaca; padding: 0.3rem 0.7rem; border-radius: 999px; font-weight: 700; }
	.guesses { display: flex; flex-wrap: wrap; gap: 0.3rem; justify-content: center; }
	.chip.ok { border-color: var(--good); }
</style>
