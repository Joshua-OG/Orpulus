<script>
	// Wraps every TV screen. Made for a smart TV's own browser (1080p or 4K panel, remote control):
	// - text scales with the screen, adjustable from the remote, remembered on the TV
	// - overscan margin so nothing is cut off at the edges
	// - lighter effects (old TV browsers stutter on blur and endless animations)
	// - the cursor hides when idle, the screen is kept awake where the browser allows it
	// - reloads itself when a new version of the site is deployed (no one has to touch the TV)
	import { onMount } from 'svelte';
	import { updated } from '$app/state';
	import { soundOn, setSound, sfx } from '#lib/client/sound.svelte.js';
	let sound = $state(soundOn());
	import { effects, setEffects } from '#lib/client/effects.svelte.js';

	let { children } = $props();

	const KEY = 'gjl_tv';
	let size = $state(1);
	let safe = $state(2.5);
	let open = $state(false);
	let hint = $state(false);

	function load() {
		try {
			const s = JSON.parse(localStorage.getItem(KEY) || '{}');
			if (typeof s.size === 'number') size = Math.min(2, Math.max(0.6, s.size));
			if (typeof s.safe === 'number') safe = Math.min(8, Math.max(0, s.safe));
		} catch {}
	}
	function save() {
		try {
			localStorage.setItem(KEY, JSON.stringify({ size, safe }));
		} catch {}
	}
	const bump = (k, d) => {
		if (k === 'size') size = Math.round(Math.min(2, Math.max(0.6, size + d)) * 100) / 100;
		else safe = Math.min(8, Math.max(0, safe + d));
		save();
	};

	$effect(() => {
		const h = document.documentElement;
		h.style.setProperty('--tv-size', String(size));
		h.style.setProperty('--tv-safe', `${safe}vmin`);
	});

	// New version deployed → reload (the kit polls for it every minute).
	$effect(() => {
		if (updated.current) setTimeout(() => location.reload(), 1500);
	});

	onMount(() => {
		const h = document.documentElement;
		h.classList.add('tv-mode');
		load();

		// Cursor / controls hide after a few seconds of no input.
		let idleT;
		const wake = () => {
			h.classList.remove('tv-idle');
			hint = true;
			clearTimeout(idleT);
			idleT = setTimeout(() => {
				h.classList.add('tv-idle');
				hint = false;
			}, 4000);
		};
		const onKey = (e) => {
			wake();
			// Remote shortcuts: ⚙ menu on Enter/OK when nothing is focused, or the "m"/"Menu"/colour keys.
			if (['ContextMenu', 'm', 'M', 'ColorF0Red', 'ColorF3Blue'].includes(e.key)) open = !open;
			if (e.key === 'Escape' || e.key === 'Backspace' || e.key === 'BrowserBack' || e.key === 'GoBack') {
				if (open) {
					open = false;
					e.preventDefault();
				}
			}
			if ((e.key === 'Enter' || e.key === ' ') && document.activeElement === document.body) {
				open = true;
				e.preventDefault();
			}
		};
		addEventListener('mousemove', wake);
		addEventListener('pointerdown', wake);
		addEventListener('keydown', onKey);
		wake();

		// Keep the screen on (only works where the TV browser offers it).
		let lock = null;
		const keepAwake = async () => {
			try {
				if (document.visibilityState === 'visible' && navigator.wakeLock) lock = await navigator.wakeLock.request('screen');
			} catch {}
		};
		keepAwake();
		document.addEventListener('visibilitychange', keepAwake);

		return () => {
			h.classList.remove('tv-mode', 'tv-idle');
			clearTimeout(idleT);
			removeEventListener('mousemove', wake);
			removeEventListener('pointerdown', wake);
			removeEventListener('keydown', onKey);
			document.removeEventListener('visibilitychange', keepAwake);
			lock?.release?.().catch?.(() => {});
		};
	});

	function fullscreen() {
		const el = document.documentElement;
		if (document.fullscreenElement) document.exitFullscreen?.();
		else (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el);
	}
</script>

<div class="tvshell">
	{@render children()}
</div>

<button class="gear btn small ghost" class:show={hint || open} onclick={() => (open = !open)} aria-label="TV settings">⚙️</button>

{#if open}
	<div class="sheet panel" role="dialog" aria-label="TV settings">
		<h3>📺 TV settings</h3>
		<div class="row between">
			<span>Text size <b>{Math.round(size * 100)}%</b></span>
			<span class="row">
				<button class="btn" onclick={() => bump('size', -0.1)} aria-label="Smaller">A−</button>
				<button class="btn" onclick={() => bump('size', 0.1)} aria-label="Bigger">A+</button>
			</span>
		</div>
		<div class="row between">
			<span>Edge margin <b>{safe}</b></span>
			<span class="row">
				<button class="btn" onclick={() => bump('safe', -0.5)} aria-label="Less margin">−</button>
				<button class="btn" onclick={() => bump('safe', 0.5)} aria-label="More margin">+</button>
			</span>
		</div>
		<p class="small muted">Increase the margin if the edges are cut off on your TV.</p>
		<div class="row between">
			<span>Sound effects <b>{sound ? 'on' : 'off'}</b></span>
			<button class="btn" onclick={() => { sound = !sound; setSound(sound); if (sound) sfx('start', { phone: true }); }}>{sound ? '🔊 Turn off' : '🔇 Turn on'}</button>
		</div>
		<div class="row between">
			<span>Themed animations <b>{effects.on ? 'on' : 'off'}</b></span>
			<button class="btn" onclick={() => setEffects(!effects.on)}>{effects.on ? '✨ Turn off' : '✨ Turn on'}</button>
		</div>
		<div class="row">
			<button class="btn" onclick={fullscreen}>⛶ Full screen</button>
			<button class="btn" onclick={() => location.reload()}>↻ Reload</button>
			<button class="btn primary" onclick={() => (open = false)}>Done</button>
		</div>
	</div>
{/if}

<style>
	.tvshell { padding: var(--tv-safe, 2.5vmin); min-height: 100vh; box-sizing: border-box; }
	.gear { position: fixed; right: calc(var(--tv-safe, 2.5vmin) + 0.5rem); bottom: calc(var(--tv-safe, 2.5vmin) + 0.5rem); z-index: 60; opacity: 0; transition: opacity 0.3s; }
	.gear.show, .gear:focus { opacity: 0.85; }
	.sheet { position: fixed; right: calc(var(--tv-safe, 2.5vmin) + 0.5rem); bottom: calc(var(--tv-safe, 2.5vmin) + 3.5rem); z-index: 61; width: min(30rem, 90vw); display: flex; flex-direction: column; gap: 0.8rem; background: #1a1530; box-shadow: 0 20px 60px rgba(0, 0, 0, 0.6); }
	.sheet h3 { margin: 0; }
	.sheet .btn:focus { outline: 4px solid var(--accent); outline-offset: 2px; }

	/* ---- TV mode, applied to the whole page ---- */
	/* Text follows the screen: ~20px on a 1080p-wide TV browser, ~40px if it reports 4K, × your size. */
	:global(html.tv-mode) { font-size: clamp(14px, calc(1.05vw * var(--tv-size, 1)), 64px); overflow-x: hidden; }
	:global(html.tv-mode body) { font-size: 1rem; }
	:global(html.tv-mode.tv-idle), :global(html.tv-mode.tv-idle *) { cursor: none !important; }
	/* Old TV chips can't keep up with blur and never-ending animations: keep it smooth instead. */
	:global(html.tv-mode body::before) { animation: none !important; }
	:global(html.tv-mode *) { backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
	:global(html.tv-mode .panel) { background: #191430; }
	:global(html.tv-mode .float), :global(html.tv-mode .btn.primary) { animation: none; }
	/* Remote control: make focus obvious from the couch. */
	:global(html.tv-mode :focus-visible) { outline: 4px solid var(--accent); outline-offset: 3px; }
</style>
