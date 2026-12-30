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
	const amPlayer = $derived(players.some((p) => p.id === room.me));
	let qs = $state([]);
	$effect(() => {
		if (qs.length !== v.perPlayer) qs = Array.from({ length: v.perPlayer }, (_, i) => ({ q: v.ideas[(i * 5 + room.me.length) % v.ideas.length], choices: ['', '', '', ''] }));
	});
	const valid = $derived(qs.every((q) => q.q.trim() && q.choices[0].trim() && q.choices.slice(1).some((c) => c.trim())));
	function submit() {
		act('submit', { questions: qs.map((q) => ({ q: q.q.trim(), choices: q.choices.map((c) => c.trim()).filter(Boolean) })) });
	}
	const COLORS = ['#ef4444', '#3b82f6', '#eab308', '#22c55e'];
</script>

<div class="sq">
	<div class="row between"><span class="chip">{v.phase === 'write' ? '✍️ Write your questions' : `Question ${v.index + 1}/${v.total}`}</span><Countdown deadline={v.deadline} total={v.secs} /></div>

	{#if v.phase === 'write'}
		{#if amPlayer && !v.iWrote}
			<p class="muted center">Write {v.perPlayer} question{v.perPlayer > 1 ? 's' : ''} about yourself. First answer = the right one.</p>
			<div class="stack narrow">
				{#each qs as q, i}
					<div class="panel stack">
						<input bind:value={q.q} maxlength="160" placeholder="Question about you" />
						<input bind:value={q.choices[0]} maxlength="80" placeholder="✅ Right answer" class="right" />
						{#each [1, 2, 3] as j}<input bind:value={q.choices[j]} maxlength="80" placeholder="❌ Wrong answer{j > 1 ? ' (optional)' : ''}" />{/each}
					</div>
				{/each}
				<button class="btn primary" disabled={!valid} onclick={submit}>Submit questions</button>
			</div>
		{:else if v.iWrote}<p class="center">✅ Your questions are in.</p>{/if}
		<div class="mt"><Waiting done={v.submitted} label="writing" /></div>
	{:else if v.shown}
		<div class="center mt"><span class="muted">A question from</span> <PlayerChip id={v.shown.by} /></div>
		<h1 class="center q">{v.shown.q}</h1>
		<div class="choice-grid">
			{#each v.shown.choices as c, i}
				<button class="choice-btn" style="border-left:6px solid {COLORS[i]}" class:selected={v.myAnswer === i} class:correct={v.shown.answer === i} disabled={v.phase !== 'answer' || v.shown.by === room.me || v.myAnswer !== undefined || !amPlayer} onclick={() => act('answer', { choice: i })}>
					{c}
					{#if v.answers}<span>{#each Object.entries(v.answers).filter(([, a]) => a === i) as [id]}{room.player(id)?.avatar}{/each}</span>{/if}
				</button>
			{/each}
		</div>
		{#if v.phase === 'answer'}
			{#if v.shown.by === room.me}<p class="center muted">This is your question — watch them squirm 😏</p>{/if}
			<div class="mt"><Waiting done={v.answered} among={players.map((p) => p.id).filter((id) => id !== v.shown.by)} label="answering" /></div>
		{:else if v.gained}
			<div class="row mt" style="justify-content:center">{#each Object.entries(v.gained) as [id, g]}<span class="chip">{nameOf(id)} +{g}</span>{:else}<span class="muted">Nobody got it!</span>{/each}</div>
		{/if}
	{/if}

	{#if room.isHost && v.phase !== 'done'}<div class="center mt"><button class="btn small ghost" onclick={() => act('skip')}>⏭ Skip ahead</button></div>{/if}
	<div class="mt2"><Scoreboard scores={v.scores} highlight={room.me} compact /></div>
	<HostBar />
	<Err />
</div>

<style>
	.q { font-size: clamp(1.4rem, 3.5vw, 2.3rem); }
	.right { border-color: #34d39988; }
	.correct { border-color: var(--good) !important; background: #34d39933 !important; }
</style>
