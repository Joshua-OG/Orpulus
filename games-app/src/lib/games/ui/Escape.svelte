<script>
	import { room } from '#lib/client/room.svelte.js';
	import PlayerChip from './common/PlayerChip.svelte';
	import Countdown from './common/Countdown.svelte';
	import Submit from './common/Submit.svelte';
	import HostBar from './common/HostBar.svelte';
	import Err from './common/Err.svelte';
	import { act, nameOf } from './common/act.svelte.js';

	let { tv = false } = $props();
	const v = $derived(room.view);
	let code = $state('');
	const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
</script>

<div class="esc">
	<div class="row between"><span class="chip">🗝️ Room {Math.min(v.room + 1, v.total)}/{v.total}</span>{#if v.phase === 'play'}<Countdown deadline={v.deadline} total={v.secs} size={tv ? 'lg' : 'md'} />{/if}</div>
	<div class="rooms row">{#each Array(v.total) as _, i}<span class="dot" class:done={i < v.room} class:here={i === v.room}></span>{/each}</div>

	{#if v.phase === 'won'}
		<div class="center mt2 pop"><h1>🎉 You escaped!</h1><p class="big">With {fmt(v.timeLeft)} to spare. Teamwork makes the dream work.</p></div>
	{:else if v.phase === 'lost'}
		<div class="center mt2"><h1>⏰ Time's up!</h1><p>You made it through {v.room} of {v.total} rooms. Try again?</p></div>
	{:else}
		<h2 class="center">{v.title}</h2>
		<p class="center muted">{v.intro}</p>
		{#if v.clue}
			<div class="panel glow clue"><div class="dim small">{v.clue.label} — only you can see this</div><pre>{v.clue.body}</pre></div>
			{#if v.partner}<p class="center small">🗣️ Tell <PlayerChip id={v.partner} size="sm" /> what you see. They have the other half!</p>{/if}
		{:else if v.both}
			<div class="grid two">{#each v.both as c}<div class="panel clue"><div class="dim small">{c.label}</div><pre>{c.body}</pre></div>{/each}</div>
		{/if}
		{#if v.hints.length}<div class="alert mt">{#each v.hints as h, i}<div>💡 Hint {i + 1}: {h}</div>{/each}</div>{/if}
		{#if !tv}
			<div class="narrow mt"><Submit bind:value={code} placeholder="Enter the code…" maxlength={30} button="🔓 Try it" onsubmit={async (t) => { await act('answer', { text: t }); code = ''; }} /></div>
			<div class="center mt"><button class="btn small ghost" disabled={!v.hintsLeft} onclick={() => confirm('A hint costs 1 minute. OK?') && act('hint')}>💡 Hint (−1:00) · {v.hintsLeft} left</button></div>
		{/if}
		<div class="row mt" style="justify-content:center">{#each v.attempts as t}<span class="chip shake">❌ {t.guess} <span class="dim">({nameOf(t.by)})</span></span>{/each}</div>
	{/if}
	<HostBar />
	<Err />
</div>

<style>
	.rooms { justify-content: center; gap: 0.4rem; margin: 0.6rem 0; }
	.dot { width: 0.9rem; height: 0.9rem; border-radius: 50%; background: var(--panel-2); }
	.dot.done { background: var(--good); }
	.dot.here { background: var(--accent); box-shadow: 0 0 12px var(--accent); }
	.clue pre { white-space: pre-wrap; font-family: 'Courier New', monospace; font-size: 1.1rem; margin: 0.4rem 0 0; }
	.clue { max-width: 620px; margin: 1rem auto 0; }
</style>
