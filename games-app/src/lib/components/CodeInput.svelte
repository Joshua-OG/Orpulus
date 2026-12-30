<script>
	// A 4-letter room code shown as four tiles. One real <input> sits on top (so paste,
	// autofill and screen readers all just work); the tiles mirror what's typed.
	let { value = $bindable(''), id = 'code', autofocus = false, big = false, oncomplete } = $props();
	let focused = $state(false);
	let el;
	const chars = $derived(value.padEnd(4, ' ').slice(0, 4).split(''));
	function clean(e) {
		const v = e.currentTarget.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
		e.currentTarget.value = v;
		const was = value.length;
		value = v;
		if (v.length === 4 && was < 4) oncomplete?.(v);
	}
	$effect(() => {
		if (autofocus) el?.focus();
	});
</script>

<div class="tiles" class:big class:focused class:full={value.length === 4}>
	{#each chars as ch, i}
		<span class="tile" data-ph={'ABCD'[i]} class:filled={ch !== ' '} class:cur={focused && i === Math.min(value.length, 3)}>{ch.trim()}</span>
	{/each}
	<input
		bind:this={el}
		{id}
		{value}
		oninput={clean}
		onfocus={() => (focused = true)}
		onblur={() => (focused = false)}
		maxlength="4"
		autocomplete="off"
		autocapitalize="characters"
		spellcheck="false"
		inputmode="text"
		aria-label="Room code"
		placeholder="ABCD"
	/>
</div>

<style>
	.tiles { position: relative; display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.5rem; }
	.tile {
		display: grid;
		place-items: center;
		aspect-ratio: 1 / 1.1;
		max-height: 84px;
		border-radius: 16px;
		background: rgba(0, 0, 0, 0.3);
		border: 2px solid var(--border);
		font-family: var(--display);
		font-weight: 700;
		font-size: 2.1rem;
		transition: border-color 0.2s, transform 0.25s var(--spring), background 0.2s;
	}
	.big .tile { font-size: 2.6rem; max-height: 96px; }
	.tile.filled { border-color: rgba(167, 139, 250, 0.6); background: rgba(167, 139, 250, 0.12); animation: pop 0.3s var(--spring); }
	.tile.cur { border-color: var(--accent-3); box-shadow: 0 0 0 3px rgba(34, 211, 238, 0.2); }
	.tile.cur:not(.filled)::after { content: ''; width: 2px; height: 1.4em; background: var(--accent-3); animation: blink 1s steps(1) infinite; }
	.tile:not(.filled):not(.cur)::before { content: attr(data-ph); opacity: 0.16; }
	.full .tile { border-color: var(--good); background: rgba(52, 211, 153, 0.12); }
	@keyframes blink { 50% { opacity: 0; } }
	/* The real input covers the tiles but is invisible; taps anywhere focus it. */
	input {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		opacity: 0;
		font-size: 16px; /* stops iOS zooming in */
		caret-color: transparent;
		cursor: text;
		border: 0;
	}
</style>
