<script>
	import { onDestroy } from 'svelte';
	import { shuffle } from './_store.js';
	import { reportPlay } from '#lib/client/api.js';
	let { game } = $props();

	const LISTS = {
		'indoor-kids': ['Something red', 'A spoon', 'A sock without its pair', 'Something soft', 'A book with an animal on the cover', 'Something that makes noise', 'A toy car', 'Something round', 'A photo of a family member', 'Something smaller than your thumb', 'A blanket', 'Something that smells nice', 'A hat', 'Something with stripes', 'A leaf or plant'],
		'indoor-adults': ['Something older than you', 'A gadget nobody uses', 'Something with a typo', 'The weirdest mug in the house', 'Something from another country', 'A recipe card or cookbook', 'A key whose lock is a mystery', 'Something that sparks joy', 'The oldest photo you can find', 'Something shaped like a letter', 'A board game piece out of its box', 'The most colourful object', 'Something handmade', 'A coin from another year', 'Something that makes you laugh'],
		'outdoor-kids': ['A yellow flower', 'A feather', 'A smooth stone', 'Something that flies', 'A leaf bigger than your hand', 'A pinecone or acorn', 'A bug (just a photo!)', 'A cloud shaped like an animal', 'Something blue', 'A stick shaped like a letter', 'A puddle', 'Something that\'s been chewed', 'A bird', 'A dog', 'Moss'],
		'outdoor-adults': ['A street sign with a number', 'Someone walking a dog', 'Graffiti or street art', 'A red door', 'Something that\'s for sale', 'A reflection in a window', 'The tallest tree nearby', 'A bike', 'Something with a clock', 'A hand-written sign', 'A heart shape in nature', 'A bench with a plaque', 'Something vintage', 'A bird on a wire', 'A group selfie with a landmark']
	};
	let where = $state('indoor');
	let who = $state('kids');
	let count = $state(10);
	let timed = $state(true);
	let minutes = $state(15);
	let items = $state([]); // {text, photo, done}
	let left = $state(0);
	let running = $state(false);
	let over = $state(false);
	let timer;
	onDestroy(() => clearInterval(timer));
	function start() {
		items = shuffle(LISTS[`${where}-${who}`]).slice(0, count).map((text) => ({ text, photo: null, done: false }));
		over = false; running = true; left = minutes * 60;
		clearInterval(timer);
		if (timed) timer = setInterval(() => { left--; if (left <= 0) end(); }, 1000);
	}
	function end() { clearInterval(timer); running = false; over = true; reportPlay(game.id, items.filter((i) => i.done).length); }
	function snap(it, e) {
		const f = e.currentTarget.files?.[0];
		if (!f) return;
		const img = new Image();
		img.onload = () => {
			const c = document.createElement('canvas');
			const s = 360 / Math.max(img.width, img.height);
			c.width = img.width * s; c.height = img.height * s;
			c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
			it.photo = c.toDataURL('image/jpeg', 0.7);
			it.done = true;
			navigator.vibrate?.(40);
			if (items.every((x) => x.done)) end();
		};
		img.src = URL.createObjectURL(f);
	}
	const found = $derived(items.filter((i) => i.done).length);
	const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
</script>

<div class="narrow">
	{#if !running && !over}
		<div class="panel stack">
			<h2>🔍 Scavenger hunt</h2>
			<div class="row"><button class="chip" class:active={where === 'indoor'} onclick={() => (where = 'indoor')}>🏠 Indoor</button><button class="chip" class:active={where === 'outdoor'} onclick={() => (where = 'outdoor')}>🌳 Outdoor</button></div>
			<div class="row"><button class="chip" class:active={who === 'kids'} onclick={() => (who = 'kids')}>🧒 Kids</button><button class="chip" class:active={who === 'adults'} onclick={() => (who = 'adults')}>🧑 Teens & adults</button></div>
			<div class="row"><span class="small">Items</span>{#each [5, 10, 15] as n}<button class="chip" class:active={count === n} onclick={() => (count = n)}>{n}</button>{/each}</div>
			<label class="inline"><input type="checkbox" bind:checked={timed} /> Race the clock</label>
			{#if timed}<div class="row"><span class="small">Minutes</span>{#each [5, 10, 15, 30] as m}<button class="chip" class:active={minutes === m} onclick={() => (minutes = m)}>{m}</button>{/each}</div>{/if}
			<button class="btn primary large" onclick={start}>🏁 Go!</button>
			<p class="tiny dim">Photos stay on this device — nothing is uploaded.</p>
		</div>
	{:else}
		<div class="row between sticky">
			<span class="chip">✅ {found}/{items.length}</span>
			{#if timed && running}<span class="chip" class:warn={left < 60}>⏱️ {fmt(left)}</span>{/if}
			{#if running}<button class="btn small" onclick={end}>🏁 Finish</button>{/if}
		</div>
		{#if over}<div class="panel center pop mt"><h2>{found === items.length ? '🏆 Found everything!' : `🎉 You found ${found} of ${items.length}!`}</h2><button class="btn primary" onclick={() => (over = false)}>New hunt</button></div>{/if}
		<div class="list mt">
			{#each items as it}
				<label class="item panel" class:done={it.done}>
					{#if it.photo}<img src={it.photo} alt={it.text} />{:else}<span class="cam">📷</span>{/if}
					<span class="grow">{it.text}</span>
					{#if running}<input type="file" accept="image/*" capture="environment" onchange={(e) => snap(it, e)} hidden />{/if}
					{#if running && !it.done}<button class="btn small ghost" onclick={(e) => { e.preventDefault(); it.done = true; }}>✓</button>{/if}
				</label>
			{/each}
		</div>
	{/if}
</div>

<style>
	.sticky { position: sticky; top: 0.5rem; z-index: 5; }
	.warn { border-color: #ef4444; color: #fca5a5; }
	.list { display: grid; gap: 0.5rem; }
	.item { display: flex; gap: 0.8rem; align-items: center; padding: 0.5rem 0.8rem; cursor: pointer; }
	.item.done { border-color: #16a34a; }
	.item img { width: 56px; height: 56px; object-fit: cover; border-radius: 8px; }
	.cam { width: 56px; height: 56px; display: grid; place-items: center; font-size: 1.6rem; background: var(--panel-2); border-radius: 8px; }
	.grow { flex: 1; }
</style>
