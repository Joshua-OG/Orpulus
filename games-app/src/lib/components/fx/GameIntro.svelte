<script>
	// A short themed splash when a game starts: the game's emoji does its own entrance (dice roll,
	// cards deal, heart beats, spotlight sweeps…) over its colours, then gets out of the way.
	// Only plays when `active` turns on (not when you reload mid-game). Tap to skip.
	import { themeFor } from '#lib/games/themes.js';
	import { effects } from '#lib/client/effects.svelte.js';
	import { reducedMotion } from '#lib/client/fx.js';
	import { fade } from 'svelte/transition';

	let { game, active = false, tv = false } = $props();
	const theme = $derived(themeFor(game));

	let shown = $state(false);
	let was = null;
	let timer = 0;
	$effect(() => {
		const now = !!active;
		if (was === false && now && effects.on && !reducedMotion()) {
			shown = true;
			clearTimeout(timer);
			timer = setTimeout(() => (shown = false), tv ? 2200 : 1700);
		}
		if (!now) shown = false;
		was = now;
	});
	$effect(() => () => clearTimeout(timer));
</script>

{#if shown && game}
	<button
		class="intro {theme.intro}"
		class:tv
		style="--a:{theme.colors[0]};--b:{theme.colors[1]};--c:{theme.colors[2]}"
		onclick={() => (shown = false)}
		aria-label="Skip intro"
		out:fade={{ duration: 260 }}
		data-intro={theme.intro}
	>
		<span class="ring" aria-hidden="true"></span>
		<span class="emoji" aria-hidden="true">{game.emoji}</span>
		<span class="name">{game.name}</span>
		<span class="go">Let's go!</span>
	</button>
{/if}

<style>
	.intro { all: unset; position: fixed; inset: 0; z-index: 9000; display: grid; place-content: center; justify-items: center; gap: 0.6rem; cursor: pointer;
		background: radial-gradient(60% 55% at 50% 45%, color-mix(in srgb, var(--a) 38%, #0b0b14) 0%, color-mix(in srgb, var(--b) 18%, #07070d) 55%, #05050a 100%);
		animation: bg-in 0.35s ease both; overflow: hidden; }
	.ring { position: absolute; left: 50%; top: 45%; width: 40vmin; height: 40vmin; margin: -20vmin 0 0 -20vmin; border-radius: 50%;
		border: 3px solid color-mix(in srgb, var(--a) 70%, transparent); box-shadow: 0 0 60px var(--a), inset 0 0 40px var(--b);
		animation: ring 1.4s cubic-bezier(.2,.7,.2,1) 0.15s both; }
	.emoji { font-size: clamp(5rem, 26vmin, 14rem); line-height: 1; filter: drop-shadow(0 0 24px color-mix(in srgb, var(--a) 70%, transparent)); animation: pop 0.6s cubic-bezier(.2,1.6,.4,1) both; }
	.name { font-size: clamp(1.6rem, 6vmin, 3.4rem); font-weight: 900; letter-spacing: -0.02em; text-align: center; padding: 0 1rem;
		background: linear-gradient(90deg, var(--a), var(--b), var(--c)); -webkit-background-clip: text; background-clip: text; color: transparent;
		animation: rise 0.5s ease 0.35s both; }
	.go { font-size: clamp(0.9rem, 2.6vmin, 1.4rem); text-transform: uppercase; letter-spacing: 0.3em; opacity: 0.75; animation: rise 0.5s ease 0.6s both; }
	.tv .emoji { font-size: 30vmin; }

	@keyframes bg-in { from { opacity: 0; } }
	@keyframes ring { from { transform: scale(0.2); opacity: 0; } 40% { opacity: 1; } to { transform: scale(2.6); opacity: 0; } }
	@keyframes rise { from { opacity: 0; transform: translateY(18px); } }
	@keyframes pop { from { transform: scale(0); } }

	/* Each theme's own entrance for the emoji. */
	.spin .emoji { animation: spin 1s cubic-bezier(.2,.8,.2,1) both; }
	@keyframes spin { from { transform: rotate(-720deg) scale(0); } }
	.roll .emoji { animation: roll 1s cubic-bezier(.3,.9,.3,1.1) both; }
	@keyframes roll { 0% { transform: translateX(-60vw) rotate(-540deg); } 70% { transform: translateX(4vw) rotate(20deg); } 85% { transform: translateX(-1vw) rotate(-6deg); } }
	.deal .emoji { animation: deal 0.8s cubic-bezier(.2,.9,.3,1.2) both; }
	@keyframes deal { from { transform: translate(40vw, -50vh) rotate(160deg) scale(0.4); } }
	.pop .emoji { animation: pop 0.6s cubic-bezier(.2,1.8,.4,1) both; }
	.heartbeat .emoji { animation: pop 0.5s ease both, beat 0.9s ease-in-out 0.5s 2; }
	@keyframes beat { 0%, 100% { transform: scale(1); } 15% { transform: scale(1.25); } 30% { transform: scale(1); } 45% { transform: scale(1.18); } }
	.flicker .emoji { animation: flick 1.1s steps(1) both; }
	@keyframes flick { 0% { opacity: 0; } 10% { opacity: 1; } 18% { opacity: 0.15; } 26% { opacity: 1; } 40% { opacity: 0.3; } 46%, 100% { opacity: 1; } }
	.zoom .emoji { animation: zoom 0.9s cubic-bezier(.1,.8,.2,1) both; }
	@keyframes zoom { from { transform: scale(6); opacity: 0; filter: blur(12px); } }
	.drop .emoji { animation: drop 0.9s cubic-bezier(.3,1.5,.5,1) both; }
	@keyframes drop { from { transform: translateY(-80vh); } }
	.bounce .emoji { animation: bounce 1s both; }
	@keyframes bounce { 0% { transform: translateY(-70vh); } 40% { transform: translateY(0) scale(1.15, 0.85); } 55% { transform: translateY(-14vh); } 70% { transform: translateY(0) scale(1.05, 0.95); } 82% { transform: translateY(-4vh); } 100% { transform: none; } }
	.glitch .emoji { animation: glitch 0.9s steps(2) both; }
	@keyframes glitch { 0% { transform: translate(-8px, 3px) skewX(20deg); opacity: 0; } 20% { transform: translate(6px, -4px); opacity: 1; filter: hue-rotate(90deg); } 40% { transform: translate(-4px, 2px) skewX(-15deg); } 60% { transform: translate(3px, 0); filter: none; } 80%, 100% { transform: none; } }
	.breathe .emoji { animation: breathe 1.6s ease-in-out both; }
	@keyframes breathe { 0% { transform: scale(0.6); opacity: 0; } 50% { transform: scale(1.08); opacity: 1; } 100% { transform: scale(1); } }
	.spotlight { background: radial-gradient(22% 30% at 50% 42%, color-mix(in srgb, var(--a) 40%, #111) 0%, #05050a 100%); }
	.spotlight .emoji { animation: sweep 1.1s ease both; }
	@keyframes sweep { 0% { opacity: 0; transform: translateX(-30vw); } 60% { opacity: 1; transform: translateX(3vw); } 100% { transform: none; } }
	.scan .emoji { animation: scan 1s linear both; }
	@keyframes scan { from { clip-path: inset(0 0 100% 0); } to { clip-path: inset(0 0 0 0); } }
	.scan::after { content: ''; position: absolute; left: 0; right: 0; height: 3px; background: var(--a); box-shadow: 0 0 18px var(--a); animation: scanline 1s linear both; top: 0; }
	@keyframes scanline { from { top: 25%; } to { top: 65%; opacity: 0.2; } }
	.clink .emoji { animation: clink 0.9s cubic-bezier(.3,1.4,.5,1) both; }
	@keyframes clink { 0% { transform: rotate(-35deg) translateX(-30vw); } 55% { transform: rotate(12deg) translateX(1vw); } 70% { transform: rotate(-6deg); } 100% { transform: none; } }
</style>
