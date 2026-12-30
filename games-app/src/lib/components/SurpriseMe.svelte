<script>
	import { BASE } from '#lib/base.js';
	// "Surprise me": flicks through the games that fit your group like a slot machine, slows down,
	// and lands on one.
	import { confetti, reducedMotion } from '#lib/client/fx.js';
	import { CATEGORIES } from '#lib/games/catalog.js';

	let { pool = [] } = $props();
	let current = $state.raw(null); // raw: compared by identity with the pool
	let phase = $state('idle'); // idle | rolling | landed
	let n = $state(0);
	let timer = 0;
	let box = $state();
	const color = $derived(CATEGORIES.find((c) => c.id === current?.category)?.color ?? '#a78bfa');

	$effect(() => () => clearTimeout(timer));
	// Picking another vibe or group size clears an old result (it may no longer fit).
	$effect(() => {
		if (current && !pool.includes(current)) {
			clearTimeout(timer);
			current = null;
			phase = 'idle';
		}
	});

	export function roll() {
		if (!pool.length) return;
		clearTimeout(timer);
		const others = pool.filter((g) => g !== current);
		const from = others.length ? others : pool;
		const winner = from[Math.floor(Math.random() * from.length)];
		if (reducedMotion() || from.length === 1) return land(winner);
		phase = 'rolling';
		let step = 0;
		const STEPS = 16;
		const next = () => {
			if (step === STEPS) return land(winner);
			let g = pool[Math.floor(Math.random() * pool.length)];
			if (g === current) g = pool[(pool.indexOf(g) + 1) % pool.length];
			current = g;
			n++;
			step++;
			timer = setTimeout(next, 45 + step * step * 0.9); // fast, then slower and slower
		};
		next();
	}
	function land(g) {
		current = g;
		n++;
		phase = 'landed';
		const r = box?.getBoundingClientRect();
		confetti({ power: 0.35, x: 0.5, y: r ? Math.min(0.9, Math.max(0.1, (r.top + r.height / 2) / innerHeight)) : 0.4 });
	}
</script>

<div class="wrap" bind:this={box}>
	{#if phase === 'idle'}
		<button class="btn primary" onclick={roll} disabled={!pool.length}>🎲 Surprise me</button>
		<span class="small muted">Can't decide? Let the dice pick from {pool.length} game{pool.length === 1 ? '' : 's'} that fit.</span>
	{:else if current}
		<div class="reel {phase}" style="--c:{color}">
			{#key n}<span class="e" aria-hidden="true">{current.emoji}</span>{/key}
			<div class="t">
				<b>{current.name}</b>
				<span class="small muted">{phase === 'rolling' ? 'Rolling…' : current.tagline}</span>
			</div>
			<div class="row acts" class:wait={phase === 'rolling'}>
				<a class="btn primary" href="{BASE}/play/{current.id}" tabindex={phase === 'rolling' ? -1 : 0}>Play it →</a>
				<button class="btn" onclick={roll} disabled={phase === 'rolling'}>🎲 Again</button>
			</div>
		</div>
	{/if}
	<span class="sr" aria-live="polite">{phase === 'landed' ? `Your game: ${current?.name}` : ''}</span>
</div>

<style>
	.wrap { display: flex; align-items: center; gap: 0.8rem; flex-wrap: wrap; margin-bottom: 1rem; min-height: 5.2rem; }
	.reel { flex: 1; display: flex; align-items: center; gap: 1rem; padding: 0.8rem 1rem; border-radius: var(--radius); overflow: hidden;
		background: linear-gradient(100deg, color-mix(in srgb, var(--c) 32%, transparent), var(--panel)); border: 1px solid color-mix(in srgb, var(--c) 45%, transparent); transition: background 0.3s, border-color 0.3s; }
	.reel.landed { box-shadow: 0 0 40px -10px var(--c); animation: land 0.5s var(--spring); }
	.e { font-size: 2.8rem; line-height: 1; width: 3.4rem; text-align: center; flex-shrink: 0; }
	.rolling .e { animation: flick 0.12s ease-out; }
	.landed .e { animation: hit 0.6s var(--spring); }
	.t { flex: 1; min-width: 0; display: flex; flex-direction: column; }
	.t b { font-family: var(--display); font-size: 1.15rem; }
	.t span { overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; }
	.acts { transition: opacity 0.25s; }
	.wait { opacity: 0.25; pointer-events: none; }
	.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
	@keyframes flick { from { transform: translateY(-70%); opacity: 0.2; } }
	@keyframes hit { 0% { transform: scale(0.4) rotate(-25deg); } 60% { transform: scale(1.35) rotate(10deg); } 100% { transform: none; } }
	@keyframes land { 0% { transform: scale(0.98); } 50% { transform: scale(1.015); } 100% { transform: none; } }
	@media (max-width: 640px) {
		.reel { flex-wrap: wrap; }
		.t { min-height: 4.2rem; }
		.acts { width: 100%; }
		.acts > * { flex: 1; }
	}
</style>
