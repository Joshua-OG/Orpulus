<script>
	import { room } from '#lib/client/room.svelte.js';
	import PlayerChip from './common/PlayerChip.svelte';
	import Die from './common/Die.svelte';
	import HostBar from './common/HostBar.svelte';
	import Err from './common/Err.svelte';
	import { act, nameOf } from './common/act.svelte.js';

	let { tv = false } = $props();
	const v = $derived(room.view);
	const mine = $derived(v.turn === room.me || (room.isHost && !String(v.turn).startsWith('bot')));
	const COLORS = ['#f43f5e', '#3b82f6', '#22c55e', '#eab308', '#a855f7', '#06b6d4', '#f97316', '#ec4899'];
	const colorOf = (id) => room.player(id)?.color ?? COLORS[v.seats.indexOf(id) % COLORS.length];
	const avatarOf = (id) => room.player(id)?.avatar ?? '🤖';

	// Snakes & ladders: boustrophedon 10x10 grid, 100 at top-left
	const cells = $derived.by(() => {
		if (v.board !== 'ladders') return [];
		const out = [];
		for (let row = 9; row >= 0; row--) {
			const nums = Array.from({ length: 10 }, (_, i) => row * 10 + i + 1);
			if (row % 2 === 1) nums.reverse();
			out.push(...nums);
		}
		return out;
	});
	const tokensAt = (n) => v.seats.filter((s) => v.pos[s] === n);
</script>

<div class="pb">
	<div class="row between">
		<PlayerChip id={v.turn} size={tv ? 'lg' : 'md'} extra="'s roll" />
		{#if v.last}<Die value={v.last.die} rollKey={v.last.n} size="sm" />{/if}
	</div>

	{#if v.board === 'ladders'}
		<div class="grid10 mt">
			{#each cells as n}
				<div class="cell" class:ladder={v.ladders[n]} class:snake={v.snakes[n]}>
					<span class="num">{n}</span>
					{#if v.ladders[n]}<span class="mark">🪜{v.ladders[n]}</span>{/if}
					{#if v.snakes[n]}<span class="mark">🐍{v.snakes[n]}</span>{/if}
					<div class="toks">{#each tokensAt(n) as s}<span class="tok" style="background:{colorOf(s)}">{avatarOf(s)}</span>{/each}</div>
				</div>
			{/each}
		</div>
		<div class="row mt">{#each v.seats.filter((s) => v.pos[s] === 0) as s}<span class="chip">{avatarOf(s)} {nameOf(s)} at start</span>{/each}</div>
	{:else}
		<div class="path mt">
			{#each v.squares as sq, i}
				<div class="sq {sq.k}" class:hot={v.last?.to === i}>
					<span class="num">{i}</span>
					<span class="t">{sq.t}</span>
					<div class="toks">{#each tokensAt(i) as s}<span class="tok" style="background:{colorOf(s)}">{avatarOf(s)}</span>{/each}</div>
				</div>
			{/each}
		</div>
	{/if}

	<div class="center mt2">
		{#if v.last}
			<p class="big pop">
				{nameOf(v.last.by)} rolled a <b>{v.last.die}</b>: {v.last.from} → {v.last.to}
				{#if v.last.note}<br /><span class="muted">{v.last.note}</span>{/if}
			</p>
			{#if v.last.square && v.last.square.k !== 'jump'}<div class="panel task pop"><b>{v.last.square.t}</b></div>{/if}
			{#if v.last.again}<p class="good">🎲 Rolled a 6 — roll again!</p>{/if}
		{/if}
		{#if v.over}
			<h2>🏁 {nameOf(v.finished[0])} wins!</h2>
			{#if room.isHost}<button class="btn primary large" onclick={() => act('end')}>Show results</button>{/if}
		{:else if mine}
			<button class="btn primary xl mt" onclick={() => act('roll')}>🎲 Roll</button>
		{:else}
			<p class="muted">{String(v.turn).startsWith('bot') ? '🤖 The bot is rolling…' : `Waiting for ${nameOf(v.turn)}…`}</p>
		{/if}
	</div>
	<HostBar />
	<Err />
</div>

<style>
	.grid10 { display: grid; grid-template-columns: repeat(10, 1fr); gap: 2px; max-width: 640px; margin-inline: auto; }
	.cell { aspect-ratio: 1; background: var(--panel); border-radius: 6px; position: relative; font-size: 0.65rem; padding: 2px; overflow: hidden; }
	.cell.ladder { background: #16a34a33; }
	.cell.snake { background: #dc262633; }
	.num { opacity: 0.6; }
	.mark { position: absolute; bottom: 1px; right: 2px; font-size: 0.6rem; }
	.toks { display: flex; flex-wrap: wrap; gap: 1px; justify-content: center; }
	.tok { width: 1.2rem; height: 1.2rem; border-radius: 50%; display: grid; place-items: center; font-size: 0.75rem; box-shadow: 0 2px 6px #0008; }
	.path { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 0.4rem; }
	.sq { background: var(--panel); border-radius: 10px; padding: 0.5rem; min-height: 5rem; font-size: 0.78rem; position: relative; border: 1px solid var(--border); }
	.sq.drink { border-color: #f59e0b66; }
	.sq.dare { border-color: #a855f766; }
	.sq.safe { border-color: #34d39966; }
	.sq.bar { background: #f59e0b22; }
	.sq.jump { background: #3b82f622; }
	.sq.hot { outline: 3px solid var(--accent); }
	.sq .num { position: absolute; top: 0.2rem; right: 0.4rem; }
	.sq .t { display: block; margin-bottom: 0.3rem; }
	.task { max-width: 520px; margin: 0.5rem auto; font-size: 1.2rem; }
	.good { color: var(--good); }
</style>
