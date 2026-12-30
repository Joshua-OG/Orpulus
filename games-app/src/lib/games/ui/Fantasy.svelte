<script>
	import { room } from '#lib/client/room.svelte.js';
	import Waiting from './common/Waiting.svelte';
	import HostBar from './common/HostBar.svelte';
	import Err from './common/Err.svelte';
	import { act } from './common/act.svelte.js';

	let { tv = false } = $props();
	const v = $derived(room.view);
	let setting = $state(null);
	let mood = $state(null);
	let detail = $state(null);
	let wish = $state('');
</script>

<div class="fb">
	{#if v.phase === 'pick'}
		<h2 class="center">🌙 Build tonight's fantasy — secretly</h2>
		<p class="center muted small">Your partner picks too. The story blends both of your choices.</p>
		{#if v.mine}
			<p class="center big mt2">✨ Your picks are in.</p>
		{:else if !tv}
			{#each [['Where', 'setting', v.options.setting], ['The mood', 'mood', v.options.mood], ['One detail', 'detail', v.options.detail]] as [label, key, opts]}
				<h3>{label}</h3>
				<div class="opts">
					{#each opts as o}
						<button class="chip" class:active={(key === 'setting' ? setting : key === 'mood' ? mood : detail) === o} onclick={() => (key === 'setting' ? (setting = o) : key === 'mood' ? (mood = o) : (detail = o))}>{o}</button>
					{/each}
				</div>
			{/each}
			<h3>A whispered wish <span class="dim small">(optional, private until the story)</span></h3>
			<input bind:value={wish} maxlength="140" placeholder="Something you'd love to happen…" />
			<div class="center mt"><button class="btn primary large" disabled={!setting || !mood || !detail} onclick={() => act('pick', { setting, mood, detail, wish })}>Seal my choices 💌</button></div>
		{/if}
		<div class="mt"><Waiting done={v.picked} label="choosing" /></div>
	{:else}
		<div class="combo row">
			<span class="chip">📍 {v.combo.setting}</span><span class="chip">💫 {v.combo.mood}</span><span class="chip">✨ {v.combo.detail}</span>
		</div>
		<article class="story panel">
			{#if v.phase === 'writing' && !v.story}<p class="pulse muted center">Writing your story…</p>{/if}
			{#each (v.story || '').split(/\n+/) as para}<p>{para}</p>{/each}
			{#if v.phase === 'writing'}<span class="cursor">▍</span>{/if}
		</article>
		{#if v.offline}<p class="dim small center">{v.aiEnabled ? 'The storyteller was unavailable — here is a handcrafted version.' : 'Offline story (add an API key for AI-written stories).'}</p>{/if}
		{#if v.phase === 'story'}<div class="center mt"><button class="btn" onclick={() => act('again')}>🔄 Build another</button></div>{/if}
	{/if}
	<HostBar />
	<Err />
</div>

<style>
	.opts { display: flex; flex-wrap: wrap; gap: 0.4rem; }
	.combo { justify-content: center; flex-wrap: wrap; }
	.story { max-width: 680px; margin: 1rem auto; font-size: 1.12rem; line-height: 1.75; font-family: Georgia, 'Times New Roman', serif; }
	.cursor { animation: pulse 1s infinite; }
</style>
