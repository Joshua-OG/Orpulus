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
	const amOut = $derived(v.out.includes(room.me));
	let sawGoAt = 0;
	$effect(() => {
		if (v.phase === 'go') sawGoAt = performance.now();
	});
	function tap() {
		if (tv || amOut || v.myTap) return;
		if (v.phase === 'go') act('tap', { ms: Math.round(performance.now() - sawGoAt) });
		else if (v.phase === 'wait') act('tap', {});
	}
	const TITLE = { duel: '🤠 Reaction Duel', gauntlet: '⚡ Last One Standing', thumb: '👍 Thumb Master' };
	const GO = { duel: 'DRAW!', gauntlet: 'TAP!', thumb: '👍 THUMB!' };
	const canArm = $derived((v.phase === 'ready' || v.phase === 'result') && (room.isHost || players.length === 1));
</script>

<svelte:window onkeydown={(e) => e.code === 'Space' && (e.preventDefault(), tap())} />

<div class="rx">
	<div class="row between"><b>{TITLE[v.mode]}</b><span class="chip">{v.rounds ? `Round ${v.round}/${v.rounds}` : `Round ${v.round}`}</span></div>
	<button class="pad {v.phase}" class:out={amOut} onpointerdown={tap} disabled={tv}>
		{#if v.phase === 'ready'}<span>Get ready…</span>
		{:else if v.phase === 'wait'}<span>{v.myTap?.early ? '😬 Too early!' : 'Wait for it…'}</span>
		{:else if v.phase === 'go'}<span class="go">{v.myTap ? `${v.myTap.ms} ms` : GO[v.mode]}</span>
		{:else if v.phase === 'result' || v.phase === 'over'}
			<span class="res">
				{#if v.mode === 'duel'}{v.result.winner ? `🏆 ${nameOf(v.result.winner)}` : 'Nobody!'}
				{:else if v.result.loser}{v.mode === 'gauntlet' ? `💥 ${nameOf(v.result.loser)} is out!` : `🍺 ${nameOf(v.result.loser)} drinks!`}
				{:else}Everyone survived!{/if}
			</span>
		{/if}
		{#if amOut}<small>You're out — cheer them on!</small>{/if}
	</button>

	{#if v.result}
		<div class="ranks">
			{#each v.result.ranking as r, i}<div class="row"><span>{i + 1}.</span><PlayerChip id={r.id} size="sm" /><span class="spacer"></span><b>{r.ms} ms</b></div>{/each}
			{#each v.result.early as id}<div class="row bad"><PlayerChip id={id} size="sm" /><span class="spacer"></span>false start</div>{/each}
			{#each v.result.missed as id}<div class="row dim"><PlayerChip id={id} size="sm" /><span class="spacer"></span>no tap</div>{/each}
		</div>
	{/if}

	{#if canArm && v.phase !== 'over'}<div class="center mt"><button class="btn primary large" onclick={() => act('arm')}>{v.phase === 'ready' ? '▶ Start' : 'Next round now'}</button></div>{/if}
	{#if v.phase === 'ready' && !canArm}<p class="center muted">Waiting for the host to start…</p>{/if}
	<div class="mt2">{#if v.mode === 'thumb'}<Scoreboard scores={v.sips} label="🍺" compact lowWins />{:else}<Scoreboard scores={v.scores} highlight={room.me} compact />{/if}</div>
	{#if Object.keys(v.best).length}<p class="dim small center">⚡ Best: {Object.entries(v.best).sort((a, b) => a[1] - b[1]).map(([id, ms]) => `${nameOf(id)} ${ms}ms`).join(' · ')}</p>{/if}
	<HostBar />
	<Err />
</div>

<style>
	.pad { width: 100%; min-height: 46vh; border-radius: 24px; border: none; font-size: clamp(2rem, 8vw, 4.5rem); font-weight: 900; color: #fff; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.5rem; cursor: pointer; user-select: none; touch-action: manipulation; margin-top: 0.8rem; background: #334155; transition: background 0.08s; }
	.pad.wait { background: #b91c1c; }
	.pad.go { background: #16a34a; }
	.pad.result, .pad.over { background: #4c1d95; font-size: clamp(1.4rem, 5vw, 2.6rem); }
	.pad.out { filter: grayscale(0.8); }
	.pad small { font-size: 1rem; font-weight: 500; }
	.go { animation: pop 0.2s; }
	.ranks { max-width: 420px; margin: 1rem auto 0; display: grid; gap: 0.3rem; }
	.bad { color: var(--bad); }
</style>
