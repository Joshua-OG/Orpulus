<script>
	import { room } from '#lib/client/room.svelte.js';
	import PlayerChip from './common/PlayerChip.svelte';
	import PlayingCard from './common/PlayingCard.svelte';
	import Scoreboard from './common/Scoreboard.svelte';
	import HostBar from './common/HostBar.svelte';
	import Err from './common/Err.svelte';
	import { act, nameOf } from './common/act.svelte.js';

	let { tv = false } = $props();
	const v = $derived(room.view);
	const mine = $derived(v.player === room.me || room.isHost);
	const STAGES = ['Red/Black', 'Higher/Lower', 'Inside/Outside', 'Suit'];
</script>

<div class="cards-game">
	<div class="row between">
		<div class="row"><PlayerChip id={v.player} size={tv ? 'lg' : 'md'} extra={v.mode === 'bus' ? ' is riding the bus' : "'s turn"} /></div>
		<span class="chip">🂠 {v.left}</span>
	</div>

	{#if v.mode === 'higherlower'}
		<div class="center mt2">
			<div class="row" style="justify-content:center;gap:1.5rem">
				{#if v.last?.prev}<PlayingCard card={v.last.prev} size="md" faded />{/if}
				{#key v.current.r + v.current.s + v.left}<PlayingCard card={v.current} size={tv ? 'xl' : 'lg'} />{/key}
			</div>
			<div class="mt"><span class="chip">🔥 Streak {v.streak}</span></div>
			{#if v.last && !v.last.passed}
				<p class="big pop" class:good={v.last.right} class:bad={!v.last.right}>
					{#if v.last.right}✅ {nameOf(v.last.by)} called {v.last.guess}!{#if v.last.same} Hand out 3 sips!{/if}{:else}❌ Wrong — {nameOf(v.last.by)} drinks {v.last.sips}{/if}
				</p>
			{:else if v.last?.passed}<p class="muted">{nameOf(v.last.by)} banked their streak and passed.</p>{/if}
			{#if mine}
				<div class="row mt" style="justify-content:center">
					<button class="btn large primary" onclick={() => act('guess', { guess: 'higher' })}>⬆️ Higher</button>
					<button class="btn large" onclick={() => act('guess', { guess: 'same' })}>🟰 Same</button>
					<button class="btn large primary" onclick={() => act('guess', { guess: 'lower' })}>⬇️ Lower</button>
				</div>
				{#if v.streak >= 3}<button class="btn ghost mt" onclick={() => act('pass')}>🏦 Bank streak & pass</button>{/if}
				<p class="dim small mt">Wrong guess = drink one per card in your streak.</p>
			{:else}
				<p class="muted mt">Shout advice at {nameOf(v.player)}!</p>
			{/if}
		</div>
	{:else}
		<div class="stages row mt">
			{#each STAGES as s, i}<span class="chip" class:active={i === v.stage}>{i < v.stage ? '✅' : i + 1} {s}</span>{/each}
		</div>
		<div class="row hand mt2">
			{#each [0, 1, 2, 3] as i}<PlayingCard card={v.hand[i] || null} size={tv ? 'lg' : 'md'} faded={!v.hand[i]} />{/each}
		</div>
		<div class="center mt2">
			{#if v.over}
				<p class="big">🚏 Everyone is off the bus!</p>
				{#if room.isHost}<button class="btn primary large" onclick={() => act('end')}>Show results</button>{/if}
			{:else if v.last}
				<p class="big pop">
					{#if v.last.done}🎉 {nameOf(v.last.by)} got off the bus!{:else if v.last.right}✅ Correct!{:else}❌ Wrong! Drink {v.last.sips} and start over.{/if}
				</p>
				{#if v.last.right && !v.last.done}
					<h3>{v.question.q}</h3>
					{#if mine}<div class="row" style="justify-content:center">{#each v.question.choices as [val, label]}<button class="btn large" onclick={() => act('guess', { guess: val })}>{label}</button>{/each}</div>{/if}
				{:else if mine}<button class="btn primary large" onclick={() => act('continue')}>{v.last.done ? 'Next rider →' : '🔄 Start over'}</button>{/if}
			{:else}
				<h3>{v.question.q}</h3>
				{#if mine}<div class="row" style="justify-content:center">{#each v.question.choices as [val, label]}<button class="btn large" onclick={() => act('guess', { guess: val })}>{label}</button>{/each}</div>{:else}<p class="muted">Waiting for {nameOf(v.player)}…</p>{/if}
			{/if}
			{#if v.finished.length}<p class="dim small mt">Off the bus: {v.finished.map((f) => `${nameOf(f.id)} (${f.attempts} cards)`).join(', ')}</p>{/if}
		</div>
	{/if}

	{#if Object.keys(v.sips).length}<div class="mt2"><Scoreboard scores={v.sips} label="🍺" compact lowWins /></div>{/if}
	<HostBar />
	<Err />
</div>

<style>
	.good { color: var(--good); }
	.bad { color: var(--bad); }
	.stages { justify-content: center; flex-wrap: wrap; }
	.chip.active { outline: 2px solid var(--accent); }
	.hand { justify-content: center; gap: 0.7rem; }
</style>
