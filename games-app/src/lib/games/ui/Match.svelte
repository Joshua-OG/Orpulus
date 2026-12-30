<script>
	import { room } from '#lib/client/room.svelte.js';
	import Waiting from './common/Waiting.svelte';
	import HostBar from './common/HostBar.svelte';
	import Err from './common/Err.svelte';
	import { act, nameOf } from './common/act.svelte.js';

	let { tv = false, game } = $props();
	const v = $derived(room.view);
	const intimate = $derived(game.rating === 'intimate');
	const next = $derived(v.items.find((it) => !v.mine[it.id]));
	const rated = $derived(Object.keys(v.mine).length);
	const iDone = $derived(v.done.includes(room.me));
	let list = $state(false);
	let dx = $state(0);
	let startX = null;
	function rate(value) {
		if (next) act('rate', { id: next.id, value });
		dx = 0;
	}
	function down(e) { startX = e.clientX; }
	function move(e) { if (startX !== null) dx = e.clientX - startX; }
	function up() {
		if (startX === null) return;
		startX = null;
		if (dx > 90) rate('yes');
		else if (dx < -90) rate('no');
		else dx = 0;
	}
	const LABEL = $derived({ yes: intimate ? '🔥 Yes' : '😍 Yes', maybe: '🤔 Maybe', no: '🙅 No' });
</script>

<div class="mt-game">
	{#if v.phase === 'swipe'}
		<div class="row between"><span class="chip">{rated}/{v.total} rated</span><button class="btn small ghost" onclick={() => (list = !list)}>{list ? '🃏 Cards' : '📋 List view'}</button></div>
		<p class="center muted small">🔒 Your answers are private. Only things you <b>both</b> said yes to are revealed{v.showMaybe ? ' (and yes + maybe, gently)' : ''}.</p>

		{#if tv}
			<div class="center mt2"><h2>Rating in progress…</h2>{#each Object.entries(v.progress) as [id, n]}<p>{nameOf(id)}: {n}/{v.total}</p>{/each}</div>
		{:else if list}
			<div class="stack">
				{#each v.items as it}
					<div class="row item"><span class="spacer">{it.text}</span>{#each ['yes', 'maybe', 'no'] as val}<button class="btn small" class:selected={v.mine[it.id] === val} onclick={() => act('rate', { id: it.id, value: val })}>{LABEL[val]}</button>{/each}</div>
				{/each}
			</div>
		{:else if next && !iDone}
			<div class="deck">
				<!-- svelte-ignore a11y_no_static_element_interactions -->
				<div class="swipe panel glow" style="transform: translateX({dx}px) rotate({dx / 18}deg)" class:yes={dx > 60} class:no={dx < -60} onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up}>
					<h2>{next.text}</h2>
					<p class="dim small">Swipe right for yes, left for no</p>
				</div>
			</div>
			<div class="row btns"><button class="btn large bad" onclick={() => rate('no')}>{LABEL.no}</button><button class="btn large" onclick={() => rate('maybe')}>{LABEL.maybe}</button><button class="btn large good" onclick={() => rate('yes')}>{LABEL.yes}</button></div>
		{/if}
		{#if !tv}
			<div class="center mt">
				{#if iDone}<p>✅ You're done. <button class="btn small ghost" onclick={() => act('undoDone')}>Keep rating</button></p>
				{:else}<button class="btn primary" disabled={rated < Math.min(5, v.total)} onclick={() => act('done')}>{next ? "I'm done (skip the rest)" : 'Reveal our matches'}</button>{/if}
			</div>
		{/if}
		<Waiting done={v.done} label="finished" />
	{:else}
		<div class="center"><h1 class="gradient-text">{v.matches.yes.length ? `💞 ${v.matches.yes.length} match${v.matches.yes.length === 1 ? '' : 'es'}!` : 'No full matches this time'}</h1></div>
		<div class="matches">{#each v.matches.yes as m}<div class="match pop">{intimate ? '🔥' : '💘'} {m.text}</div>{/each}</div>
		{#if v.matches.maybe.length}<h3 class="mt2">🤔 Worth talking about</h3><div class="matches">{#each v.matches.maybe as m}<div class="match maybe">{m.text}</div>{/each}</div>{/if}
		<p class="center muted small mt">One-sided answers are never shown. Talk about it, laugh about it, and only do what you're both excited about.</p>
		{#if room.isHost}<div class="center"><button class="btn primary" onclick={() => act('end')}>Finish</button></div>{/if}
	{/if}
	<HostBar />
	<Err />
</div>

<style>
	.deck { display: flex; justify-content: center; margin: 1.2rem 0; }
	.swipe { width: min(420px, 92vw); min-height: 220px; display: flex; flex-direction: column; justify-content: center; text-align: center; touch-action: pan-y; user-select: none; cursor: grab; transition: background 0.2s; }
	.swipe.yes { background: #34d39933; }
	.swipe.no { background: #f8717133; }
	.btns { justify-content: center; }
	.item { padding: 0.4rem 0.6rem; background: var(--panel); border-radius: 10px; flex-wrap: wrap; }
	.matches { display: grid; gap: 0.5rem; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); }
	.match { padding: 0.9rem 1rem; border-radius: 14px; background: linear-gradient(135deg, #ec489933, #a78bfa33); font-weight: 700; }
	.match.maybe { background: var(--panel); font-weight: 500; }
</style>
