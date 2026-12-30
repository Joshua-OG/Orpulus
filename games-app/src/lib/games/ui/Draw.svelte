<script>
	import { room } from '#lib/client/room.svelte.js';
	import PlayerChip from './common/PlayerChip.svelte';
	import Countdown from './common/Countdown.svelte';
	import Scoreboard from './common/Scoreboard.svelte';
	import Submit from './common/Submit.svelte';
	import DrawCanvas from './common/DrawCanvas.svelte';
	import HostBar from './common/HostBar.svelte';
	import Err from './common/Err.svelte';
	import { act, nameOf } from './common/act.svelte.js';

	let { tv = false } = $props();
	const v = $derived(room.view);
	const isDrawer = $derived(v.drawer === room.me && !tv);
	const gotIt = $derived(v.correct.includes(room.me));
	let text = $state('');
</script>

<div class="dr">
	<div class="row between">
		<span class="chip">Turn {v.turnNo}/{v.totalTurns}</span>
		<PlayerChip id={v.drawer} extra=" is drawing ✏️" />
		<Countdown deadline={v.deadline} total={v.secs} />
	</div>

	{#if v.phase === 'pick'}
		<div class="center mt2">
			{#if isDrawer}
				<h2>Pick something to draw</h2>
				<div class="row" style="justify-content:center">{#each v.choices as w}<button class="btn large" onclick={() => act('pick', { word: w })}>{w}</button>{/each}</div>
			{:else}<p class="big muted pulse">{nameOf(v.drawer)} is choosing a word…</p>{/if}
		</div>
	{:else}
		<div class="center word">
			{#if v.word}<b class="big">{v.phase === 'reveal' ? 'It was: ' : ''}{v.word}</b>{:else}<span class="hint">{v.hint}</span> <span class="dim small">({v.hint?.replace(/\s/g, '').length} letters)</span>{/if}
		</div>
		<div class="layout">
			<div class="canvas">
				<DrawCanvas strokes={v.strokes} editable={isDrawer && v.phase === 'draw'} onstroke={(s) => act('stroke', { stroke: s })} onundo={() => act('undo')} onclear={() => act('clear')} />
			</div>
			<aside class="feed">
				{#if !isDrawer && v.phase === 'draw' && !gotIt && !tv}
					<Submit bind:value={text} placeholder="Guess…" maxlength={40} button="→" onsubmit={async (t) => { await act('guess', { text: t }); text = ''; }} />
				{:else if gotIt && v.phase === 'draw'}<p class="good">✅ You got it!</p>{/if}
				<div class="msgs">
					{#each v.guesses as g}
						<div class="msg" class:ok={g.ok}>{room.player(g.by)?.avatar} <b>{nameOf(g.by)}</b> {g.ok ? 'guessed it! 🎉' : g.text}{#if g.close} <span class="badge">close!</span>{/if}</div>
					{/each}
				</div>
			</aside>
		</div>
		{#if isDrawer && v.phase === 'draw'}<div class="center mt"><button class="btn small ghost" onclick={() => act('skip')}>Give up / end turn</button></div>{/if}
	{/if}
	<div class="mt2"><Scoreboard scores={v.scores} highlight={room.me} compact /></div>
	<HostBar />
	<Err />
</div>

<style>
	.word { margin: 0.6rem 0; }
	.hint { font-family: monospace; letter-spacing: 0.3em; font-size: 1.5rem; }
	.layout { display: grid; grid-template-columns: 1fr 260px; gap: 1rem; }
	.msgs { display: flex; flex-direction: column; gap: 0.25rem; margin-top: 0.5rem; max-height: 360px; overflow-y: auto; }
	.msg { font-size: 0.9rem; padding: 0.25rem 0.5rem; background: var(--panel); border-radius: 8px; }
	.msg.ok { background: #34d39933; }
	.good { color: var(--good); }
	@media (max-width: 760px) { .layout { grid-template-columns: 1fr; } }
</style>
