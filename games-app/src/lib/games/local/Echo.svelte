<script>
	import { onMount } from 'svelte';
	import { load, save } from './_store.js';
	import { reportPlay } from '#lib/client/api.js';
	let { game, user } = $props();

	const PADS = [
		{ c: '#22c55e', f: 392, e: '🐸' }, { c: '#ef4444', f: 330, e: '🍓' },
		{ c: '#facc15', f: 262, e: '🌟' }, { c: '#3b82f6', f: 196, e: '🐳' }
	];
	let seq = $state([]);
	let pos = $state(0);
	let lit = $state(-1);
	let phase = $state('idle'); // idle | show | input | fail
	let best = $state(0);
	let strict = $state(false);
	let emojis = $state(false);
	let actx;
	onMount(async () => { best = await load(user, 'echo:best', 0); });
	function tone(f, d = 0.35) {
		try { actx ??= new AudioContext(); const o = actx.createOscillator(), g = actx.createGain(); o.type = 'triangle'; o.frequency.value = f; o.connect(g); g.connect(actx.destination); g.gain.setValueAtTime(0.25, actx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + d); o.start(); o.stop(actx.currentTime + d); } catch {}
	}
	const wait = (ms) => new Promise((r) => setTimeout(r, ms));
	async function flash(i, ms) { lit = i; tone(PADS[i].f, ms / 1000); await wait(ms); lit = -1; await wait(90); }
	async function show() {
		phase = 'show';
		await wait(500);
		const ms = Math.max(220, 520 - seq.length * 18);
		for (const i of seq) await flash(i, ms);
		pos = 0; phase = 'input';
	}
	function start() { seq = [Math.floor(Math.random() * 4)]; show(); }
	async function press(i) {
		if (phase !== 'input') return;
		flash(i, 200);
		if (seq[pos] !== i) {
			navigator.vibrate?.(250);
			tone(110, 0.6);
			if (!strict && seq.length > 1) { phase = 'fail'; await wait(900); return show(); }
			phase = 'idle';
			const score = seq.length - 1;
			if (score > best) { best = score; save(user, 'echo:best', best); }
			reportPlay(game.id, score);
			return;
		}
		pos++;
		if (pos === seq.length) { phase = 'show'; await wait(500); seq = [...seq, Math.floor(Math.random() * 4)]; show(); }
	}
	function key(e) { const k = { 1: 0, 2: 1, 3: 2, 4: 3, q: 0, w: 1, a: 2, s: 3 }[e.key]; if (k !== undefined) press(k); }
</script>

<svelte:window onkeydown={key} />

<div class="narrow center">
	<div class="row" style="justify-content:center"><span class="chip">Round {seq.length}</span><span class="chip">🏆 {best}</span>
		<button class="chip" class:active={strict} onclick={() => (strict = !strict)}>{strict ? '💀 Strict' : '🙂 Relaxed'}</button>
		<button class="chip" class:active={emojis} onclick={() => (emojis = !emojis)}>😀 Pictures</button></div>
	<div class="simon">
		{#each PADS as p, i}<button class="pad" class:lit={lit === i} style="--c:{p.c}" onpointerdown={() => press(i)} aria-label="pad {i + 1}">{emojis ? p.e : ''}</button>{/each}
		<div class="hub">{phase === 'show' ? '👀' : phase === 'input' ? '👆' : phase === 'fail' ? '🔁' : ''}</div>
	</div>
	{#if phase === 'idle'}
		{#if seq.length}<h2 class="pop">Oops! You reached round {seq.length}.</h2>{/if}
		<button class="btn primary large" onclick={start}>{seq.length ? 'Play again' : '▶ Start'}</button>
		<p class="small dim">Relaxed mode replays the pattern if you slip. Keys: 1-4.</p>
	{:else}<p class="muted">{phase === 'show' ? 'Watch…' : phase === 'fail' ? 'Not quite — watch again!' : 'Your turn!'}</p>{/if}
</div>

<style>
	.simon { position: relative; display: grid; grid-template-columns: 1fr 1fr; gap: 12px; width: min(86vw, 380px); aspect-ratio: 1; margin: 1.2rem auto; }
	.pad { border: none; background: var(--c); opacity: 0.4; font-size: 3rem; cursor: pointer; transition: opacity 0.08s, transform 0.08s; }
	.pad:nth-child(1) { border-radius: 100% 12px 12px 12px; }
	.pad:nth-child(2) { border-radius: 12px 100% 12px 12px; }
	.pad:nth-child(3) { border-radius: 12px 12px 12px 100%; }
	.pad:nth-child(4) { border-radius: 12px 12px 100% 12px; }
	.pad.lit { opacity: 1; transform: scale(0.97); box-shadow: 0 0 40px var(--c); }
	.hub { position: absolute; inset: 35%; border-radius: 50%; background: var(--bg, #0b0f1a); display: grid; place-items: center; font-size: 2rem; pointer-events: none; }
</style>
