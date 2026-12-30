<script>
	import { room } from '#lib/client/room.svelte.js';
	import PlayerChip from './common/PlayerChip.svelte';
	import Countdown from './common/Countdown.svelte';
	import Scoreboard from './common/Scoreboard.svelte';
	import HostBar from './common/HostBar.svelte';
	import Err from './common/Err.svelte';
	import { act } from './common/act.svelte.js';

	let { tv = false } = $props();
	const v = $derived(room.view);
	const players = $derived(room.data.players.filter((p) => !p.spectator));
	let typed = $state('');
	let errors = $state(0);
	let keys = $state(0);
	let input = $state();
	let roundSeen = -1;
	$effect(() => {
		if (v.round !== roundSeen) {
			roundSeen = v.round;
			typed = '';
			errors = 0;
			keys = 0;
		}
	});
	$effect(() => {
		if (v.phase === 'race') input?.focus();
	});
	const correctLen = $derived.by(() => {
		let i = 0;
		while (i < typed.length && typed[i] === v.text[i]) i++;
		return i;
	});
	const finished = $derived(!!v.finish[room.me]);
	let lastSent = 0;
	function onInput(e) {
		const val = e.target.value;
		keys++;
		if (val.length > typed.length && val[val.length - 1] !== v.text[val.length - 1]) errors++;
		typed = val.slice(0, v.text.length);
		const now = Date.now();
		let c = 0;
		while (c < typed.length && typed[c] === v.text[c]) c++;
		if (c === v.text.length || now - lastSent > 250) {
			lastSent = now;
			act('progress', { chars: c, typed: c === v.text.length ? typed : undefined, accuracy: keys ? Math.round(100 * (1 - errors / keys)) : 100 });
		}
	}
	const wpmLive = $derived(v.startedAt && v.phase === 'race' ? Math.round(correctLen / 5 / Math.max(0.05, (room.serverNow() - v.startedAt) / 60000)) : 0);
	const CARS = ['🏎️', '🚗', '🚙', '🚕', '🛻', '🚓', '🚑', '🚒', '🏍️', '🛵'];
</script>

<div class="ty">
	<div class="row between"><span class="chip">Race {v.round + 1}/{v.rounds}</span>{#if v.phase === 'race' || v.phase === 'countdown'}<Countdown deadline={v.deadline} total={v.secs} />{/if}</div>

	<div class="track">
		{#each players as p, i}
			{@const pct = v.finish[p.id] ? 100 : ((v.progress[p.id] || 0) / v.text.length) * 100}
			<div class="lane"><span class="nm small">{p.name}</span><div class="road"><span class="car" style="left:calc({pct}% - 1.4rem)">{CARS[i % CARS.length]}</span></div>{#if v.finish[p.id]}<b class="small">{v.finish[p.id].wpm} wpm</b>{/if}</div>
		{/each}
	</div>

	{#if v.phase === 'countdown'}
		<h1 class="center pulse">Get ready…</h1>
	{/if}
	<div class="passage panel">
		{#each v.text.split('') as ch, i}<span class:ok={i < correctLen} class:bad={i >= correctLen && i < typed.length} class:cur={i === typed.length}>{ch}</span>{/each}
	</div>
	{#if !tv && v.phase === 'race' && !finished}
		<input bind:this={input} class="typer" value={typed} oninput={onInput} autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Start typing…" onpaste={(e) => e.preventDefault()} />
		<p class="center dim small">{wpmLive} wpm · fix mistakes to move on</p>
	{:else if finished}
		<p class="center big pop">🏁 Finished! {v.finish[room.me].wpm} WPM · {v.finish[room.me].acc}% accuracy · place #{v.finish[room.me].place}</p>
	{/if}

	{#if v.phase === 'results'}
		<div class="center mt">
			{#each v.ranking as r, i}<div class="row" style="justify-content:center"><b>{['🥇', '🥈', '🥉'][i] ?? i + 1}</b><PlayerChip id={r.id} size="sm" /> {r.wpm} wpm · {r.acc}%</div>{/each}
			{#if room.isHost || players.length === 1}<button class="btn primary mt" onclick={() => act('next')}>{v.round + 1 >= v.rounds ? 'Final results' : 'Next race →'}</button>{/if}
		</div>
	{/if}
	{#if players.length > 1}<div class="mt2"><Scoreboard scores={v.scores} highlight={room.me} compact /></div>{/if}
	<HostBar />
	<Err />
</div>

<style>
	.track { display: grid; gap: 0.3rem; margin: 0.8rem 0; }
	.lane { display: grid; grid-template-columns: 6rem 1fr 4.5rem; gap: 0.5rem; align-items: center; }
	.nm { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.road { position: relative; height: 2rem; background: repeating-linear-gradient(90deg, #ffffff10 0 20px, transparent 20px 40px), #1e293b; border-radius: 8px; border-right: 4px dashed #fff8; }
	.car { position: absolute; top: 0.1rem; font-size: 1.5rem; transition: left 0.3s; transform: scaleX(-1); }
	.passage { font-family: 'Courier New', monospace; font-size: 1.25rem; line-height: 1.7; user-select: none; }
	.passage .ok { color: var(--good); }
	.passage .bad { background: #f8717188; color: #fff; }
	.passage .cur { border-bottom: 3px solid var(--accent); }
	.typer { width: 100%; margin-top: 0.8rem; font-size: 1.2rem; font-family: 'Courier New', monospace; }
</style>
