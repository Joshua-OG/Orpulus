<script>
	import { room } from '#lib/client/room.svelte.js';
	import PlayerChip from './common/PlayerChip.svelte';
	import Countdown from './common/Countdown.svelte';
	import Waiting from './common/Waiting.svelte';
	import Submit from './common/Submit.svelte';
	import DrawCanvas from './common/DrawCanvas.svelte';
	import HostBar from './common/HostBar.svelte';
	import Err from './common/Err.svelte';
	import { act, nameOf } from './common/act.svelte.js';

	let { tv = false } = $props();
	const v = $derived(room.view);
	let text = $state('');
	// Reset only when the round really changes. The view object is replaced on every update
	// (e.g. another player submitting), so depending on it directly would wipe what you're typing.
	let stepSeen = -1;
	$effect(() => {
		if (v.step === stepSeen) return;
		stepSeen = v.step;
		text = '';
	});
	const STEP = { write: '✍️ Write a prompt', draw: '🎨 Draw it', describe: '🔍 Describe the drawing' };
</script>

<div class="tel">
	{#if v.phase !== 'reveal' && v.phase !== 'done'}
		<div class="row between"><span class="chip">Step {v.step + 1}/{v.steps} · {STEP[v.phase]}</span><Countdown deadline={v.deadline} total={v.secs} /></div>
		{#if tv}
			<div class="center mt2"><h2>{STEP[v.phase]}</h2><p class="muted">Everyone is working on their phones…</p></div>
		{:else if v.done}
			<p class="center big mt2">✅ Done! Waiting for everyone else…</p>
		{:else if v.phase === 'write'}
			<h2 class="center">Write something for the next person to draw</h2>
			<div class="narrow"><Submit bind:value={text} placeholder={`e.g. ${v.suggestion}`} maxlength={140} onsubmit={(t) => act('text', { text: t })} button="Pass it on" /></div>
		{:else if v.phase === 'draw'}
			<h2 class="center">Draw: <span class="gradient-text">“{v.prev?.text}”</span></h2>
			<div class="canvas"><DrawCanvas strokes={v.mine?.strokes ?? []} editable onstroke={(s) => act('stroke', { stroke: s })} onundo={() => act('undo')} onclear={() => act('clear')} /></div>
			<div class="center mt"><button class="btn primary" onclick={() => act('submitDrawing')}>Done drawing</button></div>
		{:else if v.phase === 'describe'}
			<h2 class="center">What is this?</h2>
			<div class="canvas"><DrawCanvas strokes={v.prev?.strokes ?? []} /></div>
			<div class="narrow mt"><Submit bind:value={text} placeholder="Describe the drawing…" maxlength={140} onsubmit={(t) => act('text', { text: t })} button="Pass it on" /></div>
		{/if}
		<div class="mt"><Waiting done={v.submitted} label="working" /></div>
	{:else}
		<div class="row between"><span class="chip">📜 Chain {v.reveal.chain + 1}/{v.chains}</span><span>Started by <PlayerChip id={v.reveal.starter} /></span></div>
		<div class="chain mt">
			{#each v.reveal.items as it, s}
				{@const key = `${v.reveal.chain}:${s}`}
				<div class="link pop">
					<div class="row between"><PlayerChip id={it.by} size="sm" extra={s === 0 ? ' wrote' : it.strokes ? ' drew' : ' guessed'} />
						<button class="btn small ghost" class:on={v.myHearts.includes(key)} onclick={() => act('heart', { chain: v.reveal.chain, step: s })}>❤️ {v.heartCount[key] || ''}</button></div>
					{#if it.strokes}<div class="canvas small"><DrawCanvas strokes={it.strokes} /></div>{:else}<h2>“{it.text}”</h2>{/if}
				</div>
			{/each}
		</div>
		{#if room.isHost && v.phase === 'reveal'}<div class="center mt"><button class="btn primary large" onclick={() => act('revealNext')}>Reveal next →</button></div>{:else if v.phase === 'reveal'}<p class="center muted">The host is revealing…</p>{/if}
	{/if}
	<HostBar />
	<Err />
</div>

<style>
	.canvas { max-width: 640px; margin: 0.5rem auto 0; }
	.canvas.small { max-width: 420px; }
	.chain { display: flex; flex-direction: column; gap: 0.8rem; max-width: 680px; margin-inline: auto; }
	.link { background: var(--panel); border-radius: 16px; padding: 0.8rem; }
	.link h2 { margin: 0.4rem 0; }
	.on { color: #f472b6; }
</style>
