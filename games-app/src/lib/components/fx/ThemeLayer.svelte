<script>
	// Puts a game's theme on the whole page while it's open: accent colours, a tinted glow and the
	// live background simulation. Restores the site's own look when it goes away.
	import { onMount } from 'svelte';
	import { themeFor } from '#lib/games/themes.js';
	import { makeScene } from '#lib/client/scenes.js';
	import { effects } from '#lib/client/effects.svelte.js';
	import { setFxTheme } from '#lib/client/fx.js';

	/** game: catalog entry. tv: big-screen tuning. quiet: dimmer (while a solo game is being played). */
	let { game, tv = false, quiet = false } = $props();
	const theme = $derived(themeFor(game));

	// Theme colours on <html>, so every panel, button and gradient picks them up.
	$effect(() => {
		const [a, b, c] = theme.colors;
		const s = document.documentElement.style;
		s.setProperty('--accent', a);
		s.setProperty('--accent-2', b);
		s.setProperty('--accent-3', c);
		s.setProperty('--grad', `linear-gradient(135deg, ${a} 0%, ${b} 55%, ${c} 100%)`);
		document.documentElement.dataset.theme = theme.key;
		setFxTheme(theme);
		return () => {
			setFxTheme(null);
			for (const k of ['--accent', '--accent-2', '--accent-3', '--grad']) s.removeProperty(k);
			delete document.documentElement.dataset.theme;
		};
	});

	let canvas = $state();
	let running = $state(false);
	onMount(() => {
		const coarse = matchMedia('(pointer: coarse)').matches;
		// Frame budget: TVs and phones run the background at a calm frame rate.
		const fps = tv ? 30 : coarse ? 24 : 60;
		let scene = null, raf = 0, last = 0, W = 0, H = 0, dpr = 1, key = null;
		const ctx = canvas.getContext('2d');

		function size() {
			dpr = Math.min(window.devicePixelRatio || 1, tv ? 1 : coarse ? 1.5 : 2);
			W = innerWidth;
			H = innerHeight;
			canvas.width = Math.round(W * dpr);
			canvas.height = Math.round(H * dpr);
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			scene?.resize(W, H);
		}
		function frame(now) {
			raf = requestAnimationFrame(frame);
			if (!effects.on || document.hidden) {
				if (running) {
					ctx.clearRect(0, 0, W, H);
					running = false;
				}
				return;
			}
			if (now - last < 1000 / fps - 2) return;
			const dt = Math.min(0.1, (now - last) / 1000 || 0.016);
			last = now;
			if (key !== theme) {
				key = theme;
				scene = makeScene(theme);
				scene.resize(W, H);
				ctx.clearRect(0, 0, W, H);
			}
			running = true;
			scene.step(dt);
			if (!scene.trails) ctx.clearRect(0, 0, W, H);
			scene.draw(ctx);
		}
		size();
		addEventListener('resize', size);
		raf = requestAnimationFrame(frame);
		return () => {
			cancelAnimationFrame(raf);
			removeEventListener('resize', size);
		};
	});
</script>

<div class="wash" class:on={effects.on} style="--a:{theme.colors[0]};--b:{theme.colors[1]};--c:{theme.colors[2]}" aria-hidden="true"></div>
<canvas bind:this={canvas} class="scene" class:quiet class:tv class:show={running} aria-hidden="true"></canvas>

<style>
	/* A soft wash of the theme's colours over the site's aurora. */
	.wash { position: fixed; inset: 0; z-index: -1; pointer-events: none; opacity: 0.55; transition: opacity 0.8s ease;
		background:
			radial-gradient(55% 40% at 15% 10%, color-mix(in srgb, var(--a) 30%, transparent), transparent 70%),
			radial-gradient(45% 40% at 90% 15%, color-mix(in srgb, var(--b) 24%, transparent), transparent 70%),
			radial-gradient(60% 45% at 50% 105%, color-mix(in srgb, var(--c) 22%, transparent), transparent 70%); }
	.wash:not(.on) { opacity: 0.3; }
	.scene { position: fixed; inset: 0; width: 100vw; height: 100vh; z-index: -1; pointer-events: none; opacity: 0; transition: opacity 1.2s ease; }
	.scene.show { opacity: 0.6; }
	.scene.tv.show { opacity: 0.75; }
	.scene.quiet.show { opacity: 0.28; }
</style>
