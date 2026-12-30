<script>
	import { onDestroy, untrack } from 'svelte';
	let { config } = $props();

	// Gentle, consent-forward guided session. Steps: [title, instruction, seconds]
	const SCRIPTS = {
		slowburn: [
			['Arrive', 'Sit facing each other. Put phones on silent. Take three slow breaths together, matching your rhythm.', 60],
			['Check in', 'Each say one word for how you feel right now, and one thing you\'d love tonight. Agree on a "pause" word.', 90],
			['Eye contact', 'Hold each other\'s gaze without talking. Smiling and laughing is allowed.', 60],
			['Hands', 'Partner A: slowly trace Partner B\'s hands and forearms with your fingertips. B: just notice, and guide if you want more or less.', 120],
			['Shoulders', 'A gives B a slow shoulder and neck massage. Ask "softer or firmer?" once halfway.', 180],
			['Swap', 'Switch roles. B traces A\'s hands and forearms.', 120],
			['Shoulders, swapped', 'B massages A\'s shoulders and neck. Check in about pressure.', 180],
			['Closeness', 'Sit or lie close. Synchronise your breathing again, heads together.', 120],
			['Whisper', 'Take turns whispering one thing you find irresistible about each other.', 90],
			['Your choice', 'From here, it\'s yours. Keep going, slow down, or cuddle. Check in with a word or a look. 💜', 0]
		]
	};
	const steps = untrack(() => SCRIPTS[config.script] || SCRIPTS.slowburn);
	let i = $state(-1);
	let left = $state(0);
	let paused = $state(false);
	let speed = $state(1);
	let timer;
	onDestroy(() => clearInterval(timer));
	function go(n) {
		i = n;
		clearInterval(timer);
		left = Math.round(steps[n][2] * speed);
		paused = false;
		navigator.vibrate?.(40);
		if (left > 0) timer = setInterval(() => { if (paused) return; left--; if (left <= 0) { clearInterval(timer); chime(); if (i < steps.length - 1) setTimeout(() => go(i + 1), 2500); } }, 1000);
	}
	function chime() {
		try { const a = new AudioContext(); const o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.value = 528; o.connect(g); g.connect(a.destination); g.gain.setValueAtTime(0.15, a.currentTime); g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 2); o.start(); o.stop(a.currentTime + 2); } catch {}
	}
	const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
</script>

<div class="glow-bg">
	<div class="narrow center">
		{#if i < 0}
			<div class="panel pad-lg stack">
				<div class="huge">🕯️</div>
				<h2>Slow Burn</h2>
				<p class="muted">A calm, guided session for two. The timer moves you along; tap pause any time. Either of you can stop at any moment — that's the whole point.</p>
				<div class="row" style="justify-content:center"><span class="small">Pace</span>{#each [[0.7, 'Shorter'], [1, 'Normal'], [1.5, 'Unhurried']] as [v, l]}<button class="chip" class:active={speed === v} onclick={() => (speed = v)}>{l}</button>{/each}</div>
				<button class="btn primary large" onclick={() => go(0)}>Begin</button>
			</div>
		{:else}
			<div class="small muted">Step {i + 1} of {steps.length}</div>
			{#key i}
				<div class="step pop">
					<h1>{steps[i][0]}</h1>
					<p class="big">{steps[i][1]}</p>
					{#if steps[i][2]}<div class="huge timer">{fmt(left)}</div>{/if}
				</div>
			{/key}
			<div class="row" style="justify-content:center">
				<button class="btn ghost" disabled={i === 0} onclick={() => go(i - 1)}>←</button>
				{#if steps[i][2]}<button class="btn" onclick={() => (paused = !paused)}>{paused ? '▶ Resume' : '⏸ Pause'}</button>{/if}
				{#if i < steps.length - 1}<button class="btn" onclick={() => go(i + 1)}>Next →</button>{/if}
				<button class="btn ghost" onclick={() => { clearInterval(timer); i = -1; }}>✕ Stop</button>
			</div>
		{/if}
	</div>
</div>

<style>
	.glow-bg { background: radial-gradient(ellipse at center, #7c2d1240, transparent 70%); padding: 1rem 0 3rem; border-radius: 24px; }
	.step { margin: 2rem 0; }
	.step h1 { font-family: Georgia, serif; font-weight: 400; color: #fdba74; }
	.step p { max-width: 34rem; margin: 0 auto; line-height: 1.6; }
	.timer { margin-top: 1.5rem; font-variant-numeric: tabular-nums; color: #fed7aa; }
</style>
