<script>
	import { room } from '#lib/client/room.svelte.js';
	import PlayerChip from './common/PlayerChip.svelte';
	import Countdown from './common/Countdown.svelte';
	import Scoreboard from './common/Scoreboard.svelte';
	import Waiting from './common/Waiting.svelte';
	import HostBar from './common/HostBar.svelte';
	import Err from './common/Err.svelte';
	import { act } from './common/act.svelte.js';

	let { tv = false } = $props();
	const v = $derived(room.view);
	const amPlayer = $derived(room.data.players.some((p) => p.id === room.me && !p.spectator));
	let agree = $state(null);
	let guess = $state(50);
	// Reset only when the round really changes. The view object is replaced on every update
	// (e.g. another player submitting), so depending on it directly would wipe what you're typing.
	let roundSeen = -1;
	$effect(() => {
		if (v.round === roundSeen) return;
		roundSeen = v.round;
		agree = null;
		guess = 50;
	});
</script>

<div class="ht">
	<div class="row between"><span class="chip">🌶️ Take {v.round + 1}/{v.rounds}</span><Countdown deadline={v.deadline} total={v.secs} /></div>
	<div class="panel glow center take"><h1>“{v.take}”</h1></div>

	{#if v.phase === 'vote'}
		{#if amPlayer && !v.myVote}
			<div class="narrow stack">
				<div class="row sides">
					<button class="btn large" class:good={agree === true} onclick={() => (agree = true)}>👍 Agree</button>
					<button class="btn large" class:bad={agree === false} onclick={() => (agree = false)}>👎 Disagree</button>
				</div>
				<label for="g">What % of the room agrees? <b>{guess}%</b></label>
				<input id="g" type="range" min="0" max="100" bind:value={guess} />
				<button class="btn primary" disabled={agree === null} onclick={() => act('vote', { agree, guess: Number(guess) })}>Lock in</button>
			</div>
		{:else if v.myVote}<p class="center">Locked: {v.myVote.agree ? '👍' : '👎'} · guessed {v.myVote.guess}%</p>{/if}
		<div class="mt"><Waiting done={v.voted} label="voting" /></div>
	{:else if v.reveal}
		<div class="meter mt"><div class="fill" style="width:{v.reveal.pct}%"></div><span>{v.reveal.pct}% agree</span></div>
		<div class="grid two mt">
			<div><b>👍 Agree</b>{#each Object.entries(v.votes).filter(([, x]) => x.agree) as [id, x]}<div class="row"><PlayerChip {id} size="sm" /><span class="dim small">guessed {x.guess}% · +{v.reveal.gained[id]}</span></div>{/each}</div>
			<div><b>👎 Disagree</b>{#each Object.entries(v.votes).filter(([, x]) => !x.agree) as [id, x]}<div class="row"><PlayerChip {id} size="sm" /><span class="dim small">guessed {x.guess}% · +{v.reveal.gained[id]}</span></div>{/each}</div>
		</div>
		{#if v.reveal.lone.length}<p class="center">🐺 Lone wolf bonus: {v.reveal.lone.map((id) => room.player(id)?.name).join(', ')}</p>{/if}
	{/if}

	{#if room.isHost && v.phase !== 'done'}<div class="center mt"><button class="btn small ghost" onclick={() => act('skip')}>⏭ Skip ahead</button></div>{/if}
	<div class="mt2"><Scoreboard scores={v.scores} highlight={room.me} compact /></div>
	<HostBar />
	<Err />
</div>

<style>
	.take h1 { font-size: clamp(1.5rem, 4vw, 2.6rem); margin: 0.5rem 0; }
	.sides { justify-content: center; }
	.sides .btn { flex: 1; }
	.meter { position: relative; height: 2.6rem; border-radius: 999px; background: #f8717155; overflow: hidden; }
	.meter .fill { height: 100%; background: var(--good); transition: width 1s; }
	.meter span { position: absolute; inset: 0; display: grid; place-items: center; font-weight: 800; }
</style>
