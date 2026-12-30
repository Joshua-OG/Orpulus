<script>
	// A die face (1-6) with a roll animation keyed on `rollKey`. Or a text face via `label`.
	let { value = 1, label = '', rollKey = 0, size = 'md', color = '#fafafa' } = $props();
	const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
	let shown = $state(1);
	let rolling = $state(false);
	let lastKey = -1;
	$effect(() => {
		const v = value;
		if (rollKey === lastKey) { shown = v; return; }
		const first = lastKey === -1;
		lastKey = rollKey;
		if (first) { shown = v; return; }
		rolling = true;
		let n = 0;
		const t = setInterval(() => {
			shown = 1 + Math.floor(Math.random() * 6);
			if (++n > 9) { clearInterval(t); shown = v; rolling = false; }
		}, 80);
		return () => clearInterval(t);
	});
</script>

<div class="die {size}" class:rolling style="background:{color}">
	{#if label}
		<span class="lbl">{rolling ? '…' : label}</span>
	{:else}
		{#each Array(9) as _, i}<span class="pip" class:on={PIPS[shown]?.includes(i)}></span>{/each}
	{/if}
</div>

<style>
	.die { width: 4.5rem; height: 4.5rem; border-radius: 16%; display: grid; grid-template-columns: repeat(3, 1fr); grid-template-rows: repeat(3, 1fr); padding: 12%; gap: 4%; box-shadow: inset 0 -4px 0 #0002, 0 6px 18px #0006; color: #111; }
	.die.lg { width: 6.5rem; height: 6.5rem; }
	.die.sm { width: 2.6rem; height: 2.6rem; }
	.die.rolling { animation: wob 0.25s infinite; }
	.pip { border-radius: 50%; }
	.pip.on { background: #111; }
	.lbl { grid-column: 1 / -1; grid-row: 1 / -1; display: flex; align-items: center; justify-content: center; text-align: center; font-weight: 800; font-size: 0.9rem; line-height: 1.1; }
	.lg .lbl { font-size: 1.1rem; }
	@keyframes wob { 0% { transform: rotate(-12deg) scale(1.05); } 50% { transform: rotate(12deg) scale(0.95); } 100% { transform: rotate(-12deg) scale(1.05); } }
</style>
