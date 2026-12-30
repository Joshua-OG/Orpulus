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
	const debater = $derived([v.a, v.b].includes(room.me));
	const speaking = $derived(v.phase === 'speechA' ? v.a : v.phase === 'speechB' ? v.b : null);
	const LABEL = { prep: '🧠 Prep time', speechA: '🎙️ Opening', speechB: '🎙️ Rebuttal', vote: '🗳️ Vote', reveal: '🏆 Verdict' };
</script>

<div class="db">
	<div class="row between"><span class="chip">Debate {v.round + 1}/{v.rounds} · {LABEL[v.phase] ?? ''}</span><Countdown deadline={v.deadline} total={v.secs} size={tv ? 'lg' : 'md'} /></div>
	<h1 class="center topic">{v.topic.topic}</h1>
	<div class="grid two vs">
		<div class="side panel" class:live={speaking === v.a} class:won={v.reveal?.winner === v.a}><PlayerChip id={v.a} size="lg" /><h3>{v.topic.a}</h3>{#if v.reveal}<b>{v.reveal.a} votes</b>{/if}</div>
		<div class="side panel" class:live={speaking === v.b} class:won={v.reveal?.winner === v.b}><PlayerChip id={v.b} size="lg" /><h3>{v.topic.b}</h3>{#if v.reveal}<b>{v.reveal.b} votes</b>{/if}</div>
	</div>

	<div class="center mt">
		{#if v.phase === 'prep'}
			<p class="muted">Debaters: plan your argument. No backing out!</p>
			{#if debater}<button class="btn" onclick={() => act('done')}>I'm ready</button>{/if}
		{:else if speaking}
			<p class="big">{nameOf(speaking)} has the floor 🎤</p>
			{#if speaking === room.me}<button class="btn" onclick={() => act('done')}>✅ I'm done</button>{/if}
		{:else if v.phase === 'vote'}
			{#if !debater || players.length <= 2}
				{#if v.myVote}<p>You voted for {nameOf(v.myVote === 'a' ? v.a : v.b)}</p>{:else}
					<div class="row" style="justify-content:center"><button class="btn large" onclick={() => act('vote', { side: 'a' })}>{nameOf(v.a)}</button><button class="btn large" onclick={() => act('vote', { side: 'b' })}>{nameOf(v.b)}</button></div>{/if}
			{:else}<p class="muted">The crowd is deciding your fate…</p>{/if}
			<div class="mt"><Waiting done={v.voted} among={players.map((p) => p.id).filter((id) => players.length <= 2 || ![v.a, v.b].includes(id))} label="voting" /></div>
		{:else if v.reveal}
			<h2 class="pop">{v.reveal.winner ? `🏆 ${nameOf(v.reveal.winner)} wins the debate!` : "🤝 It's a tie!"}</h2>
		{/if}
		{#if room.isHost && v.phase !== 'vote' && v.phase !== 'done'}<button class="btn small ghost mt" onclick={() => act('done')}>⏭ Next phase</button>{/if}
	</div>

	<div class="mt2"><Scoreboard scores={v.scores} highlight={room.me} compact /></div>
	<HostBar />
	<Err />
</div>

<style>
	.topic { font-size: clamp(1.5rem, 4vw, 2.5rem); }
	.side { text-align: center; border: 2px solid transparent; transition: all 0.3s; }
	.side.live { border-color: var(--accent); box-shadow: 0 0 30px #a78bfa55; }
	.side.won { border-color: #fbbf24; }
</style>
