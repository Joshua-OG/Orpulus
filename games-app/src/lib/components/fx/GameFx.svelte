<script>
	// Scoring moments: when your score goes up you get a small burst of the game's own emoji and a
	// floating "+N". On the TV it fires for anyone, with their name.
	import { room } from '#lib/client/room.svelte.js';
	import { scoresOf } from '#lib/client/turn.js';
	import { confetti } from '#lib/client/fx.js';
	import { effects } from '#lib/client/effects.svelte.js';

	let { tv = false } = $props();

	let prev = null;
	let floats = $state([]);
	let n = 0;

	$effect(() => {
		const d = room.data;
		const playing = d?.status === 'playing' && !d.results;
		const s = playing ? scoresOf(d.view) : null;
		if (!s) return void (prev = null);
		const old = prev;
		prev = { ...s };
		if (!old || !effects.on) return;
		const gains = Object.entries(s)
			.filter(([id, v]) => typeof v === 'number' && typeof old[id] === 'number' && v > old[id])
			.filter(([id]) => tv || room.seats.includes(id));
		gains.forEach(([id, v], i) => {
			const p = d.players.find((x) => x.id === id);
			const x = tv ? 0.2 + (0.6 * (i + 1)) / (gains.length + 1) : 0.5;
			const f = { id: ++n, x, gain: v - old[id], who: tv ? p?.name ?? '' : '' };
			floats = [...floats, f];
			setTimeout(() => (floats = floats.filter((o) => o.id !== f.id)), 1600);
			confetti({ power: tv ? 0.45 : 0.3, x, y: 0.6 });
		});
	});
</script>

<div class="fxlayer" aria-hidden="true">
	{#each floats as f (f.id)}
		<span class="plus" class:tv style="left:{f.x * 100}%">+{f.gain}{#if f.who}<small>{f.who}</small>{/if}</span>
	{/each}
</div>

<style>
	.fxlayer { position: fixed; inset: 0; pointer-events: none; z-index: 8000; }
	.plus { position: absolute; top: 58%; transform: translateX(-50%); font-weight: 900; font-size: 2.4rem; display: grid; justify-items: center;
		background: var(--grad, linear-gradient(90deg, #a78bfa, #f472b6)); -webkit-background-clip: text; background-clip: text; color: transparent;
		filter: drop-shadow(0 2px 10px rgba(0, 0, 0, 0.5)); animation: float 1.6s cubic-bezier(.2,.8,.3,1) both; }
	.plus small { font-size: 0.45em; color: #fff; -webkit-text-fill-color: #fff; }
	.plus.tv { font-size: 4.5rem; }
	@keyframes float { 0% { opacity: 0; transform: translate(-50%, 20px) scale(0.6); } 20% { opacity: 1; transform: translate(-50%, 0) scale(1.15); } 100% { opacity: 0; transform: translate(-50%, -120px) scale(1); } }
	@media (prefers-reduced-motion: reduce) { .plus { animation: none; opacity: 0; } }
</style>
