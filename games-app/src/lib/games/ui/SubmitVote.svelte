<script>
	// Shared UI for bluff (words / facts) and write (captions / punchlines) engines.
	import { room } from '#lib/client/room.svelte.js';
	import PlayerChip from './common/PlayerChip.svelte';
	import Countdown from './common/Countdown.svelte';
	import Scoreboard from './common/Scoreboard.svelte';
	import Waiting from './common/Waiting.svelte';
	import Submit from './common/Submit.svelte';
	import HostBar from './common/HostBar.svelte';
	import Err from './common/Err.svelte';
	import { act, nameOf } from './common/act.svelte.js';

	let { tv = false, game } = $props();
	const v = $derived(room.view);
	const bluff = $derived(game.engine === 'bluff');
	const players = $derived(room.data.players.filter((p) => !p.spectator));
	const amPlayer = $derived(players.some((p) => p.id === room.me));
	const mySubmission = $derived(v.myFake ?? v.myAnswer);
	let text = $state('');
	const instructions = $derived(
		bluff
			? v.pack === 'facts'
				? 'Fill the blank with a believable fake answer.'
				: 'Write a fake definition that sounds real.'
			: v.pack === 'captions'
				? 'Write the funniest caption.'
				: 'Fill in the blank. Make them laugh.'
	);
	// Reset only when the round really changes. The view object is replaced on every update
	// (e.g. another player submitting), so depending on it directly would wipe what you're typing.
	let roundSeen = -1;
	$effect(() => {
		if (v.round === roundSeen) return;
		roundSeen = v.round;
		text = '';
	});
	const votersFor = (id) => (v.votes ? Object.entries(v.votes).filter(([, o]) => o === id).map(([k]) => k) : []);
</script>

<div class="sv">
	<div class="row between">
		<span class="chip">Round {v.round + 1}/{v.rounds}</span>
		{#if v.phase !== 'done'}<Countdown deadline={v.deadline} total={v.secs} />{/if}
	</div>

	<div class="prompt panel glow center">
		{#if v.pack === 'captions'}
			{@const [emoji, ...rest] = v.prompt.split(' ')}
			<div class="scene">{emoji}</div>
			<p class="big">{rest.join(' ')}</p>
		{:else if v.pack === 'words'}
			<div class="dim small">What does this word mean?</div>
			<h1 class="word">{v.prompt}</h1>
		{:else}
			<h2 class="fact">{v.prompt}</h2>
		{/if}
	</div>

	{#if v.phase === 'write'}
		<p class="center muted">{instructions}</p>
		{#if amPlayer && !mySubmission}
			<div class="narrow"><Submit bind:value={text} maxlength={bluff ? 160 : 140} multiline={bluff && v.pack === 'words'} onsubmit={(t) => act('submit', { text: t })} /></div>
		{:else if mySubmission}
			<p class="center">✍️ You wrote: <b>{mySubmission}</b></p>
		{/if}
		<div class="mt"><Waiting done={v.submitted} label="writing" /></div>
	{:else if v.phase === 'vote' || v.phase === 'reveal'}
		<p class="center muted">
			{#if v.phase === 'vote'}{bluff ? 'Which one is the REAL answer?' : 'Vote for your favorite!'}{:else}{bluff ? 'The truth revealed…' : 'The votes are in!'}{/if}
		</p>
		<div class="opts">
			{#each v.options as o (o.id)}
				{@const truth = bluff && v.reveal && v.reveal.truthId === o.id}
				{@const count = !bluff && v.reveal ? v.reveal.counts[o.id] || 0 : 0}
				<button
					class="opt"
					class:mine={o.mine}
					class:picked={v.myVote === o.id}
					class:truth
					class:winner={!bluff && v.reveal && count && count === v.reveal.max}
					disabled={v.phase !== 'vote' || o.mine || !amPlayer}
					onclick={() => act('vote', { option: o.id })}
				>
					<span class="t">{o.text}</span>
					{#if v.phase === 'reveal'}
						<span class="meta">
							{#if truth}<b class="good">✅ TRUTH</b>{:else if o.by}<PlayerChip id={o.by} size="sm" />{/if}
							{#if bluff}{#each votersFor(o.id) as id}<span class="badge">{room.player(id)?.avatar} {nameOf(id)}</span>{/each}{:else if count}<span class="badge">❤️ {count}</span>{/if}
						</span>
					{:else if o.mine}<span class="dim small">yours</span>{/if}
				</button>
			{/each}
		</div>
		{#if v.phase === 'vote'}<div class="mt"><Waiting done={v.voted} label="voting" /></div>{/if}
		{#if v.phase === 'reveal' && v.answer}<p class="center big mt">The answer: <b class="good">{v.answer}</b></p>{/if}
	{/if}

	{#if room.isHost && v.phase !== 'done'}<div class="center mt"><button class="btn small ghost" onclick={() => act('skip')}>⏭ Skip ahead</button></div>{/if}
	<div class="mt2"><Scoreboard scores={v.scores} highlight={room.me} compact /></div>
	<HostBar />
	<Err />
</div>

<style>
	.prompt { margin: 1rem 0; }
	.scene { font-size: 4rem; }
	.word { font-size: clamp(2rem, 7vw, 3.8rem); margin: 0.2rem 0; letter-spacing: 0.02em; }
	.fact { font-size: clamp(1.3rem, 3vw, 2rem); }
	.opts { display: grid; gap: 0.6rem; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); }
	.opt { text-align: left; padding: 0.9rem 1rem; border-radius: 14px; background: var(--panel-2); border: 2px solid var(--border); color: var(--text); font-size: 1.05rem; cursor: pointer; display: flex; flex-direction: column; gap: 0.5rem; }
	.opt:disabled { cursor: default; }
	.opt.picked { border-color: var(--accent); }
	.opt.mine { opacity: 0.6; }
	.opt.truth { border-color: var(--good); background: #34d39922; }
	.opt.winner { border-color: #fbbf24; background: #fbbf2422; }
	.meta { display: flex; flex-wrap: wrap; gap: 0.3rem; align-items: center; }
	.good { color: var(--good); }
</style>
