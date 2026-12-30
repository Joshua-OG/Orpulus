<script>
	import { onDestroy } from 'svelte';
	import { reportPlay } from '#lib/client/api.js';
	let { game } = $props();

	const EVENTS = [
		'🎉 Social! Everyone sips together.', '💧 Water break! Everyone drinks a glass of water.', '🕺 Dance-off! 30 seconds — the crowd picks a winner who skips next sip.',
		'👈 Point at someone: they sip.', '🤫 Silent minute — first to talk sips.', '🗣️ Accents only until the next event!', '🧠 Category: name car brands. First to fail sips.',
		'👯 Buddy up: your buddy sips when you sip for the next 5 minutes.', '🙅 No first names until the next event. Slip up = sip.', '🍕 Snack break! Eat something.',
		'🎤 Sing the chorus of the current song. Refusers sip.', '🤝 Toast to the host!', '💧 Water round. Hydrate, champions.', '🖐️ Last person to raise a hand sips.',
		'🔄 Switch seats with the person across from you.', '😂 Tell your best bad joke. Groan = you\'re safe.', '🎯 Youngest player picks who sips.', '⏭️ Skip! Nobody sips this minute.'
	];
	let total = $state(60);
	let mode = $state('sip'); // sip | centurion-lite
	let minute = $state(0);
	let sec = $state(60);
	let running = $state(false);
	let event = $state('');
	let history = $state([]);
	let sound = $state(true);
	let timer;
	let actx;
	onDestroy(() => clearInterval(timer));

	function beep(f = 880, d = 0.25) {
		if (!sound) return;
		try {
			actx ??= new AudioContext();
			const o = actx.createOscillator(), g = actx.createGain();
			o.frequency.value = f; o.connect(g); g.connect(actx.destination);
			g.gain.setValueAtTime(0.25, actx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + d);
			o.start(); o.stop(actx.currentTime + d);
		} catch {}
	}
	function start() {
		running = true;
		if (minute === 0) { minute = 1; sec = 60; }
		beep(660);
		timer = setInterval(tickFn, 1000);
	}
	function tickFn() {
		sec--;
		if (sec <= 3 && sec > 0) beep(440, 0.1);
		if (sec <= 0) {
			beep(990, 0.5); setTimeout(() => beep(1320, 0.4), 200);
			navigator.vibrate?.([200, 100, 200]);
			event = minute % 10 === 0 ? '💧 Every 10 minutes: water round!' : Math.random() < 0.3 ? EVENTS[Math.floor(Math.random() * EVENTS.length)] : '🍺 SIP!';
			history = [{ m: minute, e: event }, ...history].slice(0, 12);
			if (minute >= total) { clearInterval(timer); running = false; event = '🏆 You made it! Power Hour complete. Drink water and celebrate responsibly.'; reportPlay(game.id, total, true); return; }
			minute++; sec = 60;
		}
	}
	function pause() { clearInterval(timer); running = false; }
	function reset() { pause(); minute = 0; sec = 60; event = ''; history = []; }
	const pct = $derived(minute ? ((minute - 1) * 60 + (60 - sec)) / (total * 60) : 0);
</script>

<div class="narrow center">
	<div class="alert warn small">🍻 Sips, not shots. Water counts. Anyone can switch to water any time — no questions asked.</div>
	{#if minute === 0}
		<div class="panel stack mt">
			<h2>⏱️ Set up</h2>
			<div class="row" style="justify-content:center">{#each [[15, 'Quarter hour'], [30, 'Half hour'], [60, 'Full hour']] as [m, l]}<button class="chip" class:active={total === m} onclick={() => (total = m)}>{l} ({m})</button>{/each}</div>
			<label class="inline" style="justify-content:center"><input type="checkbox" bind:checked={sound} /> Beep at each minute</label>
			<button class="btn primary xl" onclick={start}>▶ Start</button>
		</div>
	{:else}
		<div class="ring" style="--p:{pct}">
			<div class="inner"><div class="tiny muted">MINUTE</div><div class="huge">{minute}<span class="small muted">/{total}</span></div><div class="big">{sec}s</div></div>
		</div>
		{#if event}{#key history.length}<div class="event panel pop">{event}</div>{/key}{/if}
		<div class="row mt" style="justify-content:center">
			{#if running}<button class="btn" onclick={pause}>⏸ Pause</button>{:else if minute <= total}<button class="btn primary" onclick={start}>▶ Resume</button>{/if}
			<button class="btn ghost" onclick={reset}>Reset</button>
			<button class="chip" class:active={sound} onclick={() => (sound = !sound)}>{sound ? '🔔' : '🔕'}</button>
		</div>
		{#if history.length > 1}<div class="small dim mt">{#each history.slice(1, 6) as h}<div>Min {h.m}: {h.e}</div>{/each}</div>{/if}
	{/if}
</div>

<style>
	.ring { width: min(70vw, 300px); aspect-ratio: 1; margin: 1.5rem auto; border-radius: 50%; background: conic-gradient(#f59e0b calc(var(--p) * 360deg), #1e293b 0); display: grid; place-items: center; box-shadow: 0 0 40px #f59e0b44; }
	.inner { width: 84%; aspect-ratio: 1; border-radius: 50%; background: var(--bg, #0b0f1a); display: grid; place-content: center; }
	.event { font-size: 1.5rem; font-weight: 800; border-color: #f59e0b; }
</style>
