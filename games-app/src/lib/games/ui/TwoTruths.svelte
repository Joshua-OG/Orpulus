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
	let items = $state(['', '', '']);
	let lie = $state(2);
	const ready = $derived(items.every((t) => t.trim()));
	const isSubject = $derived(v.subject === room.me);
</script>

<div class="tt">
	<div class="row between">
		<span class="chip">{v.phase === 'write' ? '✍️ Writing' : `Player ${v.index + 1}/${v.total}`}</span>
		<Countdown deadline={v.deadline} total={v.secs} />
	</div>

	{#if v.phase === 'write'}
		<h2 class="center">Write two truths and one lie about yourself</h2>
		{#if amPlayer && !v.mine}
			<div class="narrow stack">
				{#each items as _, i}
					<div class="row line">
						<input bind:value={items[i]} maxlength="160" placeholder={i === lie ? 'The lie (make it believable!)' : 'Something true'} />
						<button class="btn small" class:bad={lie === i} onclick={() => (lie = i)}>{lie === i ? '🤥 Lie' : '✅ True'}</button>
					</div>
				{/each}
				<button class="btn primary" disabled={!ready} onclick={() => act('submit', { items: items.map((t) => t.trim()), lie })}>Lock in</button>
				<p class="dim small">Tip: make your lie boring and your truths outrageous.</p>
			</div>
		{:else if v.mine}<p class="center">Locked in ✅</p>{/if}
		<div class="mt"><Waiting done={v.submitted} label="writing" /></div>
	{:else if v.phase === 'vote' || v.phase === 'reveal'}
		<div class="center"><PlayerChip id={v.subject} size="lg" /><p class="muted">{v.phase === 'vote' ? 'Which one is the lie?' : 'The lie was…'}</p></div>
		<div class="stack narrow">
			{#each v.shown as s, i}
				{@const isLie = v.reveal && v.reveal.lie === i}
				<button class="opt" class:picked={v.myVote === i} class:lie={isLie} class:truth={v.reveal && !isLie} disabled={v.phase !== 'vote' || isSubject || !amPlayer} onclick={() => act('vote', { choice: i })}>
					<span>{s}</span>
					{#if v.votes}<span class="row">{#each Object.entries(v.votes).filter(([, c]) => c === i) as [id]}<span class="badge">{nameOf(id)}</span>{/each}</span>{/if}
					{#if v.reveal}<b>{isLie ? '🤥 LIE' : '✅'}</b>{/if}
				</button>
			{/each}
		</div>
		{#if isSubject && v.phase === 'vote'}<p class="center muted">Poker face! 😐</p>{/if}
		{#if v.phase === 'vote'}<div class="mt"><Waiting done={v.voted} among={players.map((p) => p.id).filter((id) => id !== v.subject)} label="voting" /></div>{/if}
		{#if v.reveal}<p class="center big pop">{v.reveal.fooled.length ? `${nameOf(v.subject)} fooled ${v.reveal.fooled.length}!` : 'Nobody was fooled! 🕵️'}{#if v.sips} {v.reveal.fooled.length ? 'Fooled players sip 🍺' : `${nameOf(v.subject)} sips twice 🍺`}{/if}</p>{/if}
	{/if}

	{#if room.isHost && v.phase !== 'done'}<div class="center mt"><button class="btn small ghost" onclick={() => act('skip')}>⏭ Skip ahead</button></div>{/if}
	<div class="mt2"><Scoreboard scores={v.scores} highlight={room.me} compact /></div>
	{#if v.sips}<details class="mt"><summary class="muted">🍺 Sips</summary><Scoreboard scores={v.sips} label="🍺" compact lowWins /></details>{/if}
	<HostBar />
	<Err />
</div>

<style>
	.line input { flex: 1; }
	.opt { display: flex; justify-content: space-between; align-items: center; gap: 0.6rem; padding: 1rem; border-radius: 14px; background: var(--panel-2); border: 2px solid var(--border); color: var(--text); font-size: 1.1rem; text-align: left; cursor: pointer; }
	.opt.picked { border-color: var(--accent); }
	.opt.lie { border-color: var(--bad); background: #f8717122; }
	.opt.truth { opacity: 0.7; }
</style>
