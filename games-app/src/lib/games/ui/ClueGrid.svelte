<script>
	import { room } from '#lib/client/room.svelte.js';
	import PlayerChip from './common/PlayerChip.svelte';
	import HostBar from './common/HostBar.svelte';
	import Err from './common/Err.svelte';
	import { act, nameOf } from './common/act.svelte.js';

	let { tv = false } = $props();
	const v = $derived(room.view);
	let word = $state('');
	let n = $state(1);
	const canGuess = $derived(v.phase === 'guess' && v.myTeam === v.turn && !v.isMaster);
	const TEAM = { red: '🔴 Red', blue: '🔵 Blue' };
</script>

<div class="cg">
	{#if v.phase === 'teams'}
		<h2 class="center">Pick teams</h2>
		<div class="grid two">
			{#each ['red', 'blue'] as t}
				<div class="panel team {t}">
					<h3>{TEAM[t]}</h3>
					{#each v.teams[t] as id}<div class="row"><PlayerChip {id} size="sm" />{#if v.masters[t] === id}<span class="badge">🧠 clue-giver</span>{/if}</div>{/each}
					<div class="row mt">
						{#if v.myTeam !== t}<button class="btn small" onclick={() => act('join', { team: t })}>Join</button>{/if}
						{#if v.myTeam === t && v.masters[t] !== room.me}<button class="btn small ghost" onclick={() => act('master')}>Be clue-giver</button>{/if}
					</div>
				</div>
			{/each}
		</div>
		{#if room.isHost}<div class="center mt"><button class="btn ghost" onclick={() => act('shuffle')}>🔀 Shuffle teams</button> <button class="btn primary large" onclick={() => act('start')}>Start game</button></div>{/if}
	{:else}
		<div class="row between">
			<span class="chip red">🔴 {v.left.red} left</span>
			<span class="chip">{v.phase === 'over' ? `🏆 ${TEAM[v.winner]} wins!` : `${TEAM[v.turn]}'s turn`}</span>
			<span class="chip blue">🔵 {v.left.blue} left</span>
		</div>
		{#if v.clue}<h2 class="center cluetxt pop">“{v.clue.word}” × {v.clue.n === 0 ? '∞' : v.clue.n} <span class="small dim">({v.guessesLeft} guesses left)</span></h2>{/if}
		{#if v.phase === 'over'}<p class="center big">{v.why}</p>{/if}
		<div class="grid5" class:master={v.isMaster}>
			{#each v.cards as c, i}
				<button class="wc {c.k ?? ''}" class:up={c.up} disabled={!canGuess || c.up} onclick={() => act('guess', { index: i })}>
					{c.w}{#if c.up && c.by}<span class="by">{room.player(c.by)?.avatar}</span>{/if}
				</button>
			{/each}
		</div>
		{#if v.phase === 'clue'}
			{#if v.isMaster && v.myTeam === v.turn}
				<div class="row narrow mt">
					<input bind:value={word} placeholder="One-word clue" maxlength="30" style="flex:2" />
					<input type="number" min="0" max="9" bind:value={n} style="width:5rem" />
					<button class="btn primary" disabled={!word.trim()} onclick={async () => { const r = await act('clue', { word: word.trim(), n: Number(n) }); if (r.ok) word = ''; }}>Give clue</button>
				</div>
			{:else}<p class="center muted mt">Waiting for {nameOf(v.masters[v.turn])} to give a clue…</p>{/if}
		{:else if v.phase === 'guess'}
			{#if canGuess}<div class="center mt"><button class="btn ghost" onclick={() => act('pass')}>✋ End our turn</button></div>{:else}<p class="center muted mt">{TEAM[v.turn]} is guessing…</p>{/if}
		{/if}
		{#if v.history.length}<details class="mt"><summary class="muted">Clue history</summary>{#each v.history as h}<div class="small">{TEAM[h.team]}: “{h.word}” {h.n} → found {h.found}</div>{/each}</details>{/if}
	{/if}
	<HostBar />
	<Err />
</div>

<style>
	.team.red { border-top: 4px solid #ef4444; }
	.team.blue { border-top: 4px solid #3b82f6; }
	.chip.red { border-color: #ef4444; }
	.chip.blue { border-color: #3b82f6; }
	.cluetxt { font-size: 1.8rem; }
	.grid5 { display: grid; grid-template-columns: repeat(5, 1fr); gap: 0.4rem; margin-top: 1rem; }
	.wc { position: relative; aspect-ratio: 1.6; border-radius: 10px; border: 2px solid var(--border); background: #f5f0e6; color: #1c1917; font-weight: 800; font-size: clamp(0.6rem, 1.8vw, 1rem); cursor: pointer; padding: 0.2rem; word-break: break-word; }
	.wc:disabled { cursor: default; }
	.master .wc.red, .wc.up.red { background: #ef4444; color: #fff; }
	.master .wc.blue, .wc.up.blue { background: #3b82f6; color: #fff; }
	.master .wc.neutral, .wc.up.neutral { background: #d6c8a8; }
	.master .wc.trap, .wc.up.trap { background: #111; color: #fff; }
	.master .wc:not(.up) { opacity: 0.85; }
	.wc.up { opacity: 0.55; text-decoration: line-through; }
	.by { position: absolute; top: 2px; right: 4px; font-size: 0.8rem; }
</style>
