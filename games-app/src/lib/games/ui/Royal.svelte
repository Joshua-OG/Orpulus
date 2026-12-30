<script>
	import { room } from '#lib/client/room.svelte.js';
	import PlayerChip from './common/PlayerChip.svelte';
	import PlayingCard from './common/PlayingCard.svelte';
	import Scoreboard from './common/Scoreboard.svelte';
	import Submit from './common/Submit.svelte';
	import HostBar from './common/HostBar.svelte';
	import Err from './common/Err.svelte';
	import { act, nameOf } from './common/act.svelte.js';

	let { tv = false } = $props();
	const v = $derived(room.view);
	const players = $derived(room.data.players.filter((p) => !p.spectator));
	const canDraw = $derived(v.next === room.me || room.isHost);
	let showRules = $state(false);
</script>

<div class="royal">
	<div class="row between">
		<div class="row">
			<span class="chip">🂠 {v.left} left</span>
			<span class="chip">👑 Kings {v.kings}/4</span>
		</div>
		<button class="btn small ghost" onclick={() => (showRules = !showRules)}>📜 Rules</button>
	</div>

	{#if showRules}
		<div class="panel mt rules">
			{#each Object.entries(v.rules) as [r, rule]}<div><b>{r}</b> · {rule.title} — <span class="muted">{rule.rule}</span></div>{/each}
		</div>
	{/if}

	<div class="table">
		<div class="cup" title="Royal Cup">
			<div class="cupfill" style="height:{v.kings * 25}%"></div>
			<span>🏆</span>
		</div>
		{#key v.current ? v.current.r + v.current.s + v.left : 'none'}
			<PlayingCard card={v.current} size={tv ? 'xl' : 'lg'} />
		{/key}
	</div>

	{#if v.current}
		<div class="center rule pop">
			<div class="muted"><PlayerChip id={v.drawnBy} /> drew a <b>{v.current.r}{v.current.s}</b></div>
			<h2 class="gradient-text">{v.rule.title}</h2>
			<p class="big">{v.rule.rule}</p>
			{#if v.current.r === 'K' && v.kings === 4}<p class="alert">👑 The 4th King! {nameOf(v.drawnBy)} drinks the Royal Cup (or does a big forfeit).</p>{/if}
		</div>
	{:else}
		<p class="center muted big mt">Shuffle done. <PlayerChip id={v.next} /> draws first.</p>
	{/if}

	{#if v.current?.r === 'J' && v.drawnBy === room.me && !v.over}
		<div class="panel mt"><b>Make your rule:</b><Submit placeholder="e.g. No saying anyone's name" onsubmit={(t) => act('makeRule', { text: t })} button="Add rule" /></div>
	{/if}
	{#if v.current?.r === '8' && v.drawnBy === room.me && !v.over}
		<div class="panel mt"><b>Pick your mate:</b>
			<div class="row mt">{#each players.filter((p) => p.id !== room.me) as p}<button class="btn small" onclick={() => act('mate', { target: p.id })}>{p.avatar} {p.name}</button>{/each}</div>
		</div>
	{/if}

	<div class="center mt2">
		{#if v.over}
			<p class="big">🎉 That's the deck!</p>
			{#if room.isHost}<button class="btn primary large" onclick={() => act('end')}>Show results</button>{/if}
		{:else if canDraw}
			<button class="btn primary xl" onclick={() => act('draw')}>🃏 Draw{v.next !== room.me ? ` for ${nameOf(v.next)}` : ''}</button>
		{:else}
			<p class="muted">Waiting for <PlayerChip id={v.next} /> to draw…</p>
		{/if}
	</div>

	{#if v.madeRules.length || v.mates.length}
		<div class="panel mt2">
			{#if v.madeRules.length}
				<b>📏 Active rules</b>
				<ul>{#each v.madeRules as r, i}<li>{r.text} <span class="dim small">— {nameOf(r.by)}</span>{#if room.isHost}<button class="btn small ghost" onclick={() => act('dropRule', { index: i })}>✕</button>{/if}</li>{/each}</ul>
			{/if}
			{#if v.mates.length}
				<b>🤝 Mates</b>
				<div class="row">{#each v.mates as m}<span class="chip">{nameOf(m.a)} ↔ {nameOf(m.b)}</span>{/each}</div>
			{/if}
		</div>
	{/if}

	<details class="mt">
		<summary class="muted">🍺 Sip tracker</summary>
		<div class="sips">{#each players as p}<div class="row"><PlayerChip id={p.id} size="sm" /><span class="spacer"></span><button class="btn small ghost" onclick={() => act('sip', { target: p.id, delta: -1 })}>−</button><b>{v.sips[p.id] || 0}</b><button class="btn small ghost" onclick={() => act('sip', { target: p.id, delta: 1 })}>+</button></div>{/each}</div>
	</details>
	<HostBar />
	<Err />
</div>

<style>
	.table { display: flex; justify-content: center; align-items: flex-end; gap: 2rem; margin: 1.5rem 0 1rem; }
	.cup { position: relative; width: 3.5rem; height: 4.5rem; border: 3px solid #fbbf24; border-top: none; border-radius: 0 0 1.4rem 1.4rem; overflow: hidden; display: grid; place-items: center; }
	.cupfill { position: absolute; bottom: 0; left: 0; right: 0; background: linear-gradient(#fbbf24aa, #b45309); transition: height 0.6s; }
	.cup span { position: relative; }
	.rule h2 { font-size: 2.2rem; margin: 0.3rem 0; }
	.rules { display: grid; gap: 0.3rem; font-size: 0.9rem; }
	.sips { display: grid; gap: 0.3rem; margin-top: 0.5rem; }
	ul { margin: 0.4rem 0 0.8rem; }
</style>
