<script>
	import { room } from '#lib/client/room.svelte.js';
	import PlayerChip from './common/PlayerChip.svelte';
	import HostBar from './common/HostBar.svelte';
	import Err from './common/Err.svelte';
	import { act, nameOf } from './common/act.svelte.js';

	let { tv = false } = $props();
	const v = $derived(room.view);
	const players = $derived(room.data.players.filter((p) => !p.spectator));
	let editing = $state(null);
	let name = $state('');
	// Announce each new call
	let lastCalled = 0;
	$effect(() => {
		if (v.mode !== 'call' || v.called.length === lastCalled) return;
		lastCalled = v.called.length;
		if (tv) try { navigator.vibrate?.(30); } catch {}
	});
	function tapCell(i) {
		if (i === 12 || !v.card) return;
		if (v.mode === 'call') act('mark', { index: i });
		else {
			editing = i;
			name = v.names[i] || '';
		}
	}
</script>

<div class="bg">
	{#if v.mode === 'call'}
		<div class="caller center">
			<div class="dim small">Last call ({v.called.length})</div>
			{#key v.last}<div class="ball pop">{v.last ?? '…'}</div>{/key}
			<div class="recent">{#each v.called.slice(-12, -1).reverse() as c}<span>{c}</span>{/each}</div>
		</div>
	{:else}
		<p class="center muted">Find someone who matches each square. Tap a square and type their name. One person per square!</p>
	{/if}

	{#if v.winners.length}<div class="alert center pop">🎉 BINGO! {v.winners.map(nameOf).join(', ')}</div>{/if}

	{#if v.card && !tv}
		<div class="card" class:human={v.mode === 'self'}>
			{#each v.card as c, i}
				<button class="cell" class:marked={v.marks[i] || i === 12} class:line={v.myLine?.includes(i)} class:called={v.mode === 'call' && v.called.includes(c) && !v.marks[i]} onclick={() => tapCell(i)}>
					<span>{i === 12 ? '⭐ FREE' : c}</span>
					{#if v.names[i]}<small>{v.names[i]}</small>{/if}
				</button>
			{/each}
		</div>
		{#if editing !== null}
			<div class="panel mt narrow">
				<b>{v.card[editing]}</b>
				<div class="row mt">
					<input bind:value={name} placeholder="Who? (type a name)" maxlength="30" list="names" />
					<datalist id="names">{#each players as p}<option value={p.name}></option>{/each}</datalist>
					<button class="btn primary" onclick={async () => { await act('mark', { index: editing, name }); editing = null; }}>Save</button>
					<button class="btn ghost" onclick={() => (editing = null)}>✕</button>
				</div>
			</div>
		{/if}
		<div class="center mt"><button class="btn primary xl" disabled={v.winners.includes(room.me)} onclick={() => act('bingo')}>🎉 BINGO!</button></div>
	{:else if tv}
		<div class="row mt" style="justify-content:center">{#each players as p}<span class="chip"><PlayerChip id={p.id} size="sm" /> {v.markCounts[p.id] || 0}/24</span>{/each}</div>
	{/if}
	{#if room.isHost && v.mode === 'call'}<div class="center mt"><button class="btn small ghost" onclick={() => act('pause')}>{v.phase === 'paused' ? '▶ Resume calling' : '⏸ Pause calling'}</button></div>{/if}
	<HostBar />
	<Err />
</div>

<style>
	.caller { margin: 0.5rem 0 1rem; }
	.ball { display: inline-grid; place-items: center; width: 7rem; height: 7rem; border-radius: 50%; background: radial-gradient(circle at 30% 30%, #fff, #e0e7ff); font-size: 3.8rem; box-shadow: 0 10px 30px #0008; }
	.recent { display: flex; gap: 0.3rem; justify-content: center; font-size: 1.5rem; opacity: 0.7; margin-top: 0.5rem; flex-wrap: wrap; }
	.card { display: grid; grid-template-columns: repeat(5, 1fr); gap: 0.35rem; max-width: 520px; margin: 0 auto; }
	.cell { aspect-ratio: 1; border-radius: 12px; background: var(--panel-2); border: 2px solid var(--border); color: var(--text); font-size: clamp(1.4rem, 6vw, 2.4rem); display: flex; flex-direction: column; align-items: center; justify-content: center; cursor: pointer; padding: 0.15rem; }
	.human .cell { font-size: clamp(0.55rem, 2vw, 0.78rem); aspect-ratio: 0.9; }
	.cell small { font-size: 0.65rem; color: var(--good); }
	.cell.called { border-color: #fbbf24; }
	.cell.marked { background: #a78bfa44; border-color: var(--accent); }
	.cell.line { background: #34d39955; border-color: var(--good); }
</style>
