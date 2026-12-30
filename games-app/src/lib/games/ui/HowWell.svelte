<script>
	import { room } from '#lib/client/room.svelte.js';
	import PlayerChip from './common/PlayerChip.svelte';
	import Countdown from './common/Countdown.svelte';
	import Scoreboard from './common/Scoreboard.svelte';
	import Waiting from './common/Waiting.svelte';
	import HostBar from './common/HostBar.svelte';
	import Err from './common/Err.svelte';
	import { act, nameOf } from './common/act.svelte.js';

	let { tv = false } = $props();
	const v = $derived(room.view);
	const players = $derived(room.data.players.filter((p) => !p.spectator));
	const isSubject = $derived(v.subject === room.me);
	const amPlayer = $derived(players.some((p) => p.id === room.me));
</script>

<div class="hw">
	<div class="row between"><span class="chip">Q {v.round + 1}/{v.rounds}</span><Countdown deadline={v.deadline} total={v.secs} /></div>
	<div class="center mt"><PlayerChip id={v.subject} size="lg" extra=" is in the spotlight 🔦" /></div>
	<h1 class="center q">{isSubject ? v.q.replaceAll('my', 'your').replaceAll(' I ', ' you ') : v.q.replaceAll(' my ', ` ${nameOf(v.subject)}'s `).replaceAll('I ', `${nameOf(v.subject)} `)}</h1>
	<p class="center muted">{isSubject ? 'Answer honestly!' : `Guess what ${nameOf(v.subject)} picks`}</p>

	<div class="choice-grid">
		{#each v.choices as c, i}
			{@const correct = v.reveal && v.reveal.answer === i}
			<button class="choice-btn" class:selected={v.myPick === i} class:correct disabled={v.phase !== 'answer' || !amPlayer} onclick={() => act('pick', { choice: i })}>
				{c}
				{#if v.guesses}<span class="who">{#each Object.entries(v.guesses).filter(([, g]) => g === i) as [id]}{room.player(id)?.avatar}{/each}</span>{/if}
			</button>
		{/each}
	</div>

	{#if v.phase === 'answer'}
		<div class="mt">
			<p class="center small">{v.subjectDone ? `✅ ${nameOf(v.subject)} has answered` : `⏳ waiting for ${nameOf(v.subject)}`}</p>
			<Waiting done={v.guessed} among={players.map((p) => p.id).filter((id) => id !== v.subject)} label="guessing" />
		</div>
	{:else if v.reveal}
		<p class="center big pop">{v.reveal.right.length ? `${v.reveal.right.map(nameOf).join(', ')} know${v.reveal.right.length === 1 ? 's' : ''} ${nameOf(v.subject)} well! 💯` : 'Nobody got it! 😅'}</p>
	{/if}
	{#if room.isHost && v.phase !== 'done'}<div class="center mt"><button class="btn small ghost" onclick={() => act('skip')}>⏭ Skip</button></div>{/if}
	<div class="mt2"><Scoreboard scores={v.scores} highlight={room.me} compact /></div>
	<HostBar />
	<Err />
</div>

<style>
	.q { font-size: clamp(1.4rem, 3.5vw, 2.3rem); margin: 1rem 0 0.2rem; }
	.correct { border-color: var(--good) !important; background: #34d39933 !important; }
	.who { margin-left: 0.5rem; }
</style>
