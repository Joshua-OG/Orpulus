<script>
	import { room } from '#lib/client/room.svelte.js';
	import PlayerChip from './common/PlayerChip.svelte';
	import Countdown from './common/Countdown.svelte';
	import Scoreboard from './common/Scoreboard.svelte';
	import Waiting from './common/Waiting.svelte';
	import HostBar from './common/HostBar.svelte';
	import Err from './common/Err.svelte';
	import { act, nameOf } from './common/act.svelte.js';

	let { tv = false } = $props();
	const v = $derived(room.view);
	const players = $derived(room.data.players.filter((p) => !p.spectator));
	const amPlayer = $derived(players.some((p) => p.id === room.me));
	let answers = $state([]);
	let roundSeen = -1;
	$effect(() => {
		if (v.round !== roundSeen) {
			roundSeen = v.round;
			answers = v.cats.map((_, i) => v.mine[i] || '');
		}
	});
	let saveT;
	function autosave() {
		clearTimeout(saveT);
		saveT = setTimeout(() => act('save', { answers }), 700);
	}
	const iDone = $derived(v.done.includes(room.me));
	const full = $derived(answers.length && answers.every((a) => a.trim()));
</script>

<div class="cc">
	<div class="row between">
		<span class="chip">Round {v.round + 1}/{v.rounds}</span>
		{#if v.phase === 'write'}<Countdown deadline={v.deadline} total={v.secs} size={tv ? 'lg' : 'md'} />{/if}
	</div>
	<div class="center"><div class="letter pop">{v.letter}</div><p class="muted">Everything must start with <b>{v.letter}</b></p></div>
	{#if v.stoppedBy && v.phase === 'write'}<p class="center alert">🛑 {nameOf(v.stoppedBy)} called STOP — 10 seconds!</p>{/if}

	{#if v.phase === 'write'}
		{#if amPlayer}
			<div class="narrow stack">
				{#each v.cats as c, i}
					<label class="cat"><span>{c}</span><input bind:value={answers[i]} oninput={autosave} disabled={iDone} maxlength="40" placeholder={v.letter + '…'} autocomplete="off" /></label>
				{/each}
				<div class="row">
					<button class="btn primary" disabled={iDone} onclick={() => act('save', { answers, final: true })}>{iDone ? 'Locked ✅' : 'Lock in'}</button>
					<button class="btn bad" disabled={!full || iDone} onclick={async () => { await act('save', { answers }); act('stop'); }}>🛑 STOP!</button>
				</div>
			</div>
		{/if}
		<div class="mt"><Waiting done={v.done} label="finished" /></div>
	{:else if v.answers}
		<p class="center muted">{v.phase === 'review' ? 'Tap an answer to veto it (majority vetoes = 0 points).' : 'Scores!'}</p>
		<div class="table-wrap">
			<table>
				<thead><tr><th>Category</th>{#each players as p}<th><PlayerChip id={p.id} size="sm" /></th>{/each}</tr></thead>
				<tbody>
					{#each v.cats as c, i}
						<tr>
							<td class="dim">{c}</td>
							{#each players as p}
								{@const key = `${p.id}:${i}`}
								{@const r = v.result?.[key]}
								{@const vetoes = v.challenges?.[key]?.length || 0}
								<td>
									<button class="ans" class:vetoed={vetoes} class:mine={v.challenges?.[key]?.includes(room.me)} class:pts={r?.pts} class:zero={r && !r.pts} disabled={v.phase !== 'review' || p.id === room.me || !v.answers[p.id]?.[i]} onclick={() => act('challenge', { key })}>
										{v.answers[p.id]?.[i] || '—'}
										{#if vetoes}<span class="small">👎{vetoes}</span>{/if}
										{#if r}<span class="small">{r.pts ? `+${r.pts}` : r.why}</span>{/if}
									</button>
								</td>
							{/each}
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		{#if room.isHost}
			<div class="center mt">
				{#if v.phase === 'review'}<button class="btn primary" onclick={() => act('score')}>Score the round</button>{:else if v.phase === 'scored'}<button class="btn primary" onclick={() => act('next')}>{v.round + 1 >= v.rounds ? 'Final results' : 'Next round →'}</button>{/if}
			</div>
		{/if}
	{/if}

	<div class="mt2"><Scoreboard scores={v.scores} highlight={room.me} compact /></div>
	<HostBar />
	<Err />
</div>

<style>
	.letter { display: inline-grid; place-items: center; width: 6rem; height: 6rem; border-radius: 24px; background: var(--grad); color: #140f22; font-size: 3.6rem; font-weight: 900; }
	.cat { display: grid; grid-template-columns: 1fr 1.3fr; gap: 0.6rem; align-items: center; }
	.table-wrap { overflow-x: auto; }
	table { border-collapse: collapse; width: 100%; }
	th, td { padding: 0.3rem; text-align: left; vertical-align: top; }
	.ans { background: var(--panel-2); border: 1px solid var(--border); color: var(--text); border-radius: 8px; padding: 0.3rem 0.5rem; min-width: 6rem; display: flex; flex-direction: column; text-align: left; cursor: pointer; }
	.ans:disabled { cursor: default; }
	.ans.vetoed { border-color: var(--bad); }
	.ans.mine { background: #f8717133; }
	.ans.pts { border-color: var(--good); }
	.ans.zero { opacity: 0.55; }
</style>
