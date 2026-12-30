<script>
	import { room } from '#lib/client/room.svelte.js';
	import PlayerChip from './common/PlayerChip.svelte';
	import Countdown from './common/Countdown.svelte';
	import Scoreboard from './common/Scoreboard.svelte';
	import HostBar from './common/HostBar.svelte';
	import Err from './common/Err.svelte';
	import { act, nameOf } from './common/act.svelte.js';

	let { tv = false } = $props();
	const v = $derived(room.view);
	const min = $derived(v.bid ? v.bid.amount + 10 : 10);
	let custom = $state('');
	const [emoji, ...nameParts] = $derived(v.lot.name.split(' '));
	const amPlayer = $derived(v.myCash !== null && v.myCash !== undefined);
</script>

<div class="au">
	<div class="row between"><span class="chip">🔨 Lot {v.i + 1}/{v.total}</span>{#if v.phase === 'bidding'}<Countdown deadline={v.deadline} total={v.secs} size={tv ? 'lg' : 'md'} />{/if}</div>
	<div class="lot panel glow center">
		<div class="emoji">{emoji}</div>
		<h1>{nameParts.join(' ')}</h1>
		<p class="muted">“{v.lot.hint}”</p>
		{#if v.sold}
			<div class="pop">
				<p class="big">{v.sold.bid ? `SOLD to ${nameOf(v.sold.bid.by)} for $${v.sold.bid.amount}!` : 'No bids — back to the vault.'}</p>
				<p class="big">True value: <b class:good={v.sold.profit >= 0} class:bad={v.sold.profit < 0}>${v.lot.value}</b>{#if v.sold.bid} ({v.sold.profit >= 0 ? '+' : ''}{v.sold.profit}){/if}</p>
			</div>
		{:else if v.bid}<p class="big">Top bid: <b>${v.bid.amount}</b> — <PlayerChip id={v.bid.by} size="sm" /></p>{:else}<p class="big">Opening bid: $10</p>{/if}
	</div>

	{#if v.phase === 'bidding' && amPlayer && !tv}
		<p class="center">💰 You have <b>${v.myCash}</b></p>
		<div class="row bids">
			{#each [min, min + 40, min + 190, min + 490] as amt}<button class="btn" disabled={amt > v.myCash || v.bid?.by === room.me} onclick={() => act('bid', { amount: amt })}>${amt}</button>{/each}
		</div>
		<div class="row narrow mt"><input type="number" bind:value={custom} placeholder="Custom bid" min={min} /><button class="btn primary" disabled={!custom || v.bid?.by === room.me} onclick={() => { act('bid', { amount: Number(custom) }); custom = ''; }}>Bid</button></div>
	{/if}
	{#if v.history.length && v.phase === 'bidding'}<div class="row mt" style="justify-content:center">{#each v.history as h}<span class="chip">{nameOf(h.by)} ${h.amount}</span>{/each}</div>{/if}
	{#if room.isHost}<div class="center mt"><button class="btn small ghost" onclick={() => act('hammer')}>🔨 {v.phase === 'bidding' ? 'Going, going, gone!' : 'Next lot'}</button></div>{/if}

	<div class="grid two mt2">
		<div><b>💵 Cash</b><Scoreboard scores={v.cash} label="$" compact highlight={room.me} /></div>
		{#if v.totals}<div><b>🏆 Net worth</b><Scoreboard scores={v.totals} label="$" compact highlight={room.me} /></div>{/if}
	</div>
	{#if Object.keys(v.won).length}<details class="mt"><summary class="muted">🧳 Collections</summary>{#each Object.entries(v.won) as [id, items]}<div class="small"><b>{nameOf(id)}</b>: {items.map((x) => `${x.name} ($${x.paid})`).join(', ')}</div>{/each}</details>{/if}
	<HostBar />
	<Err />
</div>

<style>
	.lot { max-width: 560px; margin: 1rem auto; }
	.emoji { font-size: 4.5rem; }
	.lot h1 { margin: 0.2rem 0; }
	.bids { justify-content: center; }
	.good { color: var(--good); }
	.bad { color: var(--bad); }
</style>
