<script>
	import { room } from '#lib/client/room.svelte.js';
	import { confetti } from '#lib/client/fx.js';
	import { fly, scale } from 'svelte/transition';
	import { backOut } from 'svelte/easing';
	import PlayerChip from './common/PlayerChip.svelte';
	import Countdown from './common/Countdown.svelte';
	import Waiting from './common/Waiting.svelte';
	import Scoreboard from './common/Scoreboard.svelte';
	import Submit from './common/Submit.svelte';
	import HostBar from './common/HostBar.svelte';
	import Err from './common/Err.svelte';
	import { act, nameOf } from './common/act.svelte.js';

	let { tv = false } = $props();
	const v = $derived(room.view);
	const me = $derived(room.me);
	const inGame = $derived(v.order.includes(me));
	const here = $derived(v.order.filter((id) => room.player(id)));
	const PHASE = { reveal: 'Peek at your card', clue: 'Clues', discuss: 'Discuss', vote: 'Vote', guess: 'Last chance', result: 'Reveal', over: 'Game over' };

	// The card starts face-down every round (and whenever the device changes hands).
	let flipped = $state(false);
	let cardFor = '';
	$effect(() => {
		const key = `${v.round}|${me}`;
		if (key !== cardFor) {
			cardFor = key;
			flipped = false;
		}
	});

	let typed = $state('');
	let celebrated = -1;
	$effect(() => {
		if (v.phase !== 'result' || !v.outcome || celebrated === v.round) return;
		celebrated = v.round;
		const imp = v.outcome.imposters.includes(me);
		const won = v.outcome.winner === 'crew' ? !imp : imp;
		if (tv || won) confetti({ power: tv ? 1 : 0.8 });
	});
	const winLine = $derived(
		!v.outcome ? '' : v.outcome.winner === 'crew' ? '🎉 The crew caught the imposter!' : v.outcome.winner === 'stolen' ? '🦊 Caught — but the imposter stole it!' : '🫣 The imposter got away with it!'
	);
</script>

<div class="imp" class:tv>
	<div class="row between top">
		<span class="chip">Round {v.round}/{v.totalRounds} · {PHASE[v.phase]}</span>
		{#if v.category}<span class="chip cat">{v.category.emoji} {v.category.name}</span>{/if}
		{#if v.deadline}<Countdown deadline={v.deadline} total={v.secs} size={tv ? 'lg' : 'md'} />{/if}
	</div>

	<!-- Secret card: phones only, face-down until tapped -->
	{#if !tv && inGame && !['result', 'over'].includes(v.phase)}
		<button class="card3d" class:flipped onclick={() => (flipped = !flipped)} aria-label={flipped ? 'Hide your card' : 'Show your card'}>
			<div class="face front">
				<div class="q">🫣</div>
				<b>Tap to see your card</b>
				<span class="small muted">Keep it hidden from everyone else</span>
			</div>
			<div class="face back" class:imposter={v.amImposter}>
				{#if v.amImposter}
					<div class="small">You are the</div>
					<div class="word">IMPOSTER</div>
					<div class="small">{v.category ? `The category is ${v.category.emoji} ${v.category.name}. Blend in!` : 'No hints this time. Listen closely and blend in!'}</div>
					{#if v.partners.length}<div class="small mt">Your fellow imposter: <b>{v.partners.map(nameOf).join(', ')}</b></div>{/if}
				{:else}
					<div class="small">The secret word is</div>
					<div class="word">{v.myWord}</div>
					<div class="small">{v.imposterCount > 1 ? `${v.imposterCount} imposters` : 'One imposter'} doesn't know it. Don't make it easy!</div>
				{/if}
				<span class="tiny dim mt">Tap to hide</span>
			</div>
		</button>
	{/if}

	{#if v.phase === 'reveal'}
		<div class="center stack mt">
			{#if tv}<h1 class="huge">🤫 Check your phones</h1><p class="big muted">Everyone peeks at their secret card. One of you is the imposter…</p>{/if}
			{#if inGame && !tv}
				{#if v.ready.includes(me)}<p class="muted">✅ Ready, waiting for the others…</p>
				{:else}<button class="btn primary large" disabled={!flipped && !v.ready.includes(me)} onclick={() => { flipped = false; act('ready'); }}>{flipped ? "Got it, I'm ready" : 'Look at your card first'}</button>{/if}
			{/if}
			<Waiting done={v.ready} among={here} label="Still looking" />
		</div>
	{:else if v.phase === 'clue'}
		<div class="spot center mt" in:fly={{ y: 16, duration: 300 }}>
			{#key v.speaker}
				<div class="speaker" in:scale={{ start: 0.6, duration: 450, easing: backOut }}>
					<PlayerChip id={v.speaker} size="lg" />
				</div>
			{/key}
			<div class="muted">{v.speaker === me ? "🎤 It's your turn!" : '🎤 is giving a clue'} · clue {v.clueRound} of {v.clueRounds}</div>
			{#if v.speaker === me && !tv}
				{#if v.mode === 'type'}
					<div class="narrow mt"><Submit bind:value={typed} placeholder="One word that fits…" maxlength={40} button="Give clue" onsubmit={async (t) => { const r = await act('clue', { text: t }); if (r?.ok) typed = ''; }} /></div>
				{:else}
					<p class="big">Say your clue out loud, then tap:</p>
					<div class="row center">
						<button class="btn primary large" onclick={() => act('clue', {})}>✅ Done</button>
						<details class="opt"><summary class="small muted">or type it for the TV</summary><Submit bind:value={typed} placeholder="(optional)" maxlength={40} button="Send" autofocus={false} onsubmit={async (t) => { const r = await act('clue', { text: t }); if (r?.ok) typed = ''; }} /></details>
					</div>
				{/if}
			{/if}
		</div>
	{:else if v.phase === 'discuss'}
		<div class="center mt">
			<h2 class="{tv ? 'huge' : ''}">🗣️ Who's faking it?</h2>
			<p class="muted">Argue it out. Voting starts when the timer ends, or as soon as someone votes.</p>
		</div>
	{:else if v.phase === 'guess'}
		<div class="center mt stack" in:scale={{ start: 0.8, duration: 450, easing: backOut }}>
			<h2>🚨 Caught! <PlayerChip id={v.accused} size={tv ? 'lg' : 'md'} /></h2>
			{#if v.accused === me && !tv}
				<p class="big">One chance to steal the win: what's the secret word?</p>
				<div class="narrow"><Submit placeholder="The word is…" maxlength={40} button="Guess" onsubmit={(t) => act('guess', { text: t })} /></div>
			{:else}
				<p class="big muted">…but if they guess the secret word, they steal the round!</p>
			{/if}
		</div>
	{:else if v.phase === 'result' && v.outcome}
		<div class="result center mt" in:scale={{ start: 0.85, duration: 500, easing: backOut }}>
			<div class="muted">The {v.outcome.imposters.length > 1 ? 'imposters were' : 'imposter was'}</div>
			<div class="reveal">{#each v.outcome.imposters as id, i}<span class="who" style="--k:{i}"><PlayerChip {id} size="lg" /></span>{/each}</div>
			<div class="muted mt">The word was</div>
			<div class="theword">{v.outcome.word}</div>
			<h2 class="mt">{winLine}</h2>
			<p class="muted">{v.outcome.why}</p>
		</div>
	{/if}

	<!-- Votes: during discussion and vote phases -->
	{#if (v.phase === 'discuss' || v.phase === 'vote') && !tv && inGame}
		<h3 class="center mt">{v.myVote ? 'Your vote (tap to change)' : 'Vote for the imposter'}</h3>
		<div class="votes stagger">
			{#each here.filter((id) => id !== me) as id (id)}
				<button class="choice-btn" class:picked={v.myVote === id} onclick={() => act('vote', { target: id })}><PlayerChip {id} /></button>
			{/each}
		</div>
	{/if}
	{#if v.phase === 'vote'}<Waiting done={v.voted} among={here} label="Still voting" />{/if}

	<!-- Clue board: everyone's clues so far (and votes after the reveal) -->
	{#if v.phase !== 'reveal'}
		<div class="board mt">
			{#each v.order as id (id)}
				{@const votes = v.outcome ? Object.values(v.outcome.votes).filter((t) => t === id).length : 0}
				<div class="line" class:speaking={v.speaker === id} class:imp={v.outcome?.imposters.includes(id)} class:gone={!room.player(id)}>
					<PlayerChip {id} size={tv ? 'md' : 'sm'} />
					<span class="spacer"></span>
					{#each v.clues[id] ?? [] as c, i (i)}<span class="chip clue" in:scale={{ start: 0.5, duration: 350, easing: backOut }}>{c}</span>{/each}
					{#if v.outcome}<span class="badge" title="votes">🗳️ {votes}</span>{#if v.outcome.gained[id]}<span class="badge good">+{v.outcome.gained[id]}</span>{/if}{/if}
				</div>
			{/each}
		</div>
	{/if}

	{#if room.isHost && !tv}
		<div class="row center mt">
			{#if v.phase === 'result'}
				<button class="btn primary large" onclick={() => act('next')}>{v.round >= v.totalRounds ? '🏁 Final scores' : '▶ Next round'}</button>
			{:else if ['reveal', 'clue', 'discuss', 'vote'].includes(v.phase)}
				<button class="btn small ghost" onclick={() => act('skip')}>⏭ {v.phase === 'reveal' ? 'Start clues' : v.phase === 'clue' ? 'Skip this player' : v.phase === 'discuss' ? 'Vote now' : 'Close voting'}</button>
			{/if}
		</div>
	{/if}

	<div class="mt2"><Scoreboard scores={Object.fromEntries(Object.entries(v.scores).filter(([id]) => room.player(id)))} highlight={me} compact={!tv} /></div>
	<HostBar />
	<Err />
</div>

<style>
	.top { gap: 0.5rem; }
	.cat { background: rgba(167, 139, 250, 0.18); }
	/* Flip card */
	.card3d { display: block; position: relative; width: min(100%, 420px); height: 220px; margin: 1rem auto 0; perspective: 1000px; background: none; border: none; padding: 0; cursor: pointer; color: var(--text); font: inherit; }
	.face { position: absolute; inset: 0; border-radius: 22px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.25rem; padding: 1rem; backface-visibility: hidden; -webkit-backface-visibility: hidden; transition: transform 0.6s var(--spring); border: 1px solid rgba(255, 255, 255, 0.16); box-shadow: var(--shadow); text-align: center; }
	.front { background: repeating-linear-gradient(45deg, rgba(167, 139, 250, 0.2) 0 12px, rgba(244, 114, 182, 0.14) 12px 24px), var(--bg-2); }
	.front .q { font-size: 3rem; animation: float 3s ease-in-out infinite; }
	.back { transform: rotateY(180deg); background: linear-gradient(160deg, rgba(52, 211, 153, 0.3), rgba(34, 211, 238, 0.15)), var(--bg-2); }
	.back.imposter { background: linear-gradient(160deg, rgba(248, 113, 113, 0.45), rgba(244, 114, 182, 0.2)), var(--bg-2); }
	.flipped .front { transform: rotateY(-180deg); }
	.flipped .back { transform: rotateY(0deg); }
	.word { font-family: var(--display); font-size: clamp(2rem, 9vw, 3rem); font-weight: 700; line-height: 1.1; }
	.back.imposter .word { letter-spacing: 0.08em; color: #fecaca; text-shadow: 0 0 24px rgba(248, 113, 113, 0.7); }
	/* Spotlight on the speaker */
	.spot { padding: 1rem; }
	.speaker { display: inline-block; padding: 0.7rem 1.2rem; border-radius: 999px; background: var(--panel-2); box-shadow: 0 0 0 3px var(--accent), 0 0 40px -6px var(--accent); animation: glow-pulse 1.8s ease-out infinite; margin-bottom: 0.4rem; }
	.opt { margin-top: 0.4rem; }
	.votes { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 0.5rem; max-width: 720px; margin: 0 auto; }
	.board { display: grid; gap: 0.35rem; max-width: 760px; margin-inline: auto; }
	.line { display: flex; align-items: center; gap: 0.4rem; flex-wrap: wrap; padding: 0.4rem 0.6rem; border-radius: 12px; background: var(--panel); transition: background 0.3s, box-shadow 0.3s; }
	.line.speaking { box-shadow: 0 0 0 2px var(--accent); background: rgba(167, 139, 250, 0.15); }
	.line.imp { box-shadow: 0 0 0 2px var(--bad); background: rgba(248, 113, 113, 0.15); }
	.line.gone { opacity: 0.45; }
	.clue { cursor: default; }
	.badge.good { background: rgba(52, 211, 153, 0.2); color: #a7f3d0; }
	.result .reveal { display: flex; gap: 1rem; justify-content: center; flex-wrap: wrap; margin: 0.4rem 0; }
	.who { display: inline-block; animation: unmask 0.9s var(--spring) backwards; animation-delay: calc(0.3s + var(--k) * 0.3s); }
	@keyframes unmask { 0% { transform: scale(0) rotate(-200deg); opacity: 0; } 70% { transform: scale(1.2) rotate(10deg); } 100% { transform: none; opacity: 1; } }
	.theword { font-family: var(--display); font-size: clamp(2rem, 7vw, 3.4rem); font-weight: 700; background: var(--grad); background-size: 200% 200%; -webkit-background-clip: text; background-clip: text; color: transparent; animation: pop 0.6s var(--spring) 0.9s backwards, grad-shift 5s ease-in-out infinite; }
	/* TV: everything bigger, readable from the sofa */
	.tv { font-size: 1.25em; }
	.tv .board { max-width: 1100px; }
	.tv .line { padding: 0.6rem 1rem; }
	.tv .clue { font-size: 1.1rem; }
	.tv .theword { font-size: clamp(3rem, 8vw, 6rem); }
</style>
