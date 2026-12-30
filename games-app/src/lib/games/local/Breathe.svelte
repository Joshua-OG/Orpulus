<script>
	import { onDestroy } from 'svelte';
	import { load, save } from './_store.js';
	import { onMount } from 'svelte';
	let { user } = $props();

	const PATTERNS = {
		box: { name: '⬛ Box breathing', steps: [['Breathe in', 4], ['Hold', 4], ['Breathe out', 4], ['Hold', 4]], blurb: 'Steady and focusing. Used by athletes and pilots.' },
		'478': { name: '🌙 4-7-8 relax', steps: [['Breathe in', 4], ['Hold', 7], ['Breathe out', 8]], blurb: 'Long exhale for winding down and sleep.' },
		calm: { name: '🌊 Calm wave', steps: [['Breathe in', 5], ['Breathe out', 5]], blurb: 'Simple, even breathing (~6 breaths per minute).' },
		energy: { name: '☀️ Wake up', steps: [['Breathe in', 3], ['Breathe out', 2]], blurb: 'Quicker rhythm to feel alert. Stop if dizzy.' }
	};
	let tab = $state('breathe');
	let pat = $state('box');
	let running = $state(false);
	let step = $state(0);
	let left = $state(0);
	let cycles = $state(0);
	let minutes = $state(2);
	let elapsed = $state(0);
	let total = $state(0);
	let timer;

	onMount(async () => { total = await load(user, 'breathe:total', 0); });
	onDestroy(() => clearInterval(timer));
	function start() {
		running = true; step = 0; cycles = 0; elapsed = 0;
		left = PATTERNS[pat].steps[0][1];
		clearInterval(timer);
		timer = setInterval(() => {
			elapsed++;
			left--;
			if (left <= 0) {
				step = (step + 1) % PATTERNS[pat].steps.length;
				if (step === 0) cycles++;
				left = PATTERNS[pat].steps[step][1];
				navigator.vibrate?.(20);
			}
			if (elapsed >= minutes * 60) stop(true);
		}, 1000);
	}
	function stop(finished = false) {
		clearInterval(timer); running = false;
		total += Math.round(elapsed / 60 * 10) / 10;
		save(user, 'breathe:total', total);
		if (finished) navigator.vibrate?.([60, 60, 60]);
	}
	const label = $derived(PATTERNS[pat].steps[step][0]);
	const scale = $derived(label === 'Breathe in' ? 1 : label === 'Breathe out' ? 0.45 : step === 1 ? 1 : 0.45);
	const dur = $derived(PATTERNS[pat].steps[step][1]);

	// Bubble pop calm game
	let bubbles = $state([]);
	let popped = $state(0);
	let bid = 0;
	let bt;
	$effect(() => {
		if (tab !== 'bubbles') return;
		bt = setInterval(() => {
			if (bubbles.length < 14) bubbles = [...bubbles, { id: bid++, x: 5 + Math.random() * 85, size: 40 + Math.random() * 60, hue: 170 + Math.random() * 120, dur: 7 + Math.random() * 6 }];
		}, 700);
		return () => clearInterval(bt);
	});
	function pop(b) { bubbles = bubbles.filter((x) => x !== b); popped++; navigator.vibrate?.(10); }
	// Grounding 5-4-3-2-1
	const GROUND = ['5 things you can see', '4 things you can touch', '3 things you can hear', '2 things you can smell', '1 thing you can taste'];
	let g = $state(0);
</script>

<div class="narrow center">
	<div class="row" style="justify-content:center">
		<button class="chip" class:active={tab === 'breathe'} onclick={() => (tab = 'breathe')}>🫁 Breathe</button>
		<button class="chip" class:active={tab === 'bubbles'} onclick={() => (tab = 'bubbles')}>🫧 Bubbles</button>
		<button class="chip" class:active={tab === 'ground'} onclick={() => (tab = 'ground')}>🌿 5-4-3-2-1</button>
	</div>

	{#if tab === 'breathe'}
		{#if !running}
			<div class="choice-grid mt">
				{#each Object.entries(PATTERNS) as [k, p]}<button class="choice-btn" class:selected={pat === k} onclick={() => (pat = k)}><b>{p.name}</b><br /><span class="small muted">{p.blurb}</span></button>{/each}
			</div>
			<div class="row mt" style="justify-content:center"><span>Duration</span>{#each [1, 2, 5, 10] as m}<button class="chip" class:active={minutes === m} onclick={() => (minutes = m)}>{m} min</button>{/each}</div>
			<button class="btn primary xl mt" onclick={start}>Begin</button>
			<p class="small dim mt">You've breathed mindfully for {Math.round(total)} minutes in total.</p>
		{:else}
			<div class="stage">
				<div class="circle" style="transform:scale({scale});transition-duration:{dur}s"></div>
				<div class="lbl"><div class="big">{label}</div><div class="huge">{left}</div></div>
			</div>
			<p class="muted">Cycle {cycles + 1} · {Math.floor((minutes * 60 - elapsed) / 60)}:{String((minutes * 60 - elapsed) % 60).padStart(2, '0')} left</p>
			<button class="btn" onclick={() => stop()}>Stop</button>
		{/if}
	{:else if tab === 'bubbles'}
		<p class="muted">Pop slowly. Breathe out with each pop. <b>{popped}</b> popped.</p>
		<div class="pond">
			{#each bubbles as b (b.id)}
				<button class="bub" style="left:{b.x}%;width:{b.size}px;height:{b.size}px;--h:{b.hue};animation-duration:{b.dur}s" onclick={() => pop(b)} onanimationend={() => (bubbles = bubbles.filter((x) => x !== b))} aria-label="bubble"></button>
			{/each}
		</div>
	{:else}
		<div class="panel pad-lg mt">
			<p class="muted">A grounding exercise for anxious moments. Take your time with each step.</p>
			<h2 class="pop">{g < 5 ? `Notice ${GROUND[g]}` : '🌿 Well done. You are here, now.'}</h2>
			<button class="btn primary large" onclick={() => (g = (g + 1) % 6)}>{g < 5 ? 'Next' : 'Start again'}</button>
		</div>
	{/if}
</div>

<style>
	.stage { position: relative; width: min(80vw, 340px); aspect-ratio: 1; margin: 1.5rem auto; display: grid; place-items: center; }
	.circle { position: absolute; inset: 0; border-radius: 50%; background: radial-gradient(circle at 40% 35%, #67e8f9, #6366f1 60%, #312e81); box-shadow: 0 0 80px #6366f188; transition-property: transform; transition-timing-function: ease-in-out; }
	.lbl { position: relative; text-shadow: 0 2px 8px #0008; }
	.pond { position: relative; height: 60vh; border-radius: 16px; overflow: hidden; background: linear-gradient(#0c4a6e, #082f49); margin-top: 0.6rem; }
	.bub { position: absolute; bottom: -120px; border-radius: 50%; border: 2px solid hsl(var(--h) 80% 80% / 0.7); background: radial-gradient(circle at 30% 30%, #fff9, hsl(var(--h) 80% 70% / 0.25) 40%, transparent 70%); animation: rise linear forwards; cursor: pointer; padding: 0; }
	@keyframes rise { to { transform: translateY(-75vh) translateX(20px); } }
</style>
