<script>
	import { room } from '#lib/client/room.svelte.js';
	import PlayerChip from './common/PlayerChip.svelte';
	import Countdown from './common/Countdown.svelte';
	import Submit from './common/Submit.svelte';
	import HostBar from './common/HostBar.svelte';
	import Err from './common/Err.svelte';
	import { act, nameOf } from './common/act.svelte.js';

	let { tv = false } = $props();
	const v = $derived(room.view);
	const mine = $derived(v.writer === room.me && !tv);
	let text = $state('');
	function speak() {
		try {
			speechSynthesis.cancel();
			speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance([v.title, ...v.lines.map((l) => l.text), v.finale].filter(Boolean).join(' ')), { rate: 0.95 }));
		} catch {}
	}
</script>

<div class="sc">
	<div class="row between"><span class="chip">📜 Line {Math.min(v.count + 1, v.total)}/{v.total}</span>{#if v.phase === 'write'}<Countdown deadline={v.deadline} total={v.secs} />{/if}</div>
	{#if v.title}<h1 class="center gradient-text">{v.title}</h1>{/if}
	<article class="story panel">
		{#each v.lines as l, i}
			<span class="line" title={l.by ? nameOf(l.by) : 'Starter'} style={l.by ? `border-bottom: 2px solid ${room.player(l.by)?.color ?? '#888'}55` : ''}>
				{l.text}
				{#if v.phase === 'end' && l.by}<button class="heart" class:on={v.myHearts.includes(i)} onclick={() => act('heart', { index: i })}>❤️{v.hearts[i] || ''}</button>{/if}
			</span>{' '}
		{/each}
		{#if v.finale}<p class="finale">{v.finale}</p>{/if}
	</article>

	{#if v.phase === 'write'}
		{#if mine}
			<div class="narrow"><Submit bind:value={text} placeholder="Add the next line…" maxlength={240} multiline onsubmit={async (t) => { await act('line', { text: t }); text = ''; }} button="Add" /></div>
			<div class="center"><button class="btn small ghost" onclick={() => act('pass')}>Pass</button></div>
		{:else}<p class="center muted"><PlayerChip id={v.writer} /> is writing the next line… ✍️</p>{/if}
		{#if room.isHost}<div class="center mt"><button class="btn small ghost" onclick={() => act('finish')}>📕 Finish the story now</button></div>{/if}
	{:else if v.phase === 'finale'}
		<p class="center pulse">✨ The storyteller is writing the ending…</p>
	{:else}
		<div class="center row" style="justify-content:center"><button class="btn" onclick={speak}>🔊 Read it aloud</button>{#if room.isHost}<button class="btn primary" onclick={() => act('end')}>Finish & vote results</button>{/if}</div>
		<p class="center muted small">Tap ❤️ on your favorite lines!</p>
	{/if}
	<HostBar />
	<Err />
</div>

<style>
	.story { max-width: 720px; margin: 1rem auto; font-size: 1.15rem; line-height: 1.8; font-family: Georgia, serif; }
	.line { padding-bottom: 1px; }
	.heart { background: none; border: none; cursor: pointer; font-size: 0.8rem; opacity: 0.5; }
	.heart.on { opacity: 1; }
	.finale { margin-top: 1rem; font-style: italic; }
</style>
