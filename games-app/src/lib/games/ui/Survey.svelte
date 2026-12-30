<script>
	import { room } from '#lib/client/room.svelte.js';
	import Countdown from './common/Countdown.svelte';
	import Scoreboard from './common/Scoreboard.svelte';
	import Submit from './common/Submit.svelte';
	import HostBar from './common/HostBar.svelte';
	import Err from './common/Err.svelte';
	import { act, nameOf } from './common/act.svelte.js';

	let { tv = false } = $props();
	const v = $derived(room.view);
	const amPlayer = $derived(room.data.players.some((p) => p.id === room.me && !p.spectator));
	const left = $derived(v.maxGuesses - v.myGuesses.length);
	let text = $state('');
</script>

<div class="sv">
	<div class="row between"><span class="chip">📋 Survey {v.round + 1}/{v.rounds}</span>{#if v.phase === 'guess'}<Countdown deadline={v.deadline} total={v.secs} />{/if}</div>
	<h1 class="center q">{v.question}</h1>
	<div class="board">
		{#each v.board as b, i}
			<div class="slot" class:open={b.ans}>
				<span class="n">{i + 1}</span>
				{#if b.ans}<span class="a pop">{b.ans}</span><span class="p">{b.pts}</span>{:else}<span class="a dim">• • •</span>{/if}
				{#if b.by.length}<span class="by">{b.by.map((id) => room.player(id)?.avatar).join('')}</span>{/if}
			</div>
		{/each}
	</div>

	{#if v.phase === 'guess' && amPlayer}
		<div class="narrow mt">
			{#if left > 0}<Submit bind:value={text} placeholder="Your guess…" maxlength={40} button={`Guess (${left} left)`} onsubmit={async (t) => { await act('guess', { text: t }); text = ''; }} />{:else}<p class="center muted">All guesses used — wait for the others.</p>{/if}
			<div class="row mt">{#each v.myGuesses as g}<span class="chip" class:hit={g.idx >= 0}>{g.idx >= 0 ? '✅' : '❌'} {g.text}</span>{/each}</div>
		</div>
	{/if}
	{#if room.isHost}<div class="center mt"><button class="btn primary" onclick={() => act('next')}>{v.phase === 'guess' ? 'Reveal the board' : v.round + 1 >= v.rounds ? 'Final results' : 'Next survey →'}</button></div>{/if}
	<div class="mt2"><Scoreboard scores={v.scores} highlight={room.me} compact /></div>
	<HostBar />
	<Err />
</div>

<style>
	.q { font-size: clamp(1.4rem, 3.5vw, 2.3rem); }
	.board { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 0.5rem; max-width: 820px; margin: 0 auto; }
	.slot { display: flex; align-items: center; gap: 0.6rem; background: linear-gradient(#1e3a8a, #1e40af); border: 2px solid #60a5fa66; border-radius: 12px; padding: 0.7rem 0.9rem; min-height: 3.4rem; position: relative; }
	.slot.open { background: linear-gradient(#065f46, #047857); }
	.n { width: 1.8rem; height: 1.8rem; border-radius: 50%; background: #ffffff22; display: grid; place-items: center; font-weight: 800; }
	.a { flex: 1; font-weight: 800; text-transform: uppercase; }
	.p { font-weight: 900; font-size: 1.3rem; }
	.by { position: absolute; top: -0.5rem; right: 0.4rem; font-size: 0.85rem; }
	.chip.hit { border-color: var(--good); }
</style>
