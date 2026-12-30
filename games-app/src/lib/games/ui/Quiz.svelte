<script>
	import { room } from '#lib/client/room.svelte.js';
	import PlayerChip from './common/PlayerChip.svelte';
	import Countdown from './common/Countdown.svelte';
	import Scoreboard from './common/Scoreboard.svelte';
	import Waiting from './common/Waiting.svelte';
	import Submit from './common/Submit.svelte';
	import HostBar from './common/HostBar.svelte';
	import Err from './common/Err.svelte';
	import { act } from './common/act.svelte.js';
	import { confetti } from '#lib/client/fx.js';

	let { tv = false } = $props();
	const v = $derived(room.view);
	const q = $derived(v.question);
	const players = $derived(room.data.players.filter((p) => !p.spectator));
	const amPlayer = $derived(players.some((p) => p.id === room.me));
	const mine = $derived(v.outcomes?.[room.me]);
	const COLORS = ['#ef4444', '#3b82f6', '#eab308', '#22c55e'];
	const SHAPES = ['▲', '◆', '●', '■'];
	let typed = $state('');

	function say() {
		if (!q.say && !q.q) return;
		try {
			speechSynthesis.cancel();
			const u = new SpeechSynthesisUtterance(q.say || q.q);
			u.rate = 0.85;
			speechSynthesis.speak(u);
		} catch {}
	}
	// Auto-read for speak-enabled games (once per question)
	let spokenFor = -1;
	$effect(() => {
		if (v.speak && v.phase === 'question' && spokenFor !== v.index) {
			spokenFor = v.index;
			typed = '';
			setTimeout(say, 300);
		}
	});
	const ordinal = (n) => n + 1;
	// A little confetti pop when you get one right.
	let poppedFor = -1;
	$effect(() => {
		if (v.phase === 'reveal' && mine?.correct && poppedFor !== v.index) {
			poppedFor = v.index;
			confetti({ power: mine.streak > 2 ? 0.6 : 0.35, y: 0.55 });
		}
	});
</script>

<div class="quiz" class:kids={v.kids}>
	<div class="row between">
		<span class="chip">Question {ordinal(v.index)}/{v.total}{#if q.category} · {q.category}{/if}</span>
		<Countdown deadline={v.deadline} total={v.secs} size={tv ? 'lg' : 'md'} />
	</div>

	<div class="qbox center">
		{#key v.index}
			<h2 class="qtext pop" class:big={q.big}>{q.q}</h2>
		{/key}
		{#if q.hint}<p class="muted big">“{q.hint}”</p>{/if}
		{#if v.speak || q.say}<button class="btn small ghost" onclick={say}>🔊 Hear it again</button>{/if}
	</div>

	{#if q.type === 'type'}
		<div class="narrow">
			{#if v.phase === 'question'}
				{#if amPlayer && !v.myAnswer}
					<Submit bind:value={typed} placeholder={`${q.letters} letters…`} maxlength={40} button="Lock in" onsubmit={(t) => act('answer', { text: t })} />
				{:else if v.myAnswer}
					<p class="center">Locked in: <b>{v.myAnswer.text}</b></p>
				{/if}
			{:else}
				<p class="center big">The spelling is <b class="good">{q.text}</b></p>
			{/if}
		</div>
	{:else}
		{#key v.index}
		<div class="answers stagger" class:tvgrid={tv}>
			{#each q.choices as c, i}
				{@const chosen = v.myAnswer?.choice === i}
				{@const right = v.phase !== 'question' && q.answer === i}
				{@const wrong = v.phase !== 'question' && chosen && q.answer !== i}
				<button
					class="ans"
					style="--c:{COLORS[i % 4]}"
					class:chosen
					class:right
					class:wrong
					class:dim={v.phase !== 'question' && !right}
					disabled={v.phase !== 'question' || !!v.myAnswer || !amPlayer}
					onclick={() => act('answer', { choice: i })}
				>
					<span class="shape">{SHAPES[i % 4]}</span><span>{c}</span>
					{#if v.phase !== 'question' && v.outcomes}
						<span class="who">{#each players.filter((p) => v.outcomes[p.id]?.choice === i) as p}<span title={p.name}>{p.avatar}</span>{/each}</span>
					{/if}
				</button>
			{/each}
		</div>
		{/key}
	{/if}

	{#if v.phase === 'question'}
		<div class="mt"><Waiting done={v.answered} among={players.map((p) => p.id)} label="answered" /></div>
		{#if room.isHost}<div class="center mt"><button class="btn small ghost" onclick={() => act('reveal')}>Reveal now</button></div>{/if}
	{:else if v.phase === 'reveal'}
		{#if mine}
			<div class="center mt pop">
				{#if mine.correct}
					<p class="big good">✅ +{mine.pts} {mine.streak > 1 ? `· 🔥 ${mine.streak} streak` : ''}</p>
				{:else}
					<p class="big bad">{mine.answered ? '❌ Not quite' : '⏰ Too slow'}{v.drink ? ' — take a sip 🍺' : ''}</p>
					{#if mine.forfeit}<div class="alert">💋 Forfeit: <b>{mine.forfeit}</b> <span class="dim small">(always your choice — pick the alternative any time)</span></div>{/if}
				{/if}
			</div>
		{/if}
		{#if room.isHost}<div class="center mt"><button class="btn primary" onclick={() => act('next')}>{v.index + 1 >= v.total ? 'Final results →' : 'Next question →'}</button></div>{/if}
	{/if}

	<div class="mt2"><Scoreboard scores={v.scores} highlight={room.me} compact /></div>
	{#if v.sips}<details class="mt"><summary class="muted">🍺 Sips</summary><Scoreboard scores={v.sips} label="🍺" compact lowWins /></details>{/if}
	<HostBar />
	<Err />
</div>

<style>
	.qbox { margin: 1.4rem 0; }
	.qtext { font-size: clamp(1.4rem, 3.5vw, 2.4rem); margin: 0 0 0.4rem; }
	.qtext.big { font-size: clamp(2.4rem, 8vw, 4.5rem); }
	.answers { display: grid; grid-template-columns: 1fr 1fr; gap: 0.7rem; }
	.ans { display: flex; align-items: center; gap: 0.7rem; min-height: 4.2rem; padding: 0.8rem 1rem; border-radius: 16px; border: 2px solid transparent; background: color-mix(in srgb, var(--c) 75%, #000); color: #fff; font-size: 1.15rem; font-weight: 700; text-align: left; cursor: pointer; transition: transform 0.25s var(--spring), opacity 0.3s, box-shadow 0.25s, filter 0.3s; box-shadow: 0 4px 0 color-mix(in srgb, var(--c) 45%, #000); }
	@media (hover: hover) { .ans:not(:disabled):hover { transform: translateY(-2px); box-shadow: 0 6px 0 color-mix(in srgb, var(--c) 45%, #000); } }
	/* Chunky press: the button sinks into its shadow. */
	.ans:not(:disabled):active { transform: translateY(3px); box-shadow: 0 1px 0 color-mix(in srgb, var(--c) 45%, #000); transition-duration: 0.05s; }
	.ans:disabled { cursor: default; }
	.ans.chosen { border-color: #fff; transform: scale(1.02); box-shadow: 0 0 0 4px #ffffff33; }
	.ans.right { background: var(--good); color: #052e1f; animation: pop 0.45s var(--spring); box-shadow: 0 0 30px -4px rgba(52, 211, 153, 0.8); }
	.ans.wrong { opacity: 0.8; text-decoration: line-through; animation: shake 0.35s; }
	.ans.dim { opacity: 0.4; filter: saturate(0.4); }
	.who span { display: inline-block; animation: pop 0.35s var(--spring) backwards; }
	.shape { font-size: 1.4rem; opacity: 0.85; }
	.who { margin-left: auto; display: flex; gap: 2px; }
	.kids .ans { min-height: 6rem; font-size: 1.6rem; }
	.tvgrid .ans { min-height: 6rem; font-size: 1.6rem; }
	.good { color: var(--good); }
	.bad { color: var(--bad); }
	@media (max-width: 520px) { .answers { grid-template-columns: 1fr; } }
</style>
