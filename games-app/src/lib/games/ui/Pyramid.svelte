<script>
	import { room } from '#lib/client/room.svelte.js';
	import PlayerChip from './common/PlayerChip.svelte';
	import PlayingCard from './common/PlayingCard.svelte';
	import Countdown from './common/Countdown.svelte';
	import Scoreboard from './common/Scoreboard.svelte';
	import HostBar from './common/HostBar.svelte';
	import Err from './common/Err.svelte';
	import { act, nameOf } from './common/act.svelte.js';

	let { tv = false } = $props();
	const v = $derived(room.view);
	const players = $derived(room.data.players.filter((p) => !p.spectator));
	// rows top to bottom: indexes into pyramid
	const ROWS = [[14], [12, 13], [9, 10, 11], [5, 6, 7, 8], [0, 1, 2, 3, 4]];
	const ROWSIPS = [5, 4, 3, 2, 1];
	let slot = $state(null);
	const current = $derived(v.flipped ? v.pyramid[v.flipped - 1] : null);
	const myClaim = $derived(v.claims.find((c) => c.by === room.me));
	const againstMe = $derived(v.claims.filter((c) => c.target === room.me && c.status === 'pending'));
	let now = $state(Date.now());
	$effect(() => {
		const t = setInterval(() => (now = Date.now()), 250);
		return () => clearInterval(t);
	});
</script>

<div class="pyr">
	{#if v.phase === 'memorize'}
		<div class="center">
			<h2>🧠 Memorize your cards!</h2>
			<Countdown deadline={v.memoUntil} total={20} />
		</div>
	{/if}

	<div class="pyramid mt">
		{#each ROWS as row, r}
			<div class="prow">
				<span class="dim small sipn">{ROWSIPS[r]}🍺</span>
				{#each row as i}<PlayingCard card={v.pyramid[i]} size={tv ? 'md' : 'sm'} selected={i === v.flipped - 1} />{/each}
			</div>
		{/each}
	</div>

	{#if current}
		<p class="center big">Flipped: <b>{current.r}{current.s}</b> — worth <b>{[1, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 4, 4, 5][v.flipped - 1]}</b> sips. Got a {current.r}? Claim it!</p>
	{/if}

	{#if againstMe.length}
		{#each againstMe as c}
			<div class="alert mt pop">
				<b>{nameOf(c.by)}</b> says they have a <b>{current?.r}</b> and gives you <b>{c.sips}</b> sips.
				<div class="row mt"><button class="btn good" onclick={() => act('respond', { by: c.by, accept: true })}>🍺 Drink</button><button class="btn bad" onclick={() => act('respond', { by: c.by, accept: false })}>🤨 Call bluff (double or nothing)</button></div>
			</div>
		{/each}
	{/if}

	{#if v.hand}
		<div class="panel mt">
			<div class="row between"><b>Your hand</b>
				{#if v.phase === 'flip'}{#if v.peekUntil > now}<span class="chip">👀 Peeking…</span>{:else}<button class="btn small ghost" disabled={!v.peeks} onclick={() => act('peek')}>👀 Peek ({v.peeks} left)</button>{/if}{/if}
			</div>
			<div class="row mt hand">
				{#each v.hand as c, i}<PlayingCard card={c} size="md" selected={slot === i} onclick={v.phase === 'flip' && current && !myClaim ? () => (slot = slot === i ? null : i) : null} />{/each}
			</div>
			{#if slot !== null && current && !myClaim}
				<p class="mt small">Claim card #{slot + 1} matches — give sips to:</p>
				<div class="row">{#each players.filter((p) => p.id !== room.me) as p}<button class="btn small" onclick={() => { act('claim', { slot, target: p.id }); slot = null; }}>{p.avatar} {p.name}</button>{/each}</div>
			{/if}
		</div>
	{/if}

	{#if v.claims.length}
		<div class="mt">{#each v.claims as c}<div class="small">{nameOf(c.by)} → {nameOf(c.target)}: {c.status === 'pending' ? '⏳ waiting' : c.status === 'drank' ? '🍺 drank' : c.status === 'caught' ? `🚨 bluff caught (${c.revealed.r}${c.revealed.s})` : `✅ it was real (${c.revealed.r}${c.revealed.s})`}</div>{/each}</div>
	{/if}
	{#each v.log.slice(0, 3) as l}<div class="dim small">{l}</div>{/each}

	<div class="center mt2">
		{#if v.phase === 'done'}
			<p class="big">🔺 Pyramid complete!</p>
			{#if room.isHost}<button class="btn primary large" onclick={() => act('end')}>Show results</button>{/if}
		{:else if v.phase === 'flip' && room.isHost}
			<button class="btn primary large" onclick={() => act('flip')}>{v.flipped >= 15 ? 'Finish' : 'Flip next card'}</button>
		{/if}
	</div>
	{#if Object.keys(v.sips).length}<div class="mt"><Scoreboard scores={v.sips} label="🍺" compact lowWins /></div>{/if}
	<HostBar />
	<Err />
</div>

<style>
	.pyramid { display: flex; flex-direction: column; align-items: center; gap: 0.4rem; }
	.prow { display: flex; gap: 0.4rem; align-items: center; position: relative; }
	.sipn { position: absolute; left: -2.6rem; }
	.hand { justify-content: center; }
</style>
