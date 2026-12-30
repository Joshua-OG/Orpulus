<script>
	import { room } from '#lib/client/room.svelte.js';
	import PlayerChip from './common/PlayerChip.svelte';
	import Scoreboard from './common/Scoreboard.svelte';
	import HostBar from './common/HostBar.svelte';
	import Err from './common/Err.svelte';
	import { act, nameOf } from './common/act.svelte.js';

	let { tv = false } = $props();
	const v = $derived(room.view);
	const players = $derived(room.data.players.filter((p) => !p.spectator));
	const isAsker = $derived(v.asker === room.me);
	const canFlip = $derived(isAsker || v.named === room.me || room.isHost);
</script>

<div class="pa">
	<div class="center"><PlayerChip id={v.asker} size="lg" extra={isAsker ? '' : ' has a secret question…'} /></div>

	{#if v.phase === 'ask'}
		{#if isAsker && !tv}
			<div class="panel glow center secret mt pop">
				<div class="dim small">🤫 Only you can see this</div>
				<h2>{v.question}</h2>
			</div>
			<p class="center muted">Tap the person who best answers it. Everyone sees the name, not the question.</p>
			<div class="row names">{#each players.filter((p) => p.id !== room.me) as p}<button class="btn large" onclick={() => act('name', { target: p.id })}>{p.avatar} {p.name}</button>{/each}</div>
			<div class="center mt"><button class="btn small ghost" onclick={() => act('swap')}>🔄 Different question</button></div>
		{:else}
			<div class="center mt2"><div class="mystery pulse">❓</div><p class="muted">{nameOf(v.asker)} is reading a secret question…</p></div>
		{/if}
	{:else}
		<div class="center mt2">
			<p class="big">{nameOf(v.asker)} named…</p>
			<div class="pop"><PlayerChip id={v.named} size="lg" /></div>
			{#if v.phase === 'named'}
				{#if canFlip}<button class="btn primary xl mt" onclick={() => act('flip')}>🪙 Flip the coin</button>{:else}<p class="muted mt">Heads = the question is revealed…</p>{/if}
			{:else}
				<div class="coin pop">{v.coin === 'heads' ? '👑' : '🌙'}</div>
				<p class="big">{v.coin === 'heads' ? 'Heads! The question was:' : 'Tails — it stays a secret. 🤐'}</p>
				{#if v.question && v.revealed}<div class="panel glow"><h2>{v.question}</h2>{#if v.bought}<p class="dim small">{nameOf(v.named)} drank to find out 🍺</p>{/if}</div>{/if}
				{#if !v.revealed && v.named === room.me}<button class="btn warn mt" onclick={() => act('buy')}>🍺 Take a sip to see the question</button>{/if}
				{#if canFlip}<div class="mt"><button class="btn primary" onclick={() => act('next')}>Next player →</button></div>{/if}
			{/if}
		</div>
	{/if}

	{#if v.history.length}
		<details class="mt2"><summary class="muted">📜 Previous rounds</summary>
			{#each v.history as h}<div class="small">{nameOf(h.asker)} → <b>{nameOf(h.named)}</b>: {h.q ?? '🤐 secret'}</div>{/each}
		</details>
	{/if}
	{#if Object.keys(v.sips).length}<div class="mt"><Scoreboard scores={v.sips} label="🍺" compact lowWins /></div>{/if}
	<HostBar />
	<Err />
</div>

<style>
	.secret h2 { font-size: clamp(1.3rem, 3.5vw, 2rem); }
	.names { justify-content: center; }
	.mystery { font-size: 5rem; }
	.coin { font-size: 5rem; margin: 0.5rem 0; }
</style>
