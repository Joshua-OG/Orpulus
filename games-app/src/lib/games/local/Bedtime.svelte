<script>
	import { onDestroy } from 'svelte';
	import { aiChat } from '#lib/client/api.js';
	let { user, aiEnabled } = $props();

	const COMPANIONS = ['🐉 a tiny friendly dragon', '🦄 a sparkly unicorn', '🐻 a sleepy bear', '🤖 a helpful robot', '🦊 a clever fox', '🐢 a wise old turtle'];
	const PLACES = ['🏰 a cloud castle', '🌊 an underwater kingdom', '🌲 an enchanted forest', '🚀 the moon', '🍭 a candy village', '🏝️ a secret island'];
	const CHAPTERS = [
		{ q: 'On the way, they found…', opts: [['a glowing map', 'a map that glowed softly and hummed a lullaby'], ['a lost baby owl', 'a fluffy baby owl who had lost its way home'], ['a door in a tree', 'a tiny round door at the bottom of a very old tree']] },
		{ q: 'Then they had to…', opts: [['cross a bouncy bridge', 'bounce across a wobbly bridge made of marshmallows'], ['solve a riddle', 'answer a riddle from a giggling stone statue'], ['help a grumpy troll', 'cheer up a grumpy troll who just needed a hug']] },
		{ q: 'At the very end, they discovered…', opts: [['a field of stars', 'a meadow where the stars come down to sleep'], ['a party for them', 'a surprise party with every friend they had ever made'], ['a cosy treehouse', 'a treehouse with the softest pillows in the whole world']] }
	];
	let name = $state('');
	let comp = $state(COMPANIONS[0]);
	let place = $state(PLACES[0]);
	let picks = $state([]);
	let story = $state('');
	let mode = $state('setup'); // setup | choose | story
	let busy = $state(false);
	let speaking = $state(false);
	let dark = $state(true);
	onDestroy(() => speechSynthesis?.cancel());

	const clean = (s) => s.replace(/^\S+\s/, '');
	function build() {
		const n = name.trim() || 'Little One';
		const c = clean(comp), p = clean(place);
		const [a, b, d] = picks.map((k, i) => CHAPTERS[i].opts[k][1]);
		story = `# ${n} and the Journey to ${p.replace(/^(a|an|the)\s/, '').replace(/^./, (x) => x.toUpperCase())}

Once upon a time, when the sky was turning the colour of peaches, ${n} heard a gentle tapping at the window. It was ${c}, with the friendliest smile you have ever seen.

"Would you like an adventure before bed?" it whispered. ${n} nodded, pulled on cosy slippers, and off they went to ${p}.

Along the path, the two friends found ${a}. "How wonderful," said ${n}, and they decided to take it with them.

Soon they had to ${b}. ${n} took a deep breath, held their friend's paw, and together they did it — laughing all the way.

At last, as the moon rose high and round, they discovered ${d}. Everything was quiet and calm and safe. ${n} yawned a big, happy yawn.

${c.replace(/^(a|an)\s/, 'The ').replace(/^./, (x) => x.toUpperCase())} tucked a blanket around ${n} and hummed a soft song. The stars twinkled, the breeze whispered "goodnight", and ${n}'s eyes grew heavy… and heavier… until they were fast asleep, dreaming of tomorrow's adventure.

Sweet dreams, ${n}. 🌙`;
		mode = 'story';
	}
	function choose(k) { picks = [...picks, k]; if (picks.length === CHAPTERS.length) build(); }
	async function aiStory() {
		busy = true; story = ''; mode = 'story';
		try {
			await aiChat({ mode: 'bedtime', messages: [{ role: 'user', content: `Write tonight's bedtime story. The child's name is ${name.trim() || 'Little One'}. Companion: ${clean(comp)}. Place: ${clean(place)}.` }], onText: (_, f) => (story = f) });
		} catch (e) { story = '⚠️ ' + e.message; }
		busy = false;
	}
	function read() {
		if (speaking) { speechSynthesis.cancel(); speaking = false; return; }
		const u = new SpeechSynthesisUtterance(story.replace(/^#\s*/gm, '').replace(/[🌙]/g, ''));
		u.rate = 0.85; u.pitch = 1.05;
		u.onend = () => (speaking = false);
		speechSynthesis.speak(u); speaking = true;
	}
	const title = $derived(story.match(/^#\s*(.+)$/m)?.[1] ?? '');
	const body = $derived(story.replace(/^#\s*.+$/m, '').trim());
</script>

<div class="narrow" class:night={dark}>
	{#if mode === 'setup'}
		<div class="panel stack">
			<h2>🌙 Tonight's adventure</h2>
			<div><label for="bn">Hero's name</label><input id="bn" bind:value={name} placeholder="Your child's name" maxlength="20" /></div>
			<div class="label">Companion</div>
			<div class="row">{#each COMPANIONS as c}<button class="chip" class:active={comp === c} onclick={() => (comp = c)}>{c}</button>{/each}</div>
			<div class="label">Place</div>
			<div class="row">{#each PLACES as p}<button class="chip" class:active={place === p} onclick={() => (place = p)}>{p}</button>{/each}</div>
			<button class="btn primary large" onclick={() => { picks = []; mode = 'choose'; }}>📖 Build the story together</button>
			{#if aiEnabled && user}<button class="btn large" onclick={aiStory}>✨ Ask Claude for a brand-new story</button>{/if}
		</div>
	{:else if mode === 'choose'}
		{@const ch = CHAPTERS[picks.length]}
		<div class="panel pad-lg center pop">
			<div class="small muted">Part {picks.length + 1} of {CHAPTERS.length}</div>
			<h2>{ch.q}</h2>
			<div class="stack">{#each ch.opts as [label], k}<button class="choice-btn big" onclick={() => choose(k)}>{label}</button>{/each}</div>
		</div>
	{:else}
		<article class="book panel pad-lg">
			{#if title}<h1>{title}</h1>{/if}
			{#each body.split(/\n+/).filter(Boolean) as para}<p>{para}</p>{/each}
			{#if busy}<p class="pulse dim">✨ Writing…</p>{/if}
		</article>
		<div class="row mt" style="justify-content:center">
			{#if typeof speechSynthesis !== 'undefined' && !busy}<button class="btn primary" onclick={read}>{speaking ? '⏹ Stop reading' : '🔊 Read aloud'}</button>{/if}
			<button class="btn" onclick={() => (dark = !dark)}>{dark ? '☀️' : '🌙'} {dark ? 'Light' : 'Night'} mode</button>
			<button class="btn ghost" onclick={() => { speechSynthesis?.cancel(); mode = 'setup'; }}>New story</button>
		</div>
	{/if}
</div>

<style>
	.book { font-family: Georgia, serif; font-size: 1.2rem; line-height: 1.8; }
	.book h1 { font-weight: 500; text-align: center; color: #fde68a; }
	.night .book { background: #0b1026; border-color: #312e81; color: #e0e7ff; }
</style>
